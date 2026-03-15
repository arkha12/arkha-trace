'use client';

import React, { useState, useEffect } from 'react';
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
import { Loader2, DollarSign } from 'lucide-react';
import { createDeal } from '@/firebase/firestore/deal-service';
import { useFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/language-context';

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

export function DealWizard({ isOpen, onClose, orgId, initialData }: DealWizardProps) {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  const { t } = useLanguage();
  
  const [step, setStep] = useState(1);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    commodityName: '',
    counterpart: '',
    amount: '',
    transport: 'MARITIME'
  });

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      if (initialData) {
        setFormData({
          title: initialData.title || '',
          commodityName: initialData.commodityName || '',
          counterpart: initialData.counterpart || '',
          amount: initialData.amount?.toString() || '',
          transport: initialData.transport || 'MARITIME'
        });
      } else {
        setFormData({
          title: '',
          commodityName: '',
          counterpart: '',
          amount: '',
          transport: 'MARITIME'
        });
      }
    }
  }, [isOpen, initialData]);

  const handleCreateDeal = async () => {
    if (!orgId || !user) return;
    
    // Validación mínima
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
          category: 'INDUSTRIAL'
        },
        buyerOrgId: orgId,
        sellerOrgId: 'EXTERNAL',
        counterpartName: formData.counterpart || 'Empresa por asignar',
        amountUsd: parseFloat(formData.amount) || 0,
        currency: 'USD',
        transportMode: formData.transport as any,
        createdByUid: user.uid,
        sourceMarketplace: !!initialData?.sourceMarketplace,
        commodityId: initialData?.commodityId || null // Asegurar que sea null y no undefined
      });
      
      toast({ title: t.dashboard.synced, description: "OK" });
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
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[11px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[1.5px] ml-1">{t.wizard.fields.commodity}</Label>
                  <Input 
                    value={formData.commodityName} 
                    onChange={(e) => setFormData({...formData, commodityName: e.target.value})}
                    className="h-11 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] focus:ring-[hsl(var(--blue-bright))]" 
                    placeholder={t.wizard.fields.commodityPlaceholder} 
                  />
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