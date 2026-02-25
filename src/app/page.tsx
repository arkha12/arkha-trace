
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Rocket, Code, Layout, Sparkles, ArrowRight, Github } from "lucide-react";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";

export default function Home() {
  const heroImage = PlaceHolderImages.find(img => img.id === 'hero-bg');

  return (
    <div className="flex flex-col min-h-screen">
      {/* Navigation */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between px-4 mx-auto">
          <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
            <Rocket className="h-6 w-6 text-primary" />
            <span>StudioApp</span>
          </div>
          <nav className="hidden md:flex gap-6 text-sm font-medium">
            <a href="#" className="transition-colors hover:text-primary">Características</a>
            <a href="#" className="transition-colors hover:text-primary">Documentación</a>
            <a href="#" className="transition-colors hover:text-primary">Precios</a>
          </nav>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm">Iniciar sesión</Button>
            <Button size="sm">Comenzar</Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative py-20 lg:py-32 overflow-hidden">
          <div className="container px-4 mx-auto relative z-10">
            <div className="flex flex-col items-center text-center max-w-4xl mx-auto space-y-8">
              <div className="inline-flex items-center rounded-full px-3 py-1 text-sm font-medium bg-primary/10 text-primary ring-1 ring-inset ring-primary/20">
                <Sparkles className="mr-2 h-4 w-4" />
                <span>Nueva actualización disponible</span>
              </div>
              <h1 className="text-5xl lg:text-7xl font-extrabold tracking-tight">
                Construye el futuro de tu <span className="text-primary">aplicación</span> hoy mismo
              </h1>
              <p className="text-xl text-muted-foreground max-w-[700px]">
                Una plataforma completa diseñada para ayudarte a prototipar, desarrollar y escalar tus ideas más rápido que nunca.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 w-full justify-center">
                <Button size="lg" className="px-8 h-12 text-lg group">
                  Empezar Proyecto
                  <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Button>
                <Button variant="outline" size="lg" className="px-8 h-12 text-lg">
                  <Github className="mr-2 h-5 w-5" />
                  Ver en GitHub
                </Button>
              </div>
            </div>
          </div>
          
          {/* Subtle background decoration */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full -z-10 opacity-10 pointer-events-none">
            <div className="absolute inset-0 bg-gradient-to-r from-primary to-blue-600 blur-3xl rounded-full transform scale-150 animate-pulse"></div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="py-24 bg-muted/30">
          <div className="container px-4 mx-auto">
            <div className="text-center mb-16 space-y-4">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Todo lo que necesitas para triunfar</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Herramientas potentes integradas en una sola plataforma fluida y eficiente.
              </p>
            </div>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              <Card className="border-none shadow-md hover:shadow-xl transition-shadow bg-card">
                <CardHeader>
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <Code className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>Next.js 15 Ready</CardTitle>
                  <CardDescription>
                    Aprovecha las últimas características del App Router y Server Components para un rendimiento estelar.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="border-none shadow-md hover:shadow-xl transition-shadow bg-card">
                <CardHeader>
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <Layout className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>Shadcn UI</CardTitle>
                  <CardDescription>
                    Componentes accesibles y estéticos construidos con Radix UI y Tailwind CSS. Totalmente personalizables.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="border-none shadow-md hover:shadow-xl transition-shadow bg-card">
                <CardHeader>
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <Sparkles className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>AI Integrada</CardTitle>
                  <CardDescription>
                    Potenciado por Genkit para integrar modelos de IA generativa directamente en tu flujo de trabajo.
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-24">
          <div className="container px-4 mx-auto">
            <div className="bg-primary rounded-3xl p-8 md:p-16 flex flex-col items-center text-center space-y-6 text-primary-foreground">
              <h2 className="text-3xl md:text-5xl font-bold">¿Listo para dar el siguiente paso?</h2>
              <p className="text-lg md:text-xl opacity-90 max-w-2xl">
                Únete a miles de desarrolladores que ya están construyendo sus sueños con nuestra plataforma.
              </p>
              <Button size="lg" variant="secondary" className="px-10 h-14 text-lg">
                Crear cuenta gratuita
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-12 bg-background">
        <div className="container px-4 mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2 font-bold text-lg">
            <Rocket className="h-5 w-5 text-primary" />
            <span>StudioApp</span>
          </div>
          <div className="flex gap-8 text-sm text-muted-foreground">
            <a href="#" className="hover:text-primary transition-colors">Privacidad</a>
            <a href="#" className="hover:text-primary transition-colors">Términos</a>
            <a href="#" className="hover:text-primary transition-colors">Contacto</a>
          </div>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Firebase Studio. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
