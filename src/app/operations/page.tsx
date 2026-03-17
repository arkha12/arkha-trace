'use client';

import React, { useState, useEffect, memo } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from '@/components/ui/badge';
import { 
  Package, 
  Plus, 
  Search, 
  ChevronRight, 
  Loader2, 
  Filter,
  Anchor,
  Clock,
  FileCheck
} from "lucide-react";
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger, SidebarProvider } from '@/components/ui/sidebar';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { useRouter } from 'next/navigation';
import { DealWizard } from '@/components/deal-wizard';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Progress } from '@/components/ui/progress';

const DealRowV1 = memo(function DealRowV1({ deal }: any) {
  const { firestore } = useFirebase();
  const amountUsd = Number(deal.amountUsd || deal.amount || 0);
  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amountUsd);

  // Monitor de progreso documental
  const docsRef = useMemoFirebase(() => {
    if (!deal.orgId || !deal.id) return null;
    return collection(firestore, 'organizations', deal.orgId, 'deals', deal.id, 'documents');
  }, [firestore, deal.orgId, deal.id]);
  const { data: documents } = useCollection(docsRef);

  const readyDocs = documents?.filter(d => d.status === 'READY' || d.status === 'VALIDATED').length || 0;
  const totalDocs = deal.requiredDocs?.length || 5;
  const progressValue = (readyDocs / totalDocs) * 100;

  // Formateo de fecha
  const createDate = deal.createdAt ? new Date(deal.createdAt) : new Date();
  const formattedDate = format(createDate, "d MMM yyyy '·' HH:mm", { locale: es });

  // Mapeo de estilos de estado
  const getStatusStyles = (status: string) => {
    switch(status) {
      case 'CREATED': return 'bg-[#1E293B] text-[#94A3B8]';
      case 'NEGOTIATION': 
      case 'FUNDED': 
      case 'SHIPPING':
        return 'bg-[#1E3A5F] text-[#4F8EF7]';
      case 'SETTLED': 
      case 'COMPLETED':
        return 'bg-[#064E3B] text-[#34D399]';
      case 'REJECTED': return 'bg-[#450A0A] text-[#EF4444]';
      default: return 'bg-[#1E293B] text-[#94A3B8]';
    }
  };

  const statusLabel = deal.status === 'SETTLED' ? 'COMPLETED' : 
                    (deal.status === 'NEGOTIATION' || deal.status === 'FUNDED') ? 'IN_PROGRESS' : 
                    deal.status || 'CREATED';

  return (
    <Link href={`/operations/${deal.id}`}>
      <Card className="rounded-xl border border-[hsl(var(--border-default))] shadow-linear hover:border-l-[3px] hover:border-l-[#4F8EF7] transition-all duration-150 bg-[hsl(var(--bg-elevated))] group cursor-pointer overflow-hidden mb-4 border-l-[3px] border-l-transparent">
        <div className="flex items-center p-6 gap-6">
          <div className="h-14 w-14 bg-[hsl(var(--bg-input))] rounded-lg flex items-center justify-center border border-[hsl(var(--border-default))] group-hover:bg-[#4F8EF7]/5 transition-all shrink-0">
            <Package className="h-7 w-7 text-[#94A3B8] group-hover:text-[#4F8EF7]" />
          </div>
          
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-3">
              <span className="font-data text-[10px] font-bold text-[#94A3B8] uppercase tracking-[1.5px] truncate">
                {deal.commodity?.name || 'COMMODITY'}
              </span>
              <Badge className={`border-none font-bold text-[10px] h-5 px-3 uppercase tracking-wider rounded-[6px] ${getStatusStyles(deal.status || 'CREATED')}`}>
                {statusLabel}
              </Badge>
            </div>
            
            <h3 className="text-[18px] font-bold text-[hsl(var(--text-primary))] tracking-tight truncate leading-tight">
              {deal.title || 'Sin título'}
            </h3>

            <div className="flex flex-col gap-1.5">
              <p className="text-[11px] text-[#94A3B8] font-bold uppercase tracking-[1px] truncate">
                COUNTERPART: <span className="text-[hsl(var(--text-secondary))]">{deal.counterpartName || 'NO ASIGNADA'}</span>
              </p>
              <div className="flex items-center gap-2 text-[11px] text-[#94A3B8] font-medium">
                <Clock className="h-3 w-3" />
                <span>Creado {formattedDate}</span>
              </div>
            </div>

            {/* Barra de progreso documental */}
            <div className="pt-2 max-w-[200px] space-y-1.5">
              <div className="flex justify-between items-center text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
                <span>Progreso Docs</span>
                <span>{readyDocs}/{totalDocs}</span>
              </div>
              <Progress 
                value={progressValue} 
                className="h-1 bg-[hsl(var(--bg-input))] overflow-hidden" 
                indicatorClassName={progressValue === 100 ? "bg-[#34D399]" : "bg-[#4F8EF7]"}
              />
            </div>
          </div>
          
          <div className="text-right hidden sm:block mr-4">
            <p className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-[1.5px] mb-1">VALOR TOTAL</p>
            <span className="font-data text-[22px] font-semibold text-[#4F8EF7] tracking-tight">{formattedAmount}</span>
          </div>
          
          <ChevronRight className="h-5 w-5 text-[#94A3B8] group-hover:text-[#4F8EF7] transition-colors shrink-0" />
        </div>
      </Card>
    </Link>
  );
});

export default function OperationsPage() {
  const { user, isUserLoading } = useUser();
  const { firestore } = useFirebase();
  const router = useRouter();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  const profileRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return doc(firestore, 'userProfiles', user.uid);
  }, [user?.uid, firestore]);
  
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/dashboard');
    }
    if (user && !isProfileLoading && !profile && !isUserLoading) {
      router.push('/dashboard');
    }
  }, [user, isUserLoading, isProfileLoading, profile, router]);

  const dealsRef = useMemoFirebase(() => {
    if (!profile?.orgId) return null;
    return collection(firestore, 'organizations', profile.orgId, 'deals');
  }, [firestore, profile?.orgId]);

  const { data: deals, isLoading: isDealsLoading } = useCollection(dealsRef);

  const filteredDeals = React.useMemo(() => {
    const query = searchQuery.toLowerCase();
    return (deals || []).filter(deal => {
      return (
        (deal.title || '').toLowerCase().includes(query) ||
        (deal.counterpartName || '').toLowerCase().includes(query) ||
        (deal.commodity?.name || '').toLowerCase().includes(query)
      );
    });
  }, [deals, searchQuery]);

  if (isUserLoading || (user && isProfileLoading)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[hsl(var(--bg-canvas))]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="font-data text-[11px] font-bold text-primary uppercase tracking-[3px] mt-6">SYNCING TERMINAL</p>
      </div>
    );
  }

  if (!user || !profile) return null;

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
        <AppSidebar />
        <SidebarInset className="flex-1 overflow-auto">
          <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-12">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-10">
              <div className="flex items-start gap-6">
                <SidebarTrigger className="h-10 w-10 text-[hsl(var(--text-secondary))] hover:text-[#4F8EF7] mt-1" />
                <div className="space-y-4">
                  <h1 className="text-[32px] font-extrabold tracking-tighter text-[hsl(var(--text-primary))] uppercase">Trade Deal Rooms</h1>
                  <p className="text-[hsl(var(--text-secondary))] font-medium text-sm opacity-60 uppercase tracking-[1.5px]">Gestión centralizada de operaciones para {profile?.orgId}</p>
                </div>
              </div>
              <Button onClick={() => setIsWizardOpen(true)} className="h-11 px-8 bg-[#4F8EF7] hover:bg-[#3B6FD4] text-white font-bold uppercase tracking-wider text-[12px] shadow-lg">
                <Plus className="h-4 w-4 mr-2" /> INICIAR TRATO
              </Button>
            </header>

            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--text-muted))]" />
                <Input 
                  className="h-11 pl-12 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] focus:ring-[#4F8EF7]" 
                  placeholder="BUSCAR POR ID, EMPRESA O COMMODITY..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Button variant="outline" className="h-11 px-6 border-[hsl(var(--border-default))] bg-[hsl(var(--bg-surface))] text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--text-primary))] uppercase text-[11px] tracking-widest font-bold">
                <Filter className="h-4 w-4" />
              </Button>
            </div>

            <div className="pb-24">
              {isDealsLoading ? (
                <div className="flex flex-col items-center py-24 gap-4">
                  <Loader2 className="h-10 w-10 animate-spin text-[#4F8EF7] mb-4" />
                  <p className="font-data text-[11px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[3px]">SYNCING LEDGER</p>
                </div>
              ) : filteredDeals && filteredDeals.length > 0 ? (
                filteredDeals.map((deal) => (
                  <DealRowV1 key={deal.id} deal={deal} />
                ))
              ) : (
                <Card className="rounded-xl border-dashed border-2 border-[hsl(var(--border-strong))] bg-transparent p-24 text-center opacity-40">
                  <Anchor className="h-12 w-12 text-[hsl(var(--text-muted))] mx-auto mb-6" />
                  <h3 className="text-xl font-bold text-[hsl(var(--text-primary))] uppercase tracking-widest mb-2">Sin operaciones activas</h3>
                  <p className="text-[hsl(var(--text-muted))] text-sm uppercase tracking-wider">Inicia una nueva negociación comercial verificada.</p>
                </Card>
              )}
            </div>
          </div>
        </SidebarInset>

        <DealWizard 
          isOpen={isWizardOpen} 
          onClose={() => setIsWizardOpen(false)} 
          orgId={profile?.orgId || ''} 
        />
      </div>
    </SidebarProvider>
  );
}
