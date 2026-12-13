import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)
const photosUrl = process.env.S3_PUBLIC_URL ? new URL(process.env.S3_PUBLIC_URL) : null

const nextConfig: NextConfig = {
  // Los comprobantes de pago se suben desde el celular: una foto pesa más que el límite de 1 MB.
  experimental: {
    serverActions: { bodySizeLimit: '7mb' },
    optimizePackageImports: ['lucide-react', '@react-three/drei'],
  },
  images: {
    minimumCacheTTL: 31536000,
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
    // En producción las fotos pueden venir directo del bucket (S3_PUBLIC_URL).
    remotePatterns: photosUrl
      ? [{ protocol: photosUrl.protocol.replace(':', '') as 'http' | 'https', hostname: photosUrl.hostname, port: photosUrl.port }]
      : [],
  },
  async headers() {
    return [
      {
        source: '/api/:collection(media|payment-proofs)/file/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "default-src 'none'; style-src 'unsafe-inline'; sandbox" },
        ],
      },
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(self)' },
          ...(process.env.NODE_ENV === 'production'
            ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]
            : []),
        ],
      },
    ]
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
