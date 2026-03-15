'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, useFirebase, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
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
  XCircle,
  Clock,
  ExternalLink
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useLanguage } from '@/components/language-context';

export default function AuditDetailPage() {
  const { auditId } = useParams();
  const { user } = useUser();
  const { firestore } = useFirebase();
  const router = useRouter();
  const { t } = useLanguage();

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
      <SidebarProvider>
        <div className="flex min-h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
          <AppSidebar />
          <SidebarInset className="flex-1 p-10 space-y-8 animate-pulse">
            <Skeleton className="h-12 w-64 rounded-xl" />
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Skeleton className="h-32 rounded-xl" />
              <Skeleton className="h-32 rounded-xl" />
              <Skeleton className="h-32 rounded-xl" />
              <Skeleton className="h-32 rounded-xl" />
            </div>
            <Skeleton className="h-96 rounded-xl" />
          </SidebarInset>
        </div>
      </SidebarProvider>
    );
  }

  if (!audit) {
    return (
      <SidebarProvider>
        <div className="flex min-h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
          <AppSidebar />
          <SidebarInset className="flex-1 flex flex-col items-center justify-center gap-6">
            <h1 className="text-2xl font-extrabold text-[hsl(var(--foreground))] uppercase tracking-tighter">{t.audit.detail.notFound}</h1>
            <Button onClick={() => router.push('/audit')} className="bg-primary text-white font-bold h-11 px-10 rounded-lg uppercase tracking-wider text-xs">{t.audit.detail.back}</Button>
          </SidebarInset>
        </div>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
        <AppSidebar />
        <SidebarInset className="flex-1 overflow-auto">
          <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-12">
            
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
              <div className="flex items-center gap-8">
                <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-lg h-10 w-10 hover:bg-primary/5 text-primary">
                  <ArrowLeft className="h-6 w-6" />
                </Button>
                <div className="space-y-2">
                  <div className="flex items-center gap-4">
                    <h1 className="text-[32px] font-extrabold tracking-tighter text-[hsl(var(--foreground))] uppercase leading-none">{audit.title}</h1>
                    <Badge className={`rounded-md px-4 h-6 font-bold uppercase tracking-widest text-[10px] ${audit.riskLevel === 'CRITICAL' ? 'bg-[hsl(var(--red))] text-white' : 'bg-[rgba(52,211,153,0.1)] text-[hsl(var(--green))]'}`}>
                      {audit.riskLevel}
                    </Badge>
                  </div>
                  <p className="font-data text-[10px] text-[hsl(var(--text-muted))] uppercase tracking-widest">ID: {audit.id.toUpperCase()}</p>
                </div>
              </div>
              <Button className="rounded-lg h-12 px-8 font-bold shadow-lg bg-primary hover:bg-primary/90 text-white uppercase tracking-wider text-[11px]">
                {t.audit.detail.reexecute}
              </Button>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <KPIStat title={t.dealRoom.library.colDoc} value="4" icon={FileText} color="blue" />
              <KPIStat title={t.compliance.results.discrepancies} value="2" icon={AlertTriangle} color="amber" />
              <KPIStat title="Risk Score" value={`${audit.riskScore}%`} icon={ShieldCheck} color="green" />
              <KPIStat title={t.audit.card.status} value={audit.status} icon={Clock} color="indigo" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-20">
              <div className="lg:col-span-8 space-y-10">
                <Card className="rounded-xl border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-elevated))] overflow-hidden">
                  <CardHeader className="p-8 border-b border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))]">
                    <CardTitle className="text-lg font-bold uppercase tracking-tight">{t.audit.detail.findings}</CardTitle>
                    <CardDescription className="text-[11px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">{t.audit.detail.findingsDesc}</CardDescription>
                  </CardHeader>
                  <CardContent className="p-8 space-y-4">
                    <FindingItem 
                      title="Chemical Composition Deviation" 
                      desc="Reported Carbon content (0.28%) exceeds the ASTM A36 limit (0.26%)." 
                      severity="ERROR"
                    />
                    <FindingItem 
                      title="Heat Number Legibility" 
                      desc="Low resolution certificate affects the precision of the automated heat number extraction." 
                      severity="WARNING"
                    />
                  </CardContent>
                </Card>

                <Card className="rounded-xl border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-elevated))] overflow-hidden">
                  <div className="p-8 border-b border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))] flex justify-between items-center">
                    <h3 className="text-lg font-bold uppercase tracking-tight">{t.audit.detail.repo}</h3>
                    <Button variant="ghost" className="text-primary font-bold text-[11px] uppercase tracking-widest">{t.audit.detail.addDoc}</Button>
                  </div>
                  <CardContent className="p-0">
                    <table className="w-full text-left">
                      <thead className="bg-[hsl(var(--bg-surface))] border-b border-[hsl(var(--border-subtle))]">
                        <tr>
                          <th className="px-8 py-3 text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">Document</th>
                          <th className="px-8 py-3 text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">AI Status</th>
                          <th className="px-8 py-3 text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest text-right">Actions</th>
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
                <Card className="rounded-xl border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-elevated))] flex flex-col h-full overflow-hidden">
                  <div className="p-8 border-b border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))] flex items-center gap-4">
                    <History className="h-5 w-5 text-primary" />
                    <h3 className="text-md font-bold uppercase tracking-widest">{t.audit.detail.history}</h3>
                  </div>
                  <CardContent className="p-8 flex-1">
                    <div className="space-y-8">
                      {events && events.length > 0 ? (
                        events.sort((a,b) => b.ts.localeCompare(a.ts)).map((e, i) => (
                          <TimelineEvent key={i} event={e} isLast={i === events.length - 1} />
                        ))
                      ) : (
                        <div className="text-center py-20 opacity-20">
                          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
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
    </SidebarProvider>
  );
}

function KPIStat({ title, value, icon: Icon, color }: any) {
  const colors: any = {
    blue: 'bg-primary/10 text-primary',
    amber: 'bg-[rgba(245,158,11,0.1)] text-[hsl(var(--amber))]',
    green: 'bg-[rgba(52,211,153,0.1)] text-[hsl(var(--green))]',
    indigo: 'bg-primary/10 text-primary',
  };
  return (
    <Card className="rounded-xl border border-[hsl(var(--border-strong))] shadow-linear p-6 bg-[hsl(var(--bg-elevated))]">
      <div className="flex justify-between items-start mb-4">
        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${colors[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <Badge variant="outline" className="font-data text-[8px] text-[hsl(var(--text-muted))] border-[hsl(var(--border-default))] uppercase tracking-[1px]">LIVE</Badge>
      </div>
      <p className="font-data text-2xl font-bold text-[hsl(var(--foreground))] tracking-tight leading-none mb-1">{value}</p>
      <p className="text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">{title}</p>
    </Card>
  );
}

function FindingItem({ title, desc, severity }: any) {
  const icons: any = {
    ERROR: <XCircle className="h-5 w-5 text-[hsl(var(--red))] mt-1" />,
    WARNING: <AlertTriangle className="h-5 w-5 text-[hsl(var(--amber))] mt-1" />,
    INFO: <ShieldCheck className="h-5 w-5 text-primary mt-1" />,
  };
  return (
    <div className="flex gap-4 p-5 rounded-lg bg-[hsl(var(--bg-input))] border border-[hsl(var(--border-strong))]">
      {icons[severity]}
      <div>
        <p className="text-sm font-bold text-[hsl(var(--foreground))] uppercase">{title}</p>
        <p className="text-xs text-[hsl(var(--text-secondary))] font-medium mt-1 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

function DocRow({ name, status }: any) {
  const styles: any = {
    READY: 'bg-[rgba(52,211,153,0.1)] text-[hsl(var(--green))]',
    WARNING: 'bg-[rgba(245,158,11,0.1)] text-[hsl(var(--amber))]',
    ERROR: 'bg-[rgba(248,113,113,0.1)] text-[hsl(var(--red))]',
  };
  return (
    <tr className="group hover:bg-[hsl(var(--bg-surface))] transition-colors">
      <td className="px-8 py-4">
        <div className="flex items-center gap-4">
          <div className="h-9 w-9 bg-[hsl(var(--bg-input))] border border-[hsl(var(--border-strong))] rounded-lg flex items-center justify-center text-[hsl(var(--text-muted))] group-hover:text-primary transition-colors">
            <FileText className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold text-[hsl(var(--foreground))]">{name}</span>
        </div>
      </td>
      <td className="px-8 py-4">
        <Badge variant="outline" className={`text-[8px] h-5 font-bold border-none uppercase ${styles[status]}`}>{status}</Badge>
      </td>
      <td className="px-8 py-4 text-right">
        <Button variant="ghost" size="icon" className="h-8 w-8 text-[hsl(var(--text-muted))] hover:text-primary">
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
      <div className={`h-6 w-6 rounded-full flex items-center justify-center z-10 ${event.level === 'ERROR' ? 'bg-[rgba(248,113,113,0.1)]' : 'bg-[hsl(var(--bg-surface))]'} border border-[hsl(var(--border-strong))]`}>
        <div className={`h-2 w-2 rounded-full ${event.level === 'ERROR' ? 'bg-[hsl(var(--red))]' : 'bg-primary'}`} />
      </div>
      <div className="space-y-1.5 pb-8">
        <p className="font-data text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">{new Date(event.ts).toLocaleTimeString()}</p>
        <p className="text-[12px] font-bold text-[hsl(var(--foreground))] uppercase leading-tight">{event.message}</p>
      </div>
    </div>
  );
}