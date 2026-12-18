import { defineEventHandler, createError } from 'h3'
import { requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'
import { generateReceiptNumber } from '~/server/utils/license'
import { formatEventLocalDate } from '~/server/utils/publicDoc'

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)

  if (school.plan !== 'PRO') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Kwitansi SPJ BOS hanya tersedia untuk akun dengan Paket Pro Sekolah aktif.'
    })
  }

  const db = await getDb(event)
  let receiptNumber = school.pro_receipt_number
  const activatedAt = school.pro_activated_at || new Date().toISOString()

  if (!receiptNumber) {
    receiptNumber = generateReceiptNumber(new Date(activatedAt))
    await db
      .prepare(
        `UPDATE schools
         SET pro_receipt_number = ?,
             pro_activated_at = COALESCE(pro_activated_at, ?)
         WHERE id = ?`
      )
      .bind(receiptNumber, activatedAt, school.id)
      .run()
  }

  return {
    receiptNumber,
    amount: 299000,
    amountFormatted: 'Rp 299.000',
    amountWords: 'Dua Ratus Sembilan Puluh Sembilan Ribu Rupiah',
    description:
      'Aktivasi Lisensi Permanen Kabary by Awanbeo — Paket Pro Sekolah (Portal Pengumuman Resmi & Dokumen Digital Ber-QR Code Tanpa Batas)',
    activatedAt,
    activatedAtLocal: formatEventLocalDate(activatedAt, 'WIB'),
    issuer: {
      name: 'Awanbeo Digital',
      product: 'Kabary by Awanbeo',
      website: 'https://kabary.awanbeo.my.id'
    },
    school: {
      id: school.id,
      name: school.name,
      orgType: school.org_type || 'SEKOLAH',
      npsn: school.npsn,
      jenjang: school.jenjang,
      kabupaten: school.kabupaten,
      provinsi: school.provinsi,
      address: school.address,
      principalName: school.principal_name,
      email: school.email
    }
  }
})
