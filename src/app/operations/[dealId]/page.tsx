'use client';

import React, { useState } from 'react';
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
  Scan,
  ShieldAlert
} from 'lucide-react';
import { updateDealStatus, registerDealDocument } from '@/firebase/firestore/deal-service';
import { createAudit } from '@/firebase/firestore/audit-service';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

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
        <p className="font-data text-[10px] font-bold text-primary uppercase tracking-[0.5em]">SYNCHRONIZING TERMINAL</p>
      </div>
    );
  }

  if (isDealLoading) return <div className="flex h-screen w-full bg-[#0A0A0A]"><AppSidebar /><div className="flex-1 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></div>;
  if (!deal) return <div className="flex h-screen w-full bg-[#0A0A0A]"><AppSidebar /><div className="flex-1 flex flex-col items-center justify-center gap-6"><h2 className="text-2xl font-display font-extrabold text-[#F5F5F0] uppercase">DEAL NOT DETECTED</h2><Button onClick={() => router.push('/operations')} className="bg-primary text-black font-bold rounded-sm">RETURN TO TERMINAL</Button></div></div>;

  const stage = deal.status || deal.stage || 'CREATED';

  return (
    <div className="flex h-screen w-full bg-[#0A0A0A] overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-8">
          
          <header className="flex justify-between items-center bg-[#161B26] p-8 rounded-sm border border-border shadow-industrial">
            <div className="flex items-center gap-8">
              <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-sm h-12 w-12 hover:bg-secondary">
                <ArrowLeft className="h-6 w-6 text-primary" />
              </Button>
              <div className="flex items-center gap-6">
                <h1 className="text-3xl font-display font-extrabold tracking-tighter text-[#F5F5F0] uppercase">{deal.commodity?.name || deal.title}</h1>
                <Badge className="bg-primary/10 text-primary border border-primary/20 font-data font-bold uppercase tracking-widest text-[10px] h-7 px-4">
                  DEAL_REF::{deal.id.substring(deal.id.length - 8).toUpperCase()}
                </Badge>
                <Badge variant="outline" className="text-[#8A9099] font-bold uppercase tracking-widest text-[10px] h-7 px-4 border-border">
                  <Zap className="h-3 w-3 mr-2" /> {deal.transportMode}
                </Badge>
              </div>
            </div>
            <div className="flex gap-4">
              <Button variant="outline" onClick={handleCreateAudit} className="rounded-sm h-14 px-8 font-bold border-border bg-background text-[#8A9099] hover:text-[#F5F5F0] uppercase tracking-widest text-xs">
                <ShieldCheck className="h-4 w-4 mr-2" /> AI AUDIT
              </Button>
              <Button className="rounded-sm h-14 px-8 font-bold bg-primary hover:bg-primary/90 text-black uppercase tracking-widest text-xs">
                <MessageSquare className="h-4 w-4 mr-2" /> TERMINAL_CHAT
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

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-8">
              
              <Card className="rounded-sm border-border shadow-industrial bg-[#161B26] overflow-hidden">
                <div className="p-8 border-b border-border flex justify-between items-center bg-secondary/20">
                  <div className="flex items-center gap-4 text-[#8A9099]">
                    <FileText className="h-5 w-5 text-primary" />
                    <h3 className="text-xs font-bold uppercase tracking-[0.3em]">DOCUMENT REPOSITORY</h3>
                  </div>
                  <Button variant="ghost" className="text-primary font-bold text-[10px] uppercase tracking-widest flex gap-2 hover:bg-primary/5">
                    <Upload className="h-4 w-4" /> UPLOAD_FILE
                  </Button>
                </div>
                <CardContent className="p-0">
                  <table className="w-full text-left">
                    <thead className="bg-background border-b border-border">
                      <tr>
                        <th className="px-8 py-5 font-data text-[9px] font-bold text-[#8A9099] uppercase tracking-[0.3em]">IDENTIFIER</th>
                        <th className="px-8 py-5 font-data text-[9px] font-bold text-[#8A9099] uppercase tracking-[0.3em]">AI_STATUS</th>
                        <th className="px-8 py-5 font-data text-[9px] font-bold text-[#8A9099] uppercase tracking-[0.3em] text-right">ACTIONS</th>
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

              <Card className="rounded-sm border-border shadow-industrial bg-[#161B26] p-10">
                <div className="flex items-center gap-4 text-[#8A9099] mb-12">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  <h3 className="text-xs font-bold uppercase tracking-[0.3em]">FINANCIAL FLOW [ESCROW]</h3>
                </div>
                <div className="relative flex justify-between px-8">
                  <div className="absolute top-7 left-20 right-20 h-0.5 bg-border -z-0" />
                  <EscrowStepV1 label="ESCROW_INIT" step={1} activeStep={getStepFromStage(stage)} icon={CheckCircle} />
                  <EscrowStepV1 label="CAPITAL_DEPOSITED" step={2} activeStep={getStepFromStage(stage)} icon={Wallet} />
                  <EscrowStepV1 label="TECHNICAL_OK" step={3} activeStep={getStepFromStage(stage)} icon={FileSearch} />
                  <EscrowStepV1 label="SETTLEMENT" step={4} activeStep={getStepFromStage(stage)} icon={CheckCircle2} />
                </div>
                {stage === 'FUNDED' && (
                  <div className="mt-12 flex justify-center">
                    <Button onClick={() => handleUpdateStatus('INSPECTION')} className="rounded-sm h-14 px-10 font-bold uppercase tracking-widest text-xs bg-primary text-black shadow-glow-amber">
                      INITIATE TECHNICAL INSPECTION
                    </Button>
                  </div>
                )}
                {stage === 'INSPECTION' && (
                  <div className="mt-12 flex justify-center">
                    <Button onClick={() => handleUpdateStatus('SETTLED')} className="rounded-sm h-14 px-10 font-bold uppercase tracking-widest text-xs bg-[#00D97E] text-black">
                      AUTHORIZE FINAL SETTLEMENT
                    </Button>
                  </div>
                )}
              </Card>

            </div>

            <div className="lg:col-span-4 h-full">
              <Card className="rounded-sm border-border shadow-industrial bg-[#161B26] flex flex-col h-full min-h-[600px] overflow-hidden">
                <div className="p-8 border-b border-border bg-secondary/20 flex justify-between items-center">
                  <div className="flex items-center gap-4 text-[#8A9099]">
                    <Clock className="h-5 w-5 text-primary" />
                    <h3 className="text-xs font-bold uppercase tracking-[0.3em]">REAL-TIME LEDGER</h3>
                  </div>
                  <Badge className="bg-[#00D97E]/10 text-[#00D97E] border border-[#00D97E]/20 text-[8px] font-bold uppercase tracking-[0.3em] px-3 h-6">SYNCED</Badge>
                </div>
                <CardContent className="p-10 flex-1 overflow-auto bg-background/30">
                  <div className="space-y-10">
                    {events && events.length > 0 ? (
                      events.sort((a,b) => b.ts.localeCompare(a.ts)).map((e, i) => (
                        <HistoryEventV1 key={i} event={e} />
                      ))
                    ) : (
                      <div className="py-24 text-center space-y-6">
                        <Loader2 className="h-10 w-10 animate-spin text-secondary mx-auto" />
                        <p className="font-data text-[9px] font-bold text-[#8A9099] uppercase tracking-[0.4em] text-center">INITIALIZING LEDGER</p>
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
      <div className="bg-primary p-10 rounded-sm shadow-glow-amber flex justify-between items-center text-black border-l-8 border-l-black/20">
        <div className="flex items-center gap-6">
          <div className="h-16 w-16 bg-black/10 rounded-sm flex items-center justify-center border border-black/10">
            <AlertTriangle className="h-8 w-8 text-black" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-display font-extrabold uppercase tracking-widest">ACTION REQUIRED: CAPITAL FUNDING</h3>
            <p className="text-black/60 text-sm font-bold uppercase tracking-tight">DEPOSIT {amount} INTO ESCROW TO INITIATE LOGISTICS.</p>
          </div>
        </div>
        <Button onClick={onAction} className="bg-black text-primary hover:bg-black/90 rounded-sm h-16 px-12 font-extrabold text-sm uppercase tracking-[0.2em] shadow-xl">
          FUND {amount}
        </Button>
      </div>
    );
  }

  const stages: any = {
    FUNDED: { color: 'bg-[#2D7DD2]', text: 'CAPITAL SECURED: PENDING INSPECTION', icon: Wallet },
    INSPECTION: { color: 'bg-primary', text: 'INSPECTION ACTIVE: VALIDATING MTC DATA', icon: FileSearch, textColor: 'text-black' },
    SETTLED: { color: 'bg-[#00D97E]', text: 'DEAL SETTLED: OPERATION CONCLUDED', icon: CheckCircle2, textColor: 'text-black' },
  };

  const current = stages[stage];
  if (!current) return null;

  return (
    <div className={`${current.color} ${current.textColor || 'text-[#F5F5F0]'} p-10 rounded-sm shadow-industrial flex items-center gap-6 border-l-8 border-l-black/10`}>
      <div className="h-14 w-14 bg-black/10 rounded-sm flex items-center justify-center">
        <current.icon className="h-7 w-7" />
      </div>
      <h3 className="text-xl font-display font-extrabold uppercase tracking-widest">{current.text}</h3>
    </div>
  );
}

function KPIStat({ title, value, icon: Icon, color }: any) {
  const colors: any = {
    amber: 'text-primary border-primary/20 bg-primary/5',
    blue: 'text-[#2D7DD2] border-[#2D7DD2]/20 bg-[#2D7DD2]/5',
    green: 'text-[#00D97E] border-[#00D97E]/20 bg-[#00D97E]/5',
    gray: 'text-[#8A9099] border-border bg-secondary/10',
  };
  return (
    <Card className="rounded-sm border-border shadow-industrial p-8 bg-[#161B26] border-t-2 border-t-transparent hover:border-t-primary transition-all">
      <div className={`h-11 w-11 rounded-sm flex items-center justify-center mb-6 border ${colors[color]}`}>
        <Icon className="h-6 w-6" />
      </div>
      <p className="font-data text-2xl font-bold text-[#F5F5F0] tracking-tighter truncate mb-2">{value}</p>
      <p className="text-[9px] font-bold text-[#8A9099] uppercase tracking-[0.3em]">{title}</p>
    </Card>
  );
}

function DocRowV1({ name, status, onScan }: any) {
  const styles: any = {
    READY: 'bg-[#00D97E]/10 text-[#00D97E] border-[#00D97E]/20',
    VALIDATED: 'bg-[#2D7DD2]/10 text-[#2D7DD2] border-[#2D7DD2]/20',
    PENDING: 'bg-secondary text-[#8A9099] border-border',
    WARNING: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    CRITICAL: 'bg-destructive/10 text-destructive border-destructive/20',
  };
  return (
    <tr className="group hover:bg-secondary/20 transition-colors">
      <td className="px-8 py-6">
        <div className="flex items-center gap-4">
          <div className="h-11 w-11 bg-background border border-border rounded-sm flex items-center justify-center text-secondary group-hover:text-primary transition-colors shadow-inner">
            <FileText className="h-5 w-5" />
          </div>
          <span className="text-xs font-bold text-[#F5F5F0] uppercase tracking-widest">{name}</span>
        </div>
      </td>
      <td className="px-8 py-6">
        <Badge variant="outline" className={`text-[8px] h-6 px-3 font-bold border uppercase tracking-widest ${styles[status]}`}>{status}</Badge>
      </td>
      <td className="px-8 py-6 text-right">
        <div className="flex justify-end gap-3">
          {status === 'PENDING' && (
            <Button variant="ghost" size="icon" onClick={onScan} className="h-10 w-10 text-primary hover:bg-primary/10 rounded-sm">
              <Scan className="h-5 w-5" />
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-10 w-10 text-secondary hover:text-[#F5F5F0] rounded-sm">
            <MoreVertical className="h-5 w-5" />
          </Button>
        </div>
      </td>
    </tr>
  );
}

function EscrowStepV1({ label, step, activeStep, icon: Icon }: any) {
  const isDone = activeStep >= step;
  return (
    <div className="flex flex-col items-center gap-5 z-10 w-36">
      <div className={cn(
        "h-14 w-14 rounded-sm flex items-center justify-center transition-all duration-500 border",
        isDone 
          ? "bg-primary text-black border-primary shadow-glow-amber scale-110" 
          : "bg-background border-border text-secondary"
      )}>
        <Icon className="h-6 w-6" />
      </div>
      <span className={cn(
        "font-data text-[9px] font-bold uppercase tracking-widest text-center leading-relaxed",
        isDone ? "text-primary" : "text-secondary"
      )}>{label}</span>
    </div>
  );
}

function HistoryEventV1({ event }: any) {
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
    <div className="flex gap-6 relative group">
      <div className="h-12 w-12 rounded-sm bg-background border border-border flex items-center justify-center text-secondary shrink-0 group-hover:border-primary/30 transition-colors shadow-inner">
        {icons[event.meta?.type] || <Clock className="h-5 w-5 text-secondary" />}
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <span className="font-data text-[9px] font-bold uppercase tracking-[0.2em] text-primary">
            {event.meta?.user === 'system' ? 'SYSTEM_NODE' : 'ARKHA_ENGINE'}
          </span>
          <span className="text-[#8A9099] opacity-30">•</span>
          <span className="font-data text-[9px] text-[#8A9099] uppercase tracking-widest">{new Date(event.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
        </div>
        <p className="text-[11px] font-bold text-[#F5F5F0] uppercase tracking-widest leading-none">{event.meta?.type || 'EVENT_LOG'}</p>
        <p className="text-[11px] text-[#8A9099] font-medium leading-relaxed italic">{event.message}</p>
      </div>
    </div>
  );
}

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
