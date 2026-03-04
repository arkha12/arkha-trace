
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
  CheckCircle
} from 'lucide-react';
import { updateDealStatus, registerDealDocument } from '@/firebase/firestore/deal-service';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export default function DealRoomV1Page() {
  const { dealId } = useParams();
  const { user, isUserLoading } = useUser();
  const { firestore } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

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

  // Safe amount formatter
  const amountUsd = Number(deal?.amountUsd || deal?.amount || 0);
  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amountUsd);

  const handleUpdateStatus = async (newStage: string) => {
    if (!profile?.orgId || !dealId || !user) return;
    setIsUpdatingStatus(true);
    try {
      updateDealStatus(firestore, profile.orgId, dealId as string, newStage, user.uid);
      toast({ title: "Estado Actualizado", description: `Operación movida a: ${newStage}` });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isUserLoading || (user && !profile && !isDealLoading)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-50 gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Sincronizando Terminal...</p>
      </div>
    );
  }

  if (isDealLoading) {
    return (
      <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
        <AppSidebar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
        <AppSidebar />
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <h2 className="text-xl font-black text-slate-900">Operación No Encontrada</h2>
          <Button onClick={() => router.push('/operations')}>Volver a Operaciones</Button>
        </div>
      </div>
    );
  }

  const stage = deal.status || deal.stage || 'CREATED';

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-6 md:p-10 max-w-7xl mx-auto w-full space-y-6">
          
          {/* Header Compacto V1 */}
          <header className="flex justify-between items-center bg-white p-6 rounded-[32px] shadow-sm">
            <div className="flex items-center gap-6">
              <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-xl h-10 w-10">
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-4">
                <h1 className="text-2xl font-black tracking-tighter text-slate-900">{deal.commodity?.name || deal.title}</h1>
                <Badge variant="secondary" className="bg-primary/10 text-primary border-none font-bold uppercase tracking-widest text-[10px] h-6 px-3">
                  DEAL #{deal.id.substring(deal.id.length - 8).toUpperCase()}
                </Badge>
                <Badge variant="outline" className="text-slate-400 font-bold uppercase tracking-widest text-[10px] h-6 px-3 border-slate-200">
                  <Zap className="h-3 w-3 mr-1" /> {deal.transportMode || 'TERRESTRIAL'}
                </Badge>
              </div>
            </div>
            <Button variant="outline" className="rounded-2xl h-12 px-6 font-black border-slate-200 flex gap-2">
              <MessageSquare className="h-4 w-4" /> CHAT
            </Button>
          </header>

          {/* Action Banner Dinámico */}
          <DealActionBanner stage={stage} amount={formattedAmount} onAction={() => handleUpdateStatus('FUNDED')} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-6">
              
              {/* Biblioteca de Documentos */}
              <Card className="rounded-[32px] border-none shadow-sm bg-white overflow-hidden">
                <div className="p-8 border-b border-slate-50 flex justify-between items-center">
                  <div className="flex items-center gap-3 text-slate-400">
                    <FileText className="h-5 w-5" />
                    <h3 className="text-sm font-black uppercase tracking-widest">Biblioteca de Documentos ({deal.transportMode || 'TERRESTRIAL'})</h3>
                  </div>
                  <Button variant="ghost" className="text-primary font-black text-xs uppercase tracking-widest flex gap-2">
                    <Upload className="h-4 w-4" /> SUBIR
                  </Button>
                </div>
                <CardContent className="p-0">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50/50 border-b border-slate-100">
                      <tr>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Documento</th>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Estatus IA</th>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {['CONTRATO', 'FACTURA', 'MTC', 'CARTA PORTE'].map((docType) => {
                        const existingDoc = documents?.find(d => d.type === docType || d.name === docType);
                        return (
                          <DocRowV1 
                            key={docType} 
                            name={docType} 
                            status={existingDoc?.status || 'PENDING'} 
                          />
                        );
                      })}
                    </tbody>
                  </table>
                </CardContent>
              </Card>

              {/* Flujo Financiero (Escrow) */}
              <Card className="rounded-[32px] border-none shadow-sm bg-white p-8">
                <div className="flex items-center gap-3 text-slate-400 mb-10">
                  <Wallet className="h-5 w-5" />
                  <h3 className="text-sm font-black uppercase tracking-widest">Flujo Financiero (Escrow)</h3>
                </div>
                <div className="relative flex justify-between px-4">
                  <div className="absolute top-6 left-10 right-10 h-1 bg-slate-100 -z-0" />
                  <EscrowStepV1 label="Escrow Creado" step={1} activeStep={getStepFromStage(stage)} icon={ShieldCheck} />
                  <EscrowStepV1 label="Fondos Depositados" step={2} activeStep={getStepFromStage(stage)} icon={Wallet} />
                  <EscrowStepV1 label="Inspección OK" step={3} activeStep={getStepFromStage(stage)} icon={FileSearch} />
                  <EscrowStepV1 label="Liquidación" step={4} activeStep={getStepFromStage(stage)} icon={CheckCircle} />
                </div>
              </Card>

            </div>

            <div className="lg:col-span-4 h-full">
              {/* Historial Vivo Panel Derecho */}
              <Card className="rounded-[32px] border-none shadow-sm bg-white flex flex-col h-full min-h-[600px] overflow-hidden">
                <div className="p-8 border-b border-slate-50 flex justify-between items-center">
                  <div className="flex items-center gap-3 text-slate-400">
                    <Clock className="h-5 w-5" />
                    <h3 className="text-sm font-black uppercase tracking-widest">Historial Vivo</h3>
                  </div>
                  <Badge className="bg-emerald-50 text-emerald-600 border-none text-[8px] font-black uppercase tracking-[0.2em] px-2 h-5">Live</Badge>
                </div>
                <CardContent className="p-8 flex-1 overflow-auto">
                  <div className="space-y-8">
                    {events && events.length > 0 ? (
                      events.sort((a,b) => b.ts.localeCompare(a.ts)).map((e, i) => (
                        <HistoryEventV1 key={i} event={e} />
                      ))
                    ) : (
                      <div className="py-20 text-center space-y-4">
                        <Loader2 className="h-8 w-8 animate-spin text-slate-200 mx-auto" />
                        <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Iniciando Ledger...</p>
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
      <div className="bg-orange-600 p-6 rounded-[32px] shadow-lg flex justify-between items-center text-white">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 bg-white/20 rounded-2xl flex items-center justify-center border border-white/30">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-black uppercase tracking-widest">Acción Requerida: Fondear Operación</h3>
            <p className="text-white/70 text-sm font-medium">Deposita los fondos en custodia para iniciar el despacho.</p>
          </div>
        </div>
        <Button onClick={onAction} className="bg-white text-orange-600 hover:bg-slate-50 rounded-2xl h-14 px-8 font-black text-sm uppercase tracking-widest shadow-xl">
          Fondear {amount}
        </Button>
      </div>
    );
  }

  if (stage === 'FUNDED') {
    return (
      <div className="bg-blue-600 p-6 rounded-[32px] shadow-lg flex justify-between items-center text-white">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 bg-white/20 rounded-2xl flex items-center justify-center">
            <Wallet className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-black uppercase tracking-widest">Operación Fondeada: Esperando Inspección</h3>
        </div>
      </div>
    );
  }

  if (stage === 'INSPECTION' || stage === 'IN_TRANSIT') {
    return (
      <div className="bg-indigo-600 p-6 rounded-[32px] shadow-lg flex justify-between items-center text-white">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 bg-white/20 rounded-2xl flex items-center justify-center">
            <FileSearch className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-black uppercase tracking-widest">Inspección en Curso</h3>
        </div>
      </div>
    );
  }

  if (stage === 'SETTLED') {
    return (
      <div className="bg-emerald-600 p-6 rounded-[32px] shadow-lg flex justify-between items-center text-white">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 bg-white/20 rounded-2xl flex items-center justify-center">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-black uppercase tracking-widest">Operación Liquidada</h3>
        </div>
      </div>
    );
  }

  return null;
}

function DocRowV1({ name, status }: any) {
  const styles: any = {
    READY: 'bg-emerald-50 text-emerald-600',
    PENDING: 'bg-slate-50 text-slate-400',
    WARNING: 'bg-amber-50 text-amber-600',
    CRITICAL: 'bg-rose-50 text-rose-600',
  };
  return (
    <tr className="group hover:bg-slate-50/50 transition-colors">
      <td className="px-8 py-5">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
            <FileText className="h-5 w-5" />
          </div>
          <span className="text-sm font-bold text-slate-900">{name}</span>
        </div>
      </td>
      <td className="px-8 py-5">
        <Badge variant="outline" className={`text-[8px] h-5 font-black border-none uppercase tracking-widest ${styles[status]}`}>{status}</Badge>
      </td>
      <td className="px-8 py-5 text-right">
        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300">
          <MoreVertical className="h-4 w-4" />
        </Button>
      </td>
    </tr>
  );
}

function EscrowStepV1({ label, step, activeStep, icon: Icon }: any) {
  const isDone = activeStep >= step;
  return (
    <div className="flex flex-col items-center gap-3 z-10 w-32">
      <div className={cn(
        "h-12 w-12 rounded-full flex items-center justify-center transition-all duration-500",
        isDone ? "bg-primary text-white shadow-lg shadow-primary/30 scale-110" : "bg-white border-4 border-slate-50 text-slate-200"
      )}>
        <Icon className="h-5 w-5" />
      </div>
      <span className={cn(
        "text-[10px] font-black uppercase tracking-widest text-center",
        isDone ? "text-slate-900" : "text-slate-300"
      )}>{label}</span>
    </div>
  );
}

function HistoryEventV1({ event }: any) {
  const icons: any = {
    DOC_VALIDATED: <ShieldCheck className="h-4 w-4 text-primary" />,
    DOC_UPLOADED: <Upload className="h-4 w-4 text-blue-500" />,
    FUNDS_DEPOSITED: <Wallet className="h-4 w-4 text-emerald-500" />,
    STATUS_CHANGED: <Zap className="h-4 w-4 text-amber-500" />,
  };

  return (
    <div className="flex gap-4">
      <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
        {icons[event.meta?.type] || <Clock className="h-4 w-4" />}
      </div>
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
            {event.meta?.user === 'system' ? 'System' : 'Arkha.ai'}
          </span>
          <span className="text-[9px] text-slate-300">•</span>
          <span className="text-[9px] text-slate-300 uppercase">{new Date(event.ts).toLocaleTimeString()}</span>
        </div>
        <p className="text-xs font-bold text-slate-900 uppercase tracking-tight">{event.meta?.type || 'EVENT_LOG'}</p>
        <p className="text-[11px] text-slate-500 font-medium leading-tight">{event.message}</p>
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
    case 'IN_TRANSIT': return 3;
    case 'SETTLED': return 4;
    default: return 1;
  }
}
