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
  X,
  DollarSign,
  TrendingUp,
  Anchor
} from "lucide-react";
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription, 
  DialogFooter 
} from '@/components/ui/dialog';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { createDeal } from '@/firebase/firestore/deal-service';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

const DealRowV1 = memo(function DealRowV1({ deal }: any) {
  const amountUsd = Number(deal.amountUsd || deal.amount || 0);
  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amountUsd);

  return (
    <Link href={`/operations/${deal.id}`}>
      <Card className="rounded-sm border border-border shadow-industrial hover:shadow-glow-amber/10 transition-all duration-300 bg-[#161B26] group cursor-pointer overflow-hidden">
        <div className="flex items-center p-8 gap-8">
          <div className="h-20 w-20 bg-[#0D1117] rounded-sm flex items-center justify-center group-hover:bg-primary transition-all text-secondary group-hover:text-black border border-border shrink-0">
            <Package className="h-10 w-10" />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-3">
              <span className="font-data text-[10px] font-black uppercase text-[#8A9099] tracking-[0.2em] truncate">
                {deal.commodity?.name || 'Commodity'}
              </span>
              <Badge className="bg-primary text-black border-none font-black text-[9px] h-5 px-3 uppercase tracking-widest">
                {deal.status || deal.stage || 'NEGOCIACIÓN'}
              </Badge>
            </div>
            <h3 className="text-2xl font-display font-black text-[#F5F5F0] group-hover:text-primary transition-colors leading-none tracking-tighter truncate">
              {deal.title || 'Sin Título'}
            </h3>
            <div className="flex items-center gap-3 mt-4">
              <TrendingUp className="h-4 w-4 text-[#00D97E]" />
              <p className="text-xs text-[#8A9099] font-medium italic truncate uppercase tracking-widest opacity-60">Contraparte: {deal.counterpartName || 'No definida'}</p>
            </div>
          </div>
          
          <div className="text-right hidden sm:block">
            <p className="font-data text-[10px] font-black text-[#8A9099] uppercase tracking-[0.2em] mb-2">Valor de Operación</p>
            <span className="font-data text-2xl font-black text-primary tracking-tighter">{formattedAmount}</span>
          </div>
          
          <div className="h-12 w-12 rounded-sm flex items-center justify-center bg-[#0D1117] group-hover:bg-primary/10 transition-colors shrink-0">
            <ChevronRight className="h-6 w-6 text-secondary group-hover:text-primary transition-colors" />
          </div>
        </div>
      </Card>
    </Link>
  );
});

export default function OperationsPage() {
  const { user, isUserLoading } = useUser();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const router = useRouter();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    title: '',
    commodityName: '',
    counterpart: '',
    amount: '',
    transport: 'MARITIME'
  });

  const profileRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return doc(firestore, 'userProfiles', user.uid);
  }, [user?.uid, firestore]);
  
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  useEffect(() => {
    if (!isUserLoading && !isProfileLoading && user && !profile) {
      router.push('/');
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

  if (isUserLoading || isProfileLoading || (user && !profile)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0A0A0A] gap-6">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="font-data text-[10px] font-black text-primary uppercase tracking-[0.5em] animate-pulse">SYNCHRONIZING_TERMINAL</p>
      </div>
    );
  }

  const handleCreateDeal = async () => {
    if (!profile?.orgId || !user) return;
    setIsCreating(true);
    try {
      const dealId = await createDeal(firestore, profile.orgId, {
        title: formData.title,
        commodity: {
          name: formData.commodityName,
          category: 'INDUSTRIAL'
        },
        buyerOrgId: profile.orgId,
        sellerOrgId: 'EXTERNAL',
        counterpartName: formData.counterpart,
        amountUsd: parseFloat(formData.amount) || 0,
        currency: 'USD',
        transportMode: formData.transport as any,
        createdByUid: user.uid
      });
      
      toast({ title: "OPERACIÓN INICIADA", description: "DEAL ROOM CONFIGURADO EXITOSAMENTE." });
      setIsWizardOpen(false);
      router.push(`/operations/${dealId}`);
    } catch (e: any) {
      toast({ variant: 'destructive', title: "Error", description: e.message });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-[#0A0A0A] overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-8 md:p-14 max-w-7xl mx-auto w-full space-y-12">
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-10">
            <div className="flex items-center gap-6">
              <SidebarTrigger className="h-12 w-12 text-secondary hover:text-primary transition-colors" />
              <div className="space-y-3">
                <h1 className="text-5xl font-display font-extrabold tracking-tighter text-[#F5F5F0] leading-none uppercase italic">Trade Deal Rooms</h1>
                <p className="text-secondary font-medium text-sm italic opacity-60 uppercase tracking-[0.3em]">Gestión centralizada de operaciones institucionales.</p>
              </div>
            </div>
            <Button onClick={() => setIsWizardOpen(true)} className="rounded-sm h-16 px-12 font-black shadow-glow-amber bg-primary hover:bg-primary/90 text-black uppercase tracking-widest text-xs">
              <Plus className="h-5 w-5 mr-3" /> INICIAR TRATO
            </Button>
          </header>

          <div className="flex gap-6">
            <div className="flex-1 relative">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-6 w-6 text-secondary" />
              <Input 
                className="h-16 pl-14 rounded-sm bg-[#161B26] border-border text-[#F5F5F0] font-data font-bold focus:ring-2 focus:ring-primary/20 placeholder:text-secondary/40" 
                placeholder="BUSCAR POR ID, EMPRESA O COMMODITY..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button variant="outline" className="h-16 w-16 rounded-sm border-border bg-[#161B26] hover:bg-secondary/10 text-secondary">
              <Filter className="h-6 w-6" />
            </Button>
          </div>

          <div className="space-y-6 pb-24">
            {isDealsLoading ? (
              <div className="flex flex-col items-center py-32 gap-6">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="font-data text-[10px] font-black text-secondary uppercase tracking-[0.5em]">SYNCING_LEDGER...</p>
              </div>
            ) : filteredDeals && filteredDeals.length > 0 ? (
              filteredDeals.map((deal) => (
                <DealRowV1 key={deal.id} deal={deal} />
              ))
            ) : (
              <Card className="rounded-sm border-dashed border-2 border-border bg-transparent p-32 text-center">
                <div className="h-24 w-24 bg-[#161B26] rounded-sm flex items-center justify-center mx-auto mb-10 shadow-inner border border-border">
                  <Anchor className="h-12 w-12 text-secondary/30" />
                </div>
                <h3 className="text-2xl font-display font-black text-[#F5F5F0] uppercase tracking-widest mb-4 italic">Sin operaciones activas</h3>
                <p className="text-secondary font-medium max-w-sm mx-auto text-sm uppercase tracking-widest opacity-40 leading-relaxed">Comienza una nueva negociación comercial verificada en la red ARKHA.</p>
              </Card>
            )}
          </div>
        </div>
      </SidebarInset>

      <Dialog open={isWizardOpen} onOpenChange={setIsWizardOpen}>
        <DialogContent className="rounded-sm border-border max-w-2xl p-0 overflow-hidden bg-[#161B26] shadow-industrial">
          <DialogHeader className="p-10 bg-[#0D1117] text-[#F5F5F0] flex flex-row items-center justify-between border-b border-border">
            <div className="space-y-3">
              <DialogTitle className="text-3xl font-display font-extrabold uppercase tracking-tighter text-primary italic">OPERACIÓN PASO {step}</DialogTitle>
              <DialogDescription className="text-secondary font-medium text-[11px] uppercase tracking-[0.3em] opacity-60">Configuración de Deal Room PASO {step} DE 2</DialogDescription>
            </div>
            <Button variant="ghost" onClick={() => setIsWizardOpen(false)} className="text-secondary hover:text-[#F5F5F0] rounded-sm h-12 w-12 p-0">
              <X className="h-7 w-7" />
            </Button>
          </DialogHeader>
          
          <div className="p-12 space-y-10">
            {step === 1 ? (
              <div className="space-y-8">
                <div className="space-y-3">
                  <Label className="text-[11px] font-black uppercase text-secondary tracking-[0.3em] ml-1">Título de la Operación</Label>
                  <Input 
                    value={formData.title} 
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    className="h-16 rounded-sm bg-[#0D1117] border-border text-[#F5F5F0] font-data font-bold px-8 focus:ring-2 focus:ring-primary/20 placeholder:text-secondary/20" 
                    placeholder="EJ: SUMINISTRO ACERO Q2 - TERNIUM" 
                  />
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <Label className="text-[11px] font-black uppercase text-secondary tracking-[0.3em] ml-1">Commodity</Label>
                    <Input 
                      value={formData.commodityName} 
                      onChange={(e) => setFormData({...formData, commodityName: e.target.value})}
                      className="h-16 rounded-sm bg-[#0D1117] border-border text-[#F5F5F0] font-data font-bold px-8 focus:ring-2 focus:ring-primary/20 placeholder:text-secondary/20" 
                      placeholder="EJ: STEEL PLATES" 
                    />
                  </div>
                  <div className="space-y-3">
                    <Label className="text-[11px] font-black uppercase text-secondary tracking-[0.3em] ml-1">Contraparte</Label>
                    <Input 
                      value={formData.counterpart} 
                      onChange={(e) => setFormData({...formData, counterpart: e.target.value})}
                      className="h-16 rounded-sm bg-[#0D1117] border-border text-[#F5F5F0] font-data font-bold px-8 focus:ring-2 focus:ring-primary/20 placeholder:text-secondary/20" 
                      placeholder="NOMBRE DE EMPRESA" 
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="space-y-3">
                  <Label className="text-[11px] font-black uppercase text-secondary tracking-[0.3em] ml-1">Monto de Operación (USD)</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-6 top-1/2 -translate-y-1/2 h-6 w-6 text-primary" />
                    <Input 
                      type="number"
                      value={formData.amount} 
                      onChange={(e) => setFormData({...formData, amount: e.target.value})}
                      className="h-16 pl-14 rounded-sm bg-[#0D1117] border-border text-[#F5F5F0] font-data font-bold focus:ring-2 focus:ring-primary/20" 
                      placeholder="0.00" 
                    />
                  </div>
                </div>
                <div className="space-y-3">
                  <Label className="text-[11px] font-black uppercase text-secondary tracking-[0.3em] ml-1">Modo de Transporte</Label>
                  <Select value={formData.transport} onValueChange={(v) => setFormData({...formData, transport: v})}>
                    <SelectTrigger className="h-16 rounded-sm bg-[#0D1117] border-border text-[#F5F5F0] font-data font-bold px-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-sm border-border bg-[#161B26] text-[#F5F5F0]">
                      <SelectItem value="MARITIME" className="font-bold py-4 uppercase">Marítimo (Contenedor/Carga Suelta)</SelectItem>
                      <SelectItem value="TERRESTRIAL" className="font-bold py-4 uppercase">Terrestre (Frontera/Ferrocarril)</SelectItem>
                      <SelectItem value="AIR" className="font-bold py-4 uppercase">Aéreo (Prioritario)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="p-10 border-t border-border bg-[#0D1117] flex gap-6">
            {step === 2 && (
              <Button variant="outline" onClick={() => setStep(1)} className="rounded-sm h-16 flex-1 font-black border-border bg-background text-secondary hover:text-[#F5F5F0] uppercase tracking-widest text-[10px]">ANTERIOR</Button>
            )}
            <Button 
              onClick={step === 1 ? () => setStep(2) : handleCreateDeal} 
              disabled={isCreating}
              className="rounded-sm h-16 flex-1 font-black shadow-glow-amber bg-primary hover:bg-primary/90 text-black uppercase tracking-widest text-[10px]"
            >
              {isCreating ? <Loader2 className="h-5 w-5 animate-spin" /> : (step === 1 ? "SIGUIENTE" : "CREAR DEAL ROOM")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
