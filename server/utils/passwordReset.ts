import { createError } from 'h3'
import { generateId, generateResetToken, hashPassword, hashTokenSha256 } from './crypto'
import type { DbAdapter } from './db'

export async function createPasswordResetToken(
  db: DbAdapter,
  schoolId: string,
  ttlMinutes = 30
) {
  const id = generateId('rst')
  const rawToken = generateResetToken()
  const tokenHash = await hashTokenSha256(rawToken)
  const now = Date.now()
  const createdAt = new Date(now).toISOString()
  const expiresAt = new Date(now + ttlMinutes * 60 * 1000).toISOString()

  await db
    .prepare(
      `INSERT INTO password_resets (id, school_id, token_hash, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?)`
    )
    .bind(id, schoolId, tokenHash, expiresAt, createdAt)
    .run()

  return { id, rawToken, expiresAt }
}

export async function consumePasswordResetToken(
  db: DbAdapter,
  rawToken: string,
  newPassword: string
) {
  const cleanToken = (rawToken || '').trim()
  if (!cleanToken) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Tautan reset kata sandi tidak valid atau sudah kadaluarsa.'
    })
  }
  if (!newPassword || newPassword.length < 8) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Kata sandi baru minimal 8 karakter.'
    })
  }

  const tokenHash = await hashTokenSha256(cleanToken)
  const row = await db
    .prepare(
      `SELECT id, school_id, expires_at, used_at
       FROM password_resets
       WHERE token_hash = ?`
    )
    .bind(tokenHash)
    .first<{ id: string; school_id: string; expires_at: string; used_at: string | null }>()

  if (!row || row.used_at !== null || Date.parse(row.expires_at) <= Date.now()) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Tautan reset kata sandi tidak valid atau sudah kadaluarsa.'
    })
  }

  const nowIso = new Date().toISOString()
  const claim = await db
    .prepare(
      `UPDATE password_resets
       SET used_at = ?
       WHERE id = ? AND used_at IS NULL`
    )
    .bind(nowIso, row.id)
    .run()

  if ((claim.meta?.changes ?? 0) !== 1) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Tautan reset kata sandi tidak valid atau sudah kadaluarsa.'
    })
  }

  const passwordHash = await hashPassword(newPassword)
  await db
    .prepare('UPDATE schools SET password_hash = ? WHERE id = ?')
    .bind(passwordHash, row.school_id)
    .run()

  return { ok: true, schoolId: row.school_id }
}

export interface SendResetEmailOptions {
  toEmail: string
  schoolName: string
  resetUrl: string
  resendApiKey?: string
  brevoApiKey?: string
  mailFrom: string
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export async function sendResetEmailViaProvider(
  opts: SendResetEmailOptions
): Promise<'email' | 'admin_manual'> {
  const subject = 'Reset Kata Sandi Operator — Kabary by Awanbeo'
  const textBody = [
    `Halo Operator ${opts.schoolName},`,
    '',
    'Kami menerima permintaan untuk mengatur ulang kata sandi akun Kabary Anda.',
    'Buka tautan berikut (berlaku selama 30 menit, hanya satu kali pakai):',
    opts.resetUrl,
    '',
    'Jika Anda tidak meminta reset kata sandi, abaikan email ini.'
  ].join('\n')

  const safeSchoolName = escapeHtml(opts.schoolName)
  const safeResetUrl = escapeHtml(opts.resetUrl)

  const htmlBody = `
    <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#0F252B;line-height:1.6;">
      <h2 style="color:#0F4C5C;margin-bottom:8px;">Reset Kata Sandi Kabary</h2>
      <p>Halo Operator <strong>${safeSchoolName}</strong>,</p>
      <p>Kami menerima permintaan untuk mengatur ulang kata sandi akun sekolah Anda. Tautan ini berlaku selama <strong>30 menit</strong> dan hanya dapat dipakai satu kali.</p>
      <p style="margin:24px 0;">
        <a href="${safeResetUrl}" style="display:inline-block;background:#0F4C5C;color:#FFFFFF;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;">Atur Ulang Kata Sandi</a>
      </p>
      <p style="font-size:13px;color:#4A6168;">Atau salin tautan ini ke browser Anda:<br>${safeResetUrl}</p>
      <hr style="border:none;border-top:1px solid #E2DDD4;margin:20px 0;">
      <p style="font-size:12px;color:#4A6168;">Jika Anda tidak merasa meminta reset kata sandi, silakan abaikan email ini.</p>
    </div>
  `

  if (opts.resendApiKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${opts.resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: opts.mailFrom,
          to: [opts.toEmail],
          subject,
          html: htmlBody,
          text: textBody
        })
      })
      if (res.ok) return 'email'
    } catch {
      // Fallback to admin_manual or next provider
    }
  }

  if (opts.brevoApiKey) {
    try {
      const fromMatch = opts.mailFrom.match(/^(.*)<([^>]+)>$/)
      const senderName = fromMatch ? fromMatch[1].trim() : 'Kabary by Awanbeo'
      const senderEmail = fromMatch ? fromMatch[2].trim() : opts.mailFrom.trim()
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': opts.brevoApiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sender: { name: senderName, email: senderEmail },
          to: [{ email: opts.toEmail, name: opts.schoolName }],
          subject,
          htmlContent: htmlBody,
          textContent: textBody
        })
      })
      if (res.ok) return 'email'
    } catch {
      // Fallback to admin_manual
    }
  }

  return 'admin_manual'
}
