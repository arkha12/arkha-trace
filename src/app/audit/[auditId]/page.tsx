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

  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [user?.uid, firestore]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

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

  const isLoading = isAuditLoading || isProfileLoading;

  if (isLoading) {
    return (
      <div className="flex min-h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
        <AppSidebar />
        <SidebarInset className="flex-1 p-10 space-y-8 animate-pulse bg-[hsl(var(--bg-base))]">
          <Skeleton className="h-12 w-64 rounded-xl bg-[hsl(var(--bg-elevated))]" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Skeleton className="h-32 rounded-xl bg-[hsl(var(--bg-elevated))]" />
            <Skeleton className="h-32 rounded-xl bg-[hsl(var(--bg-elevated))]" />
            <Skeleton className="h-32 rounded-xl bg-[hsl(var(--bg-elevated))]" />
            <Skeleton className="h-32 rounded-xl bg-[hsl(var(--bg-elevated))]" />
          </div>
          <Skeleton className="h-96 rounded-xl bg-[hsl(var(--bg-elevated))]" />
        </SidebarInset>
      </div>
    );
  }

  if (!audit) {
    return (
      <div className="flex min-h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
        <AppSidebar />
        <SidebarInset className="flex-1 flex flex-col items-center justify-center gap-6 bg-[hsl(var(--bg-base))]">
          <h1 className="text-2xl font-extrabold text-[hsl(var(--text-primary))] uppercase tracking-tighter">AUDITORÍA NO ENCONTRADA</h1>
          <Button onClick={() => router.push('/audit')} className="bg-[hsl(var(--blue-bright))] text-white font-bold h-11 px-10 rounded-lg uppercase tracking-wider text-xs">VOLVER AL LISTADO</Button>
        </SidebarInset>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto bg-[hsl(var(--bg-base))]">
        <div className="p-6 md:p-10 max-w-7xl mx-auto w-full space-y-10">
          
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-6">
              <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-lg h-10 w-10 hover:bg-[hsl(var(--bg-surface))] text-[hsl(var(--blue-bright))]">
                <ArrowLeft className="h-6 w-6" />
              </Button>
              <div className="space-y-1">
                <div className="flex items-center gap-4">
                  <h1 className="text-[32px] font-extrabold tracking-tighter text-[hsl(var(--text-primary))] uppercase leading-none">{audit.title}</h1>
                  <Badge className={`rounded-lg px-4 h-6 font-bold uppercase tracking-widest text-[10px] ${audit.riskLevel === 'CRITICAL' ? 'bg-[hsl(var(--red))] text-white' : 'bg-[hsl(var(--green-dim))] text-[hsl(var(--green))]'}`}>
                    {audit.riskLevel}
                  </Badge>
                </div>
                <p className="font-data text-[10px] text-[hsl(var(--text-muted))] uppercase tracking-widest">ID: {audit.id.toUpperCase()}</p>
              </div>
            </div>
            <Button className="rounded-lg h-12 px-8 font-bold shadow-lg bg-[hsl(var(--blue-bright))] hover:bg-[hsl(var(--blue-mid))] text-white uppercase tracking-wider text-xs">
              RE-EJECUTAR AUDITORÍA
            </Button>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <KPIStat title="Documentos" value="4" icon={FileText} color="blue" />
            <KPIStat title="Discrepancias" value="2" icon={AlertTriangle} color="amber" />
            <KPIStat title="Riesgo Score" value={`${audit.riskScore}%`} icon={ShieldCheck} color="green" />
            <KPIStat title="Estado" value={audit.status} icon={Clock} color="indigo" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-8">
              <Card className="rounded-xl border border-[hsl(var(--border-default))] shadow-linear bg-[hsl(var(--bg-elevated))] overflow-hidden">
                <CardHeader className="p-8 border-b border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))]">
                  <CardTitle className="text-lg font-bold uppercase tracking-tight">Hallazgos Críticos</CardTitle>
                  <CardDescription className="font-data text-[10px] text-[hsl(var(--text-muted))] uppercase tracking-widest">Análisis automatizado del motor ARKHA Compliance.</CardDescription>
                </CardHeader>
                <CardContent className="p-8 space-y-4">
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

              <Card className="rounded-xl border border-[hsl(var(--border-default))] shadow-linear bg-[hsl(var(--bg-elevated))] overflow-hidden">
                <div className="p-8 border-b border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))] flex justify-between items-center">
                  <h3 className="text-lg font-bold uppercase tracking-tight">Repositorio de Auditoría</h3>
                  <Button variant="ghost" className="text-[hsl(var(--blue-bright))] font-bold text-[10px] uppercase tracking-widest">Añadir Documento</Button>
                </div>
                <CardContent className="p-0">
                  <table className="w-full text-left">
                    <thead className="bg-[hsl(var(--bg-surface))] border-b border-[hsl(var(--border-subtle))]">
                      <tr>
                        <th className="px-8 py-3 text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">Documento</th>
                        <th className="px-8 py-3 text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">Status IA</th>
                        <th className="px-8 py-3 text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[hsl(var(--border-subtle))]">
                      <DocRow name="Mill Test Certificate (MTC)" status="WARNING" />
                      <DocRow name="Comercial Invoice #9982" status="READY" />
                      <DocRow name="Bill of Lading - MSK" status="READY" />
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-4">
              <Card className="rounded-xl border border-[hsl(var(--border-default))] shadow-linear bg-[hsl(var(--bg-elevated))] flex flex-col h-full overflow-hidden">
                <div className="p-8 border-b border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))] flex items-center gap-3">
                  <History className="h-5 w-5 text-[hsl(var(--blue-bright))]" />
                  <h3 className="text-md font-bold uppercase tracking-widest">Historial Vivo</h3>
                </div>
                <CardContent className="p-8 flex-1">
                  <div className="space-y-8">
                    {events && events.length > 0 ? (
                      events.sort((a,b) => b.ts.localeCompare(a.ts)).map((e, i) => (
                        <TimelineEvent key={i} event={e} isLast={i === events.length - 1} />
                      ))
                    ) : (
                      <div className="text-center py-20 opacity-20">
                        <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--text-muted))] mx-auto" />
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
    blue: 'bg-[hsl(var(--blue-dim))] text-[hsl(var(--blue-bright))]',
    amber: 'bg-[hsl(var(--amber-dim))] text-[hsl(var(--amber))]',
    green: 'bg-[hsl(var(--green-dim))] text-[hsl(var(--green))]',
    indigo: 'bg-[hsl(var(--blue-dim))] text-[hsl(var(--blue-bright))]',
  };
  return (
    <Card className="rounded-xl border border-[hsl(var(--border-default))] shadow-linear p-6 bg-[hsl(var(--bg-elevated))]">
      <div className="flex justify-between items-start mb-4">
        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${colors[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <Badge variant="outline" className="font-data text-[8px] text-[hsl(var(--text-muted))] border-[hsl(var(--border-default))] uppercase tracking-[1px]">LIVE</Badge>
      </div>
      <p className="font-data text-2xl font-bold text-[hsl(var(--text-primary))] tracking-tight leading-none mb-1">{value}</p>
      <p className="text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">{title}</p>
    </Card>
  );
}

function FindingItem({ title, desc, severity }: any) {
  const icons: any = {
    ERROR: <XCircle className="h-5 w-5 text-[hsl(var(--red))] mt-1" />,
    WARNING: <AlertTriangle className="h-5 w-5 text-[hsl(var(--amber))] mt-1" />,
    INFO: <ShieldCheck className="h-5 w-5 text-[hsl(var(--blue-bright))] mt-1" />,
  };
  return (
    <div className="flex gap-4 p-5 rounded-lg bg-[hsl(var(--bg-input))] border border-[hsl(var(--border-default))]">
      {icons[severity]}
      <div>
        <p className="text-sm font-bold text-[hsl(var(--text-primary))] uppercase">{title}</p>
        <p className="text-xs text-[hsl(var(--text-secondary))] font-medium mt-1 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

function DocRow({ name, status }: any) {
  const styles: any = {
    READY: 'bg-[hsl(var(--green-dim))] text-[hsl(var(--green))]',
    WARNING: 'bg-[hsl(var(--amber-dim))] text-[hsl(var(--amber))]',
    ERROR: 'bg-[hsl(var(--red-dim))] text-[hsl(var(--red))]',
  };
  return (
    <tr className="group hover:bg-[hsl(var(--bg-surface))] transition-colors">
      <td className="px-8 py-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 bg-[hsl(var(--bg-input))] border border-[hsl(var(--border-default))] rounded-lg flex items-center justify-center text-[hsl(var(--text-muted))] group-hover:text-[hsl(var(--blue-bright))] transition-colors">
            <FileText className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold text-[hsl(var(--text-primary))]">{name}</span>
        </div>
      </td>
      <td className="px-8 py-4">
        <Badge variant="outline" className={`text-[8px] h-5 font-bold border-none uppercase ${styles[status]}`}>{status}</Badge>
      </td>
      <td className="px-8 py-4 text-right">
        <Button variant="ghost" size="icon" className="h-8 w-8 text-[hsl(var(--text-muted))] hover:text-[hsl(var(--blue-bright))]">
          <ExternalLink className="h-4 w-4" />
        </Button>
      </td>
    </tr>
  );
}

function TimelineEvent({ event, isLast }: any) {
  return (
    <div className="flex gap-4 relative">
      {!isLast && <div className="absolute left-[11px] top-6 bottom-[-24px] w-[2px] bg-[hsl(var(--border-subtle))]" />}
      <div className={`h-6 w-6 rounded-full flex items-center justify-center z-10 ${event.level === 'ERROR' ? 'bg-[hsl(var(--red-dim))]' : 'bg-[hsl(var(--bg-surface))]'} border border-[hsl(var(--border-default))]`}>
        <div className={`h-2 w-2 rounded-full ${event.level === 'ERROR' ? 'bg-[hsl(var(--red))]' : 'bg-[hsl(var(--blue-bright))]'}`} />
      </div>
      <div className="space-y-1.5 pb-8">
        <p className="font-data text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">{new Date(event.ts).toLocaleTimeString()}</p>
        <p className="text-xs font-bold text-[hsl(var(--text-primary))] uppercase leading-tight">{event.message}</p>
      </div>
    </div>
  );
}