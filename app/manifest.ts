import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'KISE Asset Management System',
    short_name: 'KISE Assets',
    description: 'Manage KISE assistive device and ICT assets.',
    start_url: '/login',
    scope: '/',
    display: 'standalone',
    background_color: '#f7f8f7',
    theme_color: '#176b56',
    icons: [
      {
        src: '/kise-app-icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/kise-app-icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/kise-app-icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
