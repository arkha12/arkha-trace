import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    // En Next.js 15, serverActions puede requerir estar dentro de experimental para bodySizeLimit en ciertos entornos
    serverActions: {
      bodySizeLimit: '10mb',
    },
    // Configuración para permitir orígenes de desarrollo en el entorno de Cloud Workstations
    allowedDevOrigins: [
      '9000-firebase-studio-1772043315025.cluster-exorel6wwvf22q4t4bxjn34c5m.cloudworkstations.dev',
      '6000-firebase-studio-1772043315025.cluster-exorel6wwvf22q4t4bxjn34c5m.cloudworkstations.dev',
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
