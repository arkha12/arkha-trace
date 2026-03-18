
'use client';

import React, { useState, useMemo, memo } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collection, query, where, orderBy, limit, doc } from 'firebase/firestore';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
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
  ChevronDown
} from 'lucide-react';
import { classifyTradeCommodity, type ClassifierOutput } from '@/ai/flows/trade-classifier-flow';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import jsPDF from 'jspdf';

const COUNTRIES = ["China", "USA", "Alemania", "Japón", "Corea del Sur", "Brasil", "México", "India", "Otro"];
const TREATIES = [
  { id: "T-MEC", label: "T-MEC (México-USA-Canadá)" },
  { id: "TLCUEM", label: "TLCUEM (México-Unión Europea)" },
  { id: "ALIANZA_PACIFICO", label: "Alianza del Pacífico" }
];

export default function TradeClassifierPage() {
  const { user } = useUser();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const { t } = useLanguage();
  
  const [isClassifying, setIsClassifying] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [result, setResult] = useState<ClassifierOutput | null>(null);
  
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
  const { data: history } = useCollection(historyRef);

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
    setFormData({ ...formData, description: '' });
  };

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
        <AppSidebar />
        <SidebarInset className="flex-1 overflow-auto bg-[hsl(var(--bg-base))]">
          <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-12">
            
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <h1 className="text-[32px] font-extrabold tracking-tighter text-[hsl(var(--foreground))] uppercase">{t.classifier.title}</h1>
                  <Badge className="bg-primary text-white font-bold text-[10px] h-6 px-3 tracking-widest uppercase">POWERED BY GEMINI</Badge>
                </div>
                <p className="text-[hsl(var(--text-secondary))] font-bold text-sm italic opacity-60 uppercase tracking-[2px]">{t.classifier.subtitle}</p>
              </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              
              {/* COLUMNA IZQUIERDA: ENTRADA */}
              <div className="lg:col-span-5 space-y-8">
                <Card className="rounded-xl border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-elevated))] shadow-linear p-8 space-y-8">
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

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-[1.5px] text-[hsl(var(--text-secondary))]">{t.classifier.input.countryLabel}</label>
                      <Select value={formData.country} onValueChange={(v) => setFormData({...formData, country: v})}>
                        <SelectTrigger className="bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] font-bold uppercase text-[10px] h-11">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[hsl(var(--bg-overlay))] border-[hsl(var(--border-strong))]">
                          {COUNTRIES.map(c => <SelectItem key={c} value={c} className="font-bold text-[10px] uppercase">{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-[1.5px] text-[hsl(var(--text-secondary))]">{t.classifier.input.tlcLabel}</label>
                      <div className="flex flex-col gap-2">
                        {TREATIES.map(t => (
                          <button
                            key={t.id}
                            onClick={() => {
                              const next = formData.selectedTreaties.includes(t.id) 
                                ? formData.selectedTreaties.filter(id => id !== t.id)
                                : [...formData.selectedTreaties, t.id];
                              setFormData({...formData, selectedTreaties: next});
                            }}
                            className={cn(
                              "px-3 py-2 text-left rounded-lg text-[9px] font-bold uppercase border transition-all",
                              formData.selectedTreaties.includes(t.id) ? "bg-primary text-white border-primary" : "bg-[hsl(var(--bg-input))] text-[hsl(var(--text-muted))] border-[hsl(var(--border-default))] hover:border-primary/40"
                            )}
                          >
                            {t.id}
                          </button>
                        ))}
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
                <div className="space-y-6">
                  <div className="flex items-center gap-3 ml-2">
                    <History className="h-4 w-4 text-primary" />
                    <h3 className="text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-[2px]">{t.classifier.history}</h3>
                  </div>
                  <div className="space-y-3">
                    {history && history.map((h) => (
                      <Card key={h.id} className="p-4 bg-[hsl(var(--bg-elevated))] border-[hsl(var(--border-default))] hover:border-primary/30 transition-all cursor-pointer group" onClick={() => setResult(h.result)}>
                        <div className="flex justify-between items-center">
                          <div className="space-y-1">
                            <p className="font-data text-[13px] font-bold text-primary">{h.fraccionHS}</p>
                            <p className="text-[10px] text-[hsl(var(--text-muted))] uppercase truncate max-w-[200px]">{h.description}</p>
                          </div>
                          <ArrowRight className="h-4 w-4 text-[hsl(var(--text-muted))] group-hover:text-primary transition-colors" />
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              </div>

              {/* COLUMNA DERECHA: RESULTADO */}
              <div className="lg:col-span-7">
                {result ? (
                  <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
                    <Card className="rounded-xl border-[hsl(var(--border-strong))] bg-[#0D1117] overflow-hidden shadow-2xl">
                      <div className="p-10 border-b border-[#1E293B] space-y-6">
                        <div className="flex justify-between items-start">
                          <div className="space-y-2">
                            <span className="text-[10px] font-bold text-primary uppercase tracking-[3px]">{t.classifier.results.section1}</span>
                            <h2 className="font-data text-[48px] font-bold text-primary tracking-tighter leading-none">{result.fraccionHS}</h2>
                          </div>
                          <Badge className={cn(
                            "px-4 h-8 font-bold text-[11px] uppercase tracking-widest",
                            result.riesgoClasificacion === 'BAJO' ? 'bg-[#34D399]/10 text-[#34D399] border-[#34D399]/20' : 
                            result.riesgoClasificacion === 'MEDIO' ? 'bg-[#F97316]/10 text-[#F97316] border-[#F97316]/20' : 'bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/20'
                          )}>
                            RIESGO: {result.riesgoClasificacion}
                          </Badge>
                        </div>
                        <p className="text-[16px] text-white/80 font-medium leading-relaxed uppercase">{result.descripcionOficial}</p>
                        <div className="flex gap-6">
                          <div className="space-y-1"><p className="text-[9px] font-bold text-white/40 uppercase">Unidad Medida</p><p className="font-data font-bold text-white">{result.unidadMedida}</p></div>
                          <div className="space-y-1"><p className="text-[9px] font-bold text-white/40 uppercase">IVA</p><p className="font-data font-bold text-white">{result.iva}%</p></div>
                          <div className="space-y-1"><p className="text-[9px] font-bold text-white/40 uppercase">DTA</p><p className="font-data font-bold text-white">{result.dta}%</p></div>
                        </div>
                      </div>

                      <CardContent className="p-10 space-y-12">
                        {/* TAX CALCULATOR */}
                        <div className="space-y-6">
                          <div className="flex items-center gap-3">
                            <Calculator className="h-4 w-4 text-primary" />
                            <h3 className="text-[11px] font-bold text-white/60 uppercase tracking-[2px]">{t.classifier.results.section2}</h3>
                          </div>
                          <div className="rounded-xl border border-[#1E293B] overflow-hidden">
                            <table className="w-full text-left">
                              <thead className="bg-white/5 border-b border-[#1E293B]">
                                <tr>
                                  <th className="px-6 py-3 text-[10px] font-bold text-white/40 uppercase">Régimen / Tratado</th>
                                  <th className="px-6 py-3 text-[10px] font-bold text-white/40 uppercase text-right">Arancel</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#1E293B]">
                                <TariffRow label="Arancel General (NMF)" value={result.arancelGeneral} />
                                {result.arancelTMEC !== null && <TariffRow label="T-MEC" value={result.arancelTMEC} recommended={result.tlcRecomendado === 'T-MEC'} />}
                                {result.arancelTLCUEM !== null && <TariffRow label="TLCUEM" value={result.arancelTLCUEM} recommended={result.tlcRecomendado === 'TLCUEM'} />}
                                {result.arancelAlianzaPacifico !== null && <TariffRow label="Alianza Pacífico" value={result.arancelAlianzaPacifico} recommended={result.tlcRecomendado === 'ALIANZA_PACIFICO'} />}
                              </tbody>
                            </table>
                          </div>
                          <div className="flex justify-between items-center p-6 bg-primary/5 rounded-xl border border-primary/20">
                            <div className="space-y-1">
                              <p className="text-[10px] font-bold text-primary uppercase tracking-widest">IMPUESTO TOTAL ESTIMADO</p>
                              <p className="text-[11px] text-white/60 font-medium uppercase">Incluye Arancel Preferencial + DTA + IVA</p>
                            </div>
                            <span className="font-data text-[32px] font-bold text-[#34D399]">{result.impuestoTotal}%</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                          {/* DOCS */}
                          <div className="space-y-6">
                            <div className="flex items-center gap-3">
                              <FileText className="h-4 w-4 text-primary" />
                              <h3 className="text-[11px] font-bold text-white/60 uppercase tracking-[2px]">{t.classifier.results.section3}</h3>
                            </div>
                            <ul className="space-y-3">
                              {result.documentosRequeridos.map((d, i) => (
                                <li key={i} className="flex items-center gap-3 text-[13px] text-white/80 font-medium">
                                  <CheckCircle2 className="h-4 w-4 text-[#34D399]" /> {d}
                                </li>
                              ))}
                            </ul>
                          </div>
                          {/* PERMITS */}
                          <div className="space-y-6">
                            <div className="flex items-center gap-3">
                              <ShieldCheck className="h-4 w-4 text-primary" />
                              <h3 className="text-[11px] font-bold text-white/60 uppercase tracking-[2px]">{t.classifier.results.section4}</h3>
                            </div>
                            <div className="space-y-4">
                              {result.permisosPrevios.length > 0 || result.normasAplicables.length > 0 ? (
                                <>
                                  {result.permisosPrevios.map((p, i) => <Badge key={i} variant="outline" className="mr-2 mb-2 border-primary/30 text-primary text-[10px]">{p}</Badge>)}
                                  {result.normasAplicables.map((n, i) => <Badge key={i} variant="outline" className="mr-2 mb-2 border-amber-500/30 text-amber-500 text-[10px]">{n}</Badge>)}
                                </>
                              ) : (
                                <p className="text-[12px] font-bold text-[#34D399] uppercase">{t.classifier.results.noPermits}</p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* REGLA DE ORIGEN */}
                        <div className="space-y-4 p-8 bg-white/5 rounded-xl border border-[#1E293B]">
                          <div className="flex items-center gap-3">
                            <Info className="h-4 w-4 text-primary" />
                            <h3 className="text-[11px] font-bold text-white/60 uppercase tracking-[2px]">{t.classifier.results.section5}</h3>
                          </div>
                          <p className="text-[14px] text-white/90 font-medium leading-relaxed italic">"{result.reglasDeOrigen}"</p>
                          <p className="text-[12px] text-white/40 mt-4 leading-relaxed uppercase">{result.notasAduanales}</p>
                        </div>

                        {/* ADVERTENCIAS */}
                        {result.advertencias.length > 0 && (
                          <div className="p-6 bg-red-500/5 rounded-xl border border-red-500/20 space-y-4">
                            <div className="flex items-center gap-3">
                              <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
                              <h3 className="text-[11px] font-bold text-[#EF4444] uppercase tracking-[2px]">{t.classifier.results.section6}</h3>
                            </div>
                            <ul className="space-y-2">
                              {result.advertencias.map((a, i) => <li key={i} className="text-[12px] text-[#EF4444]/80 font-bold uppercase">• {a}</li>)}
                            </ul>
                          </div>
                        )}
                      </CardContent>

                      <div className="p-8 bg-white/5 border-t border-[#1E293B] flex flex-wrap gap-4">
                        <Button onClick={handleExportPDF} variant="outline" className="flex-1 h-11 border-primary text-primary hover:bg-primary/5 font-bold uppercase tracking-wider text-[10px]">
                          <FileDown className="h-4 w-4 mr-2" /> EXPORTAR PDF
                        </Button>
                        <Button onClick={handleSaveQuery} disabled={isSaving} variant="outline" className="flex-1 h-11 border-[#1E293B] text-white/60 hover:text-white font-bold uppercase tracking-wider text-[10px]">
                          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />} GUARDAR CONSULTA
                        </Button>
                        <Button onClick={resetQuery} className="flex-1 h-11 bg-white text-black font-extrabold uppercase tracking-wider text-[10px]">
                          NUEVA CONSULTA
                        </Button>
                      </div>
                    </Card>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center bg-[hsl(var(--bg-elevated))] rounded-xl border border-dashed border-[hsl(var(--border-strong))] p-24 text-center opacity-20">
                    <Tag className="h-16 w-16 text-[hsl(var(--text-secondary))] mb-8" />
                    <h2 className="text-[32px] font-extrabold text-[hsl(var(--foreground))] uppercase tracking-tighter">Terminal de Clasificación</h2>
                    <p className="text-[hsl(var(--text-secondary))] font-bold text-sm uppercase tracking-widest mt-4">Describe la mercancía para iniciar la auditoría de Gemini AI.</p>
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

function TariffRow({ label, value, recommended }: any) {
  return (
    <tr className={cn("transition-colors", recommended ? "bg-[#34D399]/5" : "hover:bg-white/5")}>
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="text-[13px] font-bold text-white/80 uppercase">{label}</span>
          {recommended && <Badge className="bg-[#34D399] text-black text-[8px] font-black h-4 uppercase">RECOMENDADO</Badge>}
        </div>
      </td>
      <td className="px-6 py-4 text-right">
        <span className={cn("font-data text-lg font-bold", recommended ? "text-[#34D399]" : "text-white/60")}>
          {value}%
        </span>
      </td>
    </tr>
  );
}
