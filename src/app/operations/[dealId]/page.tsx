
'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, useFirebase, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Handshake, 
  ArrowLeft, 
  Loader2, 
  History, 
  FileText, 
  ShieldCheck, 
  Clock, 
  Wallet,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Upload,
  Zap,
  PackageSearch,
  CheckCircle,
  FileSearch,
  LineChart
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { updateDealStatus, registerDealDocument } from '@/firebase/firestore/deal-service';
import { createAudit } from '@/firebase/firestore/audit-service';
import { useToast } from '@/hooks/use-toast';

export default function DealRoomPage() {
  const { dealId } = useParams();
  const { user, isUserLoading } = useUser();
  const { firestore } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isCreatingAudit, setIsCreatingAudit] = useState(false);

  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [user?.uid, firestore]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  const dealRef = useMemoFirebase(() => {
    if (!profile?.orgId || !dealId) return null;
    return doc(firestore, 'organizations', profile.orgId, 'deals', dealId as string);
  }, [firestore, profile?.orgId, dealId]);

  const { data: deal, isLoading: isDealLoading } = useDoc(dealRef);

  const documentsRef = useMemoFirebase(() => dealRef ? collection(dealRef, 'documents') : null, [dealRef]);
  const { data: documents } = useCollection(documentsRef);

  const eventsRef = useMemoFirebase(() => dealRef ? collection(dealRef, 'events') : null, [dealRef]);
  const { data: events } = useCollection(eventsRef);

  const handleUpdateStatus = async (status: string) => {
    if (!profile?.orgId || !dealId || !user) return;
    setIsUpdatingStatus(true);
    try {
      updateDealStatus(firestore, profile.orgId, dealId as string, status, user.uid);
      toast({ title: "Estado Actualizado", description: `Operación movida a: ${status}` });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleCreateAudit = async () => {
    if (!profile?.orgId || !deal || !user) return;
    setIsCreatingAudit(true);
    try {
      const auditId = await createAudit(firestore, {
        title: `AUDIT-${deal.title}`,
        type: 'DEAL',
        dealId: deal.id,
        orgId: profile.orgId,
        createdByUid: user.uid
      });
      toast({ title: "Auditoría Iniciada", description: "Expediente vinculado al Deal Room." });
      router.push(`/audit/${auditId}`);
    } finally {
      setIsCreatingAudit(false);
    }
  };

  if (isUserLoading || (user && isProfileLoading)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#020617] text-white">
        <div className="relative flex flex-col items-center gap-6">
          <Loader2 className="h-16 w-16 animate-spin text-primary" />
          <p className="text-[10px] font-black uppercase tracking-[0.5em] animate-pulse text-primary">ARKHA SYSTEM</p>
          <p className="text-xs font-bold text-slate-400">Sincronizando Terminal...</p>
        </div>
      </div>
    );
  }

  if (isDealLoading) {
    return (
      <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
        <AppSidebar />
        <SidebarInset className="flex-1 p-10 space-y-8">
          <header className="flex gap-4 items-center">
            <Skeleton className="h-12 w-12 rounded-2xl" />
            <div className="space-y-2">
              <Skeleton className="h-8 w-64 rounded-xl" />
              <Skeleton className="h-4 w-48 rounded-lg" />
            </div>
          </header>
          <div className="grid grid-cols-4 gap-6">
            <Skeleton className="h-32 rounded-[35px]" />
            <Skeleton className="h-32 rounded-[35px]" />
            <Skeleton className="h-32 rounded-[35px]" />
            <Skeleton className="h-32 rounded-[35px]" />
          </div>
          <div className="grid grid-cols-12 gap-8">
            <Skeleton className="col-span-8 h-[600px] rounded-[40px]" />
            <Skeleton className="col-span-4 h-[600px] rounded-[40px]" />
          </div>
        </SidebarInset>
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
        <AppSidebar />
        <SidebarInset className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="h-20 w-20 bg-white rounded-3xl flex items-center justify-center mx-auto shadow-sm">
              <PackageSearch className="h-10 w-10 text-slate-300" />
            </div>
            <h2 className="text-xl font-black text-slate-900">Operación No Encontrada</h2>
            <p className="text-slate-400 font-medium">El trato solicitado no existe o no tienes permisos para verlo.</p>
            <Button variant="outline" onClick={() => router.push('/operations')} className="rounded-xl px-8 uppercase font-bold text-xs tracking-widest">VOLVER A OPERACIONES</Button>
          </div>
        </SidebarInset>
      </div>
    );
  }

  const amount = parseFloat(deal.amount || deal.amountUsd || 0);
  const formattedAmount = isNaN(amount) ? "$0.00" : new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-6 md:p-10 max-w-7xl mx-auto w-full space-y-10">
          
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-6">
              <Button variant="outline" size="icon" onClick={() => router.back()} className="rounded-2xl h-12 w-12 border-none shadow-sm bg-white">
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <h1 className="text-3xl font-black tracking-tighter text-slate-900 leading-none">{deal.title}</h1>
                  <Badge className="rounded-xl px-4 h-7 font-black tracking-widest uppercase bg-primary text-white border-none text-[9px]">
                    {deal.status || 'NEGOTIATION'}
                  </Badge>
                </div>
                <p className="text-slate-500 font-medium italic">
                  ID: <span className="uppercase">{deal.id}</span> • Contraparte: {deal.counterpartName}
                </p>
              </div>
            </div>
            <div className="flex gap-3 w-full md:w-auto">
              <Button 
                onClick={handleCreateAudit}
                disabled={isCreatingAudit}
                variant="outline" 
                className="rounded-2xl h-14 px-8 font-black border-none shadow-sm bg-white flex gap-3 text-xs tracking-widest uppercase"
              >
                {isCreatingAudit ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                AUDITORÍA IA
              </Button>
              <Button className="rounded-2xl h-14 px-8 font-black shadow-lg bg-slate-900 text-white text-xs tracking-widest uppercase">
                REPORTE FINAL
              </Button>
            </div>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <KPIStat 
              title="Valor Operación" 
              value={formattedAmount} 
              icon={Wallet} 
              color="blue" 
              badge={isNaN(amount) || amount === 0 ? "INCOMPLETE" : "SECURE"}
            />
            <KPIStat 
              title="Transporte" 
              value={deal.transportMode || 'NOT DEFINED'} 
              icon={Zap} 
              color="indigo" 
            />
            <KPIStat 
              title="Biblioteca Docs" 
              value={documents?.length || 0} 
              icon={FileText} 
              color="amber" 
              desc="Metadata sincronizada"
            />
            <KPIStat 
              title="Verificación" 
              value={`${deal.verificationPct || 98}%`} 
              icon={CheckCircle2} 
              color="emerald" 
              desc="Compliance ARKHA"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-20">
            <div className="lg:col-span-8 space-y-8">
              
              {/* Escrow Workflow */}
              <Card className="rounded-[40px] border-none shadow-xl bg-white overflow-hidden p-10">
                <div className="flex justify-between items-center mb-10">
                  <h3 className="text-xl font-black uppercase tracking-widest text-slate-400">Flujo de Liquidación</h3>
                  <Badge className="bg-slate-50 text-slate-400 font-black text-[8px] uppercase tracking-[0.2em] px-4 py-1.5 rounded-full border border-slate-100">Escrow v2.5</Badge>
                </div>
                
                <div className="relative flex justify-between px-4">
                  <div className="absolute top-6 left-10 right-10 h-1 bg-slate-100 -z-0" />
                  <EscrowStep label="Creado" status="DONE" icon={Handshake} />
                  <EscrowStep label="Fondeado" status={['FUNDED', 'IN_TRANSIT', 'DELIVERED', 'SETTLED'].includes(deal.status) ? 'DONE' : 'PENDING'} icon={Wallet} />
                  <EscrowStep label="Inspección" status={['DELIVERED', 'SETTLED'].includes(deal.status) ? 'DONE' : 'PENDING'} icon={FileSearch} />
                  <EscrowStep label="Liquidado" status={deal.status === 'SETTLED' ? 'DONE' : 'PENDING'} icon={CheckCircle} />
                </div>
                
                <div className="mt-12 flex justify-end gap-3 border-t border-slate-50 pt-8">
                  <Button 
                    variant="outline" 
                    className="rounded-2xl font-black h-12 px-6 text-[10px] tracking-widest uppercase border-slate-200"
                    onClick={() => handleUpdateStatus('FUNDED')}
                    disabled={isUpdatingStatus || deal.status !== 'NEGOTIATION'}
                  >
                    CONFIRMAR FONDEO
                  </Button>
                  <Button 
                    className="rounded-2xl font-black h-12 px-6 text-[10px] tracking-widest uppercase bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20"
                    onClick={() => handleUpdateStatus('SETTLED')}
                    disabled={isUpdatingStatus || deal.status === 'SETTLED'}
                  >
                    AUTORIZAR PAGO
                  </Button>
                </div>
              </Card>

              {/* Documentation Section */}
              <Card className="rounded-[40px] border-none shadow-sm bg-white overflow-hidden">
                <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/30">
                  <div className="space-y-1">
                    <h3 className="text-xl font-black">Biblioteca de Documentación</h3>
                    <p className="text-xs text-slate-400 font-medium italic">Expediente técnico centralizado</p>
                  </div>
                  <Button 
                    variant="ghost" 
                    className="text-primary font-black text-xs uppercase tracking-widest flex gap-2 hover:bg-primary/5 rounded-xl px-4"
                    onClick={() => {
                      if (profile?.orgId && user) {
                        const randomId = Math.random().toString(36).substring(7).toUpperCase();
                        registerDealDocument(firestore, profile.orgId, deal.id, {
                          name: `DOC-${randomId}`,
                          type: 'INVOICE',
                          userUid: user.uid
                        });
                        toast({ title: "Documento Registrado", description: "Metadata añadida al Deal Room." });
                      }
                    }}
                  >
                    <Upload className="h-4 w-4" /> AÑADIR DOCUMENTO
                  </Button>
                </div>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50/50 border-b border-slate-100">
                        <tr>
                          <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Documento</th>
                          <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Tipo</th>
                          <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">IA Status</th>
                          <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {documents && documents.length > 0 ? (
                          documents.map((doc: any) => (
                            <DocRow key={doc.id} name={doc.name} type={doc.type} status={doc.status} />
                          ))
                        ) : (
                          <tr>
                            <td colSpan={4} className="p-12 text-center text-slate-400 font-medium italic">No hay documentos cargados en esta operación.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-4 space-y-8">
              {/* Market Indicators / Summary */}
              <Card className="rounded-[40px] border-none shadow-sm bg-white p-8 space-y-6">
                <div className="flex items-center gap-3 border-b border-slate-50 pb-4">
                  <LineChart className="h-5 w-5 text-primary" />
                  <h3 className="text-sm font-black uppercase tracking-widest">Resumen Analítico</h3>
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-400 font-medium">Commodity</span>
                    <span className="text-xs font-black text-slate-900">{deal.commodity?.name || 'Industrial Material'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-400 font-medium">Riesgo Predicho</span>
                    <Badge variant="outline" className="text-[8px] font-black border-emerald-100 text-emerald-600 bg-emerald-50">LOW RISK</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-400 font-medium">Iniciada por</span>
                    <span className="text-xs font-black text-slate-900">{profile?.email?.split('@')[0] || 'Operator'}</span>
                  </div>
                </div>
              </Card>

              {/* History Timeline */}
              <Card className="rounded-[40px] border-none shadow-sm bg-white overflow-hidden flex flex-col min-h-[500px]">
                <div className="p-8 border-b border-slate-50 bg-slate-900 text-white flex items-center gap-3">
                  <History className="h-5 w-5 text-primary" />
                  <h3 className="text-lg font-black uppercase tracking-widest leading-none">Historial Vivo</h3>
                </div>
                <CardContent className="p-8 flex-1 overflow-auto">
                  <div className="space-y-8">
                    {events && events.length > 0 ? (
                      events.sort((a,b) => b.ts.localeCompare(a.ts)).map((e, i) => (
                        <TimelineEvent key={i} event={e} isLast={i === events.length - 1} />
                      ))
                    ) : (
                      <div className="text-center py-20">
                        <Loader2 className="h-8 w-8 animate-spin text-slate-200 mx-auto" />
                        <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mt-4">Sincronizando Ledger...</p>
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

function KPIStat({ title, value, icon: Icon, color, badge, desc }: any) {
  const colors: any = {
    blue: 'bg-blue-50 text-blue-500',
    indigo: 'bg-indigo-50 text-indigo-500',
    amber: 'bg-amber-50 text-amber-500',
    emerald: 'bg-emerald-50 text-emerald-500',
  };
  return (
    <Card className="rounded-[35px] border-none shadow-sm p-6 bg-white hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${colors[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
        {badge && (
          <Badge variant="outline" className={`text-[8px] h-5 font-black border-none ${badge === 'SECURE' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
            {badge}
          </Badge>
        )}
      </div>
      <p className="text-2xl font-black text-slate-900 tracking-tighter truncate">{value}</p>
      <div className="flex flex-col gap-0.5 mt-1">
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">{title}</p>
        {desc && <p className="text-[8px] font-medium text-slate-300 italic">{desc}</p>}
      </div>
    </Card>
  );
}

function EscrowStep({ label, status, icon: Icon }: any) {
  const isDone = status === 'DONE';
  return (
    <div className="flex flex-col items-center gap-3 z-10 w-24">
      <div className={`h-12 w-12 rounded-full flex items-center justify-center transition-all duration-500 ${isDone ? 'bg-primary text-white shadow-lg shadow-primary/30 scale-110' : 'bg-white border-4 border-slate-50 text-slate-300 hover:border-slate-100'}`}>
        <Icon className="h-5 w-5" />
      </div>
      <span className={`text-[10px] font-black uppercase tracking-widest ${isDone ? 'text-slate-900' : 'text-slate-300'}`}>{label}</span>
    </div>
  );
}

function DocRow({ name, type, status }: any) {
  const styles: any = {
    READY: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    VALIDATED: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    PENDING: 'bg-slate-50 text-slate-400 border-slate-100',
    WARNING: 'bg-amber-50 text-amber-600 border-amber-100',
    ERROR: 'bg-rose-50 text-rose-600 border-rose-100',
    CRITICAL: 'bg-rose-600 text-white border-none animate-pulse',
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
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{type}</span>
      </td>
      <td className="px-8 py-5">
        <Badge variant="outline" className={`text-[8px] h-5 font-black border-none ${styles[status] || styles.PENDING}`}>
          {status || 'PENDING'}
        </Badge>
      </td>
      <td className="px-8 py-5 text-right">
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-300 hover:text-primary hover:bg-primary/5">
          <ExternalLink className="h-4 w-4" />
        </Button>
      </td>
    </tr>
  );
}

function TimelineEvent({ event, isLast }: any) {
  return (
    <div className="flex gap-4 relative group">
      {!isLast && <div className="absolute left-[11px] top-6 bottom-[-24px] w-[2px] bg-slate-100 group-hover:bg-primary/20 transition-colors" />}
      <div className={`h-6 w-6 rounded-full flex items-center justify-center z-10 transition-transform group-hover:scale-110 ${event.level === 'ERROR' ? 'bg-rose-100' : 'bg-slate-100'}`}>
        <div className={`h-2 w-2 rounded-full ${event.level === 'ERROR' ? 'bg-rose-500' : 'bg-slate-400 group-hover:bg-primary'}`} />
      </div>
      <div className="space-y-1 pb-8 min-w-0">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
          {event.ts ? new Date(event.ts).toLocaleTimeString() : '---'}
        </p>
        <p className="text-xs font-bold text-slate-900 leading-tight truncate md:whitespace-normal">{event.message}</p>
      </div>
    </div>
  );
}
