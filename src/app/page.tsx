'use client';

import React, { useState, memo } from 'react';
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
  AlertTriangle
} from "lucide-react";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { useLanguage } from '@/components/language-context';

const StatCard = memo(function StatCard({ title, value, sublabel, icon: Icon, color, isPositive }: any) {
  return (
    <Card className="rounded-xl border border-[hsl(var(--border-subtle))] shadow-linear bg-[hsl(var(--bg-elevated))] hover:border-[hsl(var(--primary))] transition-all duration-300 group p-6">
      <div className="flex justify-between items-start mb-6">
        <div className={`h-10 w-10 rounded-lg flex items-center justify-center border border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))] group-hover:bg-[hsl(var(--primary-foreground))] transition-all`}>
          <Icon className={`h-5 w-5 ${color === 'green' ? 'text-[hsl(var(--green))]' : color === 'blue' ? 'text-[hsl(var(--primary))]' : 'text-[hsl(var(--text-secondary))]'}`} />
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
    DEAL_CREATED: { color: 'bg-[hsl(var(--primary))]', icon: Handshake },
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
            <span className="text-[11px] font-medium text-[hsl(var(--text-muted))] whitespace-nowrap ml-4">{event.tiempo}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-widest">
              {event.contraparte || event.resultado || 'SISTEMA'}
            </span>
            {event.resultado === 'APROBADO' && (
              <Badge className="bg-[rgba(52,211,153,0.1)] text-[hsl(var(--green))] border-none text-[8px] h-4 px-2 font-bold uppercase">VALIDADO</Badge>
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
  const { t } = useLanguage();
  
  const [isProcessing, setIsProcessing] = useState(false);

  const profileRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return doc(firestore, 'userProfiles', user.uid);
  }, [firestore, user?.uid]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  const listingsRef = useMemoFirebase(() => {
    if (!user) return null;
    return collectionGroup(firestore, 'listings');
  }, [firestore, user]);
  const { data: listings } = useCollection(listingsRef);

  const dealsRef = useMemoFirebase(() => {
    if (!profile?.orgId || !user) return null;
    return collection(firestore, 'organizations', profile.orgId, 'deals');
  }, [firestore, profile?.orgId, user]);
  const { data: deals } = useCollection(dealsRef);

  const exampleEvents = [
    { tipo: "DEAL_CREATED", mensaje: "Nueva operación iniciada: Steel Plate ASTM A36", contraparte: "Ternium Global", tiempo: "Hace 2 horas" },
    { tipo: "COMPLIANCE_VALIDATED", mensaje: "MTR validado por IA: Certificado PSS-2026-02-MX", resultado: "APROBADO", tiempo: "Hace 3 horas" },
    { tipo: "DOCUMENT_UPLOADED", mensaje: "Bill of Lading subido a Deal Room D1F5V0", tiempo: "Hace 5 horas" },
    { tipo: "SYSTEM_ALERT", mensaje: "Operación Limpieza: 350 importadoras suspendidas. Verifica tus proveedores activos.", tiempo: "Hace 8 horas" }
  ];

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
        <Loader2 className="h-10 w-10 animate-spin text-[hsl(var(--primary))]" />
        <p className="font-data text-[11px] font-bold uppercase tracking-[3px] text-[hsl(var(--primary))] mt-6">ARKHA NUCLEUS</p>
      </div>
    );
  }

  if (!user && !isUserLoading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[hsl(var(--bg-canvas))] p-6">
        <Card className="max-w-md w-full border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-overlay))] rounded-2xl p-10 shadow-modal relative z-10">
          <div className="text-center space-y-10">
            <div className="h-14 w-14 bg-[hsl(var(--primary))] rounded-xl flex items-center justify-center mx-auto shadow-lg">
              <Zap className="h-8 w-8 text-white" />
            </div>
            <div className="space-y-4">
              <h1 className="text-[40px] font-extrabold text-[hsl(var(--foreground))] tracking-tighter leading-none uppercase">arkha.</h1>
              <p className="text-[hsl(var(--text-secondary))] font-bold uppercase tracking-[3px] text-[11px]">{t.common.accessTerminal}</p>
            </div>
            <Button className="w-full h-11 bg-[hsl(var(--primary))] hover:bg-[hsl(var(--primary))] text-white font-bold rounded-lg uppercase tracking-wider text-sm" onClick={handleLogin}>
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
              <Input name="orgName" required className="h-11 bg-[hsl(var(--bg-input))]" placeholder={t.common.orgPlaceholder} />
            </div>
            <div className="space-y-2">
              <Label className="text-[11px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[1.5px] ml-1">{t.common.orgType}</Label>
              <Select name="orgType" defaultValue="BUYER">
                <SelectTrigger className="h-11 bg-[hsl(var(--bg-input))]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[hsl(var(--bg-overlay))] border-[hsl(var(--border-strong))]">
                  <SelectItem value="BUYER">{t.common.buyer}</SelectItem>
                  <SelectItem value="SELLER">{t.common.seller}</SelectItem>
                  <SelectItem value="LOGISTICS">{t.common.logistics}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={isProcessing} className="w-full h-11 bg-[hsl(var(--primary))] text-white font-bold uppercase tracking-wider">
              {isProcessing ? <Loader2 className="h-5 w-5 animate-spin" /> : t.common.activateNode}
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto bg-[hsl(var(--bg-base))]">
        <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-10">
          
          <header className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-4">
                  <SidebarTrigger className="h-10 w-10 text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--primary))]" />
                  <h1 className="text-[28px] font-extrabold text-[hsl(var(--foreground))] tracking-tighter uppercase leading-none">{t.dashboard.title}</h1>
                  <div className="flex items-center gap-2 px-3 py-1 bg-[rgba(52,211,153,0.08)] border border-[rgba(52,211,153,0.2)] rounded-full">
                    <div className="h-1.5 w-1.5 bg-[hsl(var(--green))] rounded-full pulse-dot" />
                    <span className="text-[9px] font-bold text-[hsl(var(--green))] uppercase tracking-widest">{t.dashboard.systemActive}</span>
                  </div>
                </div>
                <p className="text-[hsl(var(--text-secondary))] font-medium text-sm">{t.dashboard.welcome}</p>
              </div>
            </div>

            <div className="flex gap-4 pt-4 border-t border-[hsl(var(--border-subtle))]">
              <Button className="bg-[hsl(var(--primary))] hover:bg-[hsl(var(--primary))] text-white font-bold h-11 px-8 rounded-lg uppercase tracking-wider text-xs shadow-lg">
                <Plus className="h-4 w-4 mr-2" /> {t.dashboard.newOp}
              </Button>
              <Button variant="outline" className="border-[hsl(var(--border-default))] bg-transparent text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--foreground))] h-11 px-8 rounded-lg uppercase tracking-wider text-xs">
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

          <Card className="rounded-xl border border-[hsl(var(--border-subtle))] shadow-linear overflow-hidden bg-[hsl(var(--bg-elevated))]">
            <CardHeader className="p-8 border-b border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))]">
              <div className="flex justify-between items-center">
                <div className="space-y-1">
                  <h2 className="text-[18px] font-bold uppercase tracking-tight">{t.dashboard.liveHistory}</h2>
                  <p className="text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-[1.5px]">{t.dashboard.liveHistoryDesc}</p>
                </div>
                <Badge variant="outline" className="rounded-lg px-4 h-8 bg-white dark:bg-black/20 border-[hsl(var(--border-default))]">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 bg-[hsl(var(--green))] rounded-full pulse-dot" />
                    <span className="font-data text-[10px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-widest">{t.dashboard.synced}</span>
                  </div>
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-1">
              {exampleEvents.map((event, i) => (
                <React.Fragment key={i}>
                  <EventItem event={event} />
                  {i < exampleEvents.length - 1 && <div className="mx-4 h-[1px] bg-[hsl(var(--border-subtle))]" />}
                </React.Fragment>
              ))}
            </CardContent>
          </Card>
        </div>
      </SidebarInset>
    </div>
  );
}