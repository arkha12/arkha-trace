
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

  // Profile reference - ensure it only runs when we have a user
  const profileRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return doc(firestore, 'userProfiles', user.uid);
  }, [firestore, user?.uid]);
  
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  // Determine application state
  // We use isUserLoading from useUser() which is true until Firebase Auth initializes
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

  // Centered global loader for initial synchronization
  if (isUserLoading || (user && isProfileLoading)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#020617] text-white">
        <div className="relative flex flex-col items-center gap-6">
          <div className="relative">
            <Loader2 className="h-16 w-16 animate-spin text-primary" />
            <div className="absolute inset-0 h-16 w-16 animate-pulse-soft bg-primary/20 blur-2xl rounded-full" />
          </div>
          <div className="space-y-2 text-center">
            <p className="text-[10px] font-black uppercase tracking-[0.5em] animate-pulse text-primary">ARKHA SYSTEM</p>
            <p className="text-xs font-bold text-slate-400">Sincronizando Terminal...</p>
          </div>
        </div>
      </div>
    );
  }

  // Auth Screen
  if (isAuthRequired) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#020617] p-6 overflow-hidden relative">
        <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:40px_40px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/10 blur-[120px] rounded-full" />
        
        <Card className="max-w-md w-full border-slate-800 bg-slate-900/50 backdrop-blur-3xl rounded-[40px] p-10 shadow-2xl relative z-10 border-t border-t-white/10">
          <div className="text-center space-y-8">
            <div className="h-24 w-24 bg-primary rounded-[35px] flex items-center justify-center mx-auto shadow-[0_0_60px_-15px_rgba(var(--primary),0.6)]">
              <Zap className="h-12 w-12 text-white fill-white" />
            </div>
            <div className="space-y-3">
              <h1 className="text-6xl font-black text-white italic tracking-tighter">arkha.</h1>
              <p className="text-slate-400 font-bold uppercase tracking-[0.3em] text-[10px]">Autonomous Trade Network</p>
            </div>
            <div className="pt-4">
              <Button 
                className="w-full h-18 bg-white hover:bg-slate-100 text-[#020617] text-xl font-black rounded-3xl transition-all shadow-xl hover:scale-[1.02] active:scale-95"
                onClick={handleLogin}
              >
                ACCEDER A LA TERMINAL
              </Button>
              <p className="mt-6 text-[10px] text-slate-500 font-medium uppercase tracking-widest">Global Industrial Node v2.5</p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  // Onboarding Screen
  if (isOnboardingRequired) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <Card className="max-w-lg w-full rounded-[40px] border-none shadow-2xl p-10 space-y-8 bg-white border-t-4 border-t-primary">
          <div className="space-y-4">
            <div className="h-16 w-16 bg-primary/10 text-primary rounded-[25px] flex items-center justify-center">
              <Package className="h-10 w-10" />
            </div>
            <h1 className="text-4xl font-black tracking-tighter text-slate-900 leading-none">Registro Institucional</h1>
            <p className="text-slate-500 font-medium">Configura tu identidad comercial para operar en el mercado global de commodities.</p>
          </div>
          
          <form onSubmit={handleOnboarding} className="space-y-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Razón Social / Empresa</Label>
              <Input name="orgName" required className="h-16 rounded-2xl bg-slate-50 border-none text-lg font-bold px-6 focus:ring-2 focus:ring-primary/20" placeholder="Ej: Aceros Industriales S.A." />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Perfil de Operación</Label>
              <Select name="orgType" defaultValue="BUYER">
                <SelectTrigger className="h-16 rounded-2xl bg-slate-50 border-none text-lg font-bold px-6">
                  <SelectValue placeholder="Selecciona Perfil" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-none shadow-2xl">
                  <SelectItem value="BUYER" className="font-bold py-3">Comprador (Industrial)</SelectItem>
                  <SelectItem value="SELLER" className="font-bold py-3">Vendedor (Distribuidor/Molino)</SelectItem>
                  <SelectItem value="LOGISTICS" className="font-bold py-3">Operador Logístico</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={isProcessing} className="w-full h-18 rounded-[30px] text-xl font-black shadow-2xl shadow-primary/30 transition-all hover:translate-y-[-2px]">
              {isProcessing ? <Loader2 className="h-6 w-6 animate-spin" /> : "ACTIVAR NODO ARKHA"}
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  // Dashboard Ready View
  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-6 md:p-10 max-w-7xl mx-auto w-full space-y-10">
          <header className="flex justify-between items-end">
            <div className="flex items-center gap-6">
              <SidebarTrigger className="h-12 w-12 text-slate-400 hover:text-primary transition-colors" />
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-4xl font-black tracking-tighter text-slate-900 leading-none">Centro de Control</h1>
                  <Badge className="bg-emerald-50 text-emerald-600 border-none font-black text-[10px] tracking-widest uppercase">Sistema Activo</Badge>
                </div>
                <p className="text-slate-500 font-medium mt-3 italic">Monitoreo de red y flujos comerciales activos para {profile?.orgId}.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <Button variant="outline" className="rounded-2xl font-black h-14 px-8 border-none shadow-sm bg-white hover:bg-slate-50">CONFIGURACIÓN</Button>
              <Button className="rounded-2xl font-black h-14 px-8 shadow-2xl shadow-primary/20 bg-primary hover:bg-primary/90">NUEVA OPERACIÓN</Button>
            </div>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard title="Marketplace" value="Explorar" desc="Activos Verificados" icon={Store} color="blue" />
            <StatCard title="Deals Activos" value="0" desc="En Negociación" icon={Handshake} color="indigo" />
            <StatCard title="Compliance" value="100%" desc="Integridad de Red" icon={ShieldCheck} color="emerald" />
            <StatCard title="Escrow" value="$0.00" desc="Saldo en Custodia" icon={Wallet} color="slate" />
          </div>

          <Card className="rounded-[45px] border-none shadow-sm overflow-hidden bg-white">
            <CardHeader className="p-10 border-b border-slate-50 bg-slate-50/30">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-2xl font-black tracking-tight">Historial Vivo</CardTitle>
                  <CardDescription className="font-medium">Eventos críticos detectados en la red global.</CardDescription>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-full">
                  <div className="h-2.5 w-2.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                  <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Sincronizado</span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-24 text-center">
              <div className="max-w-sm mx-auto space-y-8">
                <div className="h-24 w-24 bg-slate-50 rounded-[40px] flex items-center justify-center mx-auto border border-slate-100 shadow-inner">
                  <History className="h-12 w-12 text-slate-300" />
                </div>
                <div className="space-y-2">
                  <p className="text-slate-900 font-black text-lg">No hay eventos recientes</p>
                  <p className="text-slate-400 font-medium italic">Sincronizando con el ledger de la red ARKHA...</p>
                </div>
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
    <Card className="rounded-[40px] border-none shadow-sm p-8 bg-white hover:shadow-2xl hover:translate-y-[-4px] transition-all duration-500 group cursor-pointer border-b-4 border-b-transparent hover:border-b-primary/40">
      <div className="flex justify-between items-start mb-8">
        <div className={`h-14 w-14 rounded-2xl flex items-center justify-center transition-all duration-500 group-hover:scale-110 ${colors[color] || 'bg-slate-50 text-slate-400'}`}>
          <Icon className="h-7 w-7" />
        </div>
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 px-4 py-1.5 rounded-full border border-slate-100">Live</span>
      </div>
      <div className="space-y-1">
        <p className="text-3xl font-black text-slate-900 tracking-tighter group-hover:text-primary transition-colors">{value}</p>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.25em]">{title}</p>
        <div className="pt-4 flex items-center gap-2">
          <div className="h-1 w-1 rounded-full bg-slate-300" />
          <p className="text-xs text-slate-500 font-medium">{desc}</p>
        </div>
      </div>
    </Card>
  );
}
