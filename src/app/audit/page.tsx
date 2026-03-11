'use client';

import React, { useState, useEffect } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger, SidebarProvider } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, 
  Search, 
  Filter, 
  ChevronRight, 
  Loader2, 
  ShieldCheck, 
  FileSearch
} from 'lucide-react';
import Link from 'next/link';
import { createAudit } from '@/firebase/firestore/audit-service';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/language-context';

export default function AuditListPage() {
  const { user } = useUser();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const router = useRouter();
  const { t } = useLanguage();
  const [isCreating, setIsCreating] = useState(false);

  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [user?.uid, firestore]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  useEffect(() => {
    if (user && !isProfileLoading && !profile) {
      router.push('/dashboard');
    }
    if (!user && !isProfileLoading) {
      router.push('/dashboard');
    }
  }, [user, isProfileLoading, profile, router]);

  const auditsRef = useMemoFirebase(() => {
    if (!profile?.orgId) return null;
    return collection(firestore, 'organizations', profile.orgId, 'audits');
  }, [firestore, profile?.orgId]);

  const { data: audits, isLoading: isAuditsLoading } = useCollection(auditsRef);

  const handleStartAudit = async () => {
    if (!profile?.orgId || !user) return;
    setIsCreating(true);
    try {
      const auditId = await createAudit(firestore, {
        title: `AUDIT-REF-${Math.random().toString(36).substring(2, 5).toUpperCase()}`,
        type: 'DEAL',
        orgId: profile.orgId,
        createdByUid: user.uid
      });
      toast({ title: t.dashboard.synced, description: "OK" });
      router.push(`/audit/${auditId}`);
    } catch (e: any) {
      toast({ variant: 'destructive', title: "Error", description: e.message });
    } finally {
      setIsCreating(false);
    }
  };

  if (!user || isProfileLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[hsl(var(--bg-base))] gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="font-data text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-widest">{t.common.syncing}</p>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
        <AppSidebar />
        <SidebarInset className="flex-1 overflow-auto">
          <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-12">
            
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-10">
              <div className="flex items-start gap-6">
                <SidebarTrigger className="h-10 w-10 text-[hsl(var(--text-secondary))] hover:text-primary mt-1" />
                <div className="space-y-4">
                  <h1 className="text-[32px] font-extrabold tracking-tighter text-[hsl(var(--foreground))] uppercase">{t.audit.title}</h1>
                  <p className="text-[hsl(var(--text-secondary))] font-bold text-sm italic opacity-60 uppercase tracking-[2px]">{t.audit.subtitle}</p>
                </div>
              </div>
              
              <Button 
                onClick={handleStartAudit} 
                disabled={isCreating}
                className="rounded-lg h-12 px-8 font-bold shadow-lg flex gap-3 bg-[hsl(var(--blue-bright))] hover:bg-[hsl(var(--blue-mid))] text-white uppercase tracking-wider text-xs"
              >
                {isCreating ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
                {t.audit.newBtn}
              </Button>
            </header>

            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[hsl(var(--text-muted))]" />
                <Input className="h-12 pl-12 rounded-lg bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] font-medium uppercase text-[11px] tracking-wider" placeholder={t.audit.search} />
              </div>
              <Button variant="outline" className="h-12 w-12 rounded-lg border-[hsl(var(--border-default))] bg-[hsl(var(--bg-surface))]">
                <Filter className="h-5 w-5 text-[hsl(var(--text-secondary))]" />
              </Button>
            </div>

            <div className="space-y-4 pb-20">
              {isAuditsLoading ? (
                <div className="py-24 flex flex-col items-center">
                  <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                  <p className="font-data text-[11px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">{t.common.syncing}</p>
                </div>
              ) : audits && audits.length > 0 ? (
                audits.map((audit) => (
                  <AuditCard key={audit.id} audit={audit} labels={t.audit.card} />
                ))
              ) : (
                <Card className="rounded-xl border-dashed border-2 border-[hsl(var(--border-default))] bg-transparent p-24 text-center opacity-40">
                  <div className="h-20 w-20 bg-[hsl(var(--bg-surface))] rounded-2xl flex items-center justify-center mx-auto mb-6 border border-[hsl(var(--border-default))]">
                    <FileSearch className="h-10 w-10 text-[hsl(var(--text-muted))]" />
                  </div>
                  <h3 className="text-xl font-bold text-[hsl(var(--text-primary))] uppercase tracking-tight">{t.audit.noAudits}</h3>
                  <p className="text-[hsl(var(--text-muted))] text-sm mt-2 max-w-xs mx-auto uppercase tracking-wide">{t.audit.noAuditsDesc}</p>
                </Card>
              )}
            </div>
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

function AuditCard({ audit, labels }: any) {
  const riskStyles: any = {
    LOW: 'bg-[rgba(52,211,153,0.1)] text-[hsl(var(--green))]',
    MED: 'bg-[rgba(245,158,11,0.1)] text-[hsl(var(--amber))]',
    HIGH: 'bg-[rgba(248,113,113,0.1)] text-[hsl(var(--red))]',
    CRITICAL: 'bg-[hsl(var(--red))] text-white animate-pulse',
  };

  return (
    <Link href={`/audit/${audit.id}`}>
      <Card className="rounded-xl border border-[hsl(var(--border-default))] shadow-linear hover:border-primary/40 transition-all duration-300 bg-[hsl(var(--bg-elevated))] group cursor-pointer overflow-hidden">
        <div className="flex items-center p-6 gap-6">
          <div className={`h-16 w-16 rounded-lg flex items-center justify-center transition-all ${audit.status === 'RUNNING' ? 'bg-primary/10 text-primary animate-pulse' : 'bg-[hsl(var(--bg-surface))] text-[hsl(var(--text-muted))] group-hover:text-primary border border-[hsl(var(--border-default))]'}`}>
            <ShieldCheck className="h-8 w-8" />
          </div>
          
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <span className="font-data text-[10px] font-bold uppercase text-[hsl(var(--text-muted))] tracking-widest">{audit.type} AUDIT</span>
              <Badge variant="outline" className={`text-[8px] h-4 font-bold border-none ${riskStyles[audit.riskLevel]}`}>{audit.riskLevel}</Badge>
            </div>
            <h3 className="text-lg font-bold text-[hsl(var(--text-primary))] group-hover:text-primary transition-colors leading-none uppercase tracking-tight">{audit.title}</h3>
            <p className="font-data text-[10px] text-[hsl(var(--text-muted))] mt-2 uppercase tracking-tighter">{labels.updated}: {new Date(audit.updatedAt).toLocaleDateString()}</p>
          </div>

          <div className="text-right hidden sm:block mr-6">
            <p className="font-data text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest mb-1">{labels.status}</p>
            <span className="text-sm font-bold text-[hsl(var(--text-primary))] uppercase">{audit.status}</span>
          </div>

          <ChevronRight className="h-6 w-6 text-[hsl(var(--text-muted))] group-hover:text-primary transition-colors" />
        </div>
      </Card>
    </Link>
  );
}
