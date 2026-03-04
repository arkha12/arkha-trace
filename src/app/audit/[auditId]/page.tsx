
'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, useFirebase, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  ShieldCheck, 
  ArrowLeft, 
  Loader2, 
  History, 
  FileText, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle,
  Clock,
  ExternalLink
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function AuditDetailPage() {
  const { auditId } = useParams();
  const { user } = useUser();
  const { firestore } = useFirebase();
  const router = useRouter();

  // Gate Pattern
  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [user?.uid, firestore]);
  const { data: profile } = useDoc(profileRef);

  const auditRef = useMemoFirebase(() => {
    if (!profile?.orgId || !auditId) return null;
    return doc(firestore, 'organizations', profile.orgId, 'audits', auditId as string);
  }, [firestore, profile?.orgId, auditId]);

  const { data: audit, isLoading: isAuditLoading } = useDoc(auditRef);

  const eventsRef = useMemoFirebase(() => {
    if (!auditRef) return null;
    return collection(auditRef, 'events');
  }, [auditRef]);

  const { data: events } = useCollection(eventsRef);

  if (isAuditLoading) {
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

  if (!audit) return null;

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
                  <h1 className="text-3xl font-black tracking-tighter text-slate-900">{audit.title}</h1>
                  <Badge className={`rounded-xl px-4 h-7 font-black tracking-widest uppercase ${audit.riskLevel === 'CRITICAL' ? 'bg-rose-500' : 'bg-emerald-500'}`}>
                    {audit.riskLevel}
                  </Badge>
                </div>
                <p className="text-slate-500 font-medium italic">ID del Expediente: {audit.id}</p>
              </div>
            </div>
            <Button className="rounded-2xl h-14 px-8 font-black shadow-lg bg-slate-900 text-white">RE-EJECUTAR AUDITORÍA</Button>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <KPIStat title="Documentos" value="4" icon={FileText} color="blue" />
            <KPIStat title="Discrepancias" value="2" icon={AlertTriangle} color="amber" />
            <KPIStat title="Riesgo Score" value={`${audit.riskScore}%`} icon={ShieldCheck} color="emerald" />
            <KPIStat title="Estado" value={audit.status} icon={Clock} color="indigo" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-8">
              {/* Main Compliance Findings */}
              <Card className="rounded-[40px] border-none shadow-xl bg-white overflow-hidden">
                <CardHeader className="p-8 border-b border-slate-50 bg-slate-50/30">
                  <CardTitle className="text-xl font-black">Hallazgos Críticos</CardTitle>
                  <CardDescription>Análisis automatizado del motor ARKHA Compliance.</CardDescription>
                </CardHeader>
                <CardContent className="p-8 space-y-6">
                  <FindingItem 
                    title="Diferencia en Composición Química" 
                    desc="El contenido de Carbono reportado (0.28%) excede el límite ASTM A36 (0.26%)." 
                    severity="ERROR"
                  />
                  <FindingItem 
                    title="Heat Number Parcialmente Legible" 
                    desc="La resolución del documento dificulta la validación automática del número de colada." 
                    severity="WARNING"
                  />
                </CardContent>
              </Card>

              {/* Document Repository */}
              <Card className="rounded-[40px] border-none shadow-sm bg-white overflow-hidden">
                <div className="p-8 border-b border-slate-50 flex justify-between items-center">
                  <h3 className="text-xl font-black">Repositorio de Auditoría</h3>
                  <Button variant="ghost" className="text-primary font-black text-xs uppercase tracking-widest">Añadir Documento</Button>
                </div>
                <CardContent className="p-0">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 border-b border-slate-100">
                      <tr>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Documento</th>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status IA</th>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      <DocRow name="Mill Test Certificate (MTC)" status="WARNING" />
                      <DocRow name="Comercial Invoice #9982" status="READY" />
                      <DocRow name="Bill of Lading - MSK" status="READY" />
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-4 space-y-8">
              {/* Timeline / Live History */}
              <Card className="rounded-[40px] border-none shadow-sm bg-white overflow-hidden flex flex-col h-full">
                <div className="p-8 border-b border-slate-50 bg-slate-900 text-white flex items-center gap-3">
                  <History className="h-5 w-5 text-primary" />
                  <h3 className="text-lg font-black uppercase tracking-widest">Historial Vivo</h3>
                </div>
                <CardContent className="p-8 flex-1">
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
    amber: 'bg-amber-50 text-amber-500',
    emerald: 'bg-emerald-50 text-emerald-500',
    indigo: 'bg-indigo-50 text-indigo-500',
  };
  return (
    <Card className="rounded-[35px] border-none shadow-sm p-6 bg-white">
      <div className="flex justify-between items-start mb-4">
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${colors[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Live</span>
      </div>
      <p className="text-2xl font-black text-slate-900 tracking-tighter">{value}</p>
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">{title}</p>
    </Card>
  );
}

function FindingItem({ title, desc, severity }: any) {
  const icons: any = {
    ERROR: <XCircle className="h-5 w-5 text-rose-500 mt-1" />,
    WARNING: <AlertTriangle className="h-5 w-5 text-amber-500 mt-1" />,
    INFO: <ShieldCheck className="h-5 w-5 text-blue-500 mt-1" />,
  };
  return (
    <div className="flex gap-4 p-5 rounded-3xl bg-slate-50 border border-slate-100">
      {icons[severity]}
      <div>
        <p className="text-sm font-black text-slate-900">{title}</p>
        <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

function DocRow({ name, status }: any) {
  const styles: any = {
    READY: 'bg-emerald-50 text-emerald-600',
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
        <Badge variant="outline" className={`text-[8px] h-5 font-black border-none ${styles[status]}`}>{status}</Badge>
      </td>
      <td className="px-8 py-5 text-right">
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-primary">
          <ExternalLink className="h-4 w-4" />
        </Button>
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
        <p className="text-xs font-bold text-slate-900">{event.message}</p>
      </div>
    </div>
  );
}
