'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Search, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function NotFound() {
  const labels = {
    title: "NODO NO ENCONTRADO",
    desc: "La dirección solicitada no corresponde a un recurso activo en la red ARKHA.",
    btn: "VOLVER AL CENTRO DE CONTROL"
  };

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-6">
      <Card className="max-w-md w-full border-[#D1D5DB] bg-white rounded-2xl p-10 shadow-xl text-center space-y-10">
        <div className="h-16 w-16 bg-[#4F8EF7]/10 text-[#4F8EF7] rounded-2xl flex items-center justify-center mx-auto border border-[#4F8EF7]/20">
          <Search className="h-8 w-8" />
        </div>
        
        <div className="space-y-4">
          <h1 className="text-3xl font-extrabold text-[#0C0E14] uppercase tracking-tighter leading-none">
            {labels.title}
          </h1>
          <p className="text-[#6B7280] text-xs font-bold uppercase tracking-widest leading-relaxed">
            {labels.desc}
          </p>
        </div>

        <Link href="/dashboard" passHref className="block">
          <Button className="w-full h-12 bg-[#4F8EF7] hover:bg-[#3B6FD4] text-white font-bold rounded-lg uppercase tracking-wider text-xs shadow-lg flex gap-3">
            <ArrowLeft className="h-4 w-4" />
            {labels.btn}
          </Button>
        </Link>
      </Card>
    </div>
  );
}
