'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useLanguage } from '@/components/language-context';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Manejo seguro del contexto de idioma para evitar colapsos en el Error Boundary
  let t;
  try {
    const lang = useLanguage();
    t = lang.t;
  } catch (e) {
    // Fallback si el contexto no está disponible
    t = {
      system: {
        error: {
          title: "INCIDENCIA TÉCNICA",
          desc: "Se ha interrumpido el flujo de datos en la red ARKHA.",
          btn: "REINTENTAR CONEXIÓN"
        }
      }
    };
  }

  return (
    <div className="min-h-screen bg-[hsl(var(--bg-canvas))] flex items-center justify-center p-6">
      <Card className="max-w-md w-full border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-overlay))] rounded-2xl p-10 shadow-modal text-center space-y-8">
        <div className="h-16 w-16 bg-[hsl(var(--red))] text-white rounded-2xl flex items-center justify-center mx-auto shadow-lg">
          <AlertTriangle className="h-8 w-8" />
        </div>
        
        <div className="space-y-3">
          <h1 className="text-2xl font-extrabold text-[hsl(var(--foreground))] uppercase tracking-tighter leading-none">
            {t.system.error.title}
          </h1>
          <p className="text-[hsl(var(--text-secondary))] text-xs font-bold uppercase tracking-widest leading-relaxed">
            {t.system.error.desc}
          </p>
        </div>

        {process.env.NODE_ENV === 'development' && (
          <div className="p-4 bg-[hsl(var(--bg-input))] rounded-lg border border-[hsl(var(--border-subtle))] text-left">
            <p className="font-data text-[10px] text-[hsl(var(--red))] break-all uppercase">
              DEBUG_LOG: {error?.message || "Unknown error"}
            </p>
          </div>
        )}

        <Button 
          onClick={() => reset()}
          className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-bold rounded-lg uppercase tracking-wider text-xs shadow-lg flex gap-3"
        >
          <RefreshCw className="h-4 w-4" />
          {t.system.error.btn}
        </Button>
      </Card>
    </div>
  );
}
