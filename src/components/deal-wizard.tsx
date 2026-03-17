'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription, 
  DialogFooter 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Loader2, 
  DollarSign, 
  Search, 
  Factory, 
  Construction, 
  Zap, 
  Settings, 
  Leaf,
  ChevronDown,
  Check
} from 'lucide-react';
import { createDeal } from '@/firebase/firestore/deal-service';
import { useFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/language-context';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

export interface DealWizardProps {
  isOpen: boolean;
  onClose: () => void;
  orgId: string;
  initialData?: {
    title?: string;
    commodityName?: string;
    counterpart?: string;
    amount?: string | number;
    transport?: string;
    commodityId?: string;
    sourceMarketplace?: boolean;
  };
}

const COMMODITIES_CATALOG = [
  {
    category: "METALES",
    icon: Factory,
    items: [
      { name: "Acero Estructural (ASTM A36)", type: "STEEL" },
      { name: "Acero Rolado en Caliente (HRC)", type: "STEEL" },
      { name: "Varilla Corrugada G60", type: "STEEL" },
      { name: "Placa A572", type: "STEEL" },
      { name: "Tubo Estructural A500", type: "STEEL" },
      { name: "Aluminio", type: "STEEL" },
      { name: "Cobre", type: "STEEL" }
    ]
  },
  {
    category: "CONSTRUCCIÓN",
    icon: Construction,
    items: [
      { name: "Clinker", type: "CLINKER" },
      { name: "Cemento Portland", type: "CLINKER" },
      { name: "Asfalto", type: "CLINKER" },
      { name: "Áridos/Grava", type: "CLINKER" }
    ]
  },
  {
    category: "ENERGÍA",
    icon: Zap,
    items: [
      { name: "Petróleo Crudo", type: "ENERGY" },
      { name: "Gas Natural", type: "ENERGY" },
      { name: "Combustóleo", type: "ENERGY" }
    ]
  },
  {
    category: "MAQUINARIA",
    icon: Settings,
    items: [
      { name: "Maquinaria Industrial", type: "MACHINERY" },
      { name: "Equipos de Construcción", type: "MACHINERY" },
      { name: "Maquinaria Agrícola", type: "MACHINERY" }
    ]
  },
  {
    category: "AGROINDUSTRIAL",
    icon: Leaf,
    items: [
      { name: "Granos (Maíz, Trigo, Sorgo)", type: "AGRO" },
      { name: "Aceites Vegetales", type: "AGRO" },
      { name: "Azúcar", type: "AGRO" }
    ]
  }
];

export function DealWizard({ isOpen, onClose, orgId, initialData }: DealWizardProps) {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  const { t } = useLanguage();
  
  const [step, setStep] = useState(1);
  const [isCreating, setIsCreating] = useState(false);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const selectorRef = useRef<HTMLDivElement>(null);
  
  const [formData, setFormData] = useState({
    title: '',
    commodityName: '',
    commodityType: 'GENERIC',
    counterpart: '',
    amount: '',
    transport: 'MARITIME'
  });

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (selectorRef.current && !selectorRef.current.contains(event.target as Node)) {
        setIsSelectorOpen(false);
      }
    }
    if (isSelectorOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isSelectorOpen]);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      if (initialData) {
        setFormData({
          title: initialData.title || '',
          commodityName: initialData.commodityName || '',
          commodityType: 'STEEL',
          counterpart: initialData.counterpart || '',
          amount: initialData.amount?.toString() || '',
          transport: initialData.transport || 'MARITIME'
        });
      } else {
        setFormData({
          title: '',
          commodityName: '',
          commodityType: 'GENERIC',
          counterpart: '',
          amount: '',
          transport: 'MARITIME'
        });
      }
    }
  }, [isOpen, initialData]);

  const filteredCatalog = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return COMMODITIES_CATALOG;
    return COMMODITIES_CATALOG.map(cat => ({
      ...cat,
      items: cat.items.filter(i => i.name.toLowerCase().includes(query))
    })).filter(cat => cat.items.length > 0);
  }, [searchQuery]);

  const handleCreateDeal = async () => {
    if (!orgId || !user) return;
    
    if (!formData.title || !formData.commodityName) {
      toast({ 
        variant: 'destructive', 
        title: "DATOS REQUERIDOS", 
        description: "Debes asignar un título y seleccionar un commodity." 
      });
      return;
    }

    setIsCreating(true);
    try {
      const dealId = await createDeal(firestore, orgId, {
        title: formData.title,
        commodity: {
          name: formData.commodityName,
          category: 'INDUSTRIAL',
          type: formData.commodityType
        },
        buyerOrgId: orgId,
        sellerOrgId: 'EXTERNAL',
        counterpartName: formData.counterpart || 'TBD',
        amountUsd: parseFloat(formData.amount) || 0,
        currency: 'USD',
        transportMode: formData.transport as any,
        createdByUid: user.uid,
        sourceMarketplace: !!initialData?.sourceMarketplace,
        commodityId: initialData?.commodityId || null
      });
      
      toast({ title: t.dashboard.synced, description: "OPERACIÓN REGISTRADA EN EL LEDGER" });
      onClose();
      router.push(`/operations/${dealId}`);
    } catch (e: any) {
      toast({ variant: 'destructive', title: "ERROR_FIREBASE", description: e.message });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="p-0 border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-overlay))] shadow-modal max-w-lg overflow-visible">
        <DialogHeader className="p-8 bg-[hsl(var(--bg-surface))] border-b border-[hsl(var(--border-subtle))]">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <DialogTitle className="text-2xl font-extrabold uppercase tracking-tighter text-primary">
                {t.wizard?.title || 'NUEVA OPERACIÓN'}
              </DialogTitle>
              <DialogDescription className="text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[3px]">
                {t.wizard?.subtitle?.replace('{step}', step.toString()) || `PASO ${step} DE 2`}
              </DialogDescription>
            </div>
            <Badge variant="outline" className="h-6 bg-primary/10 text-primary border-primary/20 font-data text-[9px]">LOCAL_DEV V1.1</Badge>
          </div>
        </DialogHeader>
        
        <div className="p-8 space-y-8 bg-[hsl(var(--bg-overlay))]">
          {step === 1 ? (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[2px] ml-1">
                  {t.wizard?.fields?.title}
                </Label>
                <Input 
                  value={formData.title} 
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="h-12 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] focus:ring-primary font-semibold" 
                  placeholder={t.wizard?.fields?.titlePlaceholder} 
                />
              </div>

              <div className="space-y-2 relative" ref={selectorRef}>
                <Label className="text-[10px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[2px] ml-1">
                  {t.wizard?.fields?.commodity}
                </Label>
                
                <Button 
                  type="button"
                  variant="outline" 
                  onClick={() => {
                    setIsSelectorOpen(!isSelectorOpen);
                    if (!isSelectorOpen) setSearchQuery('');
                  }}
                  className="w-full h-12 justify-between bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] hover:bg-[hsl(var(--bg-surface))] px-4 font-semibold group text-left"
                >
                  <span className="truncate">
                    {formData.commodityName || t.wizard?.fields?.commodityPlaceholder || 'Seleccionar commodity...'}
                  </span>
                  <ChevronDown className={cn("h-4 w-4 opacity-50 shrink-0 group-hover:text-primary transition-all", isSelectorOpen && "rotate-180")} />
                </Button>

                {isSelectorOpen && (
                  <div className="absolute top-full left-0 w-full mt-2 z-[9999] bg-white dark:bg-[#0D1117] border border-[#4F8EF7] shadow-[0_8px_24px_rgba(79,142,247,0.15)] rounded-[8px] overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150 max-h-[320px] flex flex-col">
                    <div className="p-4 border-b border-[#4F8EF7]/20 bg-white dark:bg-[#0D1117] shrink-0">
                      <div className="flex items-center gap-3 px-3 h-10 bg-[#F7FAFF] dark:bg-[#1A2030] rounded-md border border-[#4F8EF7]">
                        <Search className="h-4 w-4 text-[#4F8EF7]" />
                        <input 
                          className="flex-1 bg-transparent border-none outline-none text-[11px] font-bold uppercase text-[#1A202C] dark:text-[#E2E8F0] placeholder:text-[#A0AEC0]/50 w-full"
                          placeholder="FILTRAR POR NOMBRE..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          autoFocus
                        />
                      </div>
                    </div>
                    <ScrollArea className="flex-1 overflow-y-auto">
                      {filteredCatalog.length > 0 ? (
                        filteredCatalog.map((cat) => (
                          <div key={cat.category} className="p-2">
                            <div className="flex items-center gap-2 px-3 py-2 mb-1">
                              <cat.icon className="h-3.5 w-3.5 text-[#4F8EF7]" />
                              <span className="text-[11px] font-bold text-[#4F8EF7] uppercase tracking-[0.1em]">
                                {cat.category}
                              </span>
                            </div>
                            <div className="space-y-0.5">
                              {cat.items.map((item) => (
                                <button
                                  key={item.name}
                                  type="button"
                                  onClick={() => {
                                    setFormData({ 
                                      ...formData, 
                                      commodityName: item.name, 
                                      commodityType: item.type 
                                    });
                                    setIsSelectorOpen(false);
                                    setSearchQuery('');
                                  }}
                                  className={cn(
                                    "w-full flex items-center justify-between px-4 py-2.5 rounded-md text-[11px] font-bold uppercase transition-all duration-200",
                                    formData.commodityName === item.name 
                                      ? "bg-[#EBF4FF] dark:bg-[#4F8EF7] text-[#4F8EF7] dark:text-white" 
                                      : "text-[#1A202C] dark:text-[#E2E8F0] hover:bg-[#EBF4FF] dark:hover:bg-[#4F8EF7] hover:text-[#4F8EF7] dark:hover:text-white"
                                  )}
                                >
                                  <span className="font-['Plus_Jakarta_Sans'] truncate text-left">{item.name}</span>
                                  {formData.commodityName === item.name && <Check className="h-3.5 w-3.5 text-[#4F8EF7] dark:text-white shrink-0 ml-2" />}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="py-10 text-center">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#A0AEC0]">Sin resultados</p>
                        </div>
                      )}
                    </ScrollArea>
                  </div>
                )}
              </div>
              
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[2px] ml-1">
                  {t.wizard?.fields?.counterpart}
                </Label>
                <Input 
                  value={formData.counterpart} 
                  onChange={(e) => setFormData({...formData, counterpart: e.target.value})}
                  className="h-12 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] focus:ring-primary font-semibold" 
                  placeholder={t.wizard?.fields?.counterpartPlaceholder} 
                />
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[2px] ml-1">
                  {t.wizard?.fields?.amount}
                </Label>
                <div className="relative">
                  <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
                  <Input 
                    type="number"
                    value={formData.amount} 
                    onChange={(e) => setFormData({...formData, amount: e.target.value})}
                    className="h-14 pl-12 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-2xl font-data font-bold text-primary focus:ring-primary" 
                    placeholder="0.00" 
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[2px] ml-1">
                  {t.wizard?.fields?.transport}
                </Label>
                <Select value={formData.transport} onValueChange={(v) => setFormData({...formData, transport: v})}>
                  <SelectTrigger className="h-12 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] font-bold uppercase text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[hsl(var(--bg-overlay))] border-[hsl(var(--border-strong))] text-[hsl(var(--text-primary))]">
                    <SelectItem value="MARITIME" className="font-bold py-3 uppercase text-xs">Maritime</SelectItem>
                    <SelectItem value="TERRESTRIAL" className="font-bold py-3 uppercase text-xs">Terrestrial</SelectItem>
                    <SelectItem value="AIR" className="font-bold py-3 uppercase text-xs">Air</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="p-8 border-t border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))] flex gap-4">
          {step === 2 && (
            <Button variant="outline" onClick={() => setStep(1)} className="h-12 flex-1 font-bold border-[hsl(var(--border-strong))] bg-transparent text-[hsl(var(--text-muted))] hover:text-primary uppercase tracking-widest text-[10px]">
              {t.wizard?.btns?.back}
            </Button>
          )}
          <Button 
            onClick={step === 1 ? () => setStep(2) : handleCreateDeal} 
            disabled={isCreating}
            className="h-12 flex-1 bg-primary hover:bg-primary/90 text-white font-extrabold uppercase tracking-[2px] text-[11px] shadow-lg active:scale-95 transition-all"
          >
            {isCreating ? <Loader2 className="h-5 w-5 animate-spin" /> : (step === 1 ? t.wizard?.btns?.next : t.wizard?.btns?.create)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
