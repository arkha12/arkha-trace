import type {Metadata} from 'next';
import './globals.css';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { Toaster } from '@/components/ui/toaster';
import { LanguageProvider } from '@/components/language-context';
import { ThemeProvider } from '@/components/theme-context';
import { SidebarProvider } from '@/components/ui/sidebar';

export const metadata: Metadata = {
  title: 'ARKHA | Institutional Commerce Platform',
  description: 'Infraestructura digital para el comercio global de commodities. Automatización logística y control de calidad institucional.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=IBM+Plex+Mono:wght@400;600&family=Syne:wght@700;800&display=swap" rel="stylesheet" />
      </head>
      <body className="font-ui antialiased bg-background text-foreground selection:bg-primary/30">
        <ThemeProvider>
          <LanguageProvider>
            <FirebaseClientProvider>
              <SidebarProvider defaultOpen={true}>
                {children}
                <Toaster />
              </SidebarProvider>
            </FirebaseClientProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}