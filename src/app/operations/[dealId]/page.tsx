'use client';

import React, { useState, memo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, useFirebase, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  ArrowLeft, 
  MessageSquare, 
  Upload, 
  FileText, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  XCircle,
  MoreVertical,
  Loader2,
  ShieldCheck,
  Zap,
  Wallet,
  FileSearch,
  CheckCircle,
  Scan
} from 'lucide-react';
import { updateDealStatus, registerDealDocument } from '@/firebase/firestore/deal-service';
import { createAudit } from '@/firebase/firestore/audit-service';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const KPIStat = memo(function KPIStat({ title, value, icon: Icon, color }: any) {
  const colors: any = {
    amber: 'text-primary border-primary/20 bg-primary/5',
    blue: 'text-[#2D7DD2] border-[#2D7DD2]/20 bg-[#2D7DD2]/5',
    green: 'text-[#00D97E] border-[#00D97E]/20 bg-[#00D97E]/5',
    gray: 'text-[#8A9099] border-border bg-secondary/10',
  };
  return (
    <Card className="rounded-sm border-border shadow-industrial p-10 bg-[#161B26] border-t-2 border-t-transparent hover:border-t-primary transition-all group">
      <div className={`h-14 w-14 rounded-sm flex items-center justify-center mb-10 border transition-transform group-hover:scale-110 ${colors[color]}`}>
        <Icon className="h-7 w-7" />
      </div>
      <p className="font-data text-3xl font-bold text-[#F5F5F0] tracking-tighter truncate mb-3">{value}</p>
      <p className="text-[10px] font-black text-[#8A9099] uppercase tracking-[0.4em]">{title}</p>
    </Card>
  );
});

const DocRowV1 = memo(function DocRowV1({ name, status, onScan }: any) {
  const styles: any = {
    READY: 'bg-[#00D97E]/10 text-[#00D97E] border-[#00D97E]/20',
    VALIDATED: 'bg-[#2D7DD2]/10 text-[#2D7DD2] border-[#2D7DD2]/20',
    PENDING: 'bg-secondary text-[#8A9099] border-border',
    WARNING: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    CRITICAL: 'bg-destructive/10 text-destructive border-destructive/20',
  };
  return (
    <tr className="group hover:bg-secondary/20 transition-colors">
      <td className="px-10 py-8">
        <div className="flex items-center gap-6">
          <div className="h-14 w-14 bg-background border border-border rounded-sm flex items-center justify-center text-secondary group-hover:text-primary transition-colors shadow-inner">
            <FileText className="h-6 w-6" />
          </div>
          <span className="text-[11px] font-black text-[#F5F5F0] uppercase tracking-[0.2em]">{name}</span>
        </div>
      </td>
      <td className="px-10 py-8">
        <Badge variant="outline" className={`text-[8px] h-7 px-5 font-black border uppercase tracking-[0.3em] ${styles[status]}`}>{status}</Badge>
      </td>
      <td className="px-10 py-8 text-right">
        <div className="flex justify-end gap-4">
          {status === 'PENDING' && (
            <Button variant="ghost" size="icon" onClick={onScan} className="h-12 w-12 text-primary hover:bg-primary/10 rounded-sm">
              <Scan className="h-6 w-6" />
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-12 w-12 text-secondary hover:text-[#F5F5F0] rounded-sm">
            <MoreVertical className="h-6 w-6" />
          </Button>
        </div>
      </td>
    </tr>
  );
});

const EscrowStepV1 = memo(function EscrowStepV1({ label, step, activeStep, icon: Icon }: any) {
  const isDone = activeStep >= step;
  return (
    <div className="flex flex-col items-center gap-7 z-10 w-44">
      <div className={cn(
        "h-16 w-16 rounded-sm flex items-center justify-center transition-all duration-700 border",
        isDone 
          ? "bg-primary text-black border-primary shadow-glow-amber scale-110" 
          : "bg-background border-border text-secondary"
      )}>
        <Icon className="h-7 w-7" />
      </div>
      <span className={cn(
        "font-data text-[9px] font-black uppercase tracking-[0.3em] text-center leading-relaxed",
        isDone ? "text-primary" : "text-secondary"
      )}>{label}</span>
    </div>
  );
});

const HistoryEventV1 = memo(function HistoryEventV1({ event }: any) {
  const icons: any = {
    DOC_VALIDATED: <ShieldCheck className="h-4 w-4 text-[#00D97E]" />,
    DOC_UPLOADED: <Upload className="h-4 w-4 text-[#2D7DD2]" />,
    FUNDS_DEPOSITED: <Wallet className="h-4 w-4 text-primary" />,
    STATUS_CHANGED: <Zap className="h-4 w-4 text-primary" />,
    DEAL_ROOM_OPENED: <Zap className="h-4 w-4 text-primary" />,
    INSPECTION_OK: <CheckCircle className="h-4 w-4 text-[#00D97E]" />,
    PAYMENT_RELEASED: <CheckCircle2 className="h-4 w-4 text-[#00D97E]" />,
  };

  return (
    <div className="flex gap-8 relative group">
      <div className="h-14 w-14 rounded-sm bg-background border border-border flex items-center justify-center text-secondary shrink-0 group-hover:border-primary/40 transition-colors shadow-inner">
        {icons[event.meta?.type] || <Clock className="h-6 w-6 text-secondary opacity-30" />}
      </div>
      <div className="space-y-3">
        <div className="flex items-center gap-4">
          <span className="font-data text-[9px] font-black uppercase tracking-[0.3em] text-primary">
            {event.meta?.user === 'system' ? 'SYSTEM_NODE' : 'ARKHA_ENGINE'}
          </span>
          <span className="text-[#8A9099] opacity-20">•</span>
          <span className="font-data text-[9px] text-[#8A9099] uppercase tracking-widest opacity-60">{new Date(event.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
        </div>
        <p className="text-xs font-black text-[#F5F5F0] uppercase tracking-[0.2em] leading-none">{event.meta?.type || 'EVENT_LOG'}</p>
        <p className="text-xs text-[#8A9099] font-medium leading-relaxed italic opacity-80">{event.message}</p>
      </div>
    </div>
  );
});

function getStepFromStage(stage: string): number {
  switch(stage) {
    case 'CREATED': return 1;
    case 'NEGOTIATION': return 1;
    case 'FUNDED': return 2;
    case 'INSPECTION': return 3;
    case 'SETTLED': return 4;
    default: return 1;
  }
}

export default function DealRoomV1Page() {
  const { dealId } = useParams();
  const { user, isUserLoading } = useUser();
  const { firestore } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  
  const [isProcessing, setIsProcessing] = useState(false);

  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [user?.uid, firestore]);
  const { data: profile } = useDoc(profileRef);

  const dealRef = useMemoFirebase(() => {
    if (!profile?.orgId || !dealId) return null;
    return doc(firestore, 'organizations', profile.orgId, 'deals', dealId as string);
  }, [firestore, profile?.orgId, dealId]);

  const { data: deal, isLoading: isDealLoading } = useDoc(dealRef);

  const documentsRef = useMemoFirebase(() => dealRef ? collection(dealRef, 'documents') : null, [dealRef]);
  const { data: documents } = useCollection(documentsRef);

  const eventsRef = useMemoFirebase(() => dealRef ? collection(dealRef, 'events') : null, [dealRef]);
  const { data: events } = useCollection(eventsRef);

  const amountUsd = Number(deal?.amountUsd || 0);
  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amountUsd);

  const handleUpdateStatus = async (newStage: string) => {
    if (!profile?.orgId || !dealId || !user) return;
    setIsProcessing(true);
    try {
      updateDealStatus(firestore, profile.orgId, dealId as string, newStage, user.uid);
      toast({ title: "LEDGER UPDATED", description: `OPERATION MOVED TO: ${newStage}` });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCreateAudit = async () => {
    if (!profile?.orgId || !user || !deal) return;
    setIsProcessing(true);
    try {
      const auditId = await createAudit(firestore, {
        title: `AUDIT: ${deal.title || deal.commodity?.name}`,
        type: 'DEAL',
        dealId: deal.id,
        orgId: profile.orgId,
        createdByUid: user.uid
      });
      toast({ title: "AUDIT INITIATED", description: "TECHNICAL COMPLIANCE DOSSIER GENERATED." });
      router.push(`/audit/${auditId}`);
    } catch (e: any) {
      toast({ variant: 'destructive', title: "ERROR", description: e.message });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSimulateScan = (docName: string) => {
    if (!profile?.orgId || !dealId || !user) return;
    registerDealDocument(firestore, profile.orgId, dealId as string, {
      name: docName,
      type: docName === 'MTC' ? 'MTC' : 'DOCUMENT',
      userUid: user.uid
    });
    toast({ title: "AI SCANNING", description: `ANALYZING INTEGRITY OF ${docName}...` });
  };

  if (isUserLoading || (user && !profile && !isDealLoading)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0A0A0A] gap-6">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="font-data text-[10px] font-black text-primary uppercase tracking-[0.5em]">SYNCHRONIZING TERMINAL</p>
      </div>
    );
  }

  if (isDealLoading) return <div className="flex h-screen w-full bg-[#0A0A0A]"><AppSidebar /><div className="flex-1 flex items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div></div>;
  if (!deal) return <div className="flex h-screen w-full bg-[#0A0A0A]"><AppSidebar /><div className="flex-1 flex flex-col items-center justify-center gap-6"><h2 className="text-3xl font-display font-extrabold text-[#F5F5F0] uppercase tracking-tighter">DEAL NOT DETECTED</h2><Button onClick={() => router.push('/operations')} className="bg-primary text-black font-black h-14 px-10 rounded-sm uppercase tracking-widest text-xs">RETURN TO TERMINAL</Button></div></div>;

  const stage = deal.status || deal.stage || 'CREATED';

  return (
    <div className="flex h-screen w-full bg-[#0A0A0A] overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-8 md:p-14 max-w-7xl mx-auto w-full space-y-10">
          
          <header className="flex justify-between items-center bg-[#161B26] p-10 rounded-sm border border-border shadow-industrial">
            <div className="flex items-center gap-10">
              <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-sm h-14 w-14 hover:bg-secondary">
                <ArrowLeft className="h-7 w-7 text-primary" />
              </Button>
              <div className="flex items-center gap-8">
                <h1 className="text-4xl font-display font-extrabold tracking-tighter text-[#F5F5F0] uppercase leading-none">{deal.commodity?.name || deal.title}</h1>
                <Badge className="bg-primary/10 text-primary border border-primary/20 font-data font-bold uppercase tracking-[0.3em] text-[9px] h-8 px-6">
                  DEAL_REF::{deal.id.substring(deal.id.length - 8).toUpperCase()}
                </Badge>
                <Badge variant="outline" className="text-[#8A9099] font-bold uppercase tracking-[0.3em] text-[9px] h-8 px-6 border-border">
                  <Zap className="h-3.5 w-3.5 mr-3" /> {deal.transportMode}
                </Badge>
              </div>
            </div>
            <div className="flex gap-4">
              <Button variant="outline" onClick={handleCreateAudit} className="rounded-sm h-16 px-10 font-black border-border bg-background text-[#8A9099] hover:text-[#F5F5F0] uppercase tracking-widest text-[10px]">
                <ShieldCheck className="h-4 w-4 mr-3" /> AI AUDIT
              </Button>
              <Button className="rounded-sm h-16 px-10 font-black bg-primary hover:bg-primary/90 text-black uppercase tracking-widest text-[10px] shadow-glow-amber">
                <MessageSquare className="h-4 w-4 mr-3" /> TERMINAL_CHAT
              </Button>
            </div>
          </header>

          <DealActionBanner stage={stage} amount={formattedAmount} onAction={() => handleUpdateStatus('FUNDED')} />

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <KPIStat title="DEAL VALUE" value={formattedAmount} icon={Wallet} color="amber" />
            <KPIStat title="LOGISTICS" value={deal.transportMode} icon={Zap} color="blue" />
            <KPIStat title="DOCUMENTATION" value={(documents?.length || 0).toString()} icon={FileText} color="gray" />
            <KPIStat title="AI VERIFICATION" value={`${deal.verificationPct || 85}%`} icon={ShieldCheck} color="green" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-8 space-y-10">
              
              <Card className="rounded-sm border-border shadow-industrial bg-[#161B26] overflow-hidden border-t-2 border-t-primary/20">
                <div className="p-10 border-b border-border flex justify-between items-center bg-secondary/20">
                  <div className="flex items-center gap-6 text-[#8A9099]">
                    <FileText className="h-6 w-6 text-primary" />
                    <h3 className="text-[10px] font-black uppercase tracking-[0.4em]">DOCUMENT REPOSITORY</h3>
                  </div>
                  <Button variant="ghost" className="text-primary font-black text-[10px] uppercase tracking-widest flex gap-3 hover:bg-primary/5 px-6">
                    <Upload className="h-4 w-4" /> UPLOAD_FILE
                  </Button>
                </div>
                <CardContent className="p-0">
                  <table className="w-full text-left">
                    <thead className="bg-background border-b border-border">
                      <tr>
                        <th className="px-10 py-6 font-data text-[9px] font-bold text-[#8A9099] uppercase tracking-[0.4em]">IDENTIFIER</th>
                        <th className="px-10 py-6 font-data text-[9px] font-bold text-[#8A9099] uppercase tracking-[0.4em]">AI_STATUS</th>
                        <th className="px-10 py-6 font-data text-[9px] font-bold text-[#8A9099] uppercase tracking-[0.4em] text-right">ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {['CONTRACT', 'INVOICE', 'MTC', 'BILL_OF_LADING'].map((docName) => {
                        const existing = documents?.find(d => d.name === docName);
                        return (
                          <DocRowV1 
                            key={docName} 
                            name={docName} 
                            status={existing?.status || 'PENDING'} 
                            onScan={() => handleSimulateScan(docName)}
                          />
                        );
                      })}
                    </tbody>
                  </table>
                </CardContent>
              </Card>

              <Card className="rounded-sm border-border shadow-industrial bg-[#161B26] p-12">
                <div className="flex items-center gap-6 text-[#8A9099] mb-16">
                  <ShieldCheck className="h-6 w-6 text-primary" />
                  <h3 className="text-[10px] font-black uppercase tracking-[0.4em]">FINANCIAL FLOW [ESCROW]</h3>
                </div>
                <div className="relative flex justify-between px-10">
                  <div className="absolute top-8 left-24 right-24 h-[1px] bg-border -z-0" />
                  <EscrowStepV1 label="ESCROW_INIT" step={1} activeStep={getStepFromStage(stage)} icon={CheckCircle} />
                  <EscrowStepV1 label="CAPITAL_DEPOSITED" step={2} activeStep={getStepFromStage(stage)} icon={Wallet} />
                  <EscrowStepV1 label="TECHNICAL_OK" step={3} activeStep={getStepFromStage(stage)} icon={FileSearch} />
                  <EscrowStepV1 label="SETTLEMENT" step={4} activeStep={getStepFromStage(stage)} icon={CheckCircle2} />
                </div>
                {stage === 'FUNDED' && (
                  <div className="mt-16 flex justify-center">
                    <Button onClick={() => handleUpdateStatus('INSPECTION')} className="rounded-sm h-16 px-12 font-black uppercase tracking-[0.2em] text-[10px] bg-primary text-black shadow-glow-amber">
                      INITIATE TECHNICAL INSPECTION
                    </Button>
                  </div>
                )}
                {stage === 'INSPECTION' && (
                  <div className="mt-16 flex justify-center">
                    <Button onClick={() => handleUpdateStatus('SETTLED')} className="rounded-sm h-16 px-12 font-black uppercase tracking-[0.2em] text-[10px] bg-[#00D97E] text-black shadow-[0_0_20px_rgba(0,217,126,0.3)]">
                      AUTHORIZE FINAL SETTLEMENT
                    </Button>
                  </div>
                )}
              </Card>

            </div>

            <div className="lg:col-span-4 h-full">
              <Card className="rounded-sm border-border shadow-industrial bg-[#161B26] flex flex-col h-full min-h-[700px] overflow-hidden border-l-2 border-l-primary/10">
                <div className="p-10 border-b border-border bg-secondary/20 flex justify-between items-center">
                  <div className="flex items-center gap-6 text-[#8A9099]">
                    <Clock className="h-6 w-6 text-primary" />
                    <h3 className="text-[10px] font-black uppercase tracking-[0.4em]">REAL-TIME LEDGER</h3>
                  </div>
                  <Badge className="bg-[#00D97E]/10 text-[#00D97E] border border-[#00D97E]/20 text-[8px] font-black uppercase tracking-[0.3em] px-4 h-7">SYNCED</Badge>
                </div>
                <CardContent className="p-10 flex-1 overflow-auto bg-background/20">
                  <div className="space-y-12">
                    {events && events.length > 0 ? (
                      events.sort((a,b) => b.ts.localeCompare(a.ts)).map((e, i) => (
                        <HistoryEventV1 key={i} event={e} />
                      ))
                    ) : (
                      <div className="py-32 text-center space-y-8">
                        <Loader2 className="h-12 w-12 animate-spin text-secondary mx-auto opacity-20" />
                        <p className="font-data text-[9px] font-bold text-[#8A9099] uppercase tracking-[0.5em] text-center">INITIALIZING LEDGER</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </SidebarInset>
    </div>
  );
}

function DealActionBanner({ stage, amount, onAction }: any) {
  if (stage === 'CREATED' || stage === 'NEGOTIATION') {
    return (
      <div className="bg-primary p-12 rounded-sm shadow-glow-amber flex justify-between items-center text-black border-l-8 border-l-black/30">
        <div className="flex items-center gap-10">
          <div className="h-20 w-20 bg-black/10 rounded-sm flex items-center justify-center border border-black/10">
            <AlertTriangle className="h-10 w-10 text-black" />
          </div>
          <div className="space-y-2">
            <h3 className="text-3xl font-display font-black uppercase tracking-widest leading-none">ACTION REQUIRED: CAPITAL FUNDING</h3>
            <p className="text-black/70 text-[10px] font-black uppercase tracking-[0.2em]">DEPOSIT {amount} INTO ARKHA ESCROW TO ACTIVATE LOGISTICS NODES.</p>
          </div>
        </div>
        <Button onClick={onAction} className="bg-black text-primary hover:bg-black/90 rounded-sm h-18 px-16 font-black text-xs uppercase tracking-[0.3em] shadow-2xl transition-all hover:scale-105 active:scale-95 py-6">
          FUND {amount}
        </Button>
      </div>
    );
  }

  const stages: any = {
    FUNDED: { color: 'bg-[#2D7DD2]', text: 'CAPITAL SECURED: PENDING INSPECTION', icon: Wallet },
    INSPECTION: { color: 'bg-primary', text: 'INSPECTION ACTIVE: VALIDATING MTC DATA', icon: Scan, textColor: 'text-black' },
    SETTLED: { color: 'bg-[#00D97E]', text: 'DEAL SETTLED: OPERATION CONCLUDED', icon: CheckCircle2, textColor: 'text-black' },
  };

  const current = stages[stage];
  if (!current) return null;

  return (
    <div className={`${current.color} ${current.textColor || 'text-[#F5F5F0]'} p-12 rounded-sm shadow-industrial flex items-center gap-10 border-l-8 border-l-black/30 transition-all`}>
      <div className="h-16 w-16 bg-black/10 rounded-sm flex items-center justify-center">
        <current.icon className="h-9 w-9" />
      </div>
      <h3 className="text-2xl font-display font-black uppercase tracking-[0.2em]">{current.text}</h3>
    </div>
  );
}
