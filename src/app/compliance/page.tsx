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
  Maximize2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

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
      // Step simulation for better UX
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

  const getStatusText = () => {
    switch (status) {
      case 'UPLOADING': return 'Subiendo documento...';
      case 'OCR': return 'Ejecutando OCR industrial...';
      case 'AI_EXTRACT': return 'Extrayendo entidades y valores...';
      case 'VALIDATE': return 'Validando normas técnicas...';
      default: return 'Analizando...';
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-6 md:p-10 max-w-7xl mx-auto w-full space-y-10">
          
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="h-10 w-10 text-slate-400" />
              <div className="space-y-1">
                <h1 className="text-4xl font-black tracking-tighter text-slate-900">Compliance Agent</h1>
                <p className="text-slate-500 font-medium italic">Terminal de auditoría inteligente ARKHA.</p>
              </div>
            </div>
            
            {status !== 'IDLE' && (
              <Button onClick={resetAudit} variant="outline" className="rounded-2xl h-12 px-6 font-bold">
                NUEVA AUDITORÍA
              </Button>
            )}
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Input & Preview Section */}
            <div className="lg:col-span-5 space-y-6">
              <Card className="rounded-[40px] border-none shadow-xl bg-white overflow-hidden relative">
                {status === 'IDLE' ? (
                  <Tabs defaultValue="upload" className="w-full">
                    <TabsList className="w-full h-14 bg-slate-50 rounded-none border-b border-slate-100 p-1">
                      <TabsTrigger value="upload" className="flex-1 rounded-2xl font-bold data-[state=active]:bg-white data-[state=active]:shadow-sm">
                        <Upload className="h-4 w-4 mr-2" /> ARCHIVO
                      </TabsTrigger>
                      <TabsTrigger value="camera" onClick={startCamera} className="flex-1 rounded-2xl font-bold data-[state=active]:bg-white data-[state=active]:shadow-sm">
                        <Camera className="h-4 w-4 mr-2" /> CÁMARA
                      </TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="upload" className="p-10 m-0">
                      <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-[30px] p-10 group hover:border-primary transition-colors cursor-pointer relative">
                        <input
                          type="file"
                          className="absolute inset-0 opacity-0 cursor-pointer"
                          onChange={handleFileUpload}
                          accept="image/*,application/pdf"
                        />
                        <div className="h-20 w-20 bg-primary/10 rounded-[25px] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                          <FileText className="h-10 w-10 text-primary" />
                        </div>
                        <p className="text-sm font-black text-slate-900">SUBIR DOCUMENTO</p>
                        <p className="text-xs text-slate-400 font-medium mt-1">PDF, JPG o PNG hasta 10MB</p>
                      </div>
                    </TabsContent>

                    <TabsContent value="camera" className="p-0 m-0 bg-black aspect-[3/4] relative">
                      {isCameraActive ? (
                        <>
                          <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                          <div className="absolute inset-0 border-2 border-primary/30 pointer-events-none">
                            <div className="absolute top-1/2 left-0 w-full h-[1px] bg-primary/50 shadow-[0_0_15px_rgba(var(--primary),0.8)] animate-scan-line" />
                          </div>
                          <div className="absolute bottom-8 left-0 w-full flex justify-center">
                            <Button onClick={capturePhoto} className="h-16 w-16 rounded-full bg-white text-primary hover:bg-white/90 shadow-2xl p-0">
                              <div className="h-12 w-12 rounded-full border-4 border-primary" />
                            </Button>
                          </div>
                        </>
                      ) : (
                        <div className="h-full w-full flex flex-col items-center justify-center text-white space-y-4">
                          <Loader2 className="h-10 w-10 animate-spin" />
                          <p className="text-xs font-bold uppercase tracking-widest">Iniciando Sensor...</p>
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                ) : (
                  <div className="relative aspect-[3/4] bg-slate-100 overflow-hidden">
                    {fileType === 'pdf' ? (
                      <iframe src={preview!} className="w-full h-full border-none" />
                    ) : (
                      <img src={preview!} alt="Document preview" className="w-full h-full object-contain" />
                    )}
                    
                    {/* Scanning Animation Overlay */}
                    {(status !== 'DONE' && status !== 'ERROR') && (
                      <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px]">
                        <div className="absolute top-0 left-0 w-full h-full scanner-overlay" />
                        <div className="absolute top-0 left-0 w-full h-[2px] bg-primary shadow-[0_0_20px_rgba(var(--primary),1)] animate-scan-line" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="bg-white/90 backdrop-blur-xl px-6 py-4 rounded-3xl shadow-2xl flex items-center gap-3">
                            <Loader2 className="h-5 w-5 animate-spin text-primary" />
                            <span className="text-sm font-black text-slate-900 uppercase tracking-tight">{getStatusText()}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="absolute top-4 right-4">
                      <Button variant="secondary" size="icon" className="rounded-full bg-white/80 backdrop-blur-md shadow-lg">
                        <Maximize2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </Card>

              {status !== 'IDLE' && status !== 'DONE' && status !== 'ERROR' && (
                <Card className="rounded-3xl border-none shadow-sm bg-white p-6">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">ETAPA DE PROCESO</span>
                      <span className="text-[10px] font-black text-primary uppercase">MOTOR ARKHA v2.5</span>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      <div className={`h-1.5 rounded-full ${['UPLOADING', 'OCR', 'AI_EXTRACT', 'VALIDATE', 'DONE'].includes(status) ? 'bg-primary' : 'bg-slate-100'}`} />
                      <div className={`h-1.5 rounded-full ${['OCR', 'AI_EXTRACT', 'VALIDATE', 'DONE'].includes(status) ? 'bg-primary' : 'bg-slate-100'}`} />
                      <div className={`h-1.5 rounded-full ${['AI_EXTRACT', 'VALIDATE', 'DONE'].includes(status) ? 'bg-primary' : 'bg-slate-100'}`} />
                      <div className={`h-1.5 rounded-full ${['VALIDATE', 'DONE'].includes(status) ? 'bg-primary' : 'bg-slate-100'}`} />
                    </div>
                  </div>
                </Card>
              )}
            </div>

            {/* Results Section */}
            <div className="lg:col-span-7 space-y-8">
              {!report && status !== 'IDLE' ? (
                <ResultsSkeleton />
              ) : report ? (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                  {/* Executive Summary */}
                  <Card className="rounded-[40px] border-none shadow-xl bg-white overflow-hidden">
                    <CardHeader className="p-8 border-b border-slate-50 bg-slate-50/30 flex flex-row items-center justify-between">
                      <div>
                        <CardTitle className="text-2xl font-black tracking-tight">Inteligencia Extraída</CardTitle>
                        <CardDescription>Reporte de auditoría de red ARKHA.</CardDescription>
                      </div>
                      <StatusBadge status={report.status} />
                    </CardHeader>
                    <CardContent className="p-8 space-y-10">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                        <div className="space-y-6">
                          <SectionTitle icon={Factory} title="Entidades" />
                          <div className="space-y-3">
                            <DataRow label="Proveedor" value={report.entities.supplier} />
                            <DataRow label="Norma" value={report.entities.standard} />
                            <DataRow label="Origen" value={report.entities.country} />
                            <DataRow label="Tax ID" value={report.entities.tax_id} />
                          </div>
                        </div>
                        <div className="space-y-6">
                          <SectionTitle icon={Database} title="Material" />
                          <div className="space-y-3">
                            <DataRow label="Tipo" value={report.material.type} />
                            <DataRow label="Grado" value={report.material.grade} />
                            <DataRow label="Heat #" value={report.material.heat_number} highlight />
                            <DataRow label="Cantidad" value={report.material.quantity} />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-6">
                        <SectionTitle icon={Scale} title="Análisis Técnico" />
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                          {Object.entries(report.analysis).map(([key, value]) => (
                            value && (
                              <div key={key} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-primary transition-colors">
                                <p className="text-[9px] font-black text-slate-400 uppercase mb-1">{key}</p>
                                <p className="text-base font-black text-slate-900">{value}</p>
                              </div>
                            )
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Discrepancy Engine */}
                  <Card className="rounded-[40px] border-none shadow-sm bg-white overflow-hidden">
                    <div className="bg-amber-500/5 p-6 border-b border-amber-500/10 flex items-center gap-3">
                      <AlertTriangle className="h-6 w-6 text-amber-500" />
                      <h3 className="text-lg font-black text-amber-900">Motor de Discrepancias</h3>
                    </div>
                    <CardContent className="p-8 space-y-4">
                      {report.discrepancies.length > 0 ? (
                        report.discrepancies.map((d, i) => (
                          <div key={i} className="flex gap-4 p-5 rounded-3xl bg-slate-50 border border-slate-100">
                            {d.severity === 'CRITICAL' || d.severity === 'ERROR' ? 
                              <XCircle className="h-5 w-5 text-red-500 mt-1" /> : 
                              <AlertTriangle className="h-5 w-5 text-amber-500 mt-1" />
                            }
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
                          Documentación íntegra. No se detectaron anomalías técnicas.
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Strategic Insight */}
                  <Card className="rounded-[40px] border-none shadow-2xl bg-slate-900 text-white p-8">
                    <div className="space-y-6">
                      <div className="flex items-center gap-3">
                        <ShieldCheck className="h-6 w-6 text-primary" />
                        <h3 className="text-lg font-black uppercase tracking-widest text-primary">Análisis de Riesgo y Estrategia</h3>
                      </div>
                      <p className="text-slate-400 text-sm leading-relaxed font-medium">
                        {report.compliance_risk}
                      </p>
                      <div className="p-6 rounded-3xl bg-white/5 border border-white/10 italic">
                        <p className="text-primary text-[10px] font-black mb-2 uppercase tracking-widest">RECOMENDACIÓN PROFESIONAL</p>
                        <p className="text-sm font-bold text-slate-200">"{report.strategic_recommendation}"</p>
                      </div>
                    </div>
                  </Card>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center bg-white rounded-[40px] border-2 border-dashed border-slate-100 p-20 text-center space-y-6">
                  <div className="h-24 w-24 bg-slate-50 rounded-[35px] flex items-center justify-center text-slate-200">
                    <Scan className="h-12 w-12" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-900">Terminal Lista</h2>
                    <p className="text-slate-500 font-medium max-w-sm mt-2">Sube un certificado industrial para iniciar la validación técnica en tiempo real.</p>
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

function StatusBadge({ status }: { status: string }) {
  const styles: any = {
    validated: 'bg-emerald-500 hover:bg-emerald-600',
    warning: 'bg-amber-100 text-amber-700 hover:bg-amber-200',
    error: 'bg-rose-500 hover:bg-rose-600',
    critical: 'bg-rose-600 hover:bg-rose-700 animate-pulse',
  };
  return <Badge className={`rounded-xl px-4 h-8 font-black uppercase tracking-widest ${styles[status] || 'bg-slate-500'}`}>{status}</Badge>;
}

function SectionTitle({ icon: Icon, title }: any) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className="h-8 w-8 rounded-xl bg-primary/10 flex items-center justify-center">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">{title}</h3>
    </div>
  );
}

function DataRow({ label, value, highlight }: any) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-slate-50">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <span className={`text-xs font-black truncate max-w-[150px] ${highlight ? 'text-primary' : 'text-slate-900'}`}>{value || 'NOT DETECTED'}</span>
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <Card className="rounded-[40px] border-none shadow-xl bg-white p-8 space-y-10">
        <div className="flex justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-48 rounded-xl" />
            <Skeleton className="h-4 w-32 rounded-lg" />
          </div>
          <Skeleton className="h-8 w-24 rounded-xl" />
        </div>
        <div className="grid grid-cols-2 gap-10">
          <div className="space-y-4">
            <Skeleton className="h-4 w-24 rounded-lg" />
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-6 w-full rounded-lg" />)}
          </div>
          <div className="space-y-4">
            <Skeleton className="h-4 w-24 rounded-lg" />
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-6 w-full rounded-lg" />)}
          </div>
        </div>
        <div className="space-y-4 pt-6">
          <Skeleton className="h-4 w-32 rounded-lg" />
          <div className="grid grid-cols-5 gap-3">
            {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-16 w-full rounded-2xl" />)}
          </div>
        </div>
      </Card>
      <Card className="rounded-[40px] border-none shadow-sm bg-white p-8">
        <Skeleton className="h-20 w-full rounded-3xl" />
      </Card>
    </div>
  );
}
