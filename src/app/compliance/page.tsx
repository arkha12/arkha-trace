'use client';

import React, { useState, useRef, useEffect } from 'react';
import { runComplianceAudit, type ComplianceOutput } from '@/ai/flows/compliance-agent-flow';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ShieldCheck, 
  Upload, 
  Loader2, 
  AlertTriangle, 
  XCircle, 
  Database,
  Factory,
  Globe,
  Scale,
  Camera,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  Scan,
  Maximize2,
  CheckCircle
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type AuditStatus = 'IDLE' | 'UPLOADING' | 'OCR' | 'AI_EXTRACT' | 'VALIDATE' | 'DONE' | 'ERROR';

export default function CompliancePage() {
  const { toast } = useToast();
  const [status, setStatus] = useState<AuditStatus>('IDLE');
  const [report, setReport] = useState<ComplianceOutput | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileType, setFileType] = useState<'image' | 'pdf' | null>(null);
  
  // Camera refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setHasCameraPermission(true);
        setIsCameraActive(true);
      }
    } catch (err) {
      console.error("Camera error:", err);
      toast({
        variant: 'destructive',
        title: 'Error de Cámara',
        description: 'No se pudo acceder a la cámara. Por favor verifica los permisos.',
      });
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      setIsCameraActive(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        const dataUri = canvas.toDataURL('image/jpeg');
        setPreview(dataUri);
        setFileType('image');
        stopCamera();
        handleStartAudit(dataUri);
      }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileType(file.type.includes('pdf') ? 'pdf' : 'image');
    
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      setPreview(base64String);
      await handleStartAudit(base64String);
    };
    reader.readAsDataURL(file);
  };

  const handleStartAudit = async (dataUri: string) => {
    setStatus('UPLOADING');
    setReport(null);
    
    try {
      // Step simulation for better UX/UI timing
      setTimeout(() => setStatus('OCR'), 1000);
      setTimeout(() => setStatus('AI_EXTRACT'), 2500);
      
      const result = await runComplianceAudit({ documentDataUri: dataUri });
      
      setStatus('VALIDATE');
      setTimeout(() => {
        setReport(result);
        setStatus('DONE');
        toast({
          title: "Auditoría Completada",
          description: "Análisis documental finalizado con éxito.",
        });
      }, 1000);

    } catch (error: any) {
      setStatus('ERROR');
      toast({
        variant: "destructive",
        title: "Error de Análisis",
        description: error.message || "No se pudo procesar el documento.",
      });
    }
  };

  const resetAudit = () => {
    setStatus('IDLE');
    setReport(null);
    setPreview(null);
    setFileType(null);
    stopCamera();
  };

  return (
    <div className="flex h-screen w-full bg-[#0A0A0A] overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-12">
          
          <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
            <div className="flex items-center gap-6">
              <SidebarTrigger className="h-12 w-12 text-[#8A9099] hover:text-primary" />
              <div className="space-y-3">
                <h1 className="text-5xl font-display font-extrabold tracking-tighter text-[#F5F5F0] uppercase leading-none italic">Compliance Agent</h1>
                <p className="text-[#8A9099] font-medium text-sm italic opacity-80 uppercase tracking-widest">Terminal de Auditoría Inteligente ARKHA v2.5</p>
              </div>
            </div>
            
            {status !== 'IDLE' && (
              <Button onClick={resetAudit} variant="outline" className="rounded-sm h-14 px-8 font-black border-border bg-background text-[#8A9099] hover:text-[#F5F5F0] uppercase tracking-widest text-[10px]">
                NUEVA AUDITORÍA
              </Button>
            )}
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            
            {/* Input & Preview Section */}
            <div className="lg:col-span-5 space-y-8">
              <Card className="rounded-sm border-border shadow-industrial bg-[#161B26] overflow-hidden relative">
                {status === 'IDLE' ? (
                  <Tabs defaultValue="upload" className="w-full">
                    <TabsList className="w-full h-16 bg-[#0D1117] rounded-none border-b border-border p-1">
                      <TabsTrigger value="upload" className="flex-1 rounded-sm font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-[#161B26] data-[state=active]:text-primary">
                        <Upload className="h-4 w-4 mr-3" /> ARCHIVO
                      </TabsTrigger>
                      <TabsTrigger value="camera" onClick={startCamera} className="flex-1 rounded-sm font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-[#161B26] data-[state=active]:text-primary">
                        <Camera className="h-4 w-4 mr-3" /> CÁMARA
                      </TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="upload" className="p-12 m-0">
                      <div className="flex flex-col items-center justify-center border-2 border-dashed border-border rounded-sm p-16 group hover:border-primary/50 transition-colors cursor-pointer relative bg-background/20">
                        <input
                          type="file"
                          className="absolute inset-0 opacity-0 cursor-pointer"
                          onChange={handleFileUpload}
                          accept="image/*,application/pdf"
                        />
                        <div className="h-24 w-24 bg-primary/5 rounded-sm border border-primary/20 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                          <FileText className="h-12 w-12 text-primary opacity-60" />
                        </div>
                        <p className="text-xs font-black text-[#F5F5F0] uppercase tracking-[0.3em]">SUBIR CERTIFICADO</p>
                        <p className="text-[10px] text-[#8A9099] font-bold mt-2 uppercase tracking-widest opacity-40">PDF, JPG o PNG hasta 10MB</p>
                      </div>
                    </TabsContent>

                    <TabsContent value="camera" className="p-0 m-0 bg-black aspect-[3/4] relative">
                      {isCameraActive ? (
                        <>
                          <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                          <div className="absolute inset-0 border-2 border-primary/20 pointer-events-none">
                            <div className="absolute top-1/2 left-0 w-full h-[1px] bg-primary/40 shadow-[0_0_15px_rgba(var(--primary),0.8)] animate-scan-line" />
                          </div>
                          <div className="absolute bottom-10 left-0 w-full flex justify-center">
                            <Button onClick={capturePhoto} className="h-20 w-20 rounded-full bg-white text-primary hover:bg-white/90 shadow-2xl p-0">
                              <div className="h-16 w-16 rounded-full border-4 border-primary" />
                            </Button>
                          </div>
                        </>
                      ) : (
                        <div className="h-full w-full flex flex-col items-center justify-center text-[#8A9099] space-y-6">
                          <Loader2 className="h-12 w-12 animate-spin text-primary" />
                          <p className="font-data text-[10px] font-black uppercase tracking-[0.4em]">INICIALIZANDO SENSOR...</p>
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                ) : (
                  <div className="relative aspect-[3/4] bg-background/40 overflow-hidden">
                    {fileType === 'pdf' ? (
                      <iframe src={preview!} className="w-full h-full border-none grayscale opacity-80" />
                    ) : (
                      <img src={preview!} alt="Document preview" className="w-full h-full object-contain grayscale opacity-60" />
                    )}
                    
                    {/* Scanning Animation Overlay */}
                    {(status !== 'DONE' && status !== 'ERROR') && (
                      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]">
                        <div className="absolute top-0 left-0 w-full h-[2px] bg-primary shadow-[0_0_20px_rgba(232,168,56,1)] animate-scan-line" />
                      </div>
                    )}

                    <div className="absolute top-6 right-6">
                      <Button variant="secondary" size="icon" className="rounded-sm bg-[#161B26]/80 backdrop-blur-md border border-border text-primary hover:bg-[#161B26]">
                        <Maximize2 className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>
                )}
              </Card>

              {status !== 'IDLE' && status !== 'DONE' && status !== 'ERROR' && (
                <Card className="rounded-sm border-border shadow-industrial bg-[#161B26] p-8">
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <span className="font-data text-[10px] font-black text-[#8A9099] uppercase tracking-[0.3em]">PROGRESS_LEDGER</span>
                      <span className="font-data text-[10px] font-black text-primary uppercase tracking-widest">ARKHA_ENGINE_V2.5</span>
                    </div>
                    <div className="grid grid-cols-4 gap-3">
                      <div className={cn("h-2 rounded-sm transition-all duration-500", ['UPLOADING', 'OCR', 'AI_EXTRACT', 'VALIDATE', 'DONE'].includes(status) ? 'bg-primary shadow-glow-amber' : 'bg-background')} />
                      <div className={cn("h-2 rounded-sm transition-all duration-500", ['OCR', 'AI_EXTRACT', 'VALIDATE', 'DONE'].includes(status) ? 'bg-primary shadow-glow-amber' : 'bg-background')} />
                      <div className={cn("h-2 rounded-sm transition-all duration-500", ['AI_EXTRACT', 'VALIDATE', 'DONE'].includes(status) ? 'bg-primary shadow-glow-amber' : 'bg-background')} />
                      <div className={cn("h-2 rounded-sm transition-all duration-500", ['VALIDATE', 'DONE'].includes(status) ? 'bg-primary shadow-glow-amber' : 'bg-background')} />
                    </div>
                  </div>
                </Card>
              )}
            </div>

            {/* Results Section */}
            <div className="lg:col-span-7">
              {!report && status !== 'IDLE' ? (
                <div className="h-full flex flex-col items-center justify-center bg-[#161B26] rounded-sm border border-border p-20 space-y-10 animate-in fade-in duration-700">
                  <div className="space-y-4 text-center">
                    <h2 className="text-xl font-display font-black text-[#F5F5F0] uppercase tracking-widest">Analizando certificado...</h2>
                    <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
                  </div>
                  <div className="w-full max-w-sm space-y-4">
                    <LoadingStep label="Extrayendo entidades..." active={status === 'UPLOADING' || status === 'OCR'} done={['AI_EXTRACT', 'VALIDATE', 'DONE'].includes(status)} />
                    <LoadingStep label="Analizando composición química..." active={status === 'AI_EXTRACT'} done={['VALIDATE', 'DONE'].includes(status)} />
                    <LoadingStep label="Generando reporte de riesgo..." active={status === 'VALIDATE'} done={status === 'DONE'} />
                  </div>
                </div>
              ) : report ? (
                <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-1000">
                  {/* Executive Summary */}
                  <Card className="rounded-sm border-border shadow-industrial bg-[#161B26] overflow-hidden">
                    <CardHeader className="p-10 border-b border-border bg-secondary/10 flex flex-row items-center justify-between">
                      <div className="space-y-2">
                        <CardTitle className="text-4xl font-display font-extrabold tracking-tighter text-[#F5F5F0] uppercase italic">Inteligencia Extraída</CardTitle>
                        <CardDescription className="text-[#8A9099] font-medium text-xs uppercase tracking-[0.3em]">Reporte de Auditoría de Red ARKHA Institutional.</CardDescription>
                      </div>
                      <StatusBadge status={report.status} />
                    </CardHeader>
                    <CardContent className="p-10 space-y-12">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 divide-x-0 md:divide-x divide-border">
                        <div className="space-y-8">
                          <SectionTitle icon={Factory} title="Entidades" />
                          <div className="space-y-6">
                            <DataRow label="Proveedor" value={report.entities.supplier} />
                            <DataRow label="Norma Técnica" value={report.entities.standard} />
                            <DataRow label="País de Origen" value={report.entities.country} />
                            <DataRow label="Identificador Fiscal" value={report.entities.tax_id} />
                          </div>
                        </div>
                        <div className="space-y-8 md:pl-10">
                          <SectionTitle icon={Database} title="Material" />
                          <div className="space-y-6">
                            <DataRow label="Tipo de Material" value={report.material.type} />
                            <DataRow label="Grado de Acero" value={report.material.grade} />
                            <DataRow label="Heat Number" value={report.material.heat_number} highlight />
                            <DataRow label="Cantidad Declarada" value={report.material.quantity} />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-8 pt-8 border-t border-border">
                        <SectionTitle icon={Scale} title="Análisis de Composición Química" />
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                          {Object.entries(report.analysis).map(([key, value]) => (
                            value && (
                              <div key={key} className="p-6 bg-background rounded-sm border border-border group hover:border-primary/40 transition-all shadow-inner">
                                <p className="font-data text-[24px] font-bold text-[#F5F5F0] leading-none mb-3 group-hover:text-primary transition-colors">{value}</p>
                                <p className="text-[10px] font-black text-[#8A9099] uppercase tracking-widest">{key}</p>
                              </div>
                            )
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Discrepancy Engine */}
                  <Card className="rounded-sm border-border shadow-industrial bg-[#161B26] overflow-hidden">
                    <div className="bg-amber-500/5 p-8 border-b border-border flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-sm bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
                          <AlertTriangle className="h-6 w-6 text-amber-500" />
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-xl font-display font-black text-[#F5F5F0] uppercase tracking-widest">Motor de Discrepancias</h3>
                          <p className="text-xs font-bold text-amber-500/70 uppercase tracking-widest">{report.discrepancies.length} observaciones detectadas</p>
                        </div>
                      </div>
                    </div>
                    <CardContent className="p-8 space-y-4">
                      {report.discrepancies.length > 0 ? (
                        report.discrepancies.map((d, i) => (
                          <div key={i} className="flex gap-6 p-6 rounded-sm bg-background border border-border border-l-[3px] border-l-amber-500 group hover:bg-[#161B26] transition-colors">
                            <AlertTriangle className="h-6 w-6 text-amber-500 shrink-0 mt-1" />
                            <div className="space-y-3">
                              <div className="flex items-center gap-3">
                                <span className="font-data text-[10px] font-black uppercase text-[#8A9099] tracking-[0.2em]">{d.section}</span>
                                <Badge variant="outline" className="text-[8px] h-5 px-3 font-black border-border bg-secondary/50 uppercase tracking-widest">{d.severity}</Badge>
                              </div>
                              <p className="text-sm font-bold text-[#F5F5F0] leading-relaxed line-clamp-3">{d.message}</p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-10 space-y-4">
                          <CheckCircle2 className="h-12 w-12 text-[#00D97E] mx-auto opacity-40" />
                          <p className="text-xs font-bold text-[#8A9099] uppercase tracking-[0.3em] italic">Documentación íntegra. No se detectaron anomalías técnicas.</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Strategic Insight */}
                  <Card className="rounded-sm border-border shadow-industrial bg-[#161B26] p-10 space-y-10">
                    <div className="space-y-6">
                      <div className="flex items-center gap-4">
                        <ShieldCheck className="h-7 w-7 text-primary" />
                        <h3 className="text-xl font-display font-black uppercase tracking-[0.2em] text-[#F5F5F0]">Análisis de Riesgo y Estrategia</h3>
                      </div>
                      
                      <div className="flex items-center gap-4 px-5 py-3 bg-secondary/20 border border-border rounded-sm self-start inline-flex">
                        <div className={cn("h-2.5 w-2.5 rounded-full", report.status === 'validated' ? 'bg-[#00D97E]' : report.status === 'warning' ? 'bg-amber-500' : 'bg-red-500')} />
                        <p className="text-sm font-black text-[#F5F5F0] uppercase tracking-widest">Nivel de Riesgo: {report.status.toUpperCase()}</p>
                      </div>

                      <p className="text-[#8A9099] text-base leading-[1.7] font-medium italic line-clamp-4">
                        {report.compliance_risk}
                      </p>
                    </div>

                    <div className="p-10 rounded-sm bg-[#0D1117] border-l-4 border-l-primary border border-border shadow-inner">
                      <p className="text-primary text-[10px] font-black mb-4 uppercase tracking-[0.4em]">RECOMENDACIÓN PROFESIONAL ARKHA</p>
                      <p className="text-sm font-bold text-[#F5F5F0] leading-relaxed italic">"{report.strategic_recommendation}"</p>
                    </div>
                  </Card>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center bg-[#161B26] rounded-sm border border-border p-24 text-center space-y-10">
                  <div className="h-32 w-32 bg-background rounded-sm border border-border flex items-center justify-center text-secondary/20 shadow-inner">
                    <Scan className="h-16 w-16" />
                  </div>
                  <div className="space-y-4">
                    <h2 className="text-3xl font-display font-black text-[#F5F5F0] uppercase tracking-widest italic">Terminal Lista</h2>
                    <p className="text-[#8A9099] font-medium max-w-sm mx-auto text-sm uppercase tracking-widest opacity-60 leading-relaxed">Sincronice un certificado industrial para iniciar la validación técnica en tiempo real.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </SidebarInset>
    </div>
  );
}

function LoadingStep({ label, active, done }: { label: string, active: boolean, done: boolean }) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-border/40 last:border-none">
      <div className="flex items-center gap-4">
        {done ? (
          <CheckCircle className="h-5 w-5 text-[#00D97E]" />
        ) : active ? (
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        ) : (
          <div className="h-5 w-5 rounded-full border border-border" />
        )}
        <span className={cn("text-xs font-bold uppercase tracking-widest", done ? "text-[#00D97E]" : active ? "text-[#F5F5F0] animate-pulse" : "text-[#8A9099] opacity-40")}>
          {label}
        </span>
      </div>
      {done && <span className="font-data text-[8px] text-[#00D97E] font-black uppercase tracking-widest">OK</span>}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: any = {
    validated: 'bg-[#00D97E] text-black shadow-[0_0_15px_rgba(0,217,126,0.3)]',
    warning: 'bg-amber-500 text-black shadow-[0_0_15px_rgba(232,168,56,0.3)]',
    error: 'bg-red-500 text-white shadow-[0_0_15px_rgba(230,57,70,0.3)]',
    critical: 'bg-red-600 text-white animate-pulse shadow-[0_0_20px_rgba(230,57,70,0.5)]',
  };
  return <Badge className={`rounded-sm px-6 h-10 font-black uppercase tracking-[0.3em] text-[10px] border-none ${styles[status] || 'bg-slate-500'}`}>{status === 'validated' ? 'VALIDADO' : status.toUpperCase()}</Badge>;
}

function SectionTitle({ icon: Icon, title }: any) {
  return (
    <div className="flex items-center gap-4 mb-6">
      <div className="h-10 w-10 rounded-sm bg-primary/10 flex items-center justify-center border border-primary/20">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <h3 className="text-[11px] font-black uppercase tracking-[0.3em] text-[#8A9099]">{title}</h3>
    </div>
  );
}

function DataRow({ label, value, highlight }: any) {
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-black text-[#8A9099] uppercase tracking-[0.2em]">{label}</p>
      <p className={cn("text-base font-bold truncate", highlight ? 'text-primary' : 'text-[#F5F5F0]')}>{value || 'NOT DETECTED'}</p>
    </div>
  );
}
