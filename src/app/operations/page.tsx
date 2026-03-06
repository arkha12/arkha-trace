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
      <Card className="rounded-xl border border-border shadow-arkha hover:border-primary/40 transition-all duration-300 bg-[#161B26] group cursor-pointer overflow-hidden mb-4">
        <div className="flex items-center p-6 gap-6">
          <div className="h-16 w-16 bg-[#0D1117] rounded-lg flex items-center justify-center border border-border group-hover:bg-primary/5 transition-all shrink-0">
            <Package className="h-8 w-8 text-[#8A9099] group-hover:text-primary" />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <span className="font-data text-[11px] font-semibold text-[#8A9099] uppercase tracking-[2px] truncate">
                {deal.commodity?.name || 'COMMODITY'}
              </span>
              <Badge className="bg-[#E8A838]/12 text-[#E8A838] border-none font-bold text-[10px] h-5 px-3 uppercase tracking-widest">
                {deal.status || 'NEGOCIACIÓN'}
              </Badge>
            </div>
            <h3 className="text-[18px] font-bold text-[#F5F5F0] tracking-tight truncate">
              {deal.title || 'Untitled Deal'}
            </h3>
            <p className="text-[12px] text-[#8A9099] font-medium mt-1 truncate uppercase tracking-widest opacity-60">
              COUNTERPART: {deal.counterpartName || 'NOT ASSIGNED'}
            </p>
          </div>
          
          <div className="text-right hidden sm:block mr-4">
            <p className="text-[11px] font-semibold text-[#8A9099] uppercase tracking-[2px] mb-1">TOTAL VALUE</p>
            <span className="font-data text-[20px] font-bold text-primary tracking-tight">{formattedAmount}</span>
          </div>
          
          <ChevronRight className="h-6 w-6 text-[#1E2530] group-hover:text-primary transition-colors shrink-0" />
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
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0A0A0A]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="font-data text-[11px] font-bold text-primary uppercase tracking-[3px] mt-6">SYNCING TERMINAL</p>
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
        <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-12">
          <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-10">
            <div className="flex items-start gap-6">
              <SidebarTrigger className="h-12 w-12 text-[#8A9099] hover:text-primary mt-1" />
              <div className="space-y-4">
                <h1 className="text-[32px] font-extrabold tracking-tighter text-[#F5F5F0] uppercase">Trade Deal Rooms</h1>
                <p className="text-[#8A9099] font-medium text-sm italic opacity-60 uppercase tracking-[2px]">Gestión centralizada de operaciones para {profile?.orgId}</p>
              </div>
            </div>
            <Button onClick={() => setIsWizardOpen(true)} className="h-12 px-8 bg-primary hover:bg-primary/90 text-black font-bold uppercase tracking-wider text-[12px] shadow-lg">
              <Plus className="h-4 w-4 mr-2" /> INICIAR TRATO
            </Button>
          </header>

          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#8A9099]" />
              <Input 
                className="h-12 pl-12 bg-[#0D1117] border-border text-[#F5F5F0] focus:ring-primary" 
                placeholder="BUSCAR POR ID, EMPRESA O COMMODITY..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button variant="outline" className="h-12 px-6 border-border bg-[#111318] text-[#8A9099] hover:text-white uppercase text-[11px] tracking-widest font-bold">
              <Filter className="h-5 w-5" />
            </Button>
          </div>

          <div className="pb-24">
            {isDealsLoading ? (
              <div className="flex flex-col items-center py-24 gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="font-data text-[11px] font-bold text-[#8A9099] uppercase tracking-[3px]">SYNCING LEDGER</p>
              </div>
            ) : filteredDeals && filteredDeals.length > 0 ? (
              filteredDeals.map((deal) => (
                <DealRowV1 key={deal.id} deal={deal} />
              ))
            ) : (
              <Card className="rounded-xl border-dashed border-2 border-border bg-transparent p-24 text-center opacity-40">
                <Anchor className="h-12 w-12 text-[#8A9099] mx-auto mb-6" />
                <h3 className="text-xl font-bold text-[#F5F5F0] uppercase tracking-widest mb-2">Sin operaciones activas</h3>
                <p className="text-[#8A9099] text-sm uppercase tracking-wider">Inicia una nueva negociación comercial verificada.</p>
              </Card>
            )}
          </div>
        </div>
      </SidebarInset>

      <Dialog open={isWizardOpen} onOpenChange={setIsWizardOpen}>
        <DialogContent className="p-0 border-border bg-[#161B26] shadow-arkha-modal max-w-lg">
          <DialogHeader className="p-8 bg-[#111318] border-b border-border rounded-t-xl">
            <div className="space-y-2">
              <DialogTitle className="text-2xl font-extrabold uppercase tracking-tighter text-primary">NUEVA OPERACIÓN</DialogTitle>
              <DialogDescription className="text-[#8A9099] font-semibold text-[11px] uppercase tracking-[2px]">CONFIGURACIÓN DE DEAL ROOM • PASO {step} DE 2</DialogDescription>
            </div>
          </DialogHeader>
          
          <div className="p-8 space-y-8">
            {step === 1 ? (
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold uppercase text-[#8A9099] tracking-[2px] ml-1">Título de la Operación</Label>
                  <Input 
                    value={formData.title} 
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    className="h-12 bg-[#0D1117] border-border text-[#F5F5F0] focus:ring-primary" 
                    placeholder="EJ: SUMINISTRO ACERO Q2 - TERNIUM" 
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[11px] font-semibold uppercase text-[#8A9099] tracking-[2px] ml-1">Commodity</Label>
                    <Input 
                      value={formData.commodityName} 
                      onChange={(e) => setFormData({...formData, commodityName: e.target.value})}
                      className="h-12 bg-[#0D1117] border-border text-[#F5F5F0] focus:ring-primary" 
                      placeholder="STEEL PLATES" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[11px] font-semibold uppercase text-[#8A9099] tracking-[2px] ml-1">Contraparte</Label>
                    <Input 
                      value={formData.counterpart} 
                      onChange={(e) => setFormData({...formData, counterpart: e.target.value})}
                      className="h-12 bg-[#0D1117] border-border text-[#F5F5F0] focus:ring-primary" 
                      placeholder="ENTERPRISE NAME" 
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold uppercase text-[#8A9099] tracking-[2px] ml-1">Monto de Operación (USD)</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
                    <Input 
                      type="number"
                      value={formData.amount} 
                      onChange={(e) => setFormData({...formData, amount: e.target.value})}
                      className="h-12 pl-12 bg-[#0D1117] border-border text-[#F5F5F0] focus:ring-primary" 
                      placeholder="0.00" 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold uppercase text-[#8A9099] tracking-[2px] ml-1">Modo de Transporte</Label>
                  <Select value={formData.transport} onValueChange={(v) => setFormData({...formData, transport: v})}>
                    <SelectTrigger className="h-12 bg-[#0D1117] border-border text-[#F5F5F0]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#161B26] border-border text-[#F5F5F0]">
                      <SelectItem value="MARITIME" className="font-bold py-3 uppercase">Marítimo</SelectItem>
                      <SelectItem value="TERRESTRIAL" className="font-bold py-3 uppercase">Terrestre</SelectItem>
                      <SelectItem value="AIR" className="font-bold py-3 uppercase">Aéreo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="p-8 border-t border-border bg-[#111318]/50 flex gap-4">
            {step === 2 && (
              <Button variant="outline" onClick={() => setStep(1)} className="h-12 flex-1 font-bold border-border bg-transparent text-[#8A9099] hover:text-white uppercase tracking-wider text-[11px]">ANTERIOR</Button>
            )}
            <Button 
              onClick={step === 1 ? () => setStep(2) : handleCreateDeal} 
              disabled={isCreating}
              className="h-12 flex-1 bg-primary hover:bg-primary/90 text-black font-bold uppercase tracking-wider text-[11px] shadow-lg"
            >
              {isCreating ? <Loader2 className="h-5 w-5 animate-spin" /> : (step === 1 ? "SIGUIENTE" : "CREAR DEAL ROOM")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
