'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AlertTriangle, RefreshCw } from 'lucide-react';

/**
 * Root Error Boundary for the ARKHA platform.
 * It must be a Client Component and include <html>/<body> tags as it replaces the entire layout.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Static fallbacks to ensure the error screen renders even if context providers fail.
  const labels = {
    title: "INCIDENCIA TÉCNICA DETECTADA",
    desc: "Se ha interrumpido el flujo de datos en la red ARKHA. El sistema está intentando reconectar los nodos operativos.",
    btn: "REINTENTAR CONEXIÓN"
  };

  return (
    <html lang="es">
      <head>
        <title>ARKHA | Error de Sistema</title>
      </head>
      <body className="antialiased bg-[#F4F6FA] text-[#0C0E14]">
        <div className="min-h-screen flex items-center justify-center p-6">
          <Card className="max-w-md w-full border-[#D1D5DB] bg-white rounded-2xl p-10 shadow-2xl text-center space-y-8">
            <div className="h-16 w-16 bg-[#EF4444] text-white rounded-2xl flex items-center justify-center mx-auto shadow-lg">
              <AlertTriangle className="h-8 w-8" />
            </div>
            
            <div className="space-y-3">
              <h1 className="text-2xl font-extrabold uppercase tracking-tighter leading-none">
                {labels.title}
              </h1>
              <p className="text-[#6B7280] text-xs font-bold uppercase tracking-widest leading-relaxed">
                {labels.desc}
              </p>
            </div>

            {process.env.NODE_ENV === 'development' && (
              <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 text-left overflow-hidden">
                <p className="font-mono text-[9px] text-[#EF4444] break-all uppercase">
                  DEBUG_LOG: {error?.message || "Unknown error"}
                </p>
              </div>
            )}

            <Button 
              onClick={() => reset()}
              className="w-full h-12 bg-[#4F8EF7] hover:bg-[#3B6FD4] text-white font-bold rounded-lg uppercase tracking-wider text-xs shadow-lg flex gap-3"
            >
              <RefreshCw className="h-4 w-4" />
              {labels.btn}
            </Button>
          </Card>
        </div>
      </body>
    </html>
  );
}
