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
    gray: 'text-[#8A9099] border-border bg-[#111318]',
  };
  return (
    <Card className="rounded-xl border-border shadow-arkha p-6 bg-[#161B26] group transition-all hover:border-primary/30">
      <div className={`h-10 w-10 rounded-lg flex items-center justify-center mb-6 border ${colors[color]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="font-data text-[24px] font-bold text-[#F5F5F0] tracking-tight truncate leading-none mb-2">{value}</p>
      <p className="text-[11px] font-semibold text-[#8A9099] uppercase tracking-[2px]">{title}</p>
    </Card>
  );
});

const DocRowV1 = memo(function DocRowV1({ name, status, onScan }: any) {
  const styles: any = {
    READY: 'bg-[#111318] text-[#8A9099] border-border',
    VALIDATED: 'bg-[#00D97E]/12 text-[#00D97E] border-[#00D97E]/20',
    PENDING: 'bg-[#111318] text-[#8A9099] border-border',
    WARNING: 'bg-[#E8A838]/12 text-[#E8A838] border-[#E8A838]/20',
    CRITICAL: 'bg-[#E63946]/12 text-[#E63946] border-[#E63946]/20',
  };

  const translatedName = {
    'CONTRACT': 'Contrato',
    'INVOICE': 'Factura Comercial',
    'MTC': 'Cert. de Calidad (MTC)',
    'BILL_OF_LADING': 'Bill of Lading'
  }[name] || name;

  return (
    <tr className="group hover:bg-[#111318]/50 transition-colors">
      <td className="px-6 py-4">
        <div className="flex items-center gap-4">
          <div className="h-10 w-10 bg-[#0D1117] border border-border rounded-lg flex items-center justify-center text-[#4A5260] group-hover:text-primary transition-colors">
            <FileText className="h-5 w-5" />
          </div>
          <span className="text-[14px] font-semibold text-[#F5F5F0]">{translatedName}</span>
        </div>
      </td>
      <td className="px-6 py-4">
        <Badge variant="outline" className={cn("text-[10px] h-6 px-3 font-bold border uppercase tracking-widest", styles[status])}>
          {status === 'VALIDATED' && <CheckCircle className="h-3 w-3 mr-1.5" />}
          {status === 'VALIDATED' ? 'VALIDADO' : status}
        </Badge>
      </td>
      <td className="px-6 py-4 text-right">
        <div className="flex justify-end gap-2">
          {status === 'PENDING' && (
            <Button variant="ghost" size="icon" onClick={onScan} className="h-8 w-8 text-primary hover:bg-primary/10 border border-primary/20">
              <Scan className="h-4 w-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-8 w-8 text-[#4A5260] hover:text-[#F5F5F0]">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </div>
      </td>
    </tr>
  );
});

const EscrowStepV1 = memo(function EscrowStepV1({ label, step, activeStep, icon: Icon }: any) {
  const isDone = activeStep >= step;
  return (
    <div className="flex flex-col items-center gap-4 z-10 w-32">
      <div className={cn(
        "h-12 w-12 rounded-lg flex items-center justify-center transition-all duration-500 border",
        isDone 
          ? "bg-primary text-black border-primary shadow-lg scale-110" 
          : "bg-[#161B26] border-border text-[#4A5260]"
      )}>
        <Icon className="h-6 w-6" />
      </div>
      <span className={cn(
        "text-[10px] font-bold uppercase tracking-[2px] text-center leading-tight",
        isDone ? "text-primary" : "text-[#4A5260]"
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
    <div className="flex gap-6 group">
      <div className="h-10 w-10 rounded-lg bg-[#0D1117] border border-border flex items-center justify-center shrink-0 group-hover:border-primary/40 transition-colors">
        {icons[event.meta?.type] || <Clock className="h-5 w-5 text-[#4A5260]" />}
      </div>
      <div className="space-y-1.5 flex-1">
        <div className="flex items-center justify-between">
          <span className="font-data text-[10px] font-bold uppercase tracking-widest text-primary">
            {event.meta?.user === 'system' ? 'SYSTEM' : 'ARKHA_AI'}
          </span>
          <span className="font-data text-[10px] text-[#4A5260]">{new Date(event.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
        <p className="text-[12px] font-bold text-[#F5F5F0] uppercase tracking-wide leading-none">{event.meta?.type?.replace(/_/g, ' ') || 'LOG EVENT'}</p>
        <p className="text-[12px] text-[#8A9099] font-medium leading-relaxed italic opacity-80">{event.message}</p>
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
      toast({ title: "LEDGER ACTUALIZADO", description: `OPERACIÓN MOVIDA A: ${newStage}` });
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
      toast({ title: "AUDITORÍA INICIADA", description: "EXPEDIENTE TÉCNICO GENERADO." });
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
    toast({ title: "ESCANEANDO IA", description: `ANALIZANDO INTEGRIDAD DE ${docName}...` });
  };

  if (isUserLoading || (user && !profile && !isDealLoading)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0A0A0A]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="font-data text-[11px] font-bold text-primary uppercase tracking-[3px] mt-6">SYNCING TERMINAL</p>
      </div>
    );
  }

  if (isDealLoading) return <div className="flex h-screen w-full bg-[#0A0A0A]"><AppSidebar /><div className="flex-1 flex items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div></div>;
  if (!deal) return <div className="flex h-screen w-full bg-[#0A0A0A]"><AppSidebar /><div className="flex-1 flex flex-col items-center justify-center gap-6"><h1 className="text-3xl font-extrabold text-[#F5F5F0] uppercase">DEAL NOT FOUND</h1><Button onClick={() => router.push('/operations')} className="bg-primary text-black font-bold h-12 px-10 rounded-lg uppercase tracking-wider text-xs">BACK TO LIST</Button></div></div>;

  const stage = deal.status || deal.stage || 'CREATED';

  return (
    <div className="flex h-screen w-full bg-[#0A0A0A] overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-10">
          
          <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-[#161B26] p-8 rounded-xl border border-border shadow-arkha">
            <div className="flex items-center gap-8">
              <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-lg h-10 w-10 hover:bg-[#111318]">
                <ArrowLeft className="h-6 w-6 text-primary" />
              </Button>
              <div className="space-y-2">
                <div className="flex items-center gap-4">
                  <h1 className="text-2xl font-extrabold tracking-tighter text-[#F5F5F0] uppercase leading-none">{deal.commodity?.name || deal.title}</h1>
                  <Badge className="bg-primary/12 text-primary border border-primary/20 font-data font-bold uppercase tracking-widest text-[10px] px-3 h-6">
                    ID:{deal.id.substring(deal.id.length - 6).toUpperCase()}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 text-[#8A9099]">
                  <span className="text-[11px] font-semibold uppercase tracking-[2px]"><Zap className="h-3 w-3 inline mr-1" /> {deal.transportMode}</span>
                  <span className="text-[#1E2530]">•</span>
                  <span className="text-[11px] font-semibold uppercase tracking-[2px]">COUNTERPART: {deal.counterpartName}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6 lg:mt-0">
              <Button variant="outline" onClick={handleCreateAudit} className="h-11 px-6 font-bold border-border bg-[#0D1117] text-[#8A9099] hover:text-white uppercase text-[11px] tracking-wider">
                <ShieldCheck className="h-4 w-4 mr-2" /> AUDITORÍA IA
              </Button>
              <Button className="h-11 px-6 bg-primary hover:bg-primary/90 text-black font-bold uppercase text-[11px] tracking-wider shadow-lg">
                <MessageSquare className="h-4 w-4 mr-2" /> CHAT ROOM
              </Button>
            </div>
          </header>

          <DealActionBanner stage={stage} amount={formattedAmount} onAction={() => handleUpdateStatus('FUNDED')} />

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <KPIStat title="VALOR OPERACIÓN" value={formattedAmount} icon={Wallet} color="amber" />
            <KPIStat title="LOGÍSTICA" value={deal.transportMode} icon={Zap} color="blue" />
            <KPIStat title="DOCUMENTOS" value={(documents?.length || 0).toString()} icon={FileText} color="gray" />
            <KPIStat title="VERIFICACIÓN IA" value={`${deal.verificationPct || 85}%`} icon={ShieldCheck} color="green" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-20">
            <div className="lg:col-span-8 space-y-8">
              
              <Card className="rounded-xl border-border shadow-arkha bg-[#161B26] overflow-hidden">
                <div className="p-6 border-b border-border flex justify-between items-center bg-[#111318]/50">
                  <div className="flex items-center gap-4">
                    <FileText className="h-5 w-5 text-primary" />
                    <h2 className="text-[16px] font-bold uppercase tracking-tight">BIBLIOTECA DE DOCUMENTOS</h2>
                  </div>
                  <Button variant="outline" className="h-9 px-4 font-bold border-border bg-transparent text-primary hover:bg-primary/5 uppercase text-[10px] tracking-widest">
                    <Upload className="h-3 w-3 mr-2" /> SUBIR_DOC
                  </Button>
                </div>
                <CardContent className="p-0">
                  <table className="w-full text-left">
                    <thead className="bg-[#111318] border-b border-border">
                      <tr>
                        <th className="px-6 py-3 text-[11px] font-semibold text-[#8A9099] uppercase tracking-[1.5px]">DOCUMENTO</th>
                        <th className="px-6 py-3 text-[11px] font-semibold text-[#8A9099] uppercase tracking-[1.5px]">ESTADO IA</th>
                        <th className="px-6 py-3 text-[11px] font-semibold text-[#8A9099] uppercase tracking-[1.5px] text-right">ACCIONES</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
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

              <Card className="rounded-xl border-border shadow-arkha bg-[#161B26] p-8">
                <div className="flex items-center gap-4 mb-10">
                  <Wallet className="h-5 w-5 text-primary" />
                  <h2 className="text-[16px] font-bold uppercase tracking-tight">FLUJO FINANCIERO [ESCROW]</h2>
                </div>
                <div className="relative flex justify-between px-6 mb-4">
                  <div className="absolute top-6 left-12 right-12 h-[2px] bg-[#1E2530] -z-0" />
                  <EscrowStepV1 label="ESCROW_INIT" step={1} activeStep={getStepFromStage(stage)} icon={CheckCircle} />
                  <EscrowStepV1 label="FONDOS_DEPOSITADOS" step={2} activeStep={getStepFromStage(stage)} icon={Wallet} />
                  <EscrowStepV1 label="DOCS_VALIDADOS" step={3} activeStep={getStepFromStage(stage)} icon={FileSearch} />
                  <EscrowStepV1 label="PAGO_LIBERADO" step={4} activeStep={getStepFromStage(stage)} icon={CheckCircle2} />
                </div>
                {stage === 'FUNDED' && (
                  <div className="mt-12 flex justify-center">
                    <Button onClick={() => handleUpdateStatus('INSPECTION')} className="h-12 px-10 font-bold uppercase tracking-widest text-[11px] bg-primary text-black shadow-lg">
                      INICIAR INSPECCIÓN TÉCNICA
                    </Button>
                  </div>
                )}
                {stage === 'INSPECTION' && (
                  <div className="mt-12 flex justify-center">
                    <Button onClick={() => handleUpdateStatus('SETTLED')} className="h-12 px-10 font-bold uppercase tracking-widest text-[11px] bg-[#00D97E] text-black shadow-lg">
                      AUTORIZAR LIQUIDACIÓN FINAL
                    </Button>
                  </div>
                )}
              </Card>

            </div>

            <div className="lg:col-span-4 h-full">
              <Card className="rounded-xl border-border shadow-arkha bg-[#161B26] flex flex-col h-full overflow-hidden min-h-[500px]">
                <div className="p-6 border-b border-border bg-[#111318]/50 flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <Clock className="h-5 w-5 text-primary" />
                    <h2 className="text-[16px] font-bold uppercase tracking-tight">HISTORIAL [LEDGER]</h2>
                  </div>
                  <Badge variant="outline" className="bg-[#00D97E]/10 text-[#00D97E] border-[#00D97E]/20 text-[10px] font-bold uppercase tracking-widest px-3 h-6">SYNCED</Badge>
                </div>
                <CardContent className="p-8 flex-1 overflow-auto bg-[#0A0A0A]/20">
                  <div className="space-y-10">
                    {events && events.length > 0 ? (
                      events.sort((a,b) => b.ts.localeCompare(a.ts)).map((e, i) => (
                        <HistoryEventV1 key={i} event={e} />
                      ))
                    ) : (
                      <div className="py-24 text-center space-y-4 opacity-20">
                        <Loader2 className="h-10 w-10 animate-spin mx-auto text-[#8A9099]" />
                        <p className="font-data text-[10px] font-bold text-[#8A9099] uppercase tracking-[3px]">INITIALIZING LEDGER</p>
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
      <div className="bg-primary p-10 rounded-xl shadow-lg flex flex-col md:flex-row justify-between items-center text-black border-l-[6px] border-black/20 gap-8">
        <div className="flex items-center gap-8">
          <div className="h-14 w-14 bg-black/10 rounded-lg flex items-center justify-center border border-black/10">
            <AlertTriangle className="h-8 w-8 text-black" />
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl font-extrabold uppercase tracking-tighter leading-none">ACCIÓN REQUERIDA: FONDEAR OPERACIÓN</h2>
            <p className="text-black/70 text-[12px] font-bold uppercase tracking-wider">DEPOSITA {amount} EN EL ESCROW DE ARKHA PARA ACTIVAR LOS NODOS DE LOGÍSTICA.</p>
          </div>
        </div>
        <Button onClick={onAction} className="bg-black text-primary hover:bg-black/90 font-bold h-14 px-12 rounded-lg uppercase tracking-widest text-[12px] shadow-2xl transition-all hover:scale-105 active:scale-95">
          FONDEAR {amount}
        </Button>
      </div>
    );
  }

  const stages: any = {
    FUNDED: { color: 'bg-[#161B26] border border-[#2D7DD2]/30', text: 'OPERACIÓN FONDEADA • ESPERANDO INSPECCIÓN', icon: Wallet, textColor: 'text-[#2D7DD2]' },
    INSPECTION: { color: 'bg-primary', text: 'INSPECCIÓN EN CURSO • VALIDANDO DATOS MTC', icon: Scan, textColor: 'text-black' },
    SETTLED: { color: 'bg-[#00D97E]', text: 'OPERACIÓN LIQUIDADA • FLUJO CONCLUIDO', icon: CheckCircle2, textColor: 'text-black' },
  };

  const current = stages[stage];
  if (!current) return null;

  return (
    <div className={cn("p-10 rounded-xl shadow-arkha flex items-center gap-8 border-l-[6px] border-black/20 transition-all", current.color, current.textColor)}>
      <div className="h-12 w-12 bg-black/10 rounded-lg flex items-center justify-center">
        <current.icon className="h-7 w-7" />
      </div>
      <h2 className="text-[20px] font-extrabold uppercase tracking-tighter leading-none">{current.text}</h2>
    </div>
  );
}
