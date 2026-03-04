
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
  PackageSearch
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

  // Gate Pattern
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

  // Sync Loader to prevent White Screen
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
        <SidebarInset className="flex-1 p-10 space-y-8 animate-pulse">
          <Skeleton className="h-12 w-64 rounded-xl" />
          <div className="grid grid-cols-4 gap-6">
            <Skeleton className="h-32 rounded-[35px]" />
            <Skeleton className="h-32 rounded-[35px]" />
            <Skeleton className="h-32 rounded-[35px]" />
            <Skeleton className="h-32 rounded-[35px]" />
          </div>
          <Skeleton className="h-96 rounded-[40px]" />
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
            <Button variant="outline" onClick={() => router.push('/operations')} className="rounded-xl px-8">VOLVER A OPERACIONES</Button>
          </div>
        </SidebarInset>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-6 md:p-10 max-w-7xl mx-auto w-full space-y-10">
          
          <header className="flex justify-between items-center">
            <div className="flex items-center gap-6">
              <Button variant="outline" size="icon" onClick={() => router.back()} className="rounded-2xl h-12 w-12 border-none shadow-sm bg-white">
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <h1 className="text-3xl font-black tracking-tighter text-slate-900">{deal.title}</h1>
                  <Badge className="rounded-xl px-4 h-7 font-black tracking-widest uppercase bg-primary text-white">
                    {deal.status}
                  </Badge>
                </div>
                <p className="text-slate-500 font-medium italic">Deal ID: {deal.id.toUpperCase()} • {deal.counterpartName}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button 
                onClick={handleCreateAudit}
                disabled={isCreatingAudit}
                variant="outline" 
                className="rounded-2xl h-14 px-8 font-black border-none shadow-sm bg-white flex gap-2"
              >
                {isCreatingAudit ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />}
                AUDITORÍA IA
              </Button>
              <Button className="rounded-2xl h-14 px-8 font-black shadow-lg bg-slate-900 text-white">REPORTE FINAL</Button>
            </div>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <KPIStat title="Valor de Operación" value={`$${deal.amount?.toLocaleString()}`} icon={Wallet} color="blue" />
            <KPIStat title="Transporte" value={deal.transportMode} icon={Zap} color="indigo" />
            <KPIStat title="Documentos" value={documents?.length || 0} icon={FileText} color="amber" />
            <KPIStat title="Verificación" value="98%" icon={CheckCircle2} color="emerald" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-8">
              
              {/* Financial Escrow Stepper */}
              <Card className="rounded-[40px] border-none shadow-xl bg-white overflow-hidden p-10">
                <h3 className="text-xl font-black mb-10 uppercase tracking-widest text-slate-400">Flujo de Liquidación</h3>
                <div className="relative flex justify-between">
                  <div className="absolute top-5 left-0 w-full h-1 bg-slate-100 -z-0" />
                  <EscrowStep label="Creado" status="DONE" icon={Handshake} />
                  <EscrowStep label="Fondeado" status={['FUNDED', 'IN_TRANSIT', 'DELIVERED', 'SETTLED'].includes(deal.status) ? 'DONE' : 'PENDING'} icon={Wallet} />
                  <EscrowStep label="Inspección" status={['DELIVERED', 'SETTLED'].includes(deal.status) ? 'DONE' : 'PENDING'} icon={ShieldCheck} />
                  <EscrowStep label="Liquidado" status={deal.status === 'SETTLED' ? 'DONE' : 'PENDING'} icon={CheckCircle2} />
                </div>
                
                <div className="mt-12 flex justify-end gap-3">
                  <Button 
                    variant="outline" 
                    className="rounded-xl font-bold h-12"
                    onClick={() => handleUpdateStatus('FUNDED')}
                    disabled={isUpdatingStatus || deal.status !== 'NEGOTIATION'}
                  >
                    CONFIRMAR FONDEO
                  </Button>
                  <Button 
                    className="rounded-xl font-bold h-12 bg-primary"
                    onClick={() => handleUpdateStatus('SETTLED')}
                    disabled={isUpdatingStatus || deal.status === 'SETTLED'}
                  >
                    AUTORIZAR PAGO
                  </Button>
                </div>
              </Card>

              {/* Document Repository */}
              <Card className="rounded-[40px] border-none shadow-sm bg-white overflow-hidden">
                <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                  <h3 className="text-xl font-black">Biblioteca de Documentación</h3>
                  <Button 
                    variant="ghost" 
                    className="text-primary font-black text-xs uppercase tracking-widest flex gap-2"
                    onClick={() => {
                      if (profile?.orgId && user) {
                        registerDealDocument(firestore, profile.orgId, deal.id, {
                          name: `DOC-${Math.random().toString(36).substring(7).toUpperCase()}`,
                          type: 'INVOICE',
                          userUid: user.uid
                        });
                        toast({ title: "Documento Registrado", description: "Metadata añadida al Deal Room." });
                      }
                    }}
                  >
                    <Upload className="h-4 w-4" /> Añadir Documento
                  </Button>
                </div>
                <CardContent className="p-0">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50/80 border-b border-slate-100">
                      <tr>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Documento</th>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Tipo</th>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">IA Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {documents && documents.length > 0 ? (
                        documents.map((doc: any) => (
                          <DocRow key={doc.id} name={doc.name} type={doc.type} status={doc.status} />
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3} className="p-10 text-center text-slate-400 italic">No hay documentos cargados en esta operación.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-4">
              <Card className="rounded-[40px] border-none shadow-sm bg-white overflow-hidden h-full">
                <div className="p-8 border-b border-slate-50 bg-slate-900 text-white flex items-center gap-3">
                  <History className="h-5 w-5 text-primary" />
                  <h3 className="text-lg font-black uppercase tracking-widest">Historial Vivo</h3>
                </div>
                <CardContent className="p-8">
                  <div className="space-y-8">
                    {events && events.length > 0 ? (
                      events.sort((a,b) => b.ts.localeCompare(a.ts)).map((e, i) => (
                        <TimelineEvent key={i} event={e} isLast={i === events.length - 1} />
                      ))
                    ) : (
                      <div className="text-center py-10">
                        <Loader2 className="h-8 w-8 animate-spin text-slate-200 mx-auto" />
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

function KPIStat({ title, value, icon: Icon, color }: any) {
  const colors: any = {
    blue: 'bg-blue-50 text-blue-500',
    indigo: 'bg-indigo-50 text-indigo-500',
    amber: 'bg-amber-50 text-amber-500',
    emerald: 'bg-emerald-50 text-emerald-500',
  };
  return (
    <Card className="rounded-[35px] border-none shadow-sm p-6 bg-white">
      <div className="flex justify-between items-start mb-4">
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${colors[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Secure</span>
      </div>
      <p className="text-2xl font-black text-slate-900 tracking-tighter">{value}</p>
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">{title}</p>
    </Card>
  );
}

function EscrowStep({ label, status, icon: Icon }: any) {
  const isDone = status === 'DONE';
  return (
    <div className="flex flex-col items-center gap-3 z-10 w-24">
      <div className={`h-12 w-12 rounded-full flex items-center justify-center transition-all ${isDone ? 'bg-primary text-white shadow-lg shadow-primary/30' : 'bg-white border-4 border-slate-50 text-slate-300'}`}>
        <Icon className="h-5 w-5" />
      </div>
      <span className={`text-[10px] font-black uppercase tracking-widest ${isDone ? 'text-slate-900' : 'text-slate-300'}`}>{label}</span>
    </div>
  );
}

function DocRow({ name, type, status }: any) {
  const styles: any = {
    READY: 'bg-emerald-50 text-emerald-600',
    PENDING: 'bg-slate-50 text-slate-400',
    WARNING: 'bg-amber-50 text-amber-600',
    ERROR: 'bg-rose-50 text-rose-600',
  };
  return (
    <tr className="group hover:bg-slate-50/50 transition-colors">
      <td className="px-8 py-5">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400">
            <FileText className="h-5 w-5" />
          </div>
          <span className="text-sm font-bold text-slate-900">{name}</span>
        </div>
      </td>
      <td className="px-8 py-5">
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{type}</span>
      </td>
      <td className="px-8 py-5 text-right">
        <Badge variant="outline" className={`text-[8px] h-5 font-black border-none ${styles[status]}`}>{status}</Badge>
      </td>
    </tr>
  );
}

function TimelineEvent({ event, isLast }: any) {
  return (
    <div className="flex gap-4 relative">
      {!isLast && <div className="absolute left-[11px] top-6 bottom-[-24px] w-[2px] bg-slate-100" />}
      <div className={`h-6 w-6 rounded-full flex items-center justify-center z-10 ${event.level === 'ERROR' ? 'bg-rose-100' : 'bg-slate-100'}`}>
        <div className={`h-2 w-2 rounded-full ${event.level === 'ERROR' ? 'bg-rose-500' : 'bg-slate-400'}`} />
      </div>
      <div className="space-y-1 pb-8">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{new Date(event.ts).toLocaleTimeString()}</p>
        <p className="text-xs font-bold text-slate-900 leading-tight">{event.message}</p>
      </div>
    </div>
  );
}
