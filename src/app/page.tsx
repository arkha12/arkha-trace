'use client';

import React, { useState, memo } from 'react';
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

const StatCard = memo(function StatCard({ title, value, desc, icon: Icon, color }: any) {
  const colors: any = {
    amber: 'text-[#E8A838] border-[#E8A838]/20 bg-[#E8A838]/5',
    blue: 'text-[#2D7DD2] border-[#2D7DD2]/20 bg-[#2D7DD2]/5',
    green: 'text-[#00D97E] border-[#00D97E]/20 bg-[#00D97E]/5',
    gray: 'text-[#8A9099] border-[#1E2530] bg-[#111318]',
  };

  return (
    <Card className="rounded-xl border-border shadow-arkha bg-[#161B26] hover:border-primary/40 transition-all duration-300 group cursor-pointer p-6">
      <div className="flex justify-between items-start mb-6">
        <div className={`h-10 w-10 rounded-lg flex items-center justify-center border transition-all duration-300 group-hover:scale-110 ${colors[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <Badge variant="outline" className="font-data text-[10px] text-[#8A9099] border-border uppercase tracking-widest px-2 py-0.5">
          LIVE
        </Badge>
      </div>
      <div className="space-y-1">
        <p className="font-data text-[28px] font-bold text-[#F5F5F0] tracking-tight group-hover:text-primary transition-colors leading-none">{value}</p>
        <p className="text-[11px] font-semibold text-[#8A9099] uppercase tracking-[2px] mt-2">{title}</p>
        <p className="text-[12px] text-[#4A5260] font-medium mt-1 truncate">{desc}</p>
      </div>
    </Card>
  );
});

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

      toast({ title: t.auth.login, description: "ACCESS GRANTED" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "ERROR", description: error.message });
    } finally {
      setIsProcessing(false);
    }
  };

  if (isUserLoading || (user && isProfileLoading)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0A0A0A] text-white">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="font-data text-[11px] font-semibold uppercase tracking-[3px] text-primary mt-6">ARKHA NUCLEUS</p>
      </div>
    );
  }

  if (isAuthRequired) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A] p-6">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(232,168,56,0.06),transparent_70%)]" />
        <Card className="max-w-md w-full border-border bg-[#161B26] rounded-xl p-10 shadow-arkha relative z-10">
          <div className="text-center space-y-10">
            <div className="h-16 w-16 bg-primary rounded-lg flex items-center justify-center mx-auto shadow-lg">
              <Zap className="h-8 w-8 text-black" />
            </div>
            <div className="space-y-4">
              <h1 className="text-[48px] font-extrabold text-[#F5F5F0] tracking-tighter leading-none">arkha.</h1>
              <p className="text-[#8A9099] font-semibold uppercase tracking-[4px] text-[10px]">{t.common.accessTerminal}</p>
            </div>
            <Button 
              className="w-full h-12 bg-primary hover:bg-primary/90 text-black font-bold rounded-lg uppercase tracking-wider text-sm transition-all"
              onClick={handleLogin}
            >
              {t.common.accessTerminal}
            </Button>
            <p className="font-data text-[10px] text-[#4A5260] uppercase tracking-[2px]">GLOBAL INSTITUTIONAL TERMINAL V2.5.0</p>
          </div>
        </Card>
      </div>
    );
  }

  if (isOnboardingRequired) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A] p-6">
        <Card className="max-w-md w-full rounded-xl border-border shadow-arkha p-10 bg-[#161B26]">
          <div className="space-y-4 mb-10">
            <h1 className="text-[32px] font-extrabold text-[#F5F5F0] tracking-tighter uppercase">{t.common.onboarding}</h1>
            <p className="text-[#8A9099] text-sm font-medium">{t.common.onboardingDesc}</p>
          </div>
          
          <form onSubmit={handleOnboarding} className="space-y-8">
            <div className="space-y-2">
              <Label className="text-[11px] font-semibold uppercase text-[#8A9099] tracking-[2px] ml-1">{t.common.orgName}</Label>
              <Input name="orgName" required className="h-12 bg-[#0D1117] border-border text-[#F5F5F0] focus:ring-primary" placeholder={t.common.orgPlaceholder} />
            </div>
            <div className="space-y-2">
              <Label className="text-[11px] font-semibold uppercase text-[#8A9099] tracking-[2px] ml-1">{t.common.orgType}</Label>
              <Select name="orgType" defaultValue="BUYER">
                <SelectTrigger className="h-12 bg-[#0D1117] border-border text-[#F5F5F0]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#161B26] border-border text-[#F5F5F0]">
                  <SelectItem value="BUYER" className="font-semibold uppercase">{t.common.buyer}</SelectItem>
                  <SelectItem value="SELLER" className="font-semibold uppercase">{t.common.seller}</SelectItem>
                  <SelectItem value="LOGISTICS" className="font-semibold uppercase">{t.common.logistics}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={isProcessing} className="w-full h-12 bg-primary hover:bg-primary/90 text-black font-bold uppercase tracking-wider shadow-lg">
              {isProcessing ? <Loader2 className="h-5 w-5 animate-spin" /> : t.common.activateNode}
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
          <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-8">
            <div className="flex items-start gap-6">
              <SidebarTrigger className="h-12 w-12 text-[#8A9099] hover:text-primary mt-1" />
              <div className="space-y-4">
                <div className="flex flex-col md:flex-row md:items-center gap-6">
                  <h1 className="text-[32px] font-extrabold text-[#F5F5F0] tracking-tighter uppercase">{t.dashboard.title}</h1>
                  <div className="flex items-center gap-3 px-4 py-1.5 bg-[#E8A838]/10 border border-[#E8A838]/20 rounded-full self-start md:self-auto">
                    <div className="h-2 w-2 bg-[#00D97E] rounded-full pulse-green" />
                    <span className="text-[10px] font-bold text-primary uppercase tracking-[2px]">{t.dashboard.systemActive}</span>
                  </div>
                </div>
                <p className="text-[#8A9099] font-medium text-sm italic opacity-80">{t.dashboard.subtitle} {profile?.orgId}.</p>
              </div>
            </div>
            <div className="flex gap-4 w-full lg:w-auto">
              <Button variant="outline" className="flex-1 lg:flex-none h-12 px-8 font-bold border-border bg-[#111318] text-[#8A9099] hover:text-white uppercase text-[11px] tracking-wider">
                {t.dashboard.config}
              </Button>
              <Button className="flex-1 lg:flex-none h-12 px-8 bg-primary hover:bg-primary/90 text-black font-bold uppercase text-[11px] tracking-wider shadow-lg">
                {t.dashboard.newOp}
              </Button>
            </div>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard title={t.sidebar.marketplace} value={t.dashboard.explore} desc={t.dashboard.verified} icon={Store} color="amber" />
            <StatCard title={t.dashboard.integrity} value="100%" desc={t.dashboard.integrity} icon={ShieldCheck} color="green" />
            <StatCard title={t.dashboard.escrow} value="$0.00" desc={t.dashboard.escrow} icon={Wallet} color="gray" />
            <StatCard title={t.sidebar.deals} value="0" desc={t.dashboard.negotiation} icon={Handshake} color="blue" />
          </div>

          <Card className="rounded-xl border-border shadow-arkha overflow-hidden bg-[#161B26]">
            <CardHeader className="p-8 border-b border-border bg-[#111318]/50">
              <div className="flex justify-between items-center">
                <div className="space-y-1">
                  <h2 className="text-[20px] font-bold uppercase tracking-tight">{t.dashboard.liveHistory}</h2>
                  <p className="text-[11px] font-semibold text-[#8A9099] uppercase tracking-[2px]">{t.dashboard.liveHistoryDesc}</p>
                </div>
                <Badge className="bg-[#0A0A0A] border-border rounded-lg px-4 py-1.5 h-8">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 bg-[#00D97E] rounded-full pulse-green" />
                    <span className="font-data text-[10px] font-bold text-[#8A9099] uppercase tracking-widest">{t.dashboard.synced}</span>
                  </div>
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-24 text-center">
              <div className="max-w-xs mx-auto space-y-8 opacity-40">
                <History className="h-12 w-12 text-[#8A9099] mx-auto" />
                <div className="space-y-2">
                  <p className="text-[#F5F5F0] font-bold text-sm uppercase tracking-[2px]">{t.dashboard.noEvents}</p>
                  <p className="text-[#8A9099] font-data text-[10px] uppercase tracking-widest">{t.dashboard.syncing}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </SidebarInset>
    </div>
  );
}
