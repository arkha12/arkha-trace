
'use client';

import React, { useState } from 'react';
import { useFirebase, useUser, useDoc, useMemoFirebase } from '@/firebase';
import { seedMarketplace, seedDemoDeal, seedNetwork } from '@/lib/seed-market';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Loader2, Database, CheckCircle, Zap, Globe } from 'lucide-react';
import { doc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';

export default function SeedPage() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const router = useRouter();
  const [status, setStatus] = useState<'IDLE' | 'LOADING' | 'SUCCESS'>('IDLE');
  const [demoStatus, setDemoStatus] = useState<'IDLE' | 'LOADING' | 'SUCCESS'>('IDLE');
  const [networkStatus, setNetworkStatus] = useState<'IDLE' | 'LOADING' | 'SUCCESS'>('IDLE');

  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [user?.uid, firestore]);
  const { data: profile } = useDoc(profileRef);

  const handleSeed = async () => {
    setStatus('LOADING');
    try {
      await seedMarketplace(firestore);
      setTimeout(() => setStatus('SUCCESS'), 1500);
    } catch (e) {
      console.error(e);
      setStatus('IDLE');
    }
  };

  const handleDemoSeed = async () => {
    if (!profile?.orgId || !user) return;
    setDemoStatus('LOADING');
    try {
      const dealId = await seedDemoDeal(firestore, profile.orgId, user.uid);
      setTimeout(() => {
        setDemoStatus('SUCCESS');
        router.push(`/operations/${dealId}`);
      }, 2000);
    } catch (e) {
      console.error(e);
      setDemoStatus('IDLE');
    }
  };

  const handleNetworkSeed = async () => {
    setNetworkStatus('LOADING');
    try {
      await seedNetwork(firestore);
      setTimeout(() => setNetworkStatus('SUCCESS'), 1500);
    } catch (e) {
      console.error(e);
      setNetworkStatus('IDLE');
    }
  };

  return (
    <div className="min-h-screen bg-[hsl(var(--bg-base))] flex items-center justify-center p-6">
      <div className="max-w-6xl w-full grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Market Seeder */}
        <Card className="border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-elevated))] shadow-2xl">
          <CardHeader className="text-center space-y-4">
            <div className="h-16 w-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto border border-primary/20">
              <Database className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="text-xl font-extrabold uppercase tracking-tighter text-[hsl(var(--text-primary))]">
              MARKETPLACE SEEDER
            </CardTitle>
            <p className="text-[hsl(var(--text-secondary))] text-[10px] font-bold uppercase tracking-widest">
              Sincronización de Listings v2.5
            </p>
          </CardHeader>
          <CardContent className="p-8">
            {status === 'SUCCESS' ? (
              <div className="text-center space-y-6 animate-in fade-in zoom-in">
                <CheckCircle className="h-12 w-12 text-[hsl(var(--green))] mx-auto" />
                <p className="font-bold text-[hsl(var(--text-primary))] uppercase text-xs">MARKETPLACE ACTUALIZADO</p>
                <Button onClick={() => router.push('/marketplace')} className="w-full h-11 bg-primary text-black font-bold uppercase tracking-wider">
                  IR AL MERCADO
                </Button>
              </div>
            ) : (
              <Button 
                onClick={handleSeed} 
                disabled={status === 'LOADING'}
                className="w-full h-12 bg-transparent border border-[hsl(var(--border-default))] hover:border-primary text-[hsl(var(--text-primary))] font-bold uppercase tracking-widest"
              >
                {status === 'LOADING' ? <Loader2 className="h-5 w-5 animate-spin" /> : 'SINC. MARKETPLACE'}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Network Seeder */}
        <Card className="border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-elevated))] shadow-2xl">
          <CardHeader className="text-center space-y-4">
            <div className="h-16 w-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto border border-primary/20">
              <Globe className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="text-xl font-extrabold uppercase tracking-tighter text-[hsl(var(--text-primary))]">
              NETWORK SEEDER
            </CardTitle>
            <p className="text-[hsl(var(--text-secondary))] text-[10px] font-bold uppercase tracking-widest">
              Directorio de Red LATAM
            </p>
          </CardHeader>
          <CardContent className="p-8">
            {networkStatus === 'SUCCESS' ? (
              <div className="text-center space-y-6 animate-in fade-in zoom-in">
                <CheckCircle className="h-12 w-12 text-[hsl(var(--green))] mx-auto" />
                <p className="font-bold text-[hsl(var(--text-primary))] uppercase text-xs">NETWORK ACTUALIZADA</p>
                <Button onClick={() => router.push('/network')} className="w-full h-11 bg-primary text-black font-bold uppercase tracking-wider">
                  IR A LA RED
                </Button>
              </div>
            ) : (
              <Button 
                onClick={handleNetworkSeed} 
                disabled={networkStatus === 'LOADING'}
                className="w-full h-12 bg-transparent border border-[hsl(var(--border-default))] hover:border-primary text-[hsl(var(--text-primary))] font-bold uppercase tracking-widest"
              >
                {networkStatus === 'LOADING' ? <Loader2 className="h-5 w-5 animate-spin" /> : 'SINC. NETWORK'}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Demo Deal Seeder */}
        <Card className="border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-elevated))] shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4">
            <Badge className="bg-primary text-black font-bold text-[8px] uppercase">DEMO READY</Badge>
          </div>
          <CardHeader className="text-center space-y-4">
            <div className="h-16 w-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto border border-primary/20">
              <Zap className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="text-xl font-extrabold uppercase tracking-tighter text-[hsl(var(--text-primary))]">
              DEAL ROOM INJECTOR
            </CardTitle>
            <p className="text-[hsl(var(--text-secondary))] text-[10px] font-bold uppercase tracking-widest">
              Importación Acero Q2 2026
            </p>
          </CardHeader>
          <CardContent className="p-8">
            {demoStatus === 'SUCCESS' ? (
              <div className="text-center space-y-6 animate-in fade-in zoom-in">
                <Loader2 className="h-12 w-12 text-primary animate-spin mx-auto" />
                <p className="font-bold text-[hsl(var(--text-primary))] uppercase text-xs">REDIRECCIONANDO A DEAL ROOM...</p>
              </div>
            ) : (
              <Button 
                onClick={handleDemoSeed} 
                disabled={demoStatus === 'LOADING' || !profile?.orgId}
                className="w-full h-12 bg-primary hover:bg-primary/90 text-black font-bold uppercase tracking-widest shadow-lg"
              >
                {demoStatus === 'LOADING' ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin mr-3" />
                    INYECTANDO NODOS...
                  </>
                ) : (
                  'INYECTAR OPERACIÓN DEMO'
                )}
              </Button>
            )}
            {!profile?.orgId && (
              <p className="text-center text-[10px] text-[hsl(var(--red))] font-bold mt-4 uppercase">ACTIVA TU NODO PRIMERO</p>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}

function Badge({ children, className }: any) {
  return (
    <div className={`px-2 py-0.5 rounded-md ${className}`}>
      {children}
    </div>
  );
}
