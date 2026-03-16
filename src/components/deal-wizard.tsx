'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
  ChevronDown
} from 'lucide-react';
import { createDeal } from '@/firebase/firestore/deal-service';
import { useFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/language-context';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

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
  const [formData, setFormData] = useState({
    title: '',
    commodityName: '',
    commodityType: 'GENERIC',
    counterpart: '',
    amount: '',
    transport: 'MARITIME'
  });

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      if (initialData) {
        // Intentar detectar el tipo basado en el nombre si viene del marketplace
        let detectedType = 'STEEL'; // Default marketplace behavior
        setFormData({
          title: initialData.title || '',
          commodityName: initialData.commodityName || '',
          commodityType: detectedType,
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
    if (!searchQuery) return COMMODITIES_CATALOG;
    return COMMODITIES_CATALOG.map(cat => ({
      ...cat,
      items: cat.items.filter(i => i.name.toLowerCase().includes(searchQuery.toLowerCase()))
    })).filter(cat => cat.items.length > 0);
  }, [searchQuery]);

  const handleCreateDeal = async () => {
    if (!orgId || !user) return;
    
    if (!formData.title || !formData.commodityName) {
      toast({ variant: 'destructive', title: "Faltan campos", description: "El título y el commodity son requeridos." });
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
        counterpartName: formData.counterpart || 'Empresa por asignar',
        amountUsd: parseFloat(formData.amount) || 0,
        currency: 'USD',
        transportMode: formData.transport as any,
        createdByUid: user.uid,
        sourceMarketplace: !!initialData?.sourceMarketplace,
        commodityId: initialData?.commodityId || null
      });
      
      toast({ title: t.dashboard.synced, description: "CONFIGURACIÓN DE NODO_OK" });
      onClose();
      router.push(`/operations/${dealId}`);
    } catch (e: any) {
      toast({ variant: 'destructive', title: "Error", description: e.message });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="p-0 border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-overlay))] shadow-modal max-w-lg">
        <DialogHeader className="p-8 bg-[hsl(var(--bg-surface))] border-b border-[hsl(var(--border-subtle))] rounded-t-xl">
          <div className="space-y-2">
            <DialogTitle className="text-2xl font-extrabold uppercase tracking-tighter text-[hsl(var(--blue-bright))]">{t.wizard.title}</DialogTitle>
            <DialogDescription className="text-[hsl(var(--text-secondary))] font-bold text-[11px] uppercase tracking-[2px]">{t.wizard.subtitle.replace('{step}', step.toString())}</DialogDescription>
          </div>
        </DialogHeader>
        
        <div className="p-8 space-y-8 bg-[hsl(var(--bg-overlay))]">
          {step === 1 ? (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label className="text-[11px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[1.5px] ml-1">{t.wizard.fields.title}</Label>
                <Input 
                  value={formData.title} 
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="h-11 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] focus:ring-[hsl(var(--blue-bright))]" 
                  placeholder={t.wizard.fields.titlePlaceholder} 
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 relative">
                  <Label className="text-[11px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[1.5px] ml-1">{t.wizard.fields.commodity}</Label>
                  
                  <Popover open={isSelectorOpen} onOpenChange={setIsSelectorOpen}>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full h-11 justify-between bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] hover:bg-[hsl(var(--bg-surface))] px-3 font-normal">
                        <span className="truncate">{formData.commodityName || t.wizard.fields.commodityPlaceholder}</span>
                        <ChevronDown className="h-4 w-4 opacity-50 shrink-0" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[300px] p-0 bg-[#111520] border-[#222840] shadow-2xl" align="start">
                      <div className="p-3 border-b border-[#222840]">
                        <div className="flex items-center gap-2 px-2 h-9 bg-[#161B2E] rounded-md border border-[#222840]">
                          <Search className="h-4 w-4 text-muted-foreground" />
                          <input 
                            className="flex-1 bg-transparent border-none outline-none text-xs text-white placeholder:text-muted-foreground"
                            placeholder="Buscar commodity..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                          />
                        </div>
                      </div>
                      <ScrollArea className="h-72">
                        {filteredCatalog.map((cat) => (
                          <div key={cat.category} className="p-2">
                            <div className="flex items-center gap-2 px-2 py-1.5 mb-1">
                              <cat.icon className="h-3 w-3 text-[hsl(var(--blue-bright))]" />
                              <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{cat.category}</span>
                            </div>
                            <div className="space-y-0.5">
                              {cat.items.map((item) => (
                                <button
                                  key={item.name}
                                  onClick={() => {
                                    setFormData({ ...formData, commodityName: item.name, commodityType: item.type });
                                    setIsSelectorOpen(false);
                                    setSearchQuery('');
                                  }}
                                  className={cn(
                                    "w-full text-left px-3 py-2 rounded-md text-[11px] font-bold uppercase transition-colors",
                                    formData.commodityName === item.name ? "bg-[hsl(var(--blue-bright))] text-black" : "text-slate-300 hover:bg-[#161B2E]"
                                  )}
                                >
                                  {item.name}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                        {filteredCatalog.length === 0 && (
                          <div className="p-8 text-center">
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Sin resultados</p>
                          </div>
                        )}
                      </ScrollArea>
                    </PopoverContent>
                  </Popover>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-[11px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[1.5px] ml-1">{t.wizard.fields.counterpart}</Label>
                  <Input 
                    value={formData.counterpart} 
                    onChange={(e) => setFormData({...formData, counterpart: e.target.value})}
                    className="h-11 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] focus:ring-[hsl(var(--blue-bright))]" 
                    placeholder={t.wizard.fields.counterpartPlaceholder} 
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label className="text-[11px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[1.5px] ml-1">{t.wizard.fields.amount}</Label>
                <div className="relative">
                  <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--blue-bright))]" />
                  <Input 
                    type="number"
                    value={formData.amount} 
                    onChange={(e) => setFormData({...formData, amount: e.target.value})}
                    className="h-11 pl-12 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] focus:ring-[hsl(var(--blue-bright))]" 
                    placeholder="0.00" 
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[1.5px] ml-1">{t.wizard.fields.transport}</Label>
                <Select value={formData.transport} onValueChange={(v) => setFormData({...formData, transport: v})}>
                  <SelectTrigger className="h-11 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[hsl(var(--bg-overlay))] border-[hsl(var(--border-strong))] text-[hsl(var(--text-primary))]">
                    <SelectItem value="MARITIME" className="font-bold py-3 uppercase">Maritime</SelectItem>
                    <SelectItem value="TERRESTRIAL" className="font-bold py-3 uppercase">Terrestrial</SelectItem>
                    <SelectItem value="AIR" className="font-bold py-3 uppercase">Air</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="p-8 border-t border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))] flex gap-4">
          {step === 2 && (
            <Button variant="outline" onClick={() => setStep(1)} className="h-11 flex-1 font-bold border-[hsl(var(--border-strong))] bg-transparent text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--text-primary))] uppercase tracking-wider text-[11px]">{t.wizard.btns.back}</Button>
          )}
          <Button 
            onClick={step === 1 ? () => setStep(2) : handleCreateDeal} 
            disabled={isCreating}
            className="h-11 flex-1 bg-[hsl(var(--blue-bright))] hover:bg-[hsl(var(--blue-mid))] text-black font-bold uppercase tracking-wider text-[11px] shadow-lg transition-all active:scale-95"
          >
            {isCreating ? <Loader2 className="h-5 w-5 animate-spin" /> : (step === 1 ? t.wizard.btns.next : t.wizard.btns.create)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
