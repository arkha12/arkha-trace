
'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { doc } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, Zap, Handshake, Store, ShieldCheck, History, Wallet, Package } from "lucide-react";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';

export default function ArkhaDashboard() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  
  const [isProcessing, setIsProcessing] = useState(false);

  // Profile reference
  const profileRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return doc(firestore, 'userProfiles', user.uid);
  }, [firestore, user?.uid]);
  
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  // Determine state
  const isAuthRequired = !user && !isUserLoading;
  const isOnboardingRequired = user && !isProfileLoading && !profile;
  const isReady = user && profile && profile.orgId;

  const handleLogin = () => initiateAnonymousSignIn(auth);

  const handleOnboarding = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    setIsProcessing(true);

    const formData = new FormData(e.currentTarget);
    const orgName = formData.get('orgName') as string;
    const orgType = formData.get('orgType') as string;
    const orgId = `org_${Math.random().toString(36).substring(2, 9)}`;

    try {
      // Bootstrap the organization and profile
      setDocumentNonBlocking(doc(firestore, 'organizations', orgId), {
        id: orgId,
        name: orgName,
        type: orgType,
        createdAt: new Date().toISOString()
      }, { merge: true });

      setDocumentNonBlocking(doc(firestore, 'userProfiles', user.uid), {
        id: user.uid,
        email: user.email || 'anonymous@arkha.ai',
        orgId: orgId,
        role: 'ADMIN',
        createdAt: new Date().toISOString()
      }, { merge: true });

      toast({ title: "Acceso Concedido", description: "Entidad comercial verificada en la red." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    } finally {
      setIsProcessing(false);
    }
  };

  if (isUserLoading || (user && isProfileLoading)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#020617] gap-6">
        <div className="relative">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <div className="absolute inset-0 h-12 w-12 animate-pulse-soft bg-primary/20 blur-xl rounded-full" />
        </div>
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] animate-pulse">Sincronizando Terminal...</p>
      </div>
    );
  }

  if (isAuthRequired) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#020617] p-6">
        <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:40px_40px]" />
        <Card className="max-w-md w-full border-slate-800 bg-slate-900/50 backdrop-blur-xl rounded-[40px] p-8 shadow-2xl relative z-10">
          <div className="text-center space-y-6">
            <div className="h-20 w-20 bg-primary rounded-3xl flex items-center justify-center mx-auto shadow-[0_0_50px_-12px_rgba(var(--primary),0.5)]">
              <Zap className="h-10 w-10 text-white fill-white" />
            </div>
            <div className="space-y-2">
              <h1 className="text-5xl font-black text-white italic tracking-tighter">arkha.</h1>
              <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Autonomous Trade Network</p>
            </div>
            <Button 
              className="w-full h-16 bg-white hover:bg-slate-100 text-[#020617] text-lg font-black rounded-3xl transition-all"
              onClick={handleLogin}
            >
              ACCEDER A LA TERMINAL
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (isOnboardingRequired) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <Card className="max-w-lg w-full rounded-[40px] border-none shadow-2xl p-10 space-y-8 bg-white">
          <div className="space-y-4">
            <div className="h-14 w-14 bg-primary/10 text-primary rounded-2xl flex items-center justify-center">
              <Package className="h-8 w-8" />
            </div>
            <h1 className="text-3xl font-black tracking-tighter">Registro Corporativo</h1>
            <p className="text-slate-500 font-medium">Configura tu identidad comercial para operar en el mercado global.</p>
          </div>
          
          <form onSubmit={handleOnboarding} className="space-y-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Razón Social / Empresa</Label>
              <Input name="orgName" required className="h-14 rounded-2xl bg-slate-50 border-none text-lg font-bold" placeholder="Ej: Aceros Industriales S.A." />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Perfil de Operación</Label>
              <Select name="orgType" defaultValue="BUYER">
                <SelectTrigger className="h-14 rounded-2xl bg-slate-50 border-none text-lg font-bold">
                  <SelectValue placeholder="Selecciona Perfil" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="BUYER">Comprador (Industrial)</SelectItem>
                  <SelectItem value="SELLER">Vendedor (Distribuidor/Molino)</SelectItem>
                  <SelectItem value="LOGISTICS">Operador Logístico</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={isProcessing} className="w-full h-16 rounded-3xl text-lg font-black shadow-lg">
              {isProcessing ? <Loader2 className="h-6 w-6 animate-spin" /> : "ACTIVAR NODO ARKHA"}
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  // Dashboard is Ready
  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-6 md:p-10 max-w-7xl mx-auto w-full space-y-10">
          <header className="flex justify-between items-end">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="h-10 w-10 text-slate-400" />
              <div>
                <h1 className="text-4xl font-black tracking-tighter text-slate-900 leading-none">Centro de Control</h1>
                <p className="text-slate-500 font-medium mt-2">Monitoreo de red y flujos comerciales activos para {profile?.orgId}.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="rounded-2xl font-bold h-12 px-6 border-none shadow-sm bg-white">Configuración</Button>
              <Button className="rounded-2xl font-bold h-12 px-6 shadow-lg shadow-primary/20">Nueva Operación</Button>
            </div>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard title="Marketplace" value="Explorar" desc="Activos Verificados" icon={Store} color="blue" />
            <StatCard title="Deals Activos" value="0" desc="En Negociación" icon={Handshake} color="indigo" />
            <StatCard title="Compliance" value="100%" desc="Integridad de Red" icon={ShieldCheck} color="emerald" />
            <StatCard title="Escrow" value="$0.00" desc="Saldo en Custodia" icon={Wallet} color="slate" />
          </div>

          <Card className="rounded-[40px] border-none shadow-sm overflow-hidden bg-white">
            <CardHeader className="p-8 border-b border-slate-50 bg-slate-50/50">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-xl font-bold">Historial Vivo</CardTitle>
                  <CardDescription>Eventos críticos detectados en la red.</CardDescription>
                </div>
                <div className="h-3 w-3 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
              </div>
            </CardHeader>
            <CardContent className="p-20 text-center">
              <div className="max-w-xs mx-auto space-y-6">
                <div className="h-20 w-20 bg-slate-100 rounded-[30px] flex items-center justify-center mx-auto">
                  <History className="h-10 w-10 text-slate-300" />
                </div>
                <p className="text-slate-400 font-medium italic">Sincronizando con el ledger de la red...</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </SidebarInset>
    </div>
  );
}

function StatCard({ title, value, desc, icon: Icon, color }: any) {
  const colors: any = {
    blue: 'bg-blue-50 text-blue-500',
    indigo: 'bg-indigo-50 text-indigo-500',
    emerald: 'bg-emerald-50 text-emerald-500',
    slate: 'bg-slate-50 text-slate-500',
  };

  return (
    <Card className="rounded-[35px] border-none shadow-sm p-6 bg-white hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group cursor-pointer">
      <div className="flex justify-between items-start mb-6">
        <div className={`h-12 w-12 rounded-2xl flex items-center justify-center transition-colors ${colors[color] || 'bg-slate-50 text-slate-400'}`}>
          <Icon className="h-6 w-6" />
        </div>
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1 rounded-full">Live</span>
      </div>
      <div>
        <p className="text-3xl font-black text-slate-900 tracking-tighter">{value}</p>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">{title}</p>
        <p className="text-xs text-slate-500 font-medium mt-3">{desc}</p>
      </div>
    </Card>
  );
}
