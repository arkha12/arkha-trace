
'use client';

import React, { useState } from 'react';
import { useFirebase } from '@/firebase';
import { seedMarketplace } from '@/lib/seed-market';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Loader2, Database, CheckCircle } from 'lucide-react';

export default function SeedPage() {
  const { firestore } = useFirebase();
  const [status, setStatus] = useState<'IDLE' | 'LOADING' | 'SUCCESS'>('IDLE');

  const handleSeed = async () => {
    setStatus('LOADING');
    try {
      await seedMarketplace(firestore);
      setTimeout(() => setStatus('SUCCESS'), 2000);
    } catch (e) {
      console.error(e);
      setStatus('IDLE');
    }
  };

  return (
    <div className="min-h-screen bg-[hsl(var(--bg-base))] flex items-center justify-center p-6">
      <Card className="max-w-md w-full border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-elevated))] shadow-2xl">
        <CardHeader className="text-center space-y-4">
          <div className="h-16 w-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto border border-primary/20">
            <Database className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl font-extrabold uppercase tracking-tighter text-[hsl(var(--text-primary))]">
            ARKHA NUCLEUS SEEDER
          </CardTitle>
          <p className="text-[hsl(var(--text-secondary))] text-sm font-medium uppercase tracking-widest">
            Sincronización de Commodities v2.0
          </p>
        </CardHeader>
        <CardContent className="p-8">
          {status === 'SUCCESS' ? (
            <div className="text-center space-y-6 animate-in fade-in zoom-in">
              <CheckCircle className="h-12 w-12 text-[hsl(var(--green))] mx-auto" />
              <div className="space-y-2">
                <p className="font-bold text-[hsl(var(--text-primary))] uppercase">BASE DE DATOS SINCRONIZADA</p>
                <p className="text-xs text-[hsl(var(--text-secondary))]">Los 5 listings reales han sido inyectados en Firestore.</p>
              </div>
              <Button onClick={() => window.location.href = '/marketplace'} className="w-full h-11 bg-primary text-black font-bold uppercase tracking-wider">
                IR AL MARKETPLACE
              </Button>
            </div>
          ) : (
            <Button 
              onClick={handleSeed} 
              disabled={status === 'LOADING'}
              className="w-full h-12 bg-primary hover:bg-primary/90 text-black font-bold uppercase tracking-widest shadow-lg"
            >
              {status === 'LOADING' ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin mr-3" />
                  INYECTANDO NODOS...
                </>
              ) : (
                'INICIAR CARGA DE DATOS'
              )}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
