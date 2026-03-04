'use client';

import React, { useState } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Handshake, 
  Plus, 
  Search, 
  ChevronRight, 
  Loader2, 
  Filter,
  Package,
  Globe,
  DollarSign,
  X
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

export default function OperationsPage() {
  const { user } = useUser();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const router = useRouter();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [step, setStep] = useState(1);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    commodityName: '',
    counterpart: '',
    amount: '',
    transport: 'MARITIME'
  });

  // Gate Pattern Step 1: Resolve user profile
  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [user?.uid, firestore]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  // Gate Pattern Step 2: Only fetch deals if orgId is present
  const dealsRef = useMemoFirebase(() => {
    if (!profile?.orgId) return null;
    return collection(firestore, 'organizations', profile.orgId, 'deals');
  }, [firestore, profile?.orgId]);

  const { data: deals, isLoading: isDealsLoading } = useCollection(dealsRef);

  const filteredDeals = deals?.filter(deal => 
    deal.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    deal.counterpartName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    deal.commodity?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
        amount: parseFloat(formData.amount),
        currency: 'USD',
        transportMode: formData.transport as any,
        createdByUid: user.uid
      });
      
      toast({ title: "Operación Iniciada", description: "El Deal Room ha sido configurado con éxito." });
      setIsWizardOpen(false);
      router.push(`/operations/${dealId}`);
    } catch (e: any) {
      toast({ variant: 'destructive', title: "Error", description: e.message });
    } finally {
      setIsCreating(false);
    }
  };

  if (!user || (user && isProfileLoading)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Sincronizando Operaciones...</p>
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
                <h1 className="text-4xl font-black tracking-tighter text-slate-900 leading-none">Trade Deal Rooms</h1>
                <p className="text-slate-500 font-medium">Gestión centralizada de operaciones para {profile?.orgId}.</p>
              </div>
            </div>
            <Button onClick={() => setIsWizardOpen(true)} className="rounded-2xl h-14 px-8 font-black shadow-lg flex gap-3">
              <Plus className="h-5 w-5" /> INICIAR TRATO
            </Button>
          </header>

          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <Input 
                className="h-14 pl-12 rounded-2xl bg-white border-none shadow-sm font-medium" 
                placeholder="Buscar por ID, empresa o commodity..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button variant="outline" className="h-14 w-14 rounded-2xl border-none shadow-sm bg-white">
              <Filter className="h-5 w-5 text-slate-400" />
            </Button>
          </div>

          <div className="space-y-4">
            {isDealsLoading ? (
              <div className="flex flex-col items-center py-20 gap-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Cargando Deals...</p>
              </div>
            ) : filteredDeals && filteredDeals.length > 0 ? (
              filteredDeals.map((deal) => (
                <DealRow key={deal.id} deal={deal} />
              ))
            ) : (
              <Card className="rounded-[40px] border-dashed border-2 border-slate-200 bg-transparent p-20 text-center">
                <Handshake className="h-12 w-12 text-slate-300 mx-auto mb-6" />
                <h3 className="text-xl font-bold text-slate-900">No hay operaciones activas</h3>
                <p className="text-slate-400 font-medium mt-2 max-w-xs mx-auto">Comienza una nueva negociación comercial verificada en la red ARKHA.</p>
              </Card>
            )}
          </div>
        </div>
      </SidebarInset>

      {/* Wizard Modal */}
      <Dialog open={isWizardOpen} onOpenChange={setIsWizardOpen}>
        <DialogContent className="rounded-[40px] border-none max-w-2xl p-0 overflow-hidden bg-white shadow-2xl">
          <DialogHeader className="p-10 bg-slate-900 text-white flex flex-row items-center justify-between">
            <div className="space-y-1">
              <DialogTitle className="text-2xl font-black uppercase tracking-widest text-primary">Operación Paso {step}</DialogTitle>
              <DialogDescription className="text-slate-400 font-medium italic">Configuración de Deal Room Industrial.</DialogDescription>
            </div>
            <Button variant="ghost" onClick={() => setIsWizardOpen(false)} className="text-slate-400 hover:text-white">
              <X className="h-6 w-6" />
            </Button>
          </DialogHeader>
          
          <div className="p-10 space-y-8">
            {step === 1 ? (
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Título de la Operación</Label>
                  <Input 
                    value={formData.title} 
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    className="h-14 rounded-2xl bg-slate-50 border-none font-bold" 
                    placeholder="Ej: Suministro Acero Q2 - Ternium" 
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Commodity</Label>
                    <Input 
                      value={formData.commodityName} 
                      onChange={(e) => setFormData({...formData, commodityName: e.target.value})}
                      className="h-14 rounded-2xl bg-slate-50 border-none font-bold" 
                      placeholder="Ej: Steel Plates" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Contraparte</Label>
                    <Input 
                      value={formData.counterpart} 
                      onChange={(e) => setFormData({...formData, counterpart: e.target.value})}
                      className="h-14 rounded-2xl bg-slate-50 border-none font-bold" 
                      placeholder="Nombre de la empresa" 
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Monto de Operación (USD)</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <Input 
                      type="number"
                      value={formData.amount} 
                      onChange={(e) => setFormData({...formData, amount: e.target.value})}
                      className="h-14 pl-12 rounded-2xl bg-slate-50 border-none font-bold" 
                      placeholder="0.00" 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Modo de Transporte</Label>
                  <Select value={formData.transport} onValueChange={(v) => setFormData({...formData, transport: v})}>
                    <SelectTrigger className="h-14 rounded-2xl bg-slate-50 border-none font-bold">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="MARITIME">Marítimo (Contenedor/Carga Suelta)</SelectItem>
                      <SelectItem value="TERRESTRIAL">Terrestre (Frontera/Ferrocarril)</SelectItem>
                      <SelectItem value="AIR">Aéreo (Prioritario)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="p-10 border-t border-slate-50 bg-slate-50/30 flex gap-3">
            {step === 2 && (
              <Button variant="outline" onClick={() => setStep(1)} className="rounded-2xl h-14 flex-1 font-bold">ANTERIOR</Button>
            )}
            <Button 
              onClick={step === 1 ? () => setStep(2) : handleCreateDeal} 
              disabled={isCreating}
              className="rounded-2xl h-14 flex-1 font-black shadow-lg"
            >
              {isCreating ? <Loader2 className="h-5 w-5 animate-spin" /> : (step === 1 ? "SIGUIENTE" : "CREAR DEAL ROOM")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DealRow({ deal }: any) {
  const statusColors: any = {
    NEGOTIATION: 'bg-amber-100 text-amber-600',
    FUNDED: 'bg-emerald-100 text-emerald-600',
    IN_TRANSIT: 'bg-blue-100 text-blue-600',
    DELIVERED: 'bg-indigo-100 text-indigo-600',
    SETTLED: 'bg-slate-100 text-slate-600',
  };

  return (
    <Link href={`/operations/${deal.id}`}>
      <Card className="rounded-3xl border-none shadow-sm hover:shadow-xl transition-all duration-300 bg-white group cursor-pointer overflow-hidden">
        <div className="flex items-center p-6 gap-6">
          <div className="h-16 w-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-primary group-hover:text-white transition-all">
            <Handshake className="h-8 w-8" />
          </div>
          
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <span className="text-xs font-black text-slate-400 tracking-widest">#{deal.id.substring(deal.id.length - 4).toUpperCase()}</span>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${statusColors[deal.status] || 'bg-slate-100 text-slate-500'}`}>
                {deal.status}
              </span>
            </div>
            <h3 className="text-lg font-black text-slate-900 group-hover:text-primary transition-colors leading-none">{deal.title}</h3>
            <p className="text-xs text-slate-400 font-medium mt-2 italic">{deal.counterpartName} • {deal.commodity.name}</p>
          </div>

          <div className="text-right hidden md:block">
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Monto</p>
            <p className="text-xl font-black text-slate-900">${deal.amount?.toLocaleString()}</p>
          </div>

          <ChevronRight className="h-6 w-6 text-slate-200 group-hover:text-primary transition-colors" />
        </div>
      </Card>
    </Link>
  );
}
