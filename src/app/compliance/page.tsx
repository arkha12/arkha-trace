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
  ImageIcon,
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
        description: 'No se pudo acceder a la cámara.',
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
      setTimeout(() => setStatus('OCR'), 1000);
      setTimeout(() => setStatus('AI_EXTRACT'), 2500);
      
      const result = await runComplianceAudit({ documentDataUri: dataUri });
      
      setStatus('VALIDATE');
      setTimeout(() => {
        setReport(result);
        setStatus('DONE');
        toast({ title: "Auditoría Completada", description: "Análisis finalizado con éxito." });
      }, 1000);

    } catch (error: any) {
      setStatus('ERROR');
      toast({ variant: "destructive", title: "Error de Análisis", description: error.message });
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
            <div className="flex items-start gap-6">
              <SidebarTrigger className="h-12 w-12 text-[#8A9099] hover:text-primary mt-1" />
              <div className="space-y-4">
                <h1 className="text-[32px] font-extrabold tracking-tighter text-[#F5F5F0] uppercase">Compliance Agent</h1>
                <p className="text-[#8A9099] font-medium text-sm italic opacity-60 uppercase tracking-[2px]">Terminal de Auditoría ARKHA v2.5</p>
              </div>
            </div>
            
            {status !== 'IDLE' && (
              <Button onClick={resetAudit} variant="outline" className="h-12 px-8 font-bold border-border bg-[#111318] text-[#8A9099] hover:text-white uppercase tracking-wider text-[11px]">
                NUEVA AUDITORÍA
              </Button>
            )}
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            
            <div className="lg:col-span-5 space-y-8">
              <Card className="rounded-xl border-border shadow-arkha bg-[#161B26] overflow-hidden relative">
                {status === 'IDLE' ? (
                  <Tabs defaultValue="upload" className="w-full">
                    <TabsList className="w-full h-14 bg-[#111318] rounded-none border-b border-border p-1">
                      <TabsTrigger value="upload" className="flex-1 rounded-lg font-bold text-[11px] uppercase tracking-widest data-[state=active]:bg-[#161B26] data-[state=active]:text-primary">
                        <Upload className="h-4 w-4 mr-3" /> ARCHIVO
                      </TabsTrigger>
                      <TabsTrigger value="camera" onClick={startCamera} className="flex-1 rounded-lg font-bold text-[11px] uppercase tracking-widest data-[state=active]:bg-[#161B26] data-[state=active]:text-primary">
                        <Camera className="h-4 w-4 mr-3" /> CÁMARA
                      </TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="upload" className="p-10 m-0">
                      <div className="flex flex-col items-center justify-center border-2 border-dashed border-border rounded-xl p-12 group hover:border-primary/50 transition-colors cursor-pointer relative bg-[#0D1117]">
                        <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleFileUpload} accept="image/*,application/pdf" />
                        <FileText className="h-10 w-10 text-primary opacity-40 mb-4" />
                        <p className="text-[11px] font-bold text-[#F5F5F0] uppercase tracking-[3px]">SUBIR CERTIFICADO</p>
                      </div>
                    </TabsContent>

                    <TabsContent value="camera" className="p-0 m-0 bg-black aspect-[3/4] relative">
                      {isCameraActive ? (
                        <>
                          <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                          <div className="absolute inset-0 border-2 border-primary/20 pointer-events-none overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-[2px] bg-primary/40 shadow-arkha animate-scan" />
                          </div>
                          <div className="absolute bottom-8 left-0 w-full flex justify-center">
                            <Button onClick={capturePhoto} className="h-16 w-16 rounded-full bg-white text-primary hover:bg-white/90 shadow-2xl p-0">
                              <div className="h-12 w-12 rounded-full border-4 border-primary" />
                            </Button>
                          </div>
                        </>
                      ) : (
                        <div className="h-full w-full flex flex-col items-center justify-center space-y-4">
                          <Loader2 className="h-10 w-10 animate-spin text-primary" />
                          <p className="font-data text-[10px] font-bold uppercase tracking-[4px] text-[#8A9099]">SENSOR_INIT</p>
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                ) : (
                  <div className="relative aspect-[3/4] bg-[#0D1117] overflow-hidden">
                    {fileType === 'pdf' ? (
                      <iframe src={preview!} className="w-full h-full border-none opacity-60" />
                    ) : (
                      <img src={preview!} alt="Preview" className="w-full h-full object-contain opacity-60" />
                    )}
                    {(status !== 'DONE' && status !== 'ERROR') && (
                      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]">
                        <div className="absolute top-0 left-0 w-full h-[2px] bg-primary animate-scan" />
                      </div>
                    )}
                  </div>
                )}
              </Card>

              {status !== 'IDLE' && status !== 'DONE' && status !== 'ERROR' && (
                <Card className="rounded-xl border-border shadow-arkha bg-[#161B26] p-8">
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <span className="font-data text-[11px] font-bold text-[#8A9099] uppercase tracking-[3px]">PROGRESS_LEDGER</span>
                      <span className="font-data text-[11px] font-bold text-primary uppercase tracking-widest">ARKHA_V2.5</span>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      <div className={cn("h-1.5 rounded-full transition-all duration-500", ['UPLOADING', 'OCR', 'AI_EXTRACT', 'VALIDATE', 'DONE'].includes(status) ? 'bg-primary' : 'bg-[#0D1117]')} />
                      <div className={cn("h-1.5 rounded-full transition-all duration-500", ['OCR', 'AI_EXTRACT', 'VALIDATE', 'DONE'].includes(status) ? 'bg-primary' : 'bg-[#0D1117]')} />
                      <div className={cn("h-1.5 rounded-full transition-all duration-500", ['AI_EXTRACT', 'VALIDATE', 'DONE'].includes(status) ? 'bg-primary' : 'bg-[#0D1117]')} />
                      <div className={cn("h-1.5 rounded-full transition-all duration-500", ['VALIDATE', 'DONE'].includes(status) ? 'bg-primary' : 'bg-[#0D1117]')} />
                    </div>
                  </div>
                </Card>
              )}
            </div>

            <div className="lg:col-span-7">
              {!report && status !== 'IDLE' ? (
                <div className="h-full flex flex-col items-center justify-center bg-[#161B26] rounded-xl border border-border p-16 space-y-10">
                  <div className="space-y-4 text-center">
                    <h2 className="text-[20px] font-bold text-[#F5F5F0] uppercase tracking-wider">Analizando certificado...</h2>
                    <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
                  </div>
                  <div className="w-full max-w-sm space-y-4">
                    <LoadingStep label="Extrayendo entidades..." active={status === 'UPLOADING' || status === 'OCR'} done={['AI_EXTRACT', 'VALIDATE', 'DONE'].includes(status)} />
                    <LoadingStep label="Analizando composición química..." active={status === 'AI_EXTRACT'} done={['VALIDATE', 'DONE'].includes(status)} />
                    <LoadingStep label="Generando reporte de riesgo..." active={status === 'VALIDATE'} done={status === 'DONE'} />
                  </div>
                </div>
              ) : report ? (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                  <Card className="rounded-xl border-border shadow-arkha bg-[#161B26] overflow-hidden">
                    <CardHeader className="p-10 border-b border-border bg-[#111318]/50 flex flex-row items-center justify-between">
                      <div className="space-y-2">
                        <CardTitle className="text-[32px] font-extrabold tracking-tighter text-[#F5F5F0] uppercase">Inteligencia Extraída</CardTitle>
                        <CardDescription className="text-[#8A9099] font-semibold text-[11px] uppercase tracking-[3px]">Reporte Institucional ARKHA.</CardDescription>
                      </div>
                      <StatusBadge status={report.status} />
                    </CardHeader>
                    <CardContent className="p-10 space-y-12">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                        <div className="space-y-6">
                          <SectionTitle icon={Factory} title="ENTIDADES" />
                          <div className="space-y-6">
                            <DataRow label="PROVEEDOR" value={report.entities.supplier} />
                            <DataRow label="NORMA TÉCNICA" value={report.entities.standard} />
                            <DataRow label="PAÍS DE ORIGEN" value={report.entities.country} />
                          </div>
                        </div>
                        <div className="space-y-6 border-l border-border pl-10">
                          <SectionTitle icon={Database} title="MATERIAL" />
                          <div className="space-y-6">
                            <DataRow label="TIPO MATERIAL" value={report.material.type} />
                            <DataRow label="GRADO ACERO" value={report.material.grade} />
                            <DataRow label="HEAT NUMBER" value={report.material.heat_number} highlight />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-8 pt-8 border-t border-border">
                        <SectionTitle icon={Scale} title="ANÁLISIS TÉCNICO" />
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {Object.entries(report.analysis).map(([key, value]) => (
                            value && (
                              <div key={key} className="p-6 bg-[#0D1117] rounded-xl border border-border group hover:border-primary/40 transition-all">
                                <p className="font-data text-[24px] font-bold text-[#F5F5F0] mb-2 group-hover:text-primary">{value}</p>
                                <p className="text-[11px] font-semibold text-[#8A9099] uppercase tracking-widest">{key}</p>
                              </div>
                            )
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-xl border-border shadow-arkha bg-[#161B26] overflow-hidden">
                    <div className="bg-[#E8A838]/5 p-8 border-b border-border flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <AlertTriangle className="h-6 w-6 text-primary" />
                        <div className="space-y-1">
                          <h3 className="text-[20px] font-bold text-[#F5F5F0] uppercase tracking-tight">Motor de Discrepancias</h3>
                          <p className="text-[12px] font-bold text-primary uppercase tracking-widest">{report.discrepancies.length} observaciones detectadas</p>
                        </div>
                      </div>
                    </div>
                    <CardContent className="p-8 space-y-4">
                      {report.discrepancies.map((d, i) => (
                        <div key={i} className="flex gap-6 p-6 rounded-lg bg-[#0D1117] border border-border border-l-[4px] border-l-primary group">
                          <AlertTriangle className="h-5 w-5 text-primary shrink-0 mt-1" />
                          <div className="space-y-3">
                            <div className="flex items-center gap-3">
                              <span className="text-[10px] font-bold uppercase text-[#8A9099] tracking-[2px]">{d.section}</span>
                              <Badge variant="outline" className="text-[9px] h-5 px-3 font-bold border-border bg-[#161B26] uppercase">{d.severity}</Badge>
                            </div>
                            <p className="text-[14px] font-medium text-[#F5F5F0] leading-relaxed line-clamp-3">{d.message}</p>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card className="rounded-xl border-border shadow-arkha bg-[#161B26] p-10 space-y-8">
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <ShieldCheck className="h-6 w-6 text-primary" />
                        <h3 className="text-[20px] font-bold uppercase tracking-tight text-[#F5F5F0]">Análisis de Riesgo y Estrategia</h3>
                      </div>
                      <Badge className={cn("rounded-full px-5 h-8 font-bold text-[12px] uppercase", report.status === 'validated' ? "bg-[#00D97E]/12 text-[#00D97E]" : "bg-[#E8A838]/12 text-primary")}>
                        Riesgo: {report.status === 'validated' ? 'Bajo' : 'Moderado'}
                      </Badge>
                      <p className="text-[#8A9099] text-[15px] leading-relaxed font-medium">
                        {report.compliance_risk}
                      </p>
                    </div>

                    <div className="p-8 rounded-xl bg-[#0D1117] border-l-[4px] border-l-primary border border-border">
                      <p className="text-primary text-[11px] font-bold mb-3 uppercase tracking-[3px]">RECOMENDACIÓN PROFESIONAL</p>
                      <p className="text-[14px] font-semibold text-[#F5F5F0] italic leading-relaxed">"{report.strategic_recommendation}"</p>
                    </div>
                  </Card>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center bg-[#161B26] rounded-xl border border-border p-24 text-center opacity-30">
                  <Scan className="h-16 w-16 text-[#8A9099] mb-8" />
                  <h2 className="text-[32px] font-extrabold text-[#F5F5F0] uppercase tracking-tighter">Terminal Lista</h2>
                  <p className="text-[#8A9099] font-medium text-sm uppercase tracking-widest mt-4">Sincronice un certificado industrial para validación.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </SidebarInset>
    </div>
  );
}

function LoadingStep({ label, active, done }: any) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-border last:border-none">
      <div className="flex items-center gap-4">
        {done ? <CheckCircle className="h-5 w-5 text-[#00D97E]" /> : active ? <Loader2 className="h-5 w-5 animate-spin text-primary" /> : <div className="h-5 w-5 rounded-full border border-border" />}
        <span className={cn("text-[11px] font-bold uppercase tracking-widest", done ? "text-[#00D97E]" : active ? "text-[#F5F5F0] animate-pulse" : "text-[#4A5260]")}>{label}</span>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: any = {
    validated: 'bg-[#00D97E]/12 text-[#00D97E] border-[#00D97E]/20',
    warning: 'bg-[#E8A838]/12 text-primary border-[#E8A838]/20',
    error: 'bg-[#E63946]/12 text-[#E63946] border-[#E63946]/20',
  };
  return <Badge className={cn("rounded-lg px-6 h-10 font-bold uppercase tracking-[2px] text-[11px] border", styles[status])}>{status === 'validated' ? 'VALIDADO' : status.toUpperCase()}</Badge>;
}

function SectionTitle({ icon: Icon, title }: any) {
  return (
    <div className="flex items-center gap-4 mb-6">
      <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <h3 className="text-[11px] font-bold uppercase tracking-[2px] text-[#8A9099]">{title}</h3>
    </div>
  );
}

function DataRow({ label, value, highlight }: any) {
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-bold text-[#8A9099] uppercase tracking-[2px]">{label}</p>
      <p className={cn("text-[16px] font-bold", highlight ? 'text-primary' : 'text-[#F5F5F0]')}>{value || 'NOT DETECTED'}</p>
    </div>
  );
}
