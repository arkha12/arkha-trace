'use client';

import React, { useState } from 'react';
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
import { Textarea } from '@/components/ui/textarea';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Loader2, Globe, Building2, MapPin, Package, ShieldCheck } from 'lucide-react';
import { useFirebase } from '@/firebase';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';

export interface NetworkRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
}

const COUNTRIES = [
  "México", "Colombia", "Chile", "Perú", "Brasil", "Argentina", "Panamá", "EE.UU."
];

const COMMODITIES = [
  "Acero Estructural (ASTM A36)",
  "Acero Rolado en Caliente (HRC)",
  "Varilla Corrugada G60",
  "Petróleo Crudo",
  "Gas Natural",
  "Granos (Maíz, Trigo, Sorgo)",
  "Aceites Vegetales",
  "Aluminio",
  "Cobre"
];

export function NetworkRegistrationModal({ isOpen, onClose, userId }: NetworkRegistrationModalProps) {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [formData, setFormData] = useState({
    nombre: '',
    pais: '',
    ciudad: '',
    commodities: [] as string[],
    website: '',
    rfc: '',
    descripcion: ''
  });

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nombre || !formData.pais || !formData.ciudad) {
      toast({ variant: 'destructive', title: "CAMPOS REQUERIDOS", description: "Completa los datos básicos de la empresa." });
      return;
    }

    setIsProcessing(true);
    const companyId = `net_${Math.random().toString(36).substring(2, 9)}`;
    
    const companyData = {
      ...formData,
      id: companyId,
      userId,
      createdAt: new Date().toISOString(),
      operacionesCompletadas: 0,
      docsAprobados: 0,
      score: 50, // Base score
      verificado: false
    };

    try {
      setDocumentNonBlocking(doc(firestore, 'network', companyId), companyData, { merge: true });
      toast({ title: "✓ REGISTRO EXITOSO", description: "Tu empresa ya es visible en la red ARKHA." });
      onClose();
    } catch (e: any) {
      toast({ variant: 'destructive', title: "ERROR_FIREBASE", description: e.message });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="p-0 border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-overlay))] shadow-modal max-w-2xl overflow-hidden">
        <DialogHeader className="p-8 bg-[hsl(var(--bg-surface))] border-b border-[hsl(var(--border-subtle))]">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary border border-primary/20">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <DialogTitle className="text-2xl font-extrabold uppercase tracking-tighter text-primary">
                {t.network.modal.title}
              </DialogTitle>
              <DialogDescription className="text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[2px]">
                {t.network.modal.desc}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        
        <form onSubmit={handleRegister} className="p-8 space-y-8 bg-[hsl(var(--bg-overlay))]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[2px] ml-1">{t.network.modal.name}</Label>
              <Input 
                value={formData.nombre} 
                onChange={(e) => setFormData({...formData, nombre: e.target.value})}
                className="h-11 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] font-semibold" 
                placeholder="Ej: Aceros Industriales" 
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[2px] ml-1">{t.network.modal.country}</Label>
                <Select onValueChange={(v) => setFormData({...formData, pais: v})}>
                  <SelectTrigger className="h-11 bg-[hsl(var(--bg-input))] font-bold text-xs uppercase">
                    <SelectValue placeholder="---" />
                  </SelectTrigger>
                  <SelectContent className="bg-[hsl(var(--bg-overlay))]">
                    {COUNTRIES.map(c => <SelectItem key={c} value={c} className="font-bold text-xs uppercase">{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[2px] ml-1">{t.network.modal.city}</Label>
                <Input 
                  value={formData.ciudad} 
                  onChange={(e) => setFormData({...formData, ciudad: e.target.value})}
                  className="h-11 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] font-semibold" 
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[2px] ml-1">{t.network.modal.website}</Label>
              <Input 
                value={formData.website} 
                onChange={(e) => setFormData({...formData, website: e.target.value})}
                className="h-11 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))]" 
                placeholder="https://..." 
              />
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[2px] ml-1">{t.network.modal.taxId}</Label>
              <Input 
                value={formData.rfc} 
                onChange={(e) => setFormData({...formData, rfc: e.target.value})}
                className="h-11 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))]" 
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[2px] ml-1">{t.network.modal.commodities}</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {COMMODITIES.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    const next = formData.commodities.includes(c) 
                      ? formData.commodities.filter(item => item !== c) 
                      : [...formData.commodities, c];
                    setFormData({...formData, commodities: next});
                  }}
                  className={cn(
                    "px-3 py-2 rounded-lg text-[9px] font-bold uppercase transition-all border",
                    formData.commodities.includes(c) 
                      ? "bg-primary text-white border-primary" 
                      : "bg-[hsl(var(--bg-input))] text-[hsl(var(--text-secondary))] border-[hsl(var(--border-default))] hover:border-primary/40"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-[2px] ml-1">{t.network.modal.about}</Label>
            <Textarea 
              value={formData.descripcion} 
              onChange={(e) => setFormData({...formData, descripcion: e.target.value.substring(0, 200)})}
              className="bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] min-h-[80px]"
              placeholder="..."
            />
            <p className="text-[9px] text-right text-[hsl(var(--text-muted))] font-bold">{formData.descripcion.length}/200</p>
          </div>
        </form>

        <DialogFooter className="p-8 border-t border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))]">
          <Button 
            onClick={handleRegister}
            disabled={isProcessing}
            className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-extrabold uppercase tracking-[2px] text-[11px] shadow-lg active:scale-95 transition-all"
          >
            {isProcessing ? <Loader2 className="h-5 w-5 animate-spin" /> : t.network.modal.submit}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
