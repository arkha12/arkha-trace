
'use client';

import React, { useState, memo, useMemo, useEffect } from 'react';
import { useUser, useFirebase, useDoc, useMemoFirebase, useCollection } from '@/firebase';
import { doc, collection, collectionGroup, query, where } from 'firebase/firestore';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Loader2, 
  Handshake, 
  Store, 
  ShieldCheck, 
  Wallet, 
  Settings, 
  Plus,
  FileText,
  AlertTriangle,
  Activity,
  ChevronRight,
  CheckCircle2,
  Clock,
  ArrowRight
} from "lucide-react";
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { useLanguage } from '@/components/language-context';
import { DealWizard } from '@/components/deal-wizard';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

// Mock data for live history events
const exampleEvents = [
  {
    tipo: 'DEAL_CREATED',
    mensaje: 'Nueva operación de suministro de acero detectada',
    contraparte: 'Ternium Global',
    tiempo: 'Hace 5 min',
    dealId: 'deal_demo_ternium_2026'
  },
  {
    tipo: 'COMPLIANCE_VALIDATED',
    mensaje: 'Certificado MTC validado por motor de IA',
    resultado: 'APROBADO',
    tiempo: 'Hace 12 min',
    dealId: 'deal_demo_ternium_2026'
  },
  {
    tipo: 'DOCUMENT_UPLOADED',
    mensaje: 'Bill of Lading registrado en el Ledger',
    contraparte: 'Maersk Logistics',
    tiempo: 'Hace 45 min',
    dealId: 'deal_demo_ternium_2026'
  },
  {
    tipo: 'SYSTEM_ALERT',
    mensaje: 'Detección de inactividad en nodo de negociación',
    resultado: 'ALERTA',
    tiempo: 'Hace 2 horas',
    dealId: 'deal_demo_ternium_2026'
  }
];

const StatCard = memo(function StatCard({ title, value, sublabel, icon: Icon, color, isPositive, isLoading }: any) {
  const getIntegrityColor = () => {
    if (title.includes('INTEGRIDAD')) {
      if (value === 'N/A' || value === '--') return 'text-[#94A3B8]';
      const val = parseInt(value);
      if (val < 50) return 'text-[hsl(var(--red))]';
      if (val > 80) return 'text-[hsl(var(--green))]';
      return 'text-[hsl(var(--amber))]';
    }
    return color === 'green' ? 'text-[hsl(var(--green))]' : color === 'blue' ? 'text-primary' : 'text-[hsl(var(--text-secondary))]';
  };

  return (
    <Card className="rounded-xl border border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-elevated))] hover:border-primary transition-all duration-300 group p-6">
      <div className="flex justify-between items-start mb-6">
        <div className={`h-10 w-10 rounded-lg flex items-center justify-center border border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))] group-hover:bg-primary/5 transition-all`}>
          <Icon className={`h-5 w-5 ${color === 'green' ? 'text-[hsl(var(--green))]' : color === 'blue' ? 'text-primary' : 'text-[hsl(var(--text-secondary))]'}`} />
        </div>
        {!isLoading && isPositive && value !== 'N/A' && value !== '--' && (
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[rgba(52,211,153,0.1)] border border-[rgba(52,211,153,0.2)]">
            <div className="h-1.5 w-1.5 bg-[hsl(var(--green))] rounded-full pulse-dot" />
            <span className="text-[10px] font-bold text-[hsl(var(--green))] uppercase tracking-widest">LIVE</span>
          </div>
        )}
      </div>
      <div className="space-y-1">
        {isLoading ? (
          <Skeleton className="h-10 w-24" />
        ) : (
          <p className={`font-data text-[32px] font-semibold tracking-tight leading-none ${getIntegrityColor()}`}>
            {value || "0"}
          </p>
        )}
        <p className="text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-[1.5px] mt-2">{title}</p>
        <p className="text-[13px] text-[hsl(var(--text-muted))] font-medium mt-1">{sublabel}</p>
      </div>
    </Card>
  );
});

const EventItem = memo(function EventItem({ event }: any) {
  const router = useRouter();
  const configs: any = {
    DEAL_CREATED: { color: 'bg-primary', icon: Handshake, type: 'OPERACION' },
    COMPLIANCE_VALIDATED: { color: 'bg-[hsl(var(--green))]', icon: ShieldCheck, type: 'MTR' },
    DOCUMENT_UPLOADED: { color: 'bg-[hsl(var(--text-muted))]', icon: FileText, type: 'DOCUMENTO' },
    SYSTEM_ALERT: { color: 'bg-[hsl(var(--amber))]', icon: AlertTriangle, type: 'SISTEMA' },
  };
  const config = configs[event?.tipo] || configs.DOCUMENT_UPLOADED;
  const Icon = config.icon;

  const handleAction = () => {
    if (config.type === 'OPERACION') router.push(`/operations/${event.dealId || ''}`);
    if (config.type === 'MTR') router.push('/compliance');
    if (config.type === 'DOCUMENTO') router.push(`/operations/${event.dealId || ''}`);
  };

  return (
    <div className="flex group transition-all hover:bg-[hsl(var(--bg-surface))] p-4 rounded-lg relative">
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${config.color} rounded-l-lg`} />
      <div className="flex gap-4 w-full">
        <div className={`h-9 w-9 rounded-full ${config.color} text-white flex items-center justify-center shrink-0`}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="flex-1 space-y-1">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <p className="text-sm font-bold text-[hsl(var(--foreground))] leading-tight uppercase tracking-tight">{event?.mensaje}</p>
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-widest">
                  {event?.contraparte || event?.resultado || 'SISTEMA'}
                </span>
                {event?.resultado === 'APROBADO' && (
                  <Badge className="bg-[rgba(52,211,153,0.1)] text-[hsl(var(--green))] border-none text-[8px] h-4 px-2 font-bold uppercase tracking-widest">VALIDADO</Badge>
                )}
              </div>
            </div>
            <div className="flex flex-col items-end gap-3">
              <span className="text-[11px] font-medium text-[hsl(var(--text-muted))] whitespace-nowrap uppercase">{event?.tiempo}</span>
              {config.type !== 'SISTEMA' && (
                <Button 
                  onClick={handleAction}
                  variant="outline" 
                  className="h-7 px-3 border-primary/30 text-primary hover:bg-primary hover:text-white font-bold text-[10px] uppercase tracking-wider rounded-md transition-all"
                >
                  {config.type === 'DOCUMENTO' ? 'Ver Documento' : config.type === 'OPERACION' ? 'Abrir Deal' : 'Ver Compliance'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export default function ArkhaDashboard() {
  const { user, isUserLoading } = useUser();
  const { firestore } = useFirebase();
  const { t, language } = useLanguage();
  const router = useRouter();
  
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [firestore, user?.uid]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  const dealsRef = useMemoFirebase(() => {
    if (!profile?.orgId || !user) return null;
    return collection(firestore, 'organizations', profile.orgId, 'deals');
  }, [firestore, profile?.orgId, user]);
  const { data: deals, isLoading: isDealsLoading } = useCollection(dealsRef);

  const allDocsRef = useMemoFirebase(() => {
    if (!user || !profile?.orgId) return null;
    return collectionGroup(firestore, 'documents');
  }, [firestore, user, profile?.orgId]);
  const { data: allDocs, isLoading: isDocsLoading } = useCollection(allDocsRef);

  const orgDocs = useMemo(() => {
    if (!allDocs || !profile?.orgId) return [];
    return allDocs; 
  }, [allDocs, profile?.orgId]);

  const metrics = useMemo(() => {
    if (!deals) return { commodities: '0', integrity: '0%', integritySub: '', escrow: '$0.00', active: '0' };
    
    const activeDeals = deals.filter(d => d.status !== 'SETTLED');
    const commoditiesCount = new Set(activeDeals.map(d => d.commodity?.name)).size;
    
    // Integrity calculation logic
    let integrityVal = "0%";
    let integritySub = t.dashboard.stats.latency;
    
    const totalDocsCount = orgDocs.length;
    
    if (totalDocsCount === 0) {
      integrityVal = deals.length > 0 ? "--" : "N/A";
      integritySub = "Sin documentos aún";
    } else {
      const dealsWithAllDocsReady = deals.filter(deal => {
        const dealDocs = orgDocs.filter(doc => doc.id.includes(deal.id) || (doc as any).dealId === deal.id);
        if (dealDocs.length === 0) return false;
        return dealDocs.every(doc => doc.status === 'READY' || doc.status === 'VALIDATED');
      }).length;
      integrityVal = `${Math.round((dealsWithAllDocsReady / deals.length) * 100)}%`;
    }
    
    const totalEscrow = deals
      .filter(d => d.status === 'FUNDED' || d.status === 'NEGOTIATION')
      .reduce((acc, d) => acc + (Number(d.amountUsd || d.amount || 0)), 0);

    return {
      commodities: commoditiesCount.toString(),
      integrity: integrityVal,
      integritySub: integritySub,
      escrow: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(totalEscrow),
      active: activeDeals.length.toString()
    };
  }, [deals, orgDocs, t]);

  const urgentDeals = useMemo(() => {
    if (!deals) return [];
    return deals.filter(deal => {
      const name = (deal.title || deal.commodity?.name || "").trim();
      const counterpart = deal.counterpartName || "";
      
      // Clean test data filter
      const isJunk = name.length <= 5 || 
                     (!name.includes(' ') && /^[A-Z0-9]+$/.test(name)) || 
                     name.toLowerCase() === counterpart.toLowerCase();
      
      if (isJunk) return false;

      const dealDocs = orgDocs.filter(doc => doc.id.includes(deal.id) || (doc as any).dealId === deal.id);
      
      // Calculate inactivity
      const lastUpdate = deal.updatedAt ? new Date(deal.updatedAt).getTime() : 0;
      const hoursInactive = (Date.now() - lastUpdate) / (1000 * 60 * 60);
      
      return dealDocs.some(doc => doc.status === 'REJECTED') || 
             dealDocs.length === 0 || 
             (deal.status !== 'SETTLED' && hoursInactive > 72);
    }).slice(0, 3);
  }, [deals, orgDocs]);

  const welcomeMessage = useMemo(() => {
    if (isDealsLoading) return t.dashboard.welcome;
    if (!deals || deals.length === 0) return "Bienvenido a ARKHA. Crea tu primera operación.";
    
    const rejectedDeals = deals.filter(deal => {
      const dealDocs = orgDocs.filter(doc => doc.id.includes(deal.id) || (doc as any).dealId === deal.id);
      return dealDocs.some(doc => doc.status === 'REJECTED');
    });

    if (rejectedDeals.length > 0) {
      return `Tienes ${rejectedDeals.length} operaciones que requieren atención.`;
    }

    const activeDealsCount = deals.filter(d => d.status !== 'SETTLED' && d.status !== 'CLOSED').length;
    if (activeDealsCount > 0) {
      return `Tienes ${activeDealsCount} operaciones activas en curso.`;
    }

    return "Tu red opera sin incidencias.";
  }, [deals, orgDocs, isDealsLoading, t.dashboard.welcome]);

  const pendingDocs = useMemo(() => {
    if (!orgDocs) return [];
    return orgDocs.filter(doc => doc.status === 'PENDING' || doc.status === 'REJECTED');
  }, [orgDocs]);

  useEffect(() => {
    if (!isUserLoading && !user) router.push('/auth');
    if (user && !isProfileLoading && !profile) router.push('/auth');
  }, [user, isUserLoading, profile, isProfileLoading, router]);

  if (isUserLoading || !user || (user && isProfileLoading)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[hsl(var(--bg-canvas))]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="font-data text-[11px] font-bold uppercase tracking-[3px] text-primary mt-6">ARKHA NUCLEUS</p>
      </div>
    );
  }

  if (!profile) return null;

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
                    <h1 className="text-[32px] font-extrabold text-[hsl(var(--foreground))] tracking-tighter uppercase leading-none">{t.dashboard.title}</h1>
                    <div className="flex items-center gap-2 px-4 py-1.5 bg-[rgba(52,211,153,0.08)] border border-[rgba(52,211,153,0.2)] rounded-full">
                      <div className="h-1.5 w-1.5 bg-[hsl(var(--green))] rounded-full pulse-dot" />
                      <span className="text-[10px] font-bold text-[hsl(var(--green))] uppercase tracking-widest">{t.dashboard.systemActive}</span>
                    </div>
                    <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-data text-[9px] h-6 px-3">TERMINAL_LOCAL V1.1</Badge>
                  </div>
                  <p className="text-[hsl(var(--text-secondary))] font-bold text-sm italic opacity-60 uppercase tracking-[2px]">{welcomeMessage}</p>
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
                value={metrics.commodities} 
                sublabel={t.dashboard.stats.marketNow} 
                icon={Store} 
                color="blue" 
                isPositive 
                isLoading={isDealsLoading}
              />
              <StatCard 
                title={t.dashboard.stats.integrity} 
                value={metrics.integrity} 
                sublabel={metrics.integritySub} 
                icon={ShieldCheck} 
                color="green" 
                isPositive 
                isLoading={isDealsLoading || isDocsLoading}
              />
              <StatCard 
                title={t.dashboard.stats.escrow} 
                value={metrics.escrow} 
                sublabel={t.dashboard.stats.guaranteed} 
                icon={Wallet} 
                color="blue" 
                isLoading={isDealsLoading}
              />
              <StatCard 
                title={t.dashboard.stats.activeOps} 
                value={metrics.active} 
                sublabel={t.dashboard.stats.negotiation} 
                icon={Handshake} 
                color="blue" 
                isLoading={isDealsLoading}
              />
            </div>

            {/* SECCIÓN: REQUIEREN ATENCIÓN */}
            <section className="space-y-6">
              <h3 className="text-[11px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[0.2em]">REQUIEREN ATENCIÓN</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {isDealsLoading ? (
                  [1,2,3].map(i => <Skeleton key={i} className="h-40 rounded-xl" />)
                ) : urgentDeals.length > 0 ? (
                  urgentDeals.map((deal) => {
                    const dealDocs = orgDocs.filter(doc => doc.id.includes(deal.id) || (doc as any).dealId === deal.id);
                    const hasRejected = dealDocs.some(d => d.status === 'REJECTED');
                    const hasAnalyzing = dealDocs.some(d => d.status === 'ANALYZING');
                    const allPending = dealDocs.length > 0 && dealDocs.every(d => d.status === 'PENDING');
                    
                    let badgeLabel = "PENDIENTE INICIO";
                    let badgeStyle = "bg-slate-100 text-slate-500";
                    let isAlert = false;

                    if (hasRejected) {
                      badgeLabel = "DOCS RECHAZADOS";
                      badgeStyle = "bg-[#FEF2F2] text-[#DC2626]";
                      isAlert = true;
                    } else if (hasAnalyzing) {
                      badgeLabel = "EN REVISIÓN";
                      badgeStyle = "bg-[#EFF6FF] text-[#4F8EF7]";
                    } else if (dealDocs.length === 0) {
                      badgeLabel = "SIN DOCUMENTOS";
                      badgeStyle = "bg-slate-100 text-slate-500";
                    }

                    return (
                      <Card key={deal.id} className={`rounded-xl border border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-elevated))] p-6 shadow-sm transition-all group ${isAlert ? 'border-red-500/30' : 'hover:border-primary/30'}`}>
                        <div className="space-y-4">
                          <div className="flex justify-between items-start">
                            <Badge className={`border-none text-[9px] font-bold uppercase px-2 h-5 ${badgeStyle}`}>
                              {badgeLabel}
                            </Badge>
                            {isAlert ? <AlertTriangle className="h-4 w-4 text-red-500" /> : <Clock className="h-4 w-4 text-[hsl(var(--text-muted))]" />}
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-[hsl(var(--foreground))] uppercase truncate">{deal.title || deal.commodity?.name}</h4>
                            <p className="text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-wider mt-1">{deal.counterpartName}</p>
                          </div>
                          <div className="pt-2 border-t border-[hsl(var(--border-subtle))] flex justify-between items-center">
                            <span className="text-[10px] font-bold text-[hsl(var(--text-secondary))] uppercase">Acción requerida</span>
                            <Button 
                              onClick={() => router.push(`/operations/${deal.id}`)}
                              variant="ghost" 
                              size="sm" 
                              className="h-8 px-3 text-primary font-bold text-[10px] uppercase hover:bg-primary/5"
                            >
                              Ver Deal <ArrowRight className="h-3 w-3 ml-2" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    );
                  })
                ) : (
                  <div className="col-span-full py-10 bg-[hsl(var(--bg-elevated))] rounded-xl border border-dashed border-[hsl(var(--border-strong))] flex items-center justify-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-[hsl(var(--green))]" />
                    <span className="text-[11px] font-bold text-[hsl(var(--green))] uppercase tracking-widest">Sin alertas activas · Todo en orden</span>
                  </div>
                )}
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8">
                <Card className="rounded-xl border border-[hsl(var(--border-strong))] shadow-linear overflow-hidden bg-[hsl(var(--bg-elevated))] h-full">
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

              {/* PANEL GLOBAL DE DOCUMENTOS PENDIENTES */}
              <div className="lg:col-span-4">
                <Card className="rounded-xl border border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-elevated))] h-full flex flex-col overflow-hidden">
                  <div className="p-8 border-b border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))]">
                    <h3 className="text-[11px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[0.2em]">DOCUMENTOS QUE REQUIEREN ACCIÓN</h3>
                  </div>
                  <CardContent className="p-6 overflow-auto max-h-[600px]">
                    <div className="space-y-6">
                      {isDocsLoading ? (
                        [1,2,3,4].map(i => <Skeleton key={i} className="h-12 w-full rounded-lg" />)
                      ) : pendingDocs.length > 0 ? (
                        pendingDocs.map((doc, idx) => (
                          <div key={idx} className="flex flex-col gap-3 p-4 rounded-lg bg-[hsl(var(--bg-input))] border border-[hsl(var(--border-default))] group hover:border-primary/20 transition-all">
                            <div className="flex justify-between items-start">
                              <div className="space-y-1">
                                <p className="text-[12px] font-bold text-[hsl(var(--foreground))] uppercase">{doc.name}</p>
                                <p className="text-[9px] font-bold text-[hsl(var(--text-muted))] uppercase truncate max-w-[150px]">DEAL: {doc.dealId || 'NODE_REF'}</p>
                              </div>
                              <Badge className={`border-none text-[8px] font-bold uppercase h-4 ${doc.status === 'REJECTED' ? 'bg-red-500/10 text-red-500' : 'bg-slate-500/10 text-slate-500'}`}>
                                {doc.status}
                              </Badge>
                            </div>
                            <Button 
                              onClick={() => router.push(`/operations/${doc.dealId}`)}
                              variant="ghost" 
                              className="w-full h-8 justify-between text-[10px] font-bold uppercase text-primary border border-primary/10 hover:bg-primary/5 p-0 px-3"
                            >
                              Ir al Deal <ChevronRight className="h-3 w-3" />
                            </Button>
                          </div>
                        ))
                      ) : (
                        <div className="py-20 text-center space-y-4 opacity-40">
                          <CheckCircle2 className="h-10 w-10 text-[hsl(var(--green))] mx-auto" />
                          <p className="text-[10px] font-bold uppercase tracking-widest">Todos los documentos están al día ✓</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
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
