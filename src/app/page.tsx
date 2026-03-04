
'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { signOut } from 'firebase/auth';
import { doc } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, Zap, LogOut, LayoutDashboard, Handshake, Store, ShieldCheck, Settings, History, Wallet, Package } from "lucide-react";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';

export default function ArkhaDashboard() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  
  const [appState, setAppState] = useState<'loading' | 'auth' | 'onboarding' | 'ready'>('loading');
  const [isProcessing, setIsProcessing] = useState(false);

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

  if (appState === 'loading' || isUserLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#020617] gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Inicializando Red ARKHA...</p>
      </div>
    );
  }

  if (appState === 'auth') {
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

  if (appState === 'onboarding') {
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

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar Restored */}
      <aside className="w-72 bg-[#020617] text-white flex flex-col fixed h-full z-50">
        <div className="p-8 flex items-center gap-3">
          <Zap className="h-6 w-6 text-primary fill-primary" />
          <span className="text-3xl font-black italic tracking-tighter">arkha.</span>
        </div>
        
        <nav className="flex-1 px-4 py-4 space-y-1">
          <SidebarItem icon={LayoutDashboard} label="Dashboard" active />
          <SidebarItem icon={Handshake} label="Operaciones" href="/operations" />
          <SidebarItem icon={Store} label="Marketplace" href="/marketplace" />
          <SidebarItem icon={ShieldCheck} label="Cumplimiento IA" />
          <SidebarItem icon={History} label="Auditoría" />
          <SidebarItem icon={Wallet} label="Liquidación" />
          <SidebarItem icon={Settings} label="Personalización" />
        </nav>

        <div className="p-6 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-6 px-2">
            <div className="h-10 w-10 rounded-xl bg-slate-800 flex items-center justify-center font-bold text-slate-400">
              {profile?.orgId?.substring(0, 2).toUpperCase() || 'AK'}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-black truncate">{profile?.email}</p>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{profile?.role}</p>
            </div>
          </div>
          <Button variant="ghost" onClick={() => signOut(auth)} className="w-full justify-start text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-xl">
            <LogOut className="h-5 w-5 mr-3" />
            Cerrar Sesión
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-72 p-10 max-w-7xl mx-auto w-full">
        <header className="mb-10 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black tracking-tighter text-slate-900">Centro de Control</h1>
            <p className="text-slate-500 font-medium mt-1">Monitoreo de red y flujos comerciales activos.</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="rounded-2xl font-bold h-12 px-6">Configuración</Button>
            <Button className="rounded-2xl font-bold h-12 px-6 shadow-lg shadow-primary/20">Nueva Operación</Button>
          </div>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
          <StatCard title="Marketplace" value="Explorar" desc="Activos Verificados" icon={Store} />
          <StatCard title="Deals Activos" value="0" desc="En Negociación" icon={Handshake} />
          <StatCard title="Compliance" value="100%" desc="Integridad de Red" icon={ShieldCheck} />
          <StatCard title="Escrow" value="$0.00" desc="Saldo en Custodia" icon={Wallet} />
        </div>

        {/* Real-time Activity */}
        <Card className="rounded-[40px] border-none shadow-sm overflow-hidden">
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
      </main>
    </div>
  );
}

function SidebarItem({ icon: Icon, label, href, active }: any) {
  const content = (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition-all cursor-pointer group ${active ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
      <Icon className={`h-5 w-5 ${active ? 'text-white' : 'group-hover:text-primary transition-colors'}`} />
      <span className="font-bold text-sm">{label}</span>
    </div>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}

function StatCard({ title, value, desc, icon: Icon }: any) {
  return (
    <Card className="rounded-[35px] border-none shadow-sm p-6 bg-white hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group cursor-pointer">
      <div className="flex justify-between items-start mb-6">
        <div className="h-12 w-12 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center group-hover:bg-primary/10 group-hover:text-primary transition-colors">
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
