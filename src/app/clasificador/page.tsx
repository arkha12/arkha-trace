'use client';

import React, { useState, useMemo, memo } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collection, query, where, orderBy, limit, doc } from 'firebase/firestore';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Tag, 
  Loader2, 
  Calculator, 
  FileText, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight, 
  FileDown,
  Plus,
  History,
  Info,
  ShieldCheck,
  Copy,
  Check,
  ExternalLink,
  Shield,
  Search
} from 'lucide-react';
import { classifyTradeCommodity, type ClassifierOutput } from '@/ai/flows/trade-classifier-flow';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import jsPDF from 'jspdf';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

const COUNTRIES = [
  "China", "Estados Unidos", "Alemania", "Japón",
  "Corea del Sur", "Brasil", "México", "India", "Canadá", "Italia", "España", "Francia",
  "Reino Unido", "Países Bajos", "Bélgica", "Turquía", 
  "Vietnam", "Taiwan", "Argentina", "Chile", "Colombia", "Perú", "Otro"
];

const TREATIES = [
  { id: "T-MEC", label: "T-MEC" },
  { id: "TLCUEM", label: "TLCUEM" },
  { id: "ALIANZA_PACIFICO", label: "ALIANZA PACÍFICO" }
];

export default function TradeClassifierPage() {
  const { user } = useUser();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const { t } = useLanguage();
  
  const [isClassifying, setIsClassifying] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [result, setResult] = useState<ClassifierOutput | null>(null);
  const [copied, setCopied] = useState(false);
  
  const [formData, setFormData] = useState({
    description: '',
    country: 'China',
    selectedTreaties: [] as string[]
  });

  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [user?.uid, firestore]);
  const { data: profile } = useDoc(profileRef);

  const historyRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return query(
      collection(firestore, 'userProfiles', user.uid, 'clasificaciones'),
      orderBy('timestamp', 'desc'),
      limit(5)
    );
  }, [firestore, user?.uid]);
  const { data: history, isLoading: isHistoryLoading } = useCollection(historyRef);

  const handleClassify = async () => {
    if (!formData.description.trim()) {
      toast({ variant: 'destructive', title: "CAMPOS REQUERIDOS", description: "Describe la mercancía para iniciar." });
      return;
    }

    setIsClassifying(true);
    setResult(null);
    try {
      const output = await classifyTradeCommodity({
        description: formData.description,
        countryOfOrigin: formData.country,
        treaties: formData.selectedTreaties
      });
      setResult(output);
      toast({ title: "OPERACIÓN EXITOSA", description: "Fracción arancelaria determinada por ARKHA AI." });
    } catch (e: any) {
      toast({ variant: 'destructive', title: "ERROR AI", description: e.message });
    } finally {
      setIsClassifying(false);
    }
  };

  const handleCopyHS = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.fraccionHS);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "COPIADO", description: "Fracción HS enviada al portapapeles." });
  };

  const handleSaveQuery = async () => {
    if (!user || !result) return;
    setIsSaving(true);
    const id = `class_${Date.now()}`;
    try {
      const classRef = doc(firestore, 'userProfiles', user.uid, 'clasificaciones', id);
      setDocumentNonBlocking(classRef, {
        id,
        userId: user.uid,
        description: formData.description,
        fraccionHS: result.fraccionHS,
        result,
        timestamp: new Date().toISOString()
      }, { merge: true });
      toast({ title: "✓ CONSULTA GUARDADA", description: "Disponible en tu historial de red." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportPDF = () => {
    if (!result) return;
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.text("ARKHA TRADE CLASSIFIER", 20, 20);
    doc.setFontSize(10);
    doc.text(`Fecha: ${new Date().toLocaleString()}`, 20, 30);
    doc.line(20, 35, 190, 35);

    doc.setFontSize(14);
    doc.text("FRACCIÓN ARANCELARIA:", 20, 50);
    doc.setFont("courier", "bold");
    doc.text(result.fraccionHS, 20, 60);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(result.descripcionOficial, 20, 70, { maxWidth: 170 });

    doc.text(`Impuesto Total Estimado: ${result.impuestoTotal}%`, 20, 90);
    doc.text(`TLC Recomendado: ${result.tlcRecomendado}`, 20, 100);

    doc.text("Documentos Requeridos:", 20, 120);
    result.documentosRequeridos.forEach((d, i) => {
      doc.text(`- ${d}`, 25, 130 + (i * 7));
    });

    doc.save(`ARKHA_HS_${result.fraccionHS}.pdf`);
  };

  const resetQuery = () => {
    setResult(null);
    setFormData({ ...formData, description: '', country: 'China', selectedTreaties: [] });
  };

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
        <AppSidebar />
        <SidebarInset className="flex-1 overflow-hidden bg-[hsl(var(--bg-base))] flex flex-col">
          <div className="flex-1 flex flex-col overflow-hidden">
            
            <header className="p-8 md:p-12 pb-4 shrink-0">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <h1 className="text-[32px] font-extrabold tracking-tighter text-[hsl(var(--foreground))] uppercase">{t.classifier.title}</h1>
                    <Badge className="bg-primary text-white font-bold text-[10px] h-6 px-3 tracking-widest uppercase">POWERED BY GEMINI</Badge>
                  </div>
                  <p className="text-[hsl(var(--text-secondary))] font-bold text-sm italic opacity-60 uppercase tracking-[2px]">{t.classifier.subtitle}</p>
                </div>
              </div>
            </header>

            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden px-8 md:px-12 pb-8 gap-10">
              
              {/* COLUMNA IZQUIERDA: ENTRADA */}
              <div className="lg:col-span-5 flex flex-col gap-8 overflow-hidden max-h-[85vh]">
                <Card className="rounded-xl border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-elevated))] shadow-linear p-8 space-y-8 shrink-0">
                  <div className="space-y-4">
                    <label className="text-[11px] font-bold uppercase tracking-[2px] text-[hsl(var(--text-secondary))] ml-1">
                      {t.classifier.input.descLabel}
                    </label>
                    <Textarea 
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      placeholder={t.classifier.input.descPlaceholder}
                      className="min-h-[140px] bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-sm font-medium leading-relaxed"
                    />
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-[1.5px] text-[hsl(var(--text-secondary))]">{t.classifier.input.countryLabel}</label>
                      <Select value={formData.country} onValueChange={(v) => setFormData({...formData, country: v})}>
                        <SelectTrigger className="bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] font-bold uppercase text-[10px] h-11">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[hsl(var(--bg-overlay))] border-[hsl(var(--border-strong))]">
                          {COUNTRIES.sort((a,b) => {
                            const common = ["China", "Estados Unidos", "Alemania", "Japón"];
                            if (common.includes(a) && !common.includes(b)) return -1;
                            if (!common.includes(a) && common.includes(b)) return 1;
                            return a.localeCompare(b);
                          }).map(c => <SelectItem key={c} value={c} className="font-bold text-[10px] uppercase">{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-3">
                      <label className="text-[10px] font-bold uppercase tracking-[1.5px] text-[hsl(var(--text-secondary))]">{t.classifier.input.tlcLabel}</label>
                      <div className="flex flex-wrap gap-2">
                        {TREATIES.map(treaty => {
                          const isActive = formData.selectedTreaties.includes(treaty.id);
                          return (
                            <button
                              key={treaty.id}
                              onClick={() => {
                                const next = isActive 
                                  ? formData.selectedTreaties.filter(id => id !== treaty.id)
                                  : [...formData.selectedTreaties, treaty.id];
                                setFormData({...formData, selectedTreaties: next});
                              }}
                              className={cn(
                                "px-4 py-2 rounded-full text-[10px] font-bold uppercase border transition-all flex items-center gap-2",
                                isActive 
                                  ? "bg-[#0D1A2D] text-primary border-primary scale-105" 
                                  : "bg-[#1E293B] text-[#94A3B8] border-[#2D3748] hover:border-primary/40"
                              )}
                            >
                              {isActive && <Check className="h-3 w-3" />}
                              {treaty.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <Button 
                    onClick={handleClassify} 
                    disabled={isClassifying}
                    className="w-full h-14 bg-primary hover:bg-primary/90 text-white font-extrabold uppercase tracking-[3px] text-[12px] shadow-lg active:scale-95 transition-all"
                  >
                    {isClassifying ? <><Loader2 className="h-5 w-5 animate-spin mr-3" /> {t.classifier.input.loading}</> : t.classifier.input.submit}
                  </Button>
                </Card>

                {/* HISTORIAL RECIENTE */}
                <div className="flex flex-col flex-1 overflow-hidden">
                  <div className="flex items-center gap-3 ml-2 mb-4 shrink-0">
                    <History className="h-4 w-4 text-primary" />
                    <h3 className="text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-[2px]">{t.classifier.history}</h3>
                  </div>
                  <ScrollArea className="flex-1 pr-4">
                    <div className="space-y-3">
                      {isHistoryLoading ? (
                        [1,2,3].map(i => <div key={i} className="h-20 bg-[hsl(var(--bg-elevated))] rounded-xl animate-pulse border border-[hsl(var(--border-default))]" />)
                      ) : history && history.length > 0 ? history.map((h) => (
                        <Card 
                          key={h.id} 
                          className="p-4 bg-[hsl(var(--bg-elevated))] border-[hsl(var(--border-default))] hover:border-primary/30 transition-all cursor-pointer group" 
                          onClick={() => {
                            setResult(h.result);
                            setFormData({
                              description: h.description || '',
                              country: h.result.paisOrigen || h.result.countryOfOrigin || 'China',
                              selectedTreaties: []
                            });
                          }}
                        >
                          <div className="flex justify-between items-start gap-4">
                            <div className="space-y-1 min-w-0">
                              <p className="font-data text-[14px] font-bold text-primary">{h.fraccionHS}</p>
                              <p className="text-[10px] text-[hsl(var(--text-secondary))] uppercase truncate leading-relaxed">
                                {h.description || 'Sin descripción'}
                              </p>
                              <p className="text-[8px] font-bold text-[hsl(var(--text-muted))] uppercase mt-1">
                                {h.timestamp ? formatDistanceToNow(new Date(h.timestamp), { addSuffix: true, locale: es }) : 'Recientemente'}
                              </p>
                            </div>
                            <Badge className={cn(
                              "text-[8px] font-bold px-2 py-0.5 rounded-sm uppercase shrink-0",
                              h.result.riesgoClasificacion === 'BAJO' ? 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]' : 
                              h.result.riesgoClasificacion === 'MEDIO' ? 'bg-[#FFF7ED] text-[#D97706] border-[#FDE68A]' : 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                            )}>
                              {h.result.riesgoClasificacion}
                            </Badge>
                          </div>
                        </Card>
                      )) : (
                        <div className="py-10 text-center border-2 border-dashed border-[hsl(var(--border-strong))] rounded-xl opacity-20">
                          <p className="text-[10px] font-bold uppercase tracking-widest">{t.classifier.historyEmpty || 'Sin consultas aún'}</p>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </div>
              </div>

              {/* COLUMNA DERECHA: RESULTADO */}
              <div className="lg:col-span-7 flex flex-col overflow-hidden bg-white dark:bg-[#0D1117] rounded-xl border border-[hsl(var(--border-default))] dark:border-[hsl(var(--border-strong))] shadow-linear dark:shadow-2xl relative">
                {result ? (
                  <>
                    {/* DISCLAIMER BANNER */}
                    <div className="p-3 bg-[#FFF7ED] dark:bg-[#1A1A0A] border-b border-[#F97316] dark:border-[#F59E0B] flex items-center justify-between gap-4 shrink-0 z-20">
                      <div className="flex items-center gap-3">
                        <AlertTriangle className="h-3.5 w-3.5 text-[#F97316] dark:text-[#F59E0B] shrink-0" />
                        <p className="text-[9px] font-medium text-[#92400E] dark:text-[#F59E0B] leading-tight uppercase">
                          ⚡ Los aranceles y fracciones son orientativos basados en IA. Verifica siempre en el Sistema SIAVI del SAT antes del despacho. arkha.lat no se responsabiliza por cambios arancelarios posteriores.
                        </p>
                      </div>
                      <a 
                        href="https://www.siavi.economia.gob.mx" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-[9px] font-bold text-[#F97316] dark:text-[#F59E0B] whitespace-nowrap hover:underline flex items-center gap-1 shrink-0"
                      >
                        VERIFICAR EN SIAVI <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </div>

                    <ScrollArea className="flex-1">
                      <div className="p-10 space-y-10 pb-32">
                        
                        {/* SECCIÓN 1: FRACCIÓN */}
                        <div className="space-y-6 animate-in fade-in duration-300">
                          <div className="flex justify-between items-start">
                            <div className="space-y-3">
                              <div className="flex items-center gap-3">
                                <Tag className="h-4 w-4 text-[#94A3B8] dark:text-primary" />
                                <span className="text-[10px] font-bold text-[#94A3B8] dark:text-primary uppercase tracking-[0.1em]">{t.classifier.results.section1}</span>
                              </div>
                              <div className="flex items-center gap-6">
                                <h2 className="font-data text-[40px] font-bold text-[#4F8EF7] tracking-tighter leading-none">{result.fraccionHS}</h2>
                                <div className="flex gap-2">
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    onClick={handleCopyHS}
                                    className="h-10 w-10 text-[#94A3B8] bg-[#F1F5F9] dark:bg-transparent border border-[#E2E8F0] dark:border-white/5 hover:bg-[#E2E8F0] dark:hover:bg-primary/10 rounded-full"
                                  >
                                    {copied ? <Check className="h-5 w-5 text-green-500" /> : <Copy className="h-5 w-5" />}
                                  </Button>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <Badge variant="outline" className="bg-[#EFF6FF] dark:bg-[#0D1A2D] text-[#4F8EF7] dark:text-primary border-[#BFDBFE] dark:border-primary/30 font-data text-[10px] px-3 h-6">
                                  UNIDAD: {result.unidadMedida}
                                </Badge>
                                <Badge className={cn(
                                  "px-4 h-6 font-bold text-[10px] uppercase tracking-widest border",
                                  result.riesgoClasificacion === 'BAJO' ? 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]' : 
                                  result.riesgoClasificacion === 'MEDIO' ? 'bg-[#FFF7ED] text-[#D97706] border-[#FDE68A]' : 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                                )}>
                                  RIESGO: {result.riesgoClasificacion}
                                </Badge>
                              </div>
                            </div>
                          </div>
                          <div className="bg-[#F8FAFC] dark:bg-[#1E293B]/20 p-4 rounded-lg border border-[#E2E8F0] dark:border-transparent">
                            <p className="text-[13px] text-[#1A202C] dark:text-white/80 font-medium leading-[20px] uppercase">{result.descripcionOficial}</p>
                          </div>
                        </div>

                        <div className="h-px bg-[#E2E8F0] dark:bg-[#1E293B]" />

                        {/* SECCIÓN 2: CALCULADORA */}
                        <div className="space-y-6 animate-in fade-in duration-500">
                          <div className="flex items-center gap-3">
                            <Calculator className="h-4 w-4 text-[#94A3B8] dark:text-primary" />
                            <h3 className="text-[10px] font-bold text-[#94A3B8] dark:text-[hsl(var(--text-muted))] uppercase tracking-[0.1em]">{t.classifier.results.section2}</h3>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <TariffCard label="Arancel General (NMF)" value={result.arancelGeneral} />
                            {result.arancelTMEC !== null && (
                              <TariffCard 
                                label="T-MEC" 
                                value={result.arancelTMEC} 
                                isRecommended={result.tlcRecomendado === 'T-MEC'} 
                                isZero={result.arancelTMEC === 0} 
                              />
                            )}
                            {result.arancelTLCUEM !== null && (
                              <TariffCard 
                                label="TLCUEM" 
                                value={result.arancelTLCUEM} 
                                isRecommended={result.tlcRecomendado === 'TLCUEM'} 
                                isZero={result.arancelTLCUEM === 0} 
                              />
                            )}
                            {result.arancelAlianzaPacifico !== null && (
                              <TariffCard 
                                label="Alianza Pacífico" 
                                value={result.arancelAlianzaPacifico} 
                                isRecommended={result.tlcRecomendado === 'ALIANZA_PACIFICO'} 
                                isZero={result.arancelAlianzaPacifico === 0} 
                              />
                            )}
                          </div>
                          
                          <div className="flex flex-col md:flex-row justify-between items-center p-8 bg-primary/5 rounded-xl border border-primary/20 dark:border-primary/20 gap-6">
                            <div className="space-y-2 text-center md:text-left">
                              <p className="text-[10px] font-bold text-primary uppercase tracking-widest">IMPUESTO TOTAL ESTIMADO</p>
                              <div className="flex items-center justify-center md:justify-start gap-2 text-[11px] text-[#64748B] dark:text-[hsl(var(--text-secondary))] font-medium uppercase font-data">
                                <span>Arancel {result.tlcRecomendado}</span>
                                <span>+</span>
                                <span>IVA 16%</span>
                                <span>+</span>
                                <span>DTA 0.8%</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="font-data text-[32px] font-bold text-[#34D399] dark:text-[#34D399] leading-none">{result.impuestoTotal}%</span>
                              <p className="text-[9px] font-black text-[#34D399] uppercase tracking-widest mt-1">TOTAL LIGIE 2026</p>
                            </div>
                          </div>
                        </div>

                        <div className="h-px bg-[#E2E8F0] dark:bg-[#1E293B]" />

                        {/* SECCIÓN 3 y 4: DOCS Y PERMISOS */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                          <div className="space-y-6 animate-in fade-in duration-700">
                            <div className="flex items-center gap-3">
                              <FileText className="h-4 w-4 text-[#94A3B8] dark:text-primary" />
                              <h3 className="text-[10px] font-bold text-[#94A3B8] dark:text-[hsl(var(--text-muted))] uppercase tracking-[0.1em]">{t.classifier.results.section3}</h3>
                            </div>
                            <div className="space-y-2">
                              {result.documentosRequeridos.map((d, i) => (
                                <div key={i} className="flex items-center justify-between group p-3 rounded-lg hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors border border-transparent hover:border-[#E2E8F0] dark:hover:border-white/5">
                                  <div className="flex items-center gap-3">
                                    <div className="h-5 w-5 rounded-full border border-[#34D399] flex items-center justify-center">
                                      <Check className="h-3 w-3 text-[#34D399]" />
                                    </div>
                                    <span className="text-[11px] font-bold text-[#1A202C] dark:text-[#E2E8F0] uppercase truncate">{d}</span>
                                  </div>
                                  <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Plus className="h-3 w-3 text-primary" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-6 animate-in fade-in duration-700">
                            <div className="flex items-center gap-3">
                              <ShieldCheck className="h-4 w-4 text-[#94A3B8] dark:text-primary" />
                              <h3 className="text-[10px] font-bold text-[#94A3B8] dark:text-[hsl(var(--text-muted))] uppercase tracking-[0.1em]">{t.classifier.results.section4}</h3>
                            </div>
                            <ScrollArea className="max-h-[200px] pr-4 border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-4 bg-[#F8FAFC] dark:bg-[#0D1117]">
                              <div className="space-y-6">
                                <div>
                                  <p className="text-[8px] font-bold text-[#94A3B8] dark:text-[hsl(var(--text-muted))] uppercase tracking-widest mb-3 border-b border-[#E2E8F0] dark:border-[#1E293B] pb-1">PERMISOS PREVIOS</p>
                                  {result.permisosPrevios.length > 0 ? (
                                    <div className="space-y-2">
                                      {result.permisosPrevios.map((p, i) => (
                                        <div key={i} className="flex items-center gap-2 text-[11px] font-bold text-[#F97316] uppercase">
                                          <Shield className="h-3 w-3 shrink-0" /> {p}
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-[11px] font-bold text-[#94A3B8] uppercase italic">Sin permisos especiales</p>
                                  )}
                                </div>
                                <div>
                                  <p className="text-[8px] font-bold text-[#94A3B8] dark:text-[hsl(var(--text-muted))] uppercase tracking-widest mb-3 border-b border-[#E2E8F0] dark:border-[#1E293B] pb-1">NORMAS OFICIALES</p>
                                  {result.normasAplicables.length > 0 ? (
                                    <div className="space-y-2">
                                      {result.normasAplicables.map((n, i) => (
                                        <div key={i} className="flex items-center gap-2 text-[11px] font-bold text-[#F97316] uppercase">
                                          <CheckCircle2 className="h-3 w-3 shrink-0" /> {n}
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-[11px] font-bold text-[#94A3B8] uppercase italic">Sin NOMs aplicables</p>
                                  )}
                                </div>
                              </div>
                            </ScrollArea>
                          </div>
                        </div>

                        <div className="h-px bg-[#E2E8F0] dark:bg-[#1E293B]" />

                        {/* SECCIÓN 5: REGLA DE ORIGEN */}
                        <div className="space-y-4 animate-in fade-in duration-1000">
                          <div className="flex items-center gap-3">
                            <Info className="h-4 w-4 text-[#94A3B8] dark:text-primary" />
                            <h3 className="text-[10px] font-bold text-[#94A3B8] dark:text-[hsl(var(--text-muted))] uppercase tracking-[0.1em]">{t.classifier.results.section5}</h3>
                          </div>
                          <div className="p-6 bg-[#F8FAFC] dark:bg-[hsl(var(--bg-input))] rounded-xl border border-[#E2E8F0] dark:border-[#1E293B]">
                            <p className="text-[14px] text-[#1A202C] dark:text-[hsl(var(--foreground))] font-medium leading-relaxed italic">"{result.reglasDeOrigen}"</p>
                            <div className="h-px bg-[#E2E8F0] dark:bg-[#1E293B] my-4" />
                            <p className="text-[12px] text-[#64748B] dark:text-[hsl(var(--text-secondary))] leading-relaxed uppercase">{result.notasAduanales}</p>
                          </div>
                        </div>

                        {/* ADVERTENCIAS */}
                        {result.advertencias.length > 0 && (
                          <div className="p-4 rounded-lg bg-[#FEF2F2] dark:bg-[#450A0A] border-l-[3px] border-[#EF4444] space-y-3 animate-in fade-in duration-1000">
                            <div className="flex items-center gap-3">
                              <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
                              <h3 className="text-[10px] font-bold text-[#EF4444] uppercase tracking-[0.1em]">{t.classifier.results.section6}</h3>
                            </div>
                            <div className="space-y-2 pl-7">
                              {result.advertencias.map((a, i) => (
                                <div key={i} className="flex items-start gap-2">
                                  <span className="text-[#EF4444] text-[10px] mt-0.5 shrink-0">⚠</span>
                                  <p className="text-[10px] font-bold text-[#DC2626] dark:text-[#FCA5A5] leading-relaxed uppercase">{a}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </ScrollArea>

                    {/* BOTONES DE ACCIÓN FIJOS */}
                    <div className="p-4 bg-white dark:bg-[#060608] border-t border-[#E2E8F0] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-4 z-30">
                      <div className="flex gap-3">
                        <Button onClick={handleExportPDF} className="h-11 px-6 bg-primary hover:bg-primary/90 text-white font-extrabold uppercase tracking-wider text-[10px] rounded-lg shadow-sm">
                          <FileDown className="h-4 w-4 mr-2" /> EXPORTAR PDF
                        </Button>
                        <Button onClick={handleSaveQuery} disabled={isSaving} variant="outline" className="h-11 px-6 bg-[#F8FAFC] dark:bg-transparent border-[#E2E8F0] dark:border-[hsl(var(--border-default))] text-[#64748B] dark:text-[hsl(var(--text-muted))] hover:text-[hsl(var(--foreground))] font-bold uppercase tracking-wider text-[10px] rounded-lg">
                          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />} GUARDAR
                        </Button>
                      </div>

                      <Button className="h-12 px-10 border-2 border-[#34D399] text-[#059669] dark:text-[#34D399] bg-white dark:bg-transparent hover:bg-[#ECFDF5] dark:hover:bg-[#34D399] dark:hover:text-[#060608] font-extrabold uppercase tracking-[2px] text-[11px] rounded-lg transition-all shadow-sm">
                        AGREGAR A DEAL ROOM
                      </Button>

                      <Button onClick={resetQuery} variant="outline" className="h-11 px-6 bg-[#F8FAFC] dark:bg-transparent border-[#E2E8F0] dark:border-[#2D3748] text-[#94A3B8] font-extrabold uppercase tracking-wider text-[10px] rounded-lg">
                        NUEVA CONSULTA
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center p-24 text-center opacity-20">
                    <div className="h-24 w-24 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] flex items-center justify-center mb-8">
                      <Search className="h-12 w-12 text-[#94A3B8] dark:text-[hsl(var(--text-secondary))]" />
                    </div>
                    <h2 className="text-[32px] font-extrabold text-[#1A202C] dark:text-[hsl(var(--foreground))] uppercase tracking-tighter">Terminal Lista</h2>
                    <p className="text-[#64748B] dark:text-[hsl(var(--text-secondary))] font-bold text-sm uppercase tracking-widest mt-4">Describe la mercancía para iniciar la auditoría de Gemini AI.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

function TariffCard({ label, value, isRecommended, isZero }: { label: string, value: number, isRecommended?: boolean, isZero?: boolean }) {
  return (
    <div className={cn(
      "p-5 rounded-lg border transition-all duration-300 flex flex-col justify-between h-24",
      isRecommended ? "border-primary bg-[#EFF6FF] dark:bg-[#0D1A2D]" : "border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0D1117]",
      isZero && !isRecommended ? "border-[#34D399] bg-[#ECFDF5] dark:bg-[#0D1117] dark:border-[#34D399]/50" : ""
    )}>
      <div className="flex justify-between items-start">
        <div className="space-y-1">
          <p className={cn("text-[10px] font-bold uppercase", isRecommended ? "text-[#4F8EF7] dark:text-primary" : "text-[#94A3B8] dark:text-white/40")}>{label}</p>
          <div className="flex gap-1">
            {isRecommended && <Badge className="bg-[#EFF6FF] dark:bg-primary text-[#4F8EF7] dark:text-white text-[7px] font-black h-3.5 uppercase rounded-sm border-none">RECOMENDADO</Badge>}
            {isZero && <Badge className="bg-[#ECFDF5] dark:bg-[#34D399] text-[#059669] dark:text-black text-[7px] font-black h-3.5 uppercase rounded-sm border-none">CONVENIENTE</Badge>}
          </div>
        </div>
        <span className={cn("font-data text-[18px] font-bold", isZero || isRecommended ? "text-[#059669] dark:text-[#34D399]" : "text-[#1A202C] dark:text-white/80")}>
          {value}%
        </span>
      </div>
    </div>
  );
}
