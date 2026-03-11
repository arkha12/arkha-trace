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
  Anchor
} from "lucide-react";
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger, SidebarProvider } from '@/components/ui/sidebar';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { useRouter } from 'next/navigation';
import { DealWizard } from '@/components/deal-wizard';

const DealRowV1 = memo(function DealRowV1({ deal }: any) {
  const amountUsd = Number(deal.amountUsd || deal.amount || 0);
  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amountUsd);

  return (
    <Link href={`/operations/${deal.id}`}>
      <Card className="rounded-xl border border-[hsl(var(--border-default))] shadow-linear hover:border-[hsl(var(--blue-bright))]/40 transition-all duration-200 bg-[hsl(var(--bg-elevated))] group cursor-pointer overflow-hidden mb-4">
        <div className="flex items-center p-6 gap-6">
          <div className="h-14 w-14 bg-[hsl(var(--bg-input))] rounded-lg flex items-center justify-center border border-[hsl(var(--border-default))] group-hover:bg-[hsl(var(--blue-bright))]/5 transition-all shrink-0">
            <Package className="h-7 w-7 text-[hsl(var(--text-secondary))] group-hover:text-[hsl(var(--blue-bright))]" />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <span className="font-data text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-[1.5px] truncate">
                {deal.commodity?.name || 'COMMODITY'}
              </span>
              <Badge className="bg-[hsl(var(--blue-dim))] text-[hsl(var(--blue-bright))] border-none font-bold text-[10px] h-5 px-3 uppercase tracking-wider">
                {deal.status || 'NEGOCIACIÓN'}
              </Badge>
            </div>
            <h3 className="text-[18px] font-bold text-[hsl(var(--text-primary))] tracking-tight truncate">
              {deal.title || 'Untitled Deal'}
            </h3>
            <p className="text-[12px] text-[hsl(var(--text-muted))] font-medium mt-1 truncate uppercase tracking-[1.5px]">
              COUNTERPART: <span className="text-[hsl(var(--text-secondary))]">{deal.counterpartName || 'NOT ASSIGNED'}</span>
            </p>
          </div>
          
          <div className="text-right hidden sm:block mr-4">
            <p className="text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[1.5px] mb-1">VALOR TOTAL</p>
            <span className="font-data text-[22px] font-semibold text-[hsl(var(--blue-bright))] tracking-tight">{formattedAmount}</span>
          </div>
          
          <ChevronRight className="h-5 w-5 text-[hsl(var(--text-muted))] group-hover:text-[hsl(var(--blue-bright))] transition-colors shrink-0" />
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
        <Loader2 className="h-10 w-10 animate-spin text-[hsl(var(--primary))]" />
        <p className="font-data text-[11px] font-bold text-[hsl(var(--primary))] uppercase tracking-[3px] mt-6">SYNCING TERMINAL</p>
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
                <SidebarTrigger className="h-10 w-10 text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--blue-bright))] mt-1" />
                <div className="space-y-4">
                  <h1 className="text-[32px] font-extrabold tracking-tighter text-[hsl(var(--text-primary))] uppercase">Trade Deal Rooms</h1>
                  <p className="text-[hsl(var(--text-secondary))] font-medium text-sm opacity-60 uppercase tracking-[1.5px]">Gestión centralizada de operaciones para {profile?.orgId}</p>
                </div>
              </div>
              <Button onClick={() => setIsWizardOpen(true)} className="h-11 px-8 bg-[hsl(var(--blue-bright))] hover:bg-[hsl(var(--blue-mid))] text-black font-bold uppercase tracking-wider text-[12px] shadow-lg">
                <Plus className="h-4 w-4 mr-2" /> INICIAR TRATO
              </Button>
            </header>

            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--text-muted))]" />
                <Input 
                  className="h-11 pl-12 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] focus:ring-[hsl(var(--blue-bright))]" 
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
                  <Loader2 className="h-10 w-10 animate-spin text-[hsl(var(--blue-bright))] mb-4" />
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
