'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { doc } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Zap, Handshake, Store, ShieldCheck, History, Wallet, Package } from "lucide-react";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { useLanguage } from '@/components/language-context';

export default function ArkhaDashboard() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  const { t } = useLanguage();
  
  const [isProcessing, setIsProcessing] = useState(false);

  const profileRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return doc(firestore, 'userProfiles', user.uid);
  }, [firestore, user?.uid]);
  
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  const isAuthRequired = !user && !isUserLoading;
  const isOnboardingRequired = user && !isProfileLoading && !profile;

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

      toast({ title: t.auth.login, description: "ACCESO CONCEDIDO" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "ERROR", description: error.message });
    } finally {
      setIsProcessing(false);
    }
  };

  if (isUserLoading || (user && isProfileLoading)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0A0A0A] text-white">
        <div className="relative flex flex-col items-center gap-6">
          <div className="relative">
            <Loader2 className="h-16 w-16 animate-spin text-primary" />
            <div className="absolute inset-0 h-16 w-16 animate-pulse bg-primary/20 blur-2xl rounded-full" />
          </div>
          <div className="space-y-2 text-center">
            <p className="font-data text-[10px] font-bold uppercase tracking-[0.5em] text-primary">ARKHA NUCLEUS</p>
            <p className="font-data text-xs text-[#8A9099]">{t.common.syncing}</p>
          </div>
        </div>
      </div>
    );
  }

  if (isAuthRequired) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A] p-6 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(232,168,56,0.05),transparent_70%)]" />
        
        <Card className="max-w-md w-full border-border bg-[#161B26] rounded-sm p-12 shadow-industrial relative z-10 border-t-2 border-t-primary/50">
          <div className="text-center space-y-10">
            <div className="h-24 w-24 bg-primary rounded-sm flex items-center justify-center mx-auto shadow-glow-amber">
              <Zap className="h-12 w-12 text-black fill-black" />
            </div>
            <div className="space-y-4">
              <h1 className="text-7xl font-display font-extrabold text-[#F5F5F0] italic tracking-tighter">arkha.</h1>
              <p className="text-[#8A9099] font-bold uppercase tracking-[0.4em] text-[10px]">{t.common.accessTerminal}</p>
            </div>
            <div className="pt-6">
              <Button 
                className="w-full h-16 bg-primary hover:bg-primary/90 text-black text-lg font-bold rounded-sm transition-all shadow-glow-amber"
                onClick={handleLogin}
              >
                {t.common.accessTerminal}
              </Button>
              <p className="mt-8 font-data text-[9px] text-[#8A9099] font-bold uppercase tracking-widest">GLOBAL INDUSTRIAL NODE V2.5.0</p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (isOnboardingRequired) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A] p-6">
        <Card className="max-w-lg w-full rounded-sm border-border shadow-industrial p-12 space-y-10 bg-[#161B26] border-t-2 border-t-primary">
          <div className="space-y-4">
            <div className="h-16 w-16 bg-primary/10 text-primary rounded-sm border border-primary/20 flex items-center justify-center">
              <Package className="h-10 w-10" />
            </div>
            <h1 className="text-4xl font-display font-extrabold tracking-tighter text-[#F5F5F0] leading-none uppercase">{t.common.onboarding}</h1>
            <p className="text-[#8A9099] font-medium text-sm italic">{t.common.onboardingDesc}</p>
          </div>
          
          <form onSubmit={handleOnboarding} className="space-y-8">
            <div className="space-y-3">
              <Label className="text-[10px] font-bold uppercase text-[#8A9099] tracking-widest ml-1">{t.common.orgName}</Label>
              <Input name="orgName" required className="h-14 rounded-sm bg-background border-border text-[#F5F5F0] font-data font-bold px-6 focus:ring-primary" placeholder={t.common.orgPlaceholder} />
            </div>
            <div className="space-y-3">
              <Label className="text-[10px] font-bold uppercase text-[#8A9099] tracking-widest ml-1">{t.common.orgType}</Label>
              <Select name="orgType" defaultValue="BUYER">
                <SelectTrigger className="h-14 rounded-sm bg-background border-border text-[#F5F5F0] font-data font-bold px-6">
                  <SelectValue placeholder="PROFILE SELECTION" />
                </SelectTrigger>
                <SelectContent className="rounded-sm border-border bg-[#161B26] text-[#F5F5F0]">
                  <SelectItem value="BUYER" className="font-bold py-3 uppercase">{t.common.buyer}</SelectItem>
                  <SelectItem value="SELLER" className="font-bold py-3 uppercase">{t.common.seller}</SelectItem>
                  <SelectItem value="LOGISTICS" className="font-bold py-3 uppercase">{t.common.logistics}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={isProcessing} className="w-full h-16 rounded-sm bg-primary hover:bg-primary/90 text-black text-xl font-bold shadow-glow-amber transition-all">
              {isProcessing ? <Loader2 className="h-6 w-6 animate-spin" /> : t.common.activateNode}
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-[#0A0A0A] overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-12">
          <header className="flex justify-between items-end">
            <div className="flex items-center gap-8">
              <SidebarTrigger className="h-12 w-12 text-[#8A9099] hover:text-primary transition-colors" />
              <div>
                <div className="flex items-center gap-4">
                  <h1 className="text-5xl font-display font-extrabold tracking-tighter text-[#F5F5F0] leading-none uppercase">{t.dashboard.title}</h1>
                  <div className="flex items-center gap-2 px-4 py-2 bg-primary/5 border border-primary/20 rounded-sm">
                    <div className="h-2 w-2 bg-[#00D97E] rounded-full animate-pulse-dot" />
                    <span className="text-[10px] font-bold text-primary uppercase tracking-[0.2em]">{t.dashboard.systemActive}</span>
                  </div>
                </div>
                <p className="text-[#8A9099] font-medium mt-4 italic text-sm">{t.dashboard.subtitle} {profile?.orgId}.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <Button variant="outline" className="rounded-sm font-bold h-14 px-8 border-border bg-background text-[#8A9099] hover:text-[#F5F5F0] uppercase tracking-widest text-xs">{t.dashboard.config}</Button>
              <Button className="rounded-sm font-bold h-14 px-8 bg-primary hover:bg-primary/90 text-black shadow-glow-amber uppercase tracking-widest text-xs">{t.dashboard.newOp}</Button>
            </div>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard title={t.sidebar.marketplace} value={t.dashboard.explore} desc={t.dashboard.verified} icon={Store} color="amber" />
            <StatCard title={t.dashboard.integrity} value="100%" desc={t.dashboard.integrity} icon={ShieldCheck} color="green" />
            <StatCard title={t.dashboard.escrow} value="$0.00" desc={t.dashboard.escrow} icon={Wallet} color="gray" />
            <StatCard title={t.sidebar.deals} value="0" desc={t.dashboard.negotiation} icon={Handshake} color="blue" />
          </div>

          <Card className="rounded-sm border-border shadow-industrial overflow-hidden bg-[#161B26]">
            <CardHeader className="p-10 border-b border-border bg-secondary/30">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-xl font-display font-extrabold tracking-tight uppercase">{t.dashboard.liveHistory}</CardTitle>
                  <CardDescription className="font-medium text-[#8A9099] text-sm uppercase tracking-widest mt-2">{t.dashboard.liveHistoryDesc}</CardDescription>
                </div>
                <div className="flex items-center gap-3 px-5 py-2.5 bg-background border border-border rounded-sm">
                  <div className="h-2 w-2 bg-[#00D97E] rounded-full animate-pulse-dot" />
                  <span className="font-data text-[10px] font-bold text-[#8A9099] uppercase tracking-widest">{t.dashboard.synced}</span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-24 text-center">
              <div className="max-w-sm mx-auto space-y-8">
                <div className="h-24 w-24 bg-background rounded-sm border border-border flex items-center justify-center mx-auto shadow-inner">
                  <History className="h-12 w-12 text-secondary" />
                </div>
                <div className="space-y-4">
                  <p className="text-[#F5F5F0] font-bold text-lg uppercase tracking-widest">{t.dashboard.noEvents}</p>
                  <p className="text-[#8A9099] font-data text-xs italic">{t.dashboard.syncing}</p>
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
    amber: 'text-primary border-primary/20 bg-primary/5',
    blue: 'text-[#2D7DD2] border-[#2D7DD2]/20 bg-[#2D7DD2]/5',
    green: 'text-[#00D97E] border-[#00D97E]/20 bg-[#00D97E]/5',
    gray: 'text-[#8A9099] border-border bg-secondary/10',
  };

  return (
    <Card className="rounded-sm border-border shadow-industrial p-10 bg-[#161B26] hover:border-primary/50 transition-all duration-500 group cursor-pointer relative overflow-hidden">
      <div className="flex justify-between items-start mb-10">
        <div className={`h-14 w-14 rounded-sm flex items-center justify-center transition-all duration-500 group-hover:scale-110 border ${colors[color]}`}>
          <Icon className="h-7 w-7" />
        </div>
        <span className="font-data text-[9px] font-bold text-[#8A9099] uppercase tracking-widest bg-background px-4 py-1.5 rounded-sm border border-border">SYSTEM_LIVE</span>
      </div>
      <div className="space-y-2">
        <p className="font-data text-4xl font-bold text-[#F5F5F0] tracking-tighter group-hover:text-primary transition-colors">{value}</p>
        <p className="text-[10px] font-bold text-[#8A9099] uppercase tracking-[0.3em]">{title}</p>
        <div className="pt-6 flex items-center gap-3">
          <div className="h-1 w-1 rounded-full bg-primary" />
          <p className="font-data text-[10px] text-[#8A9099] font-medium uppercase tracking-widest">{desc}</p>
        </div>
      </div>
    </Card>
  );
}
