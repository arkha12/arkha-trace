'use client';

import React, { useState, memo, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, useFirebase, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetTrigger } from '@/components/ui/sheet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  ArrowLeft, 
  MessageSquare, 
  Upload, 
  FileText, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  MoreVertical,
  Loader2,
  ShieldCheck,
  Zap,
  Wallet,
  FileSearch,
  CheckCircle,
  Scan,
  ExternalLink
} from 'lucide-react';
import { updateDealStatus, uploadDealDocument } from '@/firebase/firestore/deal-service';
import { createAudit } from '@/firebase/firestore/audit-service';
import { ChatRoom } from '@/components/chat-room';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const KPIStat = memo(function KPIStat({ title, value, icon: Icon, color }: any) {
  const colors: any = {
    blue: 'text-primary border-[rgba(79,142,247,0.2)] bg-[rgba(79,142,247,0.06)]',
    green: 'text-[hsl(var(--green))] border-[rgba(52,211,153,0.2)] bg-[rgba(52,211,153,0.06)]',
    gray: 'text-[hsl(var(--text-secondary))] border-[hsl(var(--border-default))] bg-[hsl(var(--bg-surface))]',
  };
  return (
    <Card className="rounded-xl border-[hsl(var(--border-default))] shadow-linear p-6 bg-[hsl(var(--bg-elevated))] group transition-all hover:border-primary/30">
      <div className={`h-10 w-10 rounded-lg flex items-center justify-center mb-6 border ${colors[color]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="font-data text-[24px] font-semibold text-[hsl(var(--foreground))] tracking-tight truncate leading-none mb-2">{value}</p>
      <p className="text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-[1.5px]">{title}</p>
    </Card>
  );
});

const DocRowV1 = memo(function DocRowV1({ name, status, onUpload }: any) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const styles: any = {
    READY: 'bg-[hsl(var(--bg-surface))] text-[hsl(var(--text-secondary))] border-[hsl(var(--border-default))]',
    VALIDATED: 'bg-[rgba(52,211,153,0.1)] text-[hsl(var(--green))] border-[rgba(52,211,153,0.2)]',
    PENDING: 'bg-[hsl(var(--bg-surface))] text-[hsl(var(--text-secondary))] border-[hsl(var(--border-default))]',
    UPLOADING: 'bg-primary/10 text-primary border-primary/20 animate-pulse',
    VALIDATING: 'bg-amber-500/10 text-amber-500 border-amber-500/20 animate-pulse',
    WARNING: 'bg-[rgba(245,158,11,0.1)] text-[hsl(var(--amber))] border-[rgba(245,158,11,0.2)]',
    CRITICAL: 'bg-[rgba(248,113,113,0.1)] text-[hsl(var(--red))] border-[rgba(248,113,113,0.2)]',
  };

  const translatedName = {
    'CONTRACT': 'Contrato',
    'INVOICE': 'Factura Comercial',
    'MTC': 'Cert. de Calidad (MTC)',
    'BILL_OF_LADING': 'Bill of Lading'
  }[name] || name;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUpload(file);
  };

  return (
    <tr className="group hover:bg-white/[0.02] transition-colors">
      <td className="px-6 py-4">
        <div className="flex items-center gap-4">
          <div className="h-10 w-10 bg-[hsl(var(--bg-input))] border border-[hsl(var(--border-default))] rounded-lg flex items-center justify-center text-[hsl(var(--text-muted))] group-hover:text-primary transition-colors">
            <FileText className="h-5 w-5" />
          </div>
          <span className="text-[14px] font-semibold text-[hsl(var(--foreground))]">{translatedName}</span>
        </div>
      </td>
      <td className="px-6 py-4">
        <Badge variant="outline" className={cn("text-[10px] h-6 px-3 font-bold border uppercase tracking-wider", styles[status])}>
          {status === 'VALIDATED' && <CheckCircle className="h-3 w-3 mr-1.5" />}
          {(status === 'UPLOADING' || status === 'VALIDATING') && <Loader2 className="h-3 w-3 mr-1.5 animate-spin" />}
          {status === 'VALIDATED' ? 'VALIDADO' : status}
        </Badge>
      </td>
      <td className="px-6 py-4 text-right">
        <div className="flex justify-end gap-2">
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            onChange={handleFileChange}
            accept=".pdf,image/*"
          />
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => fileInputRef.current?.click()} 
            disabled={status === 'UPLOADING' || status === 'VALIDATING'}
            className="h-8 w-8 text-primary hover:bg-primary/10 border border-primary/20"
          >
            <Upload className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-[hsl(var(--text-muted))] hover:text-[hsl(var(--foreground))]">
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
        "h-12 w-12 rounded-lg flex items-center justify-center transition-all duration-300 border",
        isDone 
          ? "bg-primary text-white border-primary shadow-[0_4px_12px_rgba(79,142,247,0.4)] scale-110" 
          : "bg-[hsl(var(--bg-elevated))] border-[hsl(var(--border-default))] text-[hsl(var(--text-muted))]"
      )}>
        <Icon className="h-6 w-6" />
      </div>
      <span className={cn(
        "text-[10px] font-bold uppercase tracking-[1.5px] text-center leading-tight",
        isDone ? "text-primary" : "text-[hsl(var(--text-muted))]"
      )}>{label}</span>
    </div>
  );
});

const HistoryEventV1 = memo(function HistoryEventV1({ event }: any) {
  const icons: any = {
    DOC_VALIDATED: <ShieldCheck className="h-4 w-4 text-[hsl(var(--green))]" />,
    DOC_UPLOADED: <Upload className="h-4 w-4 text-primary" />,
    FUNDS_DEPOSITED: <Wallet className="h-4 w-4 text-[hsl(var(--amber))]" />,
    STATUS_CHANGED: <Zap className="h-4 w-4 text-primary" />,
    DEAL_ROOM_OPENED: <Zap className="h-4 w-4 text-primary" />,
    INSPECTION_OK: <CheckCircle className="h-4 w-4 text-[hsl(var(--green))]" />,
    PAYMENT_RELEASED: <CheckCircle2 className="h-4 w-4 text-[hsl(var(--green))]" />,
  };

  return (
    <div className="flex gap-6 group">
      <div className="h-10 w-10 rounded-lg bg-[hsl(var(--bg-input))] border border-[hsl(var(--border-default))] flex items-center justify-center shrink-0 group-hover:border-primary/40 transition-colors">
        {icons[event.meta?.type] || <Clock className="h-5 w-5 text-[hsl(var(--text-muted))]" />}
      </div>
      <div className="space-y-1.5 flex-1">
        <div className="flex items-center justify-between">
          <span className="font-data text-[10px] font-bold uppercase tracking-widest text-primary">
            {event.meta?.user === 'system' ? 'SYSTEM' : (event.meta?.user === 'arkha.ai' ? 'ARKHA_AI' : 'OPERATOR')}
          </span>
          <span className="font-data text-[10px] text-[hsl(var(--text-muted))]">{new Date(event.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
        <p className="text-[12px] font-bold text-[hsl(var(--foreground))] uppercase tracking-wide leading-none">{event.meta?.type?.replace(/_/g, ' ') || 'LOG EVENT'}</p>
        <p className="text-[12px] text-[hsl(var(--text-secondary))] font-medium leading-relaxed italic opacity-80">{event.message}</p>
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
  const { firestore, storage } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const headerFileInputRef = useRef<HTMLInputElement>(null);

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

  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(deal?.amountUsd || 0));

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

  const handleUpload = async (file: File, type: string) => {
    if (!profile?.orgId || !dealId || !user) return;
    try {
      toast({ title: "CARGANDO DOCUMENTO", description: `SUBIENDO ${type}...` });
      await uploadDealDocument(firestore, storage, profile.orgId, dealId as string, file, type, user.uid);
      toast({ title: "CARGA EXITOSA", description: "DOCUMENTO REGISTRADO EN EL LEDGER." });
    } catch (e: any) {
      toast({ variant: 'destructive', title: "ERROR DE CARGA", description: e.message });
    }
  };

  if (isUserLoading || (user && !profile && !isDealLoading)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[hsl(var(--bg-canvas))]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="font-data text-[11px] font-bold text-primary uppercase tracking-[3px] mt-6">SYNCING TERMINAL</p>
      </div>
    );
  }

  if (isDealLoading) return <div className="flex h-screen w-full bg-[hsl(var(--bg-base))]"><AppSidebar /><div className="flex-1 flex items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div></div>;
  if (!deal) return <div className="flex h-screen w-full bg-[hsl(var(--bg-base))]"><AppSidebar /><div className="flex-1 flex flex-col items-center justify-center gap-6"><h1 className="text-3xl font-extrabold text-[hsl(var(--foreground))] uppercase">DEAL NOT FOUND</h1><Button onClick={() => router.push('/operations')} className="bg-primary text-white font-bold h-11 px-10 rounded-lg uppercase tracking-wider text-xs">BACK TO LIST</Button></div></div>;

  const stage = deal.status || deal.stage || 'CREATED';

  return (
    <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-10">
          
          <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-[hsl(var(--bg-elevated))] p-8 rounded-xl border border-[hsl(var(--border-default))] shadow-linear">
            <div className="flex items-center gap-8">
              <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-lg h-10 w-10 hover:bg-white/[0.03]">
                <ArrowLeft className="h-6 w-6 text-primary" />
              </Button>
              <div className="space-y-2">
                <div className="flex items-center gap-4">
                  <h1 className="text-2xl font-extrabold tracking-tighter text-[hsl(var(--foreground))] uppercase leading-none">{deal.commodity?.name || deal.title}</h1>
                  <Badge className="bg-[rgba(79,142,247,0.12)] text-primary border border-primary/20 font-data font-bold uppercase tracking-widest text-[10px] px-3 h-6">
                    ID:{deal.id.substring(deal.id.length - 6).toUpperCase()}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 text-[hsl(var(--text-secondary))]">
                  <span className="text-[11px] font-bold uppercase tracking-[1.5px]"><Zap className="h-3 w-3 inline mr-1" /> {deal.transportMode}</span>
                  <span className="text-[hsl(var(--border-strong))]">•</span>
                  <span className="text-[11px] font-bold uppercase tracking-[1.5px]">COUNTERPART: {deal.counterpartName}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6 lg:mt-0">
              <Button variant="outline" onClick={handleCreateAudit} className="h-10 px-6 font-bold border-[hsl(var(--border-default))] bg-[hsl(var(--bg-surface))] text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--foreground))] uppercase text-[11px] tracking-wider">
                <ShieldCheck className="h-4 w-4 mr-2" /> AUDITORÍA IA
              </Button>
              
              <Sheet open={isChatOpen} onOpenChange={setIsChatOpen}>
                <SheetTrigger asChild>
                  <Button className="h-10 px-6 bg-primary hover:bg-[hsl(var(--primary))] text-white font-bold uppercase text-[11px] tracking-wider shadow-lg">
                    <MessageSquare className="h-4 w-4 mr-2" /> CHAT ROOM
                  </Button>
                </SheetTrigger>
                {deal && profile && (
                  <ChatRoom 
                    dealId={deal.id} 
                    orgId={profile.orgId} 
                    dealTitle={deal.title || deal.commodity?.name} 
                    counterpartName={deal.counterpartName}
                    buyerOrgId={deal.buyerOrgId}
                  />
                )}
              </Sheet>
            </div>
          </header>

          <DealActionBanner stage={stage} amount={formattedAmount} onAction={() => handleUpdateStatus('FUNDED')} />

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <KPIStat title="VALOR OPERACIÓN" value={formattedAmount} icon={Wallet} color="blue" />
            <KPIStat title="LOGÍSTICA" value={deal.transportMode} icon={Zap} color="blue" />
            <KPIStat title="DOCUMENTOS" value={(documents?.length || 0).toString()} icon={FileText} color="gray" />
            <KPIStat title="VERIFICACIÓN IA" value={`${deal.verificationPct || 85}%`} icon={ShieldCheck} color="green" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-20">
            <div className="lg:col-span-8 space-y-8">
              
              <Card className="rounded-xl border-[hsl(var(--border-default))] shadow-linear bg-[hsl(var(--bg-elevated))] overflow-hidden">
                <div className="p-6 border-b border-[hsl(var(--border-subtle))] flex justify-between items-center bg-[hsl(var(--bg-surface))]">
                  <div className="flex items-center gap-4">
                    <FileText className="h-5 w-5 text-primary" />
                    <h2 className="text-[15px] font-bold uppercase tracking-tight">BIBLIOTECA DE DOCUMENTOS</h2>
                  </div>
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="h-9 px-4 font-bold border-[hsl(var(--border-default))] bg-transparent text-primary hover:bg-primary/5 uppercase text-[10px] tracking-widest">
                        <Upload className="h-3 w-3 mr-2" /> SUBIR_DOC
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="bg-[hsl(var(--bg-elevated))] border-[hsl(var(--border-default))]">
                      {['CONTRACT', 'INVOICE', 'MTC', 'BILL_OF_LADING'].map((type) => (
                        <DropdownMenuItem 
                          key={type} 
                          onClick={() => {
                            const input = document.createElement('input');
                            input.type = 'file';
                            input.accept = '.pdf,image/*';
                            input.onchange = (e: any) => {
                              const file = e.target.files[0];
                              if (file) handleUpload(file, type);
                            };
                            input.click();
                          }}
                          className="font-bold text-[10px] uppercase tracking-widest cursor-pointer hover:bg-primary/10"
                        >
                          {type}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <CardContent className="p-0">
                  <table className="w-full text-left">
                    <thead className="bg-[hsl(var(--bg-surface))] border-b border-[hsl(var(--border-subtle))]">
                      <tr>
                        <th className="px-6 py-3 text-[11px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[1.5px]">DOCUMENTO</th>
                        <th className="px-6 py-3 text-[11px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[1.5px]">ESTADO IA</th>
                        <th className="px-6 py-3 text-[11px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[1.5px] text-right">ACCIONES</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[hsl(var(--border-subtle))]">
                      {['CONTRACT', 'INVOICE', 'MTC', 'BILL_OF_LADING'].map((docName) => {
                        const existing = documents?.find(d => d.name === docName);
                        return (
                          <DocRowV1 
                            key={docName} 
                            name={docName} 
                            status={existing?.status || 'PENDING'} 
                            onUpload={(file: File) => handleUpload(file, docName)}
                          />
                        );
                      })}
                    </tbody>
                  </table>
                </CardContent>
              </Card>

              <Card className="rounded-xl border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-elevated))] p-8">
                <div className="flex items-center gap-4 mb-10">
                  <Wallet className="h-5 w-5 text-primary" />
                  <h2 className="text-[15px] font-bold uppercase tracking-tight">FLUJO FINANCIERO [ESCROW]</h2>
                </div>
                <div className="relative flex justify-between px-6 mb-4">
                  <div className="absolute top-6 left-12 right-12 h-[2px] bg-[hsl(var(--border-subtle))] -z-0" />
                  <EscrowStepV1 label="ESCROW_INIT" step={1} activeStep={getStepFromStage(stage)} icon={CheckCircle} />
                  <EscrowStepV1 label="FONDOS_DEPOSITADOS" step={2} activeStep={getStepFromStage(stage)} icon={Wallet} />
                  <EscrowStepV1 label="DOCS_VALIDADOS" step={3} activeStep={getStepFromStage(stage)} icon={FileSearch} />
                  <EscrowStepV1 label="PAGO_LIBERADO" step={4} activeStep={getStepFromStage(stage)} icon={CheckCircle2} />
                </div>
                {stage === 'FUNDED' && (
                  <div className="mt-12 flex justify-center">
                    <Button onClick={() => handleUpdateStatus('INSPECTION')} className="h-11 px-10 font-bold uppercase tracking-widest text-[11px] bg-primary text-white shadow-[0_4px_12px_rgba(79,142,247,0.4)] transition-all active:scale-95">
                      INICIAR INSPECCIÓN TÉCNICA
                    </Button>
                  </div>
                )}
                {stage === 'INSPECTION' && (
                  <div className="mt-12 flex justify-center">
                    <Button onClick={() => handleUpdateStatus('SETTLED')} className="h-11 px-10 font-bold uppercase tracking-widest text-[11px] bg-[hsl(var(--green))] text-white shadow-lg transition-all active:scale-95">
                      AUTORIZAR LIQUIDACIÓN FINAL
                    </Button>
                  </div>
                )}
              </Card>

            </div>

            <div className="lg:col-span-4 h-full">
              <Card className="rounded-xl border-[hsl(var(--border-default))] shadow-linear bg-[hsl(var(--bg-elevated))] flex flex-col h-full overflow-hidden min-h-[500px]">
                <div className="p-6 border-b border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))] flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <Clock className="h-5 w-5 text-primary" />
                    <h2 className="text-[15px] font-bold uppercase tracking-tight">HISTORIAL [LEDGER]</h2>
                  </div>
                  <Badge className="bg-[rgba(52,211,153,0.1)] text-[hsl(var(--green))] border border-[rgba(52,211,153,0.2)] text-[10px] font-bold uppercase tracking-widest px-3 h-6">SYNCED</Badge>
                </div>
                <CardContent className="p-8 flex-1 overflow-auto bg-white/[0.01]">
                  <div className="space-y-10">
                    {events && events.length > 0 ? (
                      events.sort((a,b) => b.ts.localeCompare(a.ts)).map((e, i) => (
                        <HistoryEventV1 key={i} event={e} />
                      ))
                    ) : (
                      <div className="py-24 text-center space-y-4 opacity-20">
                        <Loader2 className="h-10 w-10 animate-spin mx-auto text-[hsl(var(--text-muted))]" />
                        <p className="font-data text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[3px]">INITIALIZING LEDGER</p>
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
      <div className="bg-[hsl(var(--bg-overlay))] p-10 rounded-xl shadow-modal border border-primary/20 flex flex-col md:flex-row justify-between items-center text-white gap-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
        <div className="flex items-center gap-8 relative z-10">
          <div className="h-14 w-14 bg-primary/10 rounded-lg flex items-center justify-center border border-primary/20">
            <AlertTriangle className="h-8 w-8 text-primary" />
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl font-extrabold uppercase tracking-tighter leading-none text-primary">ACCIÓN REQUERIDA: FONDEAR OPERACIÓN</h2>
            <p className="text-[hsl(var(--text-secondary))] text-[12px] font-bold uppercase tracking-wider">DEPOSITA {amount} EN EL ESCROW DE ARKHA PARA ACTIVAR LOS NODOS DE LOGÍSTICA.</p>
          </div>
        </div>
        <Button onClick={onAction} className="bg-primary text-white hover:bg-[hsl(var(--primary))] font-bold h-12 px-12 rounded-lg uppercase tracking-wider text-[12px] shadow-[0_4px_12px_rgba(79,142,247,0.4)] transition-all hover:scale-105 active:scale-95 relative z-10">
          FONDEAR {amount}
        </Button>
      </div>
    );
  }

  const stages: any = {
    FUNDED: { color: 'bg-[hsl(var(--bg-elevated))] border border-primary/20', text: 'OPERACIÓN FONDEADA • ESPERANDO INSPECCIÓN', icon: Wallet, textColor: 'text-primary' },
    INSPECTION: { color: 'bg-primary', text: 'INSPECCIÓN EN CURSO • VALIDANDO DATOS MTC', icon: Scan, textColor: 'text-white' },
    SETTLED: { color: 'bg-[hsl(var(--green))]', text: 'OPERACIÓN LIQUIDADA • FLUJO CONCLUIDO', icon: CheckCircle2, textColor: 'text-white' },
  };

  const current = stages[stage];
  if (!current) return null;

  return (
    <div className={cn("p-10 rounded-xl shadow-linear flex items-center gap-8 border-l-4 transition-all", current.color, current.textColor, stage === 'FUNDED' ? 'border-primary' : 'border-white/20')}>
      <div className="h-12 w-12 bg-white/10 rounded-lg flex items-center justify-center">
        <current.icon className="h-7 w-7" />
      </div>
      <h2 className="text-[20px] font-extrabold uppercase tracking-tighter leading-none">{current.text}</h2>
    </div>
  );
}
