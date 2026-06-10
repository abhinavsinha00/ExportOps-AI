// Derive preview host(s) from NEXT_PUBLIC_BASE_URL so Server Actions accept them
// even when Emergent's ingress rewrites the Host header and sends a different Origin.
let previewHost = null;
let previewCloudHost = null;
try {
  if (process.env.NEXT_PUBLIC_BASE_URL) {
    previewHost = new URL(process.env.NEXT_PUBLIC_BASE_URL).host;
    const slug = previewHost.split('.')[0];
    // Translate "<slug>.preview.emergentagent.com" -> the cluster-routed form we have observed.
    if (slug) previewCloudHost = `${slug}.cluster-12.preview.emergentcf.cloud`;
  }
} catch (_) {}

const extraOrigins = (process.env.SERVER_ACTION_ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const nextConfig = {
  output: 'standalone',
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: 'avatars.githubusercontent.com', pathname: '/**' },
    ],
  },
  experimental: {
    serverComponentsExternalPackages: ['mongodb'],
    serverActions: {
      allowedOrigins: [
        'localhost:3000',
        '127.0.0.1:3000',
        '*.preview.emergentagent.com',
        '*.emergentagent.com',
        '*.preview.emergentcf.cloud',
        '*.cluster-12.preview.emergentcf.cloud',
        '*.emergentcf.cloud',
        '*.emergent.host',
        ...(previewHost ? [previewHost] : []),
        ...(previewCloudHost ? [previewCloudHost] : []),
        ...extraOrigins,
      ],
      bodySizeLimit: '2mb',
    },
  },
  webpack(config, { dev }) {
    if (dev) {
      config.watchOptions = {
        poll: 2000,
        aggregateTimeout: 300,
        ignored: ['**/node_modules'],
      };
    }
    return config;
  },
  onDemandEntries: {
    maxInactiveAge: 10000,
    pagesBufferLength: 2,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'ALLOWALL' },
          { key: 'Content-Security-Policy', value: 'frame-ancestors *;' },
          { key: 'Access-Control-Allow-Origin', value: process.env.CORS_ORIGINS || '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, DELETE, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: '*' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
