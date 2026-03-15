'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Search, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/components/language-context';

export default function NotFound() {
  let t;
  try {
    const lang = useLanguage();
    t = lang.t;
  } catch (e) {
    t = {
      system: {
        notFound: {
          title: "RECURSO NO ENCONTRADO",
          desc: "La dirección solicitada no corresponde a un nodo activo en la red ARKHA.",
          btn: "VOLVER AL INICIO"
        }
      }
    };
  }

  return (
    <div className="min-h-screen bg-[hsl(var(--bg-canvas))] flex items-center justify-center p-6">
      <Card className="max-w-md w-full border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-overlay))] rounded-2xl p-10 shadow-modal text-center space-y-10">
        <div className="h-16 w-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto border border-primary/20">
          <Search className="h-8 w-8" />
        </div>
        
        <div className="space-y-4">
          <h1 className="text-3xl font-extrabold text-[hsl(var(--foreground))] uppercase tracking-tighter leading-none">
            {t.system.notFound.title}
          </h1>
          <p className="text-[hsl(var(--text-secondary))] text-xs font-bold uppercase tracking-widest leading-relaxed">
            {t.system.notFound.desc}
          </p>
        </div>

        <Link href="/" passHref className="block">
          <Button className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-bold rounded-lg uppercase tracking-wider text-xs shadow-lg flex gap-3">
            <ArrowLeft className="h-4 w-4" />
            {t.system.notFound.btn}
          </Button>
        </Link>
      </Card>
    </div>
  );
}
