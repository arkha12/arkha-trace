
'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, Zap, LogOut, Building2, LayoutDashboard, Store, Handshake, ShieldCheck } from "lucide-react";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

export default function ArkhaRoot() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  
  const [appState, setAppState] = useState<'loading' | 'auth' | 'onboarding' | 'ready'>('loading');
  const [isProcessing, setIsProcessing] = useState(false);

  // Hook para obtener el perfil del usuario de forma reactiva
  const profileRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return doc(firestore, 'userProfiles', user.uid);
  }, [firestore, user?.uid]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  useEffect(() => {
    if (isUserLoading) return;
    if (!user) {
      setAppState('auth');
      return;
    }
    if (isProfileLoading) return;

    if (!profile) {
      setAppState('onboarding');
    } else {
      setAppState('ready');
    }
  }, [user, isUserLoading, profile, isProfileLoading]);

  const handleLogin = () => {
    initiateAnonymousSignIn(auth);
  };

  const handleOnboarding = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    setIsProcessing(true);

    const formData = new FormData(e.currentTarget);
    const orgName = formData.get('orgName') as string;
    const orgType = formData.get('orgType') as string;
    const orgId = `org_${Math.random().toString(36).substring(2, 9)}`;

    try {
      // 1. Crear Organización
      setDocumentNonBlocking(doc(firestore, 'organizations', orgId), {
        id: orgId,
        name: orgName,
        type: orgType,
        createdAt: new Date().toISOString()
      }, { merge: true });

      // 2. Crear Perfil de Usuario vinculado a la Organización
      setDocumentNonBlocking(doc(firestore, 'userProfiles', user.uid), {
        id: user.uid,
        email: user.email || 'anonymous@arkha.ai',
        orgId: orgId,
        role: 'ADMIN',
        createdAt: new Date().toISOString()
      }, { merge: true });

      toast({ title: "Bienvenido a ARKHA", description: "Tu entidad ha sido registrada correctamente." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    } finally {
      setIsProcessing(false);
    }
  };

  if (appState === 'loading' || isUserLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Iniciando Red ARKHA...</p>
      </div>
    );
  }

  if (appState === 'auth') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-primary p-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-white/5 opacity-10" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
        <Card className="max-w-md w-full border-none shadow-2xl rounded-[40px] p-8 space-y-8 bg-white/10 backdrop-blur-xl relative z-10">
          <div className="text-center space-y-4">
            <div className="h-20 w-20 bg-white rounded-3xl flex items-center justify-center mx-auto shadow-xl">
              <Zap className="h-12 w-12 text-primary fill-primary" />
            </div>
            <h1 className="text-5xl font-black text-white italic tracking-tighter">arkha.</h1>
            <p className="text-white/60 font-medium">Comercio Autónomo de Commodities</p>
          </div>
          <Button 
            className="w-full h-16 bg-white hover:bg-slate-100 text-primary text-xl font-black rounded-3xl shadow-lg transition-all"
            onClick={handleLogin}
          >
            ACCEDER A LA RED
          </Button>
          <p className="text-center text-white/40 text-[10px] font-bold uppercase tracking-widest">Protocolo de Red Verificado</p>
        </Card>
      </div>
    );
  }

  if (appState === 'onboarding') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <Card className="max-w-lg w-full rounded-[40px] border-none shadow-xl p-10 space-y-8 bg-white">
          <div className="space-y-2">
            <div className="h-14 w-14 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mb-4">
              <Building2 className="h-8 w-8" />
            </div>
            <h1 className="text-3xl font-black tracking-tighter">Registra tu Entidad</h1>
            <p className="text-slate-500 font-medium leading-relaxed">Configura tu perfil institucional para comenzar a operar en el mercado de commodities.</p>
          </div>
          
          <form onSubmit={handleOnboarding} className="space-y-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Nombre de la Empresa</Label>
              <Input name="orgName" required className="h-14 rounded-2xl bg-slate-50 border-none text-lg font-bold" placeholder="Ej: Aceros Industriales S.A." />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Tipo de Operación</Label>
              <Select name="orgType" defaultValue="BUYER">
                <SelectTrigger className="h-14 rounded-2xl bg-slate-50 border-none text-lg font-bold">
                  <SelectValue placeholder="Selecciona Perfil" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="BUYER">Comprador (Industrial)</SelectItem>
                  <SelectItem value="SELLER">Vendedor (Molino/Distribuidor)</SelectItem>
                  <SelectItem value="LOGISTICS">Operador Logístico</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={isProcessing} className="w-full h-16 rounded-3xl text-lg font-black shadow-lg">
              {isProcessing ? <Loader2 className="h-6 w-6 animate-spin" /> : "ACTIVAR NÚCLEO ARKHA"}
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <nav className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-primary fill-primary" />
          <span className="text-2xl font-black italic tracking-tighter text-slate-900">arkha.</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-[10px] font-black text-slate-400 uppercase leading-none">ORGANIZACIÓN</p>
            <p className="text-xs font-bold text-slate-900">Empresa Activa</p>
          </div>
          <Button variant="ghost" size="icon" onClick={() => signOut(auth)} className="text-slate-400 hover:text-red-500 rounded-full">
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </nav>

      <main className="flex-1 p-8 max-w-7xl mx-auto w-full space-y-8 animate-in fade-in duration-700">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-black tracking-tighter text-slate-900">Panel Operativo</h1>
            <p className="text-slate-500 font-medium">Bienvenido al núcleo central de tu red comercial.</p>
          </div>
          <div className="flex gap-2">
            <Button className="rounded-2xl font-bold bg-white text-slate-900 border border-slate-200 hover:bg-slate-50">Configuración</Button>
            <Button className="rounded-2xl font-bold shadow-md">Nueva Operación</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <DashboardCard title="Marketplace" icon={Store} value="Explorar" description="Commodities verificados" />
          <DashboardCard title="Operaciones" icon={Handshake} value="0" description="Tratos en curso" />
          <DashboardCard title="Cumplimiento" icon={ShieldCheck} value="100%" description="Integridad de red" />
          <DashboardCard title="Saldo" icon={LayoutDashboard} value="$0.00" description="Balance en custodia" />
        </div>

        <Card className="rounded-[32px] border-none shadow-sm bg-white overflow-hidden">
          <CardHeader className="p-8 border-b border-slate-50 bg-slate-50/50">
            <CardTitle className="text-xl font-bold">Actividad de la Red</CardTitle>
            <CardDescription>Eventos y transacciones recientes en tiempo real.</CardDescription>
          </CardHeader>
          <CardContent className="p-20 text-center">
            <div className="max-w-xs mx-auto space-y-4">
              <div className="h-16 w-16 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto opacity-50">
                <Zap className="h-8 w-8 text-slate-300" />
              </div>
              <p className="text-slate-400 font-medium italic">Esperando primeras señales de red...</p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

function DashboardCard({ title, icon: Icon, value, description }: any) {
  return (
    <Card className="rounded-[32px] border-none shadow-sm p-6 bg-white hover:shadow-md transition-all cursor-pointer group">
      <div className="flex justify-between items-start mb-6">
        <div className="h-12 w-12 bg-primary/5 text-primary rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
          <Icon className="h-6 w-6" />
        </div>
      </div>
      <div>
        <p className="text-2xl font-black text-slate-900 tracking-tight">{value}</p>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{title}</p>
        <p className="text-xs text-slate-500 font-medium mt-2">{description}</p>
      </div>
    </Card>
  );
}
