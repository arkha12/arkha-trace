
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    // Se agrupan las configuraciones experimentales y de server actions para esta versión de Next.js
    serverActions: {
      bodySizeLimit: '10mb',
    },
    allowedDevOrigins: [
      '9000-firebase-studio-1772043315025.cluster-exorel6wwvf22q4t4bxjn34c5m.cloudworkstations.dev',
      '*.cloudworkstations.dev'
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
