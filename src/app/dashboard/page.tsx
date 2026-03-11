'use client';

import React, { useState, memo, useMemo, useEffect } from 'react';
import { useUser, useFirebase, useDoc, useMemoFirebase, useCollection } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { doc, collection, collectionGroup } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Loader2, 
  Zap, 
  Handshake, 
  Store, 
  ShieldCheck, 
  Wallet, 
  Settings, 
  Plus,
  FileText,
  AlertTriangle,
  Activity
} from "lucide-react";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger, SidebarProvider } from '@/components/ui/sidebar';
import { useLanguage } from '@/components/language-context';
import { DealWizard } from '@/components/deal-wizard';
import { useRouter } from 'next/navigation';

const StatCard = memo(function StatCard({ title, value, sublabel, icon: Icon, color, isPositive }: any) {
  return (
    <Card className="rounded-xl border border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-elevated))] hover:border-primary transition-all duration-300 group p-6">
      <div className="flex justify-between items-start mb-6">
        <div className={`h-10 w-10 rounded-lg flex items-center justify-center border border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))] group-hover:bg-primary/5 transition-all`}>
          <Icon className={`h-5 w-5 ${color === 'green' ? 'text-[hsl(var(--green))]' : color === 'blue' ? 'text-primary' : 'text-[hsl(var(--text-secondary))]'}`} />
        </div>
        {isPositive && (
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[rgba(52,211,153,0.1)] border border-[rgba(52,211,153,0.2)]">
            <div className="h-1.5 w-1.5 bg-[hsl(var(--green))] rounded-full pulse-dot" />
            <span className="text-[10px] font-bold text-[hsl(var(--green))] uppercase tracking-widest">LIVE</span>
          </div>
        )}
      </div>
      <div className="space-y-1">
        <p className={`font-data text-[32px] font-semibold tracking-tight leading-none ${isPositive && color === 'green' ? 'text-[hsl(var(--green))]' : 'text-[hsl(var(--foreground))]'}`}>
          {value}
        </p>
        <p className="text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-[1.5px] mt-2">{title}</p>
        <p className="text-[13px] text-[hsl(var(--text-muted))] font-medium mt-1">{sublabel}</p>
      </div>
    </Card>
  );
});

const EventItem = memo(function EventItem({ event }: any) {
  const configs: any = {
    DEAL_CREATED: { color: 'bg-primary', icon: Handshake },
    COMPLIANCE_VALIDATED: { color: 'bg-[hsl(var(--green))]', icon: ShieldCheck },
    DOCUMENT_UPLOADED: { color: 'bg-[hsl(var(--text-muted))]', icon: FileText },
    SYSTEM_ALERT: { color: 'bg-[hsl(var(--amber))]', icon: AlertTriangle },
  };
  const config = configs[event.tipo] || configs.DOCUMENT_UPLOADED;
  const Icon = config.icon;

  return (
    <div className="flex group transition-all hover:bg-[hsl(var(--bg-surface))] p-4 rounded-lg relative">
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${config.color} rounded-l-lg`} />
      <div className="flex gap-4 w-full">
        <div className={`h-9 w-9 rounded-full ${config.color} text-white flex items-center justify-center shrink-0`}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="flex-1 space-y-1">
          <div className="flex justify-between items-start">
            <p className="text-sm font-bold text-[hsl(var(--foreground))] leading-tight uppercase tracking-tight">{event.mensaje}</p>
            <span className="text-[11px] font-medium text-[hsl(var(--text-muted))] whitespace-nowrap ml-4 uppercase">{event.tiempo}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-widest">
              {event.contraparte || event.resultado || 'SISTEMA'}
            </span>
            {event.resultado === 'APROBADO' && (
              <Badge className="bg-[rgba(52,211,153,0.1)] text-[hsl(var(--green))] border-none text-[8px] h-4 px-2 font-bold uppercase tracking-widest">VALIDADO</Badge>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

export default function ArkhaDashboard() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const router = useRouter();
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  const profileRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return doc(firestore, 'userProfiles', user.uid);
  }, [firestore, user?.uid]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  const listingsRef = useMemoFirebase(() => {
    if (!user || !profile) return null;
    return collectionGroup(firestore, 'listings');
  }, [firestore, user, profile]);
  const { data: listings } = useCollection(listingsRef);

  const dealsRef = useMemoFirebase(() => {
    if (!profile?.orgId || !user) return null;
    return collection(firestore, 'organizations', profile.orgId, 'deals');
  }, [firestore, profile?.orgId, user]);
  const { data: deals } = useCollection(dealsRef);

  const exampleEvents = useMemo(() => [
    { tipo: "DEAL_CREATED", mensaje: language === 'es' ? "Nueva operación iniciada: Steel Plate ASTM A36" : "New deal initiated: Steel Plate ASTM A36", contraparte: "Ternium Global", tiempo: language === 'es' ? "Hace 2 horas" : "2h ago" },
    { tipo: "COMPLIANCE_VALIDATED", mensaje: language === 'es' ? "MTR validado por IA: Certificado PSS-2026-02-MX" : "AI Validation: Certificate PSS-2026-02-MX", resultado: "APROBADO", tiempo: language === 'es' ? "Hace 3 horas" : "3h ago" },
    { tipo: "DOCUMENT_UPLOADED", mensaje: language === 'es' ? "Bill of Lading subido a Deal Room D1F5V0" : "Bill of Lading uploaded to Room D1F5V0", tiempo: language === 'es' ? "Hace 5 horas" : "5h ago" },
    { tipo: "SYSTEM_ALERT", mensaje: language === 'es' ? "Operación Limpieza: 350 importadoras suspendidas" : "System Alert: 350 importers suspended", tiempo: language === 'es' ? "Hace 8 horas" : "8h ago" }
  ], [language]);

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
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[hsl(var(--bg-canvas))]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="font-data text-[11px] font-bold uppercase tracking-[3px] text-primary mt-6">ARKHA NUCLEUS</p>
      </div>
    );
  }

  if (!user && !isUserLoading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[hsl(var(--bg-canvas))] p-6">
        <Card className="max-w-md w-full border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-overlay))] rounded-2xl p-10 shadow-modal relative z-10">
          <div className="text-center space-y-10">
            <div className="h-14 w-14 bg-primary rounded-xl flex items-center justify-center mx-auto shadow-lg">
              <Zap className="h-8 w-8 text-white" />
            </div>
            <div className="space-y-4">
              <h1 className="text-[40px] font-extrabold text-[hsl(var(--foreground))] tracking-tighter leading-none uppercase">arkha.</h1>
              <p className="text-[hsl(var(--text-secondary))] font-bold uppercase tracking-[3px] text-[11px]">{t.common.accessTerminal}</p>
            </div>
            <Button className="w-full h-11 bg-primary hover:bg-primary/90 text-white font-bold rounded-lg uppercase tracking-wider text-sm" onClick={handleLogin}>
              {t.common.accessTerminal}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (user && !isProfileLoading && !profile) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[hsl(var(--bg-canvas))] p-6">
        <Card className="max-w-md w-full rounded-2xl border-[hsl(var(--border-strong))] shadow-modal p-10 bg-[hsl(var(--bg-overlay))]">
          <h1 className="text-[28px] font-extrabold text-[hsl(var(--foreground))] tracking-tighter uppercase mb-8">{t.common.onboarding}</h1>
          <form onSubmit={handleOnboarding} className="space-y-8">
            <div className="space-y-2">
              <Label className="text-[11px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[1.5px] ml-1">{t.common.orgName}</Label>
              <Input name="orgName" required className="h-11 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-strong))]" placeholder={t.common.orgPlaceholder} />
            </div>
            <div className="space-y-2">
              <Label className="text-[11px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[1.5px] ml-1">{t.common.orgType}</Label>
              <Select name="orgType" defaultValue="BUYER">
                <SelectTrigger className="h-11 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-strong))] text-[hsl(var(--foreground))] font-bold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[hsl(var(--bg-overlay))] border-[hsl(var(--border-strong))] text-[hsl(var(--foreground))]">
                  <SelectItem value="BUYER">{t.common.buyer}</SelectItem>
                  <SelectItem value="SELLER">{t.common.seller}</SelectItem>
                  <SelectItem value="LOGISTICS">{t.common.logistics}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={isProcessing} className="w-full h-11 bg-primary text-white font-bold uppercase tracking-wider shadow-lg active:scale-95 transition-all">
              {isProcessing ? <Loader2 className="h-5 w-5 animate-spin" /> : t.common.activateNode}
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
        <AppSidebar />
        <SidebarInset className="flex-1 overflow-auto bg-[hsl(var(--bg-base))]">
          <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-12">
            
            <header className="space-y-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
                <div className="space-y-4">
                  <div className="flex items-center gap-6">
                    <SidebarTrigger className="h-10 w-10 text-[hsl(var(--text-secondary))] hover:text-primary mt-1" />
                    <h1 className="text-[32px] font-extrabold text-[hsl(var(--foreground))] tracking-tighter uppercase leading-none">{t.dashboard.title}</h1>
                    <div className="flex items-center gap-2 px-4 py-1.5 bg-[rgba(52,211,153,0.08)] border border-[rgba(52,211,153,0.2)] rounded-full">
                      <div className="h-1.5 w-1.5 bg-[hsl(var(--green))] rounded-full pulse-dot" />
                      <span className="text-[10px] font-bold text-[hsl(var(--green))] uppercase tracking-widest">{t.dashboard.systemActive}</span>
                    </div>
                  </div>
                  <p className="text-[hsl(var(--text-secondary))] font-bold text-sm italic opacity-60 uppercase tracking-[2px]">{t.dashboard.welcome}</p>
                </div>
                
                <div className="flex items-center gap-4 px-6 py-3 bg-[hsl(var(--bg-elevated))] rounded-xl border border-[hsl(var(--border-strong))] shadow-sm">
                  <Activity className="h-4 w-4 text-primary animate-pulse" />
                  <div>
                    <p className="text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">NETWORK_HEALTH</p>
                    <p className="text-[11px] font-bold text-[hsl(var(--foreground))] uppercase">SECURE_CONNECTED</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-6 border-t border-[hsl(var(--border-subtle))]">
                <Button onClick={() => setIsWizardOpen(true)} className="bg-primary hover:bg-primary/90 text-white font-bold h-11 px-8 rounded-lg uppercase tracking-wider text-[11px] shadow-lg active:scale-95 transition-all">
                  <Plus className="h-4 w-4 mr-2" /> {t.dashboard.newOp}
                </Button>
                <Button variant="outline" className="border-[hsl(var(--border-strong))] bg-white dark:bg-transparent text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--foreground))] h-11 px-8 rounded-lg uppercase tracking-wider text-[11px] active:scale-95 transition-all">
                  <Settings className="h-4 w-4 mr-2" /> {t.dashboard.config}
                </Button>
              </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard 
                title={t.dashboard.stats.activeCommodities} 
                value={(listings?.length || 0).toString()} 
                sublabel={t.dashboard.stats.marketNow} 
                icon={Store} 
                color="blue" 
                isPositive 
              />
              <StatCard 
                title={t.dashboard.stats.integrity} 
                value="100%" 
                sublabel={t.dashboard.stats.latency} 
                icon={ShieldCheck} 
                color="green" 
                isPositive 
              />
              <StatCard 
                title={t.dashboard.stats.escrow} 
                value="$0.00" 
                sublabel={t.dashboard.stats.guaranteed} 
                icon={Wallet} 
                color="gray" 
              />
              <StatCard 
                title={t.dashboard.stats.activeOps} 
                value={(deals?.length || 0).toString()} 
                sublabel={t.dashboard.stats.negotiation} 
                icon={Handshake} 
                color="blue" 
              />
            </div>

            <Card className="rounded-xl border border-[hsl(var(--border-strong))] shadow-linear overflow-hidden bg-[hsl(var(--bg-elevated))]">
              <CardHeader className="p-10 border-b border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))]">
                <div className="flex justify-between items-center">
                  <div className="space-y-2">
                    <h2 className="text-[20px] font-bold uppercase tracking-tight text-[hsl(var(--foreground))]">{t.dashboard.liveHistory}</h2>
                    <p className="text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-[2px]">{t.dashboard.liveHistoryDesc}</p>
                  </div>
                  <Badge variant="outline" className="rounded-lg px-5 h-10 bg-white dark:bg-black/20 border-[hsl(var(--border-strong))]">
                    <div className="flex items-center gap-3">
                      <div className="h-1.5 w-1.5 bg-[hsl(var(--green))] rounded-full pulse-dot" />
                      <span className="font-data text-[11px] font-bold text-primary uppercase tracking-widest">{t.dashboard.synced}</span>
                    </div>
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-2">
                {exampleEvents.map((event, i) => (
                  <React.Fragment key={i}>
                    <EventItem event={event} />
                    {i < exampleEvents.length - 1 && <div className="mx-6 h-[1px] bg-[hsl(var(--border-subtle))] opacity-50" />}
                  </React.Fragment>
                ))}
              </CardContent>
            </Card>
          </div>
        </SidebarInset>

        <DealWizard 
          isOpen={isWizardOpen} 
          onClose={() => setIsWizardOpen(false)} 
          orgId={profile?.orgId || ''} 
        />
      </div>
    </SidebarProvider>
  );
}
