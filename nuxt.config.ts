export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  devtools: { enabled: false },

  nitro: {
    preset: 'cloudflare-pages',
    routeRules: {
      '/**': {
        headers: {
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'DENY',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
          'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
          'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
        }
      }
    }
  },

  modules: [
    '@nuxtjs/tailwindcss'
  ],

  tailwindcss: {
    cssPath: '~/assets/css/main.css',
    configPath: 'tailwind.config.js'
  },

  runtimeConfig: {
    sessionSecret: process.env.NUXT_SESSION_SECRET || 'kabary-dev-session-secret-change-in-production-32ch',
    adminSecret: process.env.NUXT_ADMIN_SECRET || 'awanbeo-superadmin-changeme',
    resendApiKey: process.env.NUXT_RESEND_API_KEY || '',
    brevoApiKey: process.env.NUXT_BREVO_API_KEY || '',
    mailFrom: process.env.NUXT_MAIL_FROM || 'Kabary by Awanbeo <noreply@kabary.awanbeo.my.id>',
    public: {
      appUrl: process.env.NUXT_PUBLIC_APP_URL || 'https://kabary.awanbeo.my.id',
      adminWa: process.env.NUXT_PUBLIC_ADMIN_WA || '6281234567890',
      qrisInfo: process.env.NUXT_PUBLIC_QRIS_INFO || 'Transfer / QRIS Awanbeo — Rp 299.000 Sekali Bayar (Pro Sekolah Permanen)',
      proPrice: 299000,
      freeStudentLimit: 50,
      freeActiveEventLimit: 1
    }
  },

  app: {
    head: {
      htmlAttrs: {
        lang: 'id'
      },
      title: 'Kabary by Awanbeo — Portal Pengumuman Resmi & Dokumen Digital Sekolah',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content: 'Platform self-service pengumuman kelulusan, PPDB/SPMB, pembagian kelas, dan cetak SKL digital ber-QR Code untuk sekolah SD, SMP, SMA/SMK di Indonesia.'
        },
        { name: 'theme-color', content: '#0F4C5C' },
        { property: 'og:site_name', content: 'Kabary by Awanbeo' },
        { property: 'og:locale', content: 'id_ID' },
        { name: 'twitter:card', content: 'summary_large_image' }
      ],
      link: [
        { rel: 'icon', type: 'image/png', href: '/images/tut-wuri.png' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap'
        }
      ]
    }
  }
})
