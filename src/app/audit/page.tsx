'use client';

import React, { useState, useEffect } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  History, 
  Plus, 
  Search, 
  Filter, 
  ChevronRight, 
  Loader2, 
  ShieldCheck, 
  AlertTriangle,
  FileSearch
} from 'lucide-react';
import Link from 'next/link';
import { createAudit } from '@/firebase/firestore/audit-service';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

export default function AuditListPage() {
  const { user } = useUser();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);

  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [user?.uid, firestore]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  useEffect(() => {
    if (user && !isProfileLoading && !profile) {
      router.push('/');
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
      toast({ title: "Auditoría Iniciada", description: "Se ha creado un nuevo expediente de cumplimiento." });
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
        <p className="font-data text-[10px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-widest">Sincronizando Terminal...</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-6 md:p-10 max-w-7xl mx-auto w-full space-y-10">
          
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="h-10 w-10 text-[hsl(var(--text-secondary))]" />
              <div className="space-y-1">
                <h1 className="text-[32px] font-extrabold tracking-tighter text-[hsl(var(--text-primary))] leading-none uppercase">Auditoría Universal</h1>
                <p className="text-[hsl(var(--text-secondary))] font-medium text-sm">Gestión de expedientes y cumplimiento institucional.</p>
              </div>
            </div>
            
            <Button 
              onClick={handleStartAudit} 
              disabled={isCreating}
              className="rounded-lg h-12 px-8 font-bold shadow-lg flex gap-3 bg-[hsl(var(--blue-bright))] hover:bg-[hsl(var(--blue-mid))] text-white uppercase tracking-wider text-xs"
            >
              {isCreating ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
              NUEVA AUDITORÍA
            </Button>
          </header>

          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[hsl(var(--text-muted))]" />
              <Input className="h-12 pl-12 rounded-lg bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] font-medium" placeholder="Buscar por referencia, proveedor o riesgo..." />
            </div>
            <Button variant="outline" className="h-12 w-12 rounded-lg border-[hsl(var(--border-default))] bg-[hsl(var(--bg-surface))]">
              <Filter className="h-5 w-5 text-[hsl(var(--text-secondary))]" />
            </Button>
          </div>

          <div className="space-y-4">
            {isAuditsLoading ? (
              <div className="py-20 flex flex-col items-center">
                <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                <p className="font-data text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">Cargando Expedientes...</p>
              </div>
            ) : audits && audits.length > 0 ? (
              audits.map((audit) => (
                <AuditCard key={audit.id} audit={audit} />
              ))
            ) : (
              <Card className="rounded-xl border-dashed border-2 border-[hsl(var(--border-default))] bg-transparent p-20 text-center">
                <div className="h-20 w-20 bg-[hsl(var(--bg-surface))] rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <FileSearch className="h-10 w-10 text-[hsl(var(--text-muted))]" />
                </div>
                <h3 className="text-xl font-bold text-[hsl(var(--text-primary))] uppercase tracking-tight">Sin Auditorías Activas</h3>
                <p className="text-[hsl(var(--text-muted))] text-sm mt-2 max-w-xs mx-auto uppercase tracking-wide">Comienza una nueva auditoría técnica para validar el cumplimiento de tus operaciones.</p>
              </Card>
            )}
          </div>
        </div>
      </SidebarInset>
    </div>
  );
}

function AuditCard({ audit }: any) {
  const riskStyles: any = {
    LOW: 'bg-[hsl(var(--green-dim))] text-[hsl(var(--green))]',
    MED: 'bg-[hsl(var(--amber-dim))] text-[hsl(var(--amber))]',
    HIGH: 'bg-[hsl(var(--red-dim))] text-[hsl(var(--red))]',
    CRITICAL: 'bg-[hsl(var(--red))] text-white animate-pulse',
  };

  return (
    <Link href={`/audit/${audit.id}`}>
      <Card className="rounded-xl border border-[hsl(var(--border-default))] shadow-linear hover:border-[hsl(var(--blue-bright))]/40 transition-all duration-300 bg-[hsl(var(--bg-elevated))] group cursor-pointer overflow-hidden">
        <div className="flex items-center p-6 gap-6">
          <div className={`h-16 w-16 rounded-lg flex items-center justify-center group-hover:bg-[hsl(var(--blue-bright))]/10 transition-all ${audit.status === 'RUNNING' ? 'bg-[hsl(var(--blue-dim))] text-[hsl(var(--blue-bright))]' : 'bg-[hsl(var(--bg-surface))] text-[hsl(var(--text-muted))] group-hover:text-[hsl(var(--blue-bright))]'}`}>
            {audit.status === 'RUNNING' ? <Loader2 className="h-8 w-8 animate-spin" /> : <ShieldCheck className="h-8 w-8" />}
          </div>
          
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <span className="font-data text-[10px] font-bold uppercase text-[hsl(var(--text-muted))] tracking-widest">{audit.type} AUDIT</span>
              <Badge variant="outline" className={`text-[8px] h-4 font-bold border-none ${riskStyles[audit.riskLevel]}`}>{audit.riskLevel}</Badge>
            </div>
            <h3 className="text-lg font-bold text-[hsl(var(--text-primary))] group-hover:text-[hsl(var(--blue-bright))] transition-colors leading-none uppercase">{audit.title}</h3>
            <p className="font-data text-[10px] text-[hsl(var(--text-muted))] mt-2 uppercase tracking-tighter">ACTUALIZADO: {new Date(audit.updatedAt).toLocaleDateString()}</p>
          </div>

          <div className="text-right">
            <p className="font-data text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest mb-1">Status</p>
            <span className="text-sm font-bold text-[hsl(var(--text-primary))] uppercase">{audit.status}</span>
          </div>

          <ChevronRight className="h-6 w-6 text-[hsl(var(--text-muted))] group-hover:text-[hsl(var(--blue-bright))] transition-colors" />
        </div>
      </Card>
    </Link>
  );
}