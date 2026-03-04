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
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-50 gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Sincronizando Terminal...</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-6 md:p-10 max-w-7xl mx-auto w-full space-y-10">
          
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="h-10 w-10 text-slate-400" />
              <div className="space-y-1">
                <h1 className="text-4xl font-black tracking-tighter text-slate-900 leading-none">Auditoría Universal</h1>
                <p className="text-slate-500 font-medium">Gestión de expedientes y cumplimiento institucional.</p>
              </div>
            </div>
            
            <Button 
              onClick={handleStartAudit} 
              disabled={isCreating}
              className="rounded-2xl h-14 px-8 font-black shadow-lg flex gap-3"
            >
              {isCreating ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
              NUEVA AUDITORÍA
            </Button>
          </header>

          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <Input className="h-14 pl-12 rounded-2xl bg-white border-none shadow-sm font-medium" placeholder="Buscar por referencia, proveedor o riesgo..." />
            </div>
            <Button variant="outline" className="h-14 w-14 rounded-2xl border-none shadow-sm bg-white">
              <Filter className="h-5 w-5 text-slate-400" />
            </Button>
          </div>

          <div className="space-y-4">
            {isAuditsLoading ? (
              <div className="py-20 flex flex-col items-center">
                <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Cargando Expedientes...</p>
              </div>
            ) : audits && audits.length > 0 ? (
              audits.map((audit) => (
                <AuditCard key={audit.id} audit={audit} />
              ))
            ) : (
              <Card className="rounded-[40px] border-dashed border-2 border-slate-200 bg-transparent p-20 text-center">
                <div className="h-20 w-20 bg-slate-100 rounded-[30px] flex items-center justify-center mx-auto mb-6">
                  <FileSearch className="h-10 w-10 text-slate-300" />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Sin Auditorías Activas</h3>
                <p className="text-slate-400 font-medium mt-2 max-w-xs mx-auto">Comienza una nueva auditoría técnica para validar el cumplimiento de tus operaciones.</p>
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
    LOW: 'bg-emerald-50 text-emerald-600',
    MED: 'bg-amber-50 text-amber-600',
    HIGH: 'bg-rose-50 text-rose-600',
    CRITICAL: 'bg-rose-500 text-white animate-pulse',
  };

  return (
    <Link href={`/audit/${audit.id}`}>
      <Card className="rounded-3xl border-none shadow-sm hover:shadow-xl transition-all duration-300 bg-white group cursor-pointer overflow-hidden">
        <div className="flex items-center p-6 gap-6">
          <div className={`h-16 w-16 rounded-2xl flex items-center justify-center group-hover:bg-primary transition-all ${audit.status === 'RUNNING' ? 'bg-primary/10 text-primary' : 'bg-slate-50 text-slate-400 group-hover:text-white'}`}>
            {audit.status === 'RUNNING' ? <Loader2 className="h-8 w-8 animate-spin" /> : <ShieldCheck className="h-8 w-8" />}
          </div>
          
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{audit.type} AUDIT</span>
              <Badge variant="outline" className={`text-[8px] h-4 font-black ${riskStyles[audit.riskLevel]}`}>{audit.riskLevel}</Badge>
            </div>
            <h3 className="text-lg font-black text-slate-900 group-hover:text-primary transition-colors leading-none">{audit.title}</h3>
            <p className="text-xs text-slate-400 font-medium mt-2 italic">Actualizado: {new Date(audit.updatedAt).toLocaleDateString()}</p>
          </div>

          <div className="text-right">
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Status</p>
            <span className="text-sm font-black text-slate-900">{audit.status}</span>
          </div>

          <ChevronRight className="h-6 w-6 text-slate-200 group-hover:text-primary transition-colors" />
        </div>
      </Card>
    </Link>
  );
}
