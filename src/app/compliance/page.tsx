'use client';

import React, { useState } from 'react';
import { useUser } from '@/firebase';
import { runComplianceAudit, type ComplianceOutput } from '@/ai/flows/compliance-agent-flow';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { 
  ShieldCheck, 
  Upload, 
  Loader2, 
  FileText, 
  AlertTriangle, 
  Info, 
  XCircle, 
  ChevronRight,
  Database,
  Factory,
  Globe,
  Scale
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function CompliancePage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [report, setReport] = useState<ComplianceOutput | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      setPreview(base64String);
      await startAudit(base64String);
    };
    reader.readAsDataURL(file);
  };

  const startAudit = async (dataUri: string) => {
    setIsAnalyzing(true);
    setReport(null);
    try {
      const result = await runComplianceAudit({ documentDataUri: dataUri });
      setReport(result);
      toast({
        title: "Auditoría Completada",
        description: "El motor de cumplimiento ha finalizado el análisis del documento.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error de Análisis",
        description: error.message || "No se pudo procesar el documento.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'validated': return <Badge className="bg-emerald-500 hover:bg-emerald-600">VALIDATED</Badge>;
      case 'warning': return <Badge variant="secondary" className="bg-amber-100 text-amber-700">WARNING</Badge>;
      case 'error': return <Badge variant="destructive">ERROR</Badge>;
      case 'critical': return <Badge variant="destructive" className="animate-pulse">CRITICAL RISK</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-6 md:p-10 max-w-7xl mx-auto w-full space-y-10">
          <header className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="h-10 w-10 text-slate-400" />
              <div className="space-y-1">
                <h1 className="text-4xl font-black tracking-tighter text-slate-900">Compliance Agent</h1>
                <p className="text-slate-500 font-medium">Motor de inteligencia para verificación de commodities.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <input
                type="file"
                id="doc-upload"
                className="hidden"
                accept="image/*,application/pdf"
                onChange={handleFileUpload}
                disabled={isAnalyzing}
              />
              <label htmlFor="doc-upload">
                <Button asChild className="rounded-2xl h-14 px-8 font-black shadow-lg cursor-pointer">
                  <span>
                    {isAnalyzing ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <Upload className="h-5 w-5 mr-2" />}
                    {isAnalyzing ? "ANALIZANDO..." : "CARGAR CERTIFICADO"}
                  </span>
                </Button>
              </label>
            </div>
          </header>

          {!report && !isAnalyzing && (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-[40px] border-dashed border-2 border-slate-200">
              <div className="h-24 w-24 bg-primary/10 rounded-[35px] flex items-center justify-center mb-6">
                <ShieldCheck className="h-12 w-12 text-primary" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 mb-2">Terminal de Auditoría Lista</h2>
              <p className="text-slate-500 font-medium text-center max-w-md">
                Sube un Certificado de Molino (MTC), reporte de ensayo o certificado de calidad para iniciar la extracción inteligente.
              </p>
            </div>
          )}

          {isAnalyzing && (
            <div className="space-y-8 animate-pulse">
              <Card className="rounded-[40px] border-none shadow-sm h-64 flex items-center justify-center bg-white">
                <div className="text-center space-y-4">
                  <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ejecutando OCR y Validación de Red...</p>
                </div>
              </Card>
            </div>
          )}

          {report && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in duration-700">
              {/* Main Report Column */}
              <div className="lg:col-span-8 space-y-8">
                {/* Executive Summary */}
                <Card className="rounded-[40px] border-none shadow-xl bg-white overflow-hidden">
                  <CardHeader className="p-8 border-b border-slate-50 bg-slate-50/50 flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-2xl font-black tracking-tight">Reporte de Inteligencia Extraída</CardTitle>
                      <CardDescription>Análisis técnico y validación documental ARKHA.</CardDescription>
                    </div>
                    {getStatusBadge(report.status)}
                  </CardHeader>
                  <CardContent className="p-8 space-y-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      <div className="space-y-6">
                        <SectionTitle icon={Factory} title="Entidades Identificadas" />
                        <div className="space-y-3">
                          <DataRow label="Proveedor / Molino" value={report.entities.supplier} />
                          <DataRow label="Norma de Calidad" value={report.entities.standard} />
                          <DataRow label="País de Origen" value={report.entities.country} />
                          <DataRow label="ID Fiscal / Registro" value={report.entities.tax_id} />
                        </div>
                      </div>
                      <div className="space-y-6">
                        <SectionTitle icon={Database} title="Identificación de Material" />
                        <div className="space-y-3">
                          <DataRow label="Tipo de Material" value={report.material.type} />
                          <DataRow label="Grado / Spec" value={report.material.grade} />
                          <DataRow label="Heat / Batch Number" value={report.material.heat_number} highlight />
                          <DataRow label="Cantidad / Lote" value={report.material.quantity} />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <SectionTitle icon={Scale} title="Análisis Técnico / Químico" />
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        {Object.entries(report.analysis).map(([key, value]) => (
                          value && (
                            <div key={key} className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                              <p className="text-[9px] font-black text-slate-400 uppercase mb-1">{key.replace('_', ' ')}</p>
                              <p className="text-lg font-black text-slate-900">{value}</p>
                            </div>
                          )
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Discrepancy Engine */}
                <Card className="rounded-[40px] border-none shadow-sm bg-white">
                  <CardHeader className="p-8 border-b border-slate-50">
                    <div className="flex items-center gap-3">
                      <AlertTriangle className="h-6 w-6 text-amber-500" />
                      <CardTitle className="text-xl font-bold">Motor de Discrepancias</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="p-8 space-y-4">
                    {report.discrepancies.length > 0 ? (
                      report.discrepancies.map((d, i) => (
                        <div key={i} className="flex gap-4 p-5 rounded-3xl bg-slate-50 border border-slate-100">
                          <div className="mt-1">
                            {d.severity === 'CRITICAL' || d.severity === 'ERROR' ? <XCircle className="h-5 w-5 text-red-500" /> : <AlertTriangle className="h-5 w-5 text-amber-500" />}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{d.section}</span>
                              <Badge variant="outline" className="text-[8px] h-4">{d.severity}</Badge>
                            </div>
                            <p className="text-sm font-bold text-slate-900">{d.message}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-6 text-slate-400 font-medium italic">
                        No se detectaron discrepancias técnicas en la validación cruzada.
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Sidebar Insights Column */}
              <div className="lg:col-span-4 space-y-8">
                {/* Risk Analysis */}
                <Card className="rounded-[40px] border-none shadow-sm bg-slate-900 text-white">
                  <CardHeader className="p-8 border-b border-slate-800">
                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                      <Globe className="h-5 w-5 text-primary" /> Análisis de Riesgo
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-8 space-y-6">
                    <p className="text-slate-400 text-sm leading-relaxed">
                      {report.compliance_risk}
                    </p>
                    <div className="pt-6 border-t border-slate-800">
                      <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-4">RECOMENDACIÓN ESTRATÉGICA</p>
                      <p className="text-sm font-bold leading-relaxed italic">
                        "{report.strategic_recommendation}"
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Preview Document */}
                {preview && (
                  <Card className="rounded-[40px] border-none shadow-sm bg-white overflow-hidden">
                    <CardHeader className="p-6 border-b border-slate-50">
                      <CardTitle className="text-sm font-bold">Documento Fuente</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4">
                      <div className="aspect-[3/4] rounded-2xl bg-slate-100 overflow-hidden border border-slate-100">
                        <img src={preview} alt="Certificate preview" className="w-full h-full object-cover" />
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          )}
        </div>
      </SidebarInset>
    </div>
  );
}

function SectionTitle({ icon: Icon, title }: any) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className="h-8 w-8 rounded-xl bg-primary/10 flex items-center justify-center">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <h3 className="text-sm font-black uppercase tracking-widest text-slate-400">{title}</h3>
    </div>
  );
}

function DataRow({ label, value, highlight }: any) {
  return (
    <div className="flex justify-between items-center py-1 border-b border-slate-50">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <span className={`text-xs font-black ${highlight ? 'text-primary' : 'text-slate-900'}`}>{value}</span>
    </div>
  );
}
