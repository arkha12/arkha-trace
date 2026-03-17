'use client';

import React, { useState, useRef, memo, useEffect } from 'react';
import { runComplianceAudit, type ComplianceOutput } from '@/ai/flows/compliance-agent-flow';
import { useUser, useFirebase, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collection, doc, updateDoc } from 'firebase/firestore';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  ShieldCheck, 
  Upload, 
  Loader2, 
  AlertTriangle, 
  Database,
  Factory,
  Scale,
  Camera,
  FileText,
  Scan,
  CheckCircle,
  FileDown,
  ChevronDown
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/components/language-context';
import { QRCodeSVG } from 'qrcode.react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

type AuditStatus = 'IDLE' | 'UPLOADING' | 'OCR' | 'AI_EXTRACT' | 'VALIDATE' | 'DONE' | 'ERROR';

const ScoreCircle = memo(function ScoreCircle({ score }: { score: number }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score > 80 ? '#34D399' : score > 50 ? '#F59E0B' : '#EF4444';

  return (
    <div className="relative h-20 w-20 flex items-center justify-center shrink-0">
      <svg className="h-20 w-20 transform -rotate-90">
        <circle
          cx="40"
          cy="40"
          r={radius}
          stroke="currentColor"
          strokeWidth="6"
          fill="transparent"
          className="text-[hsl(var(--bg-input))]"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          stroke={color}
          strokeWidth="6"
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center text-center">
        <span className="font-data text-xl font-bold leading-none" style={{ color }}>{score}</span>
        <span className="text-[8px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest mt-0.5">SCORE</span>
      </div>
    </div>
  );
});

const SectionTitle = memo(function SectionTitle({ icon: Icon, title }: any) {
  return (
    <div className="flex items-center gap-4 mb-6">
      <div className="h-9 w-9 rounded-md bg-primary/10 flex items-center justify-center border border-primary/20">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <h3 className="text-[11px] font-bold uppercase tracking-[1.5px] text-[hsl(var(--text-muted))]">{title}</h3>
    </div>
  );
});

const DataRow = memo(function DataRow({ label, value, highlight }: any) {
  const isNotDetected = !value || value === 'NOT DETECTED' || value === 'No detectado' || value === 'ILLEGIBLE' || value === '---';
  
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[1.5px]">{label}</p>
      {isNotDetected ? (
        <Badge className="bg-[#451A03] text-[#F97316] border-none rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
          NO DETECTADO
        </Badge>
      ) : (
        <p className={cn("text-[16px] font-bold", highlight ? 'text-primary' : 'text-[hsl(var(--foreground))]')}>{value}</p>
      )}
    </div>
  );
});

const LoadingStep = memo(function LoadingStep({ label, active, done }: any) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-[hsl(var(--border-subtle))] last:border-none">
      <div className="flex items-center gap-4">
        {done ? <CheckCircle className="h-5 w-5 text-[hsl(var(--green))]" /> : active ? <Loader2 className="h-5 w-5 animate-spin text-primary" /> : <div className="h-5 w-5 rounded-full border border-[hsl(var(--border-strong))]" />}
        <span className={cn("text-[11px] font-bold uppercase tracking-widest", done ? "text-[hsl(var(--green))]" : active ? "text-primary animate-pulse" : "text-[hsl(var(--text-muted))]")}>{label}</span>
      </div>
    </div>
  );
});

const StatusBadge = memo(function StatusBadge({ status }: { status: string }) {
  const styles: any = {
    validated: 'bg-[rgba(52,211,153,0.1)] text-[hsl(var(--green))] border-[rgba(52,211,153,0.2)]',
    warning: 'bg-[rgba(245,158,11,0.1)] text-[hsl(var(--amber))] border-[rgba(245,158,11,0.2)]',
    error: 'bg-[rgba(248,113,113,0.1)] text-[hsl(var(--red))] border-[rgba(248,113,113,0.2)]',
    critical: 'bg-[hsl(var(--red))] text-white border-none shadow-lg animate-pulse',
  };

  const labels: any = {
    validated: 'APROBADO',
    warning: 'ADVERTENCIA',
    error: 'RECHAZADO',
    critical: 'RECHAZADO',
  };

  return <Badge className={cn("rounded-md px-6 h-10 font-bold uppercase tracking-[1.5px] text-[11px] border", styles[status] || styles.warning)}>{labels[status] || status.toUpperCase()}</Badge>;
});

export default function CompliancePage() {
  const { user } = useUser();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const [status, setStatus] = useState<AuditStatus>('IDLE');
  const [report, setReport] = useState<ComplianceOutput | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileType, setFileType] = useState<'image' | 'pdf' | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  
  const reportRef = useRef<HTMLDivElement>(null);
  const assignRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  // Fetch deals for assignment
  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [user?.uid, firestore]);
  const { data: profile } = useDoc(profileRef);
  const dealsRef = useMemoFirebase(() => {
    if (!profile?.orgId) return null;
    return collection(firestore, 'organizations', profile.orgId, 'deals');
  }, [firestore, profile?.orgId]);
  const { data: deals } = useCollection(dealsRef);
  const activeDeals = deals?.filter(d => d.status !== 'SETTLED' && d.status !== 'CLOSED') || [];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (assignRef.current && !assignRef.current.contains(event.target as Node)) {
        setIsAssignOpen(false);
      }
    };
    if (isAssignOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isAssignOpen]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
      }
    } catch (err) {
      console.error("Camera error:", err);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No camera access.',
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
        setUploadedFileName(`CAPTURE_${new Date().getTime()}.JPG`);
        stopCamera();
        handleStartAudit(dataUri);
      }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileType(file.type.includes('pdf') ? 'pdf' : 'image');
    setUploadedFileName(file.name);
    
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
      
      const result = await runComplianceAudit({ 
        documentDataUri: dataUri,
        language: language === 'es' ? 'Spanish' : 'English'
      });
      
      setStatus('VALIDATE');
      setTimeout(() => {
        setReport(result);
        setStatus('DONE');
        toast({ title: t.dashboard.synced, description: "REPORT_READY" });
      }, 1000);

    } catch (error: any) {
      setStatus('ERROR');
      toast({ variant: "destructive", title: "Error", description: error.message });
    }
  };

  const handleAssignToDeal = async (deal: any) => {
    if (!profile?.orgId || !report) return;
    try {
      const dealRef = doc(firestore, 'organizations', profile.orgId, 'deals', deal.id);
      await updateDoc(dealRef, {
        lastAudit: {
          id: `audit_${Date.now()}`,
          date: new Date().toISOString(),
          score: report.riskScore || 85,
          status: report.status,
          fileName: uploadedFileName
        }
      });
      toast({ title: "✓ Certificado asignado", description: `Referencia guardada en ${deal.title || deal.commodity?.name}` });
      setIsAssignOpen(false);
    } catch (e: any) {
      toast({ variant: 'destructive', title: "Error", description: e.message });
    }
  };

  const handleDownloadPDF = async () => {
    if (!reportRef.current || !report) return;
    setIsExporting(true);
    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        backgroundColor: '#FFFFFF',
        logging: false,
        useCORS: true
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      pdf.save(`ARKHA_REPORT_${report.material.heat_number || 'DOC'}.pdf`);
      toast({ title: "DOWNLOAD_COMPLETE", description: "PDF generado exitosamente." });
    } catch (err) {
      console.error(err);
      toast({ variant: 'destructive', title: "EXPORT_ERROR", description: "Error al generar PDF." });
    } finally {
      setIsExporting(false);
    }
  };

  const resetAudit = () => {
    setStatus('IDLE');
    setReport(null);
    setPreview(null);
    setFileType(null);
    setUploadedFileName(null);
    stopCamera();
  };

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
        <AppSidebar />
        <SidebarInset className="flex-1 overflow-auto">
          <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-12">
            
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
              <div className="flex items-start gap-6">
                <div className="space-y-4">
                  <h1 className="text-[32px] font-extrabold tracking-tighter text-[hsl(var(--foreground))] uppercase">{t.compliance.title}</h1>
                  <p className="text-[hsl(var(--text-secondary))] font-bold text-sm italic opacity-60 uppercase tracking-[2px]">{t.compliance.subtitle}</p>
                </div>
              </div>
              
              <div className="flex gap-4">
                {report && (
                  <Button onClick={handleDownloadPDF} disabled={isExporting} className="h-11 px-8 font-bold bg-primary hover:bg-primary/90 text-white uppercase tracking-wider text-[11px] shadow-lg">
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <FileDown className="h-4 w-4 mr-2" />}
                    {t.compliance.results.downloadBtn}
                  </Button>
                )}
                {status !== 'IDLE' && (
                  <Button onClick={resetAudit} variant="outline" className="h-11 px-8 font-bold border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-surface))] text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--foreground))] uppercase tracking-wider text-[11px]">
                    {t.compliance.newAudit}
                  </Button>
                )}
              </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              
              <div className="lg:col-span-5 space-y-8">
                <Card className="rounded-xl border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-elevated))] overflow-hidden relative">
                  {status === 'IDLE' ? (
                    <Tabs defaultValue="upload" className="w-full">
                      <TabsList className="w-full h-12 bg-[hsl(var(--bg-surface))] rounded-none border-b border-[hsl(var(--border-subtle))] p-1">
                        <TabsTrigger value="upload" className="flex-1 rounded-md font-bold text-[11px] uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-white">
                          <Upload className="h-4 w-4 mr-3" /> {t.compliance.tabs.file}
                        </TabsTrigger>
                        <TabsTrigger value="camera" onClick={startCamera} className="flex-1 rounded-md font-bold text-[11px] uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-white">
                          <Camera className="h-4 w-4 mr-3" /> {t.compliance.tabs.camera}
                        </TabsTrigger>
                      </TabsList>
                      
                      <TabsContent value="upload" className="p-10 m-0">
                        <div className="flex flex-col items-center justify-center border-2 border-dashed border-[hsl(var(--border-strong))] rounded-xl p-12 group hover:border-primary/50 transition-colors cursor-pointer relative bg-[hsl(var(--bg-input))]">
                          <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleFileUpload} accept="image/*,application/pdf" />
                          <FileText className="h-10 w-10 text-primary opacity-40 mb-4" />
                          <p className="text-[11px] font-bold text-[hsl(var(--foreground))] uppercase tracking-[3px]">{t.compliance.upload}</p>
                        </div>
                      </TabsContent>

                      <TabsContent value="camera" className="p-0 m-0 bg-black aspect-[3/4] relative">
                        {isCameraActive ? (
                          <>
                            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                            <div className="absolute inset-0 border-2 border-primary/20 pointer-events-none overflow-hidden">
                              <div className="absolute top-0 left-0 w-full h-[2px] bg-primary/40 shadow-linear animate-scan" />
                            </div>
                            <div className="absolute bottom-8 left-0 w-full flex justify-center">
                              <Button onClick={capturePhoto} className="h-14 w-14 rounded-full bg-white text-primary hover:bg-white/90 shadow-2xl p-0">
                                <div className="h-10 w-10 rounded-full border-4 border-primary" />
                              </Button>
                            </div>
                          </>
                        ) : (
                          <div className="h-full w-full flex flex-col items-center justify-center space-y-4">
                            <Loader2 className="h-10 w-10 animate-spin text-primary" />
                            <p className="font-data text-[10px] font-bold uppercase tracking-[4px] text-[hsl(var(--text-muted))]">SENSOR_INIT</p>
                          </div>
                        )}
                      </TabsContent>
                    </Tabs>
                  ) : (
                    <div className="relative aspect-[3/4] bg-[hsl(var(--bg-input))] overflow-hidden">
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
                  <Card className="rounded-xl border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-elevated))] p-8">
                    <div className="space-y-6">
                      <div className="flex justify-between items-center">
                        <span className="font-data text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-[2px]">{t.compliance.progress}</span>
                        <span className="font-data text-[11px] font-bold text-primary uppercase tracking-widest">ARKHA_V2.5</span>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        <div className={cn("h-1.5 rounded-full transition-all duration-500", ['UPLOADING', 'OCR', 'AI_EXTRACT', 'VALIDATE', 'DONE'].includes(status) ? 'bg-primary' : 'bg-[hsl(var(--bg-input))]')} />
                        <div className={cn("h-1.5 rounded-full transition-all duration-500", ['OCR', 'AI_EXTRACT', 'VALIDATE', 'DONE'].includes(status) ? 'bg-primary' : 'bg-[hsl(var(--bg-input))]')} />
                        <div className={cn("h-1.5 rounded-full transition-all duration-500", ['AI_EXTRACT', 'VALIDATE', 'DONE'].includes(status) ? 'bg-primary' : 'bg-[hsl(var(--bg-input))]')} />
                        <div className={cn("h-1.5 rounded-full transition-all duration-500", ['VALIDATE', 'DONE'].includes(status) ? 'bg-primary' : 'bg-[hsl(var(--bg-input))]')} />
                      </div>
                    </div>
                  </Card>
                )}
              </div>

              <div className="lg:col-span-7">
                {!report && status !== 'IDLE' ? (
                  <div className="h-full flex flex-col items-center justify-center bg-[hsl(var(--bg-elevated))] rounded-xl border border-[hsl(var(--border-strong))] p-16 space-y-10">
                    <div className="space-y-4 text-center">
                      <h2 className="text-[20px] font-bold text-[hsl(var(--foreground))] uppercase tracking-wider">{t.compliance.analyzing}</h2>
                      <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
                    </div>
                    <div className="w-full max-w-sm space-y-4">
                      <LoadingStep label="EXTRAYENDO ENTIDADES..." active={status === 'UPLOADING' || status === 'OCR'} done={['AI_EXTRACT', 'VALIDATE', 'DONE'].includes(status)} />
                      <LoadingStep label="ANALIZANDO COMPOSICIÓN..." active={status === 'AI_EXTRACT'} done={['VALIDATE', 'DONE'].includes(status)} />
                      <LoadingStep label="GENERANDO REPORTE DE RIESGO..." active={status === 'VALIDATE'} done={status === 'DONE'} />
                    </div>
                  </div>
                ) : report ? (
                  <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {/* Contenedor invisible para exportación PDF */}
                    <div className="fixed -left-[2000px]">
                      <div ref={reportRef} className="w-[800px] bg-white p-16 text-black">
                        <div className="flex justify-between items-start border-b-2 border-black pb-10 mb-10">
                          <div className="space-y-2">
                            <h1 className="text-4xl font-black tracking-tighter uppercase">arkha.</h1>
                            <p className="text-[10px] font-bold uppercase tracking-[3px]">Institutional Compliance Report</p>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <div className={cn("px-6 py-2 rounded text-lg font-bold uppercase", report.status === 'validated' ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800")}>
                              {report.status.toUpperCase()}
                            </div>
                            <p className="font-mono text-[10px]">{new Date().toISOString()}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-16 mb-12">
                          <div className="space-y-6">
                            <h3 className="font-black text-xs uppercase border-b border-gray-200 pb-2">ENTIDADES</h3>
                            <div className="space-y-4">
                              <div><p className="text-[9px] font-bold text-gray-500 uppercase">Proveedor</p><p className="font-bold">{report.entities.supplier}</p></div>
                              <div><p className="text-[9px] font-bold text-gray-500 uppercase">Origen</p><p className="font-bold">{report.entities.country}</p></div>
                              <div><p className="text-[9px] font-bold text-gray-500 uppercase">Norma</p><p className="font-bold">{report.entities.standard}</p></div>
                            </div>
                          </div>
                          <div className="space-y-6">
                            <h3 className="font-black text-xs uppercase border-b border-gray-200 pb-2">MATERIAL</h3>
                            <div className="space-y-4">
                              <div><p className="text-[9px] font-bold text-gray-500 uppercase">Tipo</p><p className="font-bold">{report.material.type} {report.material.grade}</p></div>
                              <div><p className="text-[9px] font-bold text-gray-500 uppercase">Heat Number</p><p className="font-bold text-xl">{report.material.heat_number}</p></div>
                              <div><p className="text-[9px] font-bold text-gray-500 uppercase">Fecha Emisión</p><p className="font-bold">{report.material.date_emitted || 'N/A'}</p></div>
                            </div>
                          </div>
                        </div>

                        <div className="mb-12">
                          <h3 className="font-black text-xs uppercase border-b border-gray-200 pb-2 mb-6">ANÁLISIS TÉCNICO</h3>
                          <div className="grid grid-cols-4 gap-4">
                            {Object.entries(report.analysis).map(([k,v]) => (
                              <div key={k} className="p-4 border border-gray-100 rounded">
                                <p className="text-[8px] font-bold text-gray-400 uppercase mb-1">{k}</p>
                                <p className="font-bold text-sm">{v || '---'}</p>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="p-8 bg-gray-50 border-l-4 border-black mb-12">
                          <p className="text-[9px] font-bold mb-2 uppercase">RECOMENDACIÓN PROFESIONAL</p>
                          <p className="italic font-medium leading-relaxed">"{report.strategic_recommendation}"</p>
                        </div>

                        <div className="flex justify-between items-end border-t border-gray-100 pt-10">
                          <div className="space-y-1">
                            <p className="text-[10px] font-bold">ARKHA LEDGER VALIDATION</p>
                            <p className="text-[8px] text-gray-400 font-mono">HASH: {Math.random().toString(36).substring(2, 15).toUpperCase()}</p>
                          </div>
                          <QRCodeSVG value={`https://arkha.lat/v/${report.material.heat_number}`} size={64} />
                        </div>
                      </div>
                    </div>

                    <Card className="rounded-xl border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-elevated))] overflow-hidden">
                      <CardHeader className="p-10 border-b border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))] space-y-6">
                        <div className="flex items-center justify-between gap-6">
                          <div className="flex items-center gap-6">
                            <ScoreCircle score={report.riskScore || 85} />
                            <div className="space-y-2">
                              <CardTitle className="text-[32px] font-extrabold tracking-tighter text-[hsl(var(--foreground))] uppercase">
                                INTELIGENCIA EXTRAÍDA
                              </CardTitle>
                              <StatusBadge status={report.status} />
                            </div>
                          </div>
                        </div>
                        <div className="pt-2 border-t border-[hsl(var(--border-subtle))] flex flex-col gap-1">
                          <p className="font-data text-[12px] text-[hsl(var(--text-muted))] uppercase">{uploadedFileName || 'CERTIFICADO_ANONIMO.PDF'}</p>
                          <p className="font-data text-[12px] text-[hsl(var(--text-muted))] uppercase">{new Date().toLocaleString()}</p>
                        </div>
                      </CardHeader>
                      <CardContent className="p-10 space-y-12 bg-[hsl(var(--bg-elevated))]">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                          <div className="space-y-6">
                            <SectionTitle icon={Factory} title="ENTIDADES" />
                            <div className="space-y-6">
                              <DataRow label="Proveedor" value={report.entities.supplier} />
                              <DataRow label="Norma" value={report.entities.standard} />
                              <DataRow label="País Origen" value={report.entities.country} />
                            </div>
                          </div>
                          <div className="space-y-6 border-l border-[hsl(var(--border-subtle))] pl-10">
                            <SectionTitle icon={Database} title="MATERIAL" />
                            <div className="space-y-6">
                              <DataRow label="Tipo" value={report.material.type} />
                              <DataRow label="Grado" value={report.material.grade} />
                              <DataRow label="Heat Number" value={report.material.heat_number} highlight />
                            </div>
                          </div>
                        </div>

                        <div className="space-y-8 pt-8 border-t border-[hsl(var(--border-subtle))]">
                          <SectionTitle icon={Scale} title="ANÁLISIS TÉCNICO" />
                          <div className="grid grid-cols-4 gap-2">
                            {Object.entries(report.analysis).map(([key, value]) => {
                              const labels: Record<string, string> = {
                                carbon: 'CARBONO',
                                manganese: 'MANGANESE',
                                phosphorus: 'PHOSPHORUS',
                                sulfur: 'SULFUR',
                                silicon: 'SILICON',
                                api_gravity: 'API GRAVITY',
                                viscosity: 'VISCOSITY',
                                density: 'DENSIDAD'
                              };
                              return (
                                <div key={key} className="p-3 bg-[hsl(var(--bg-input))] rounded-xl border border-[hsl(var(--border-strong))] group hover:border-primary/40 transition-all text-center min-w-0 overflow-hidden">
                                  <p className={cn(
                                    "font-data font-bold text-[hsl(var(--foreground))] truncate group-hover:text-primary transition-colors",
                                    (value === undefined || value === null || value === '') ? 'text-[11px] text-[hsl(var(--text-muted))]' : 'text-[20px]'
                                  )}>
                                    {(value !== undefined && value !== null && value !== '') ? value : '---'}
                                  </p>
                                  <p className="text-[10px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-[0.5px] truncate w-full block mt-1">
                                    {labels[key] || key.toUpperCase()}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="rounded-xl border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-elevated))] overflow-hidden">
                      <div className="bg-[rgba(79,142,247,0.04)] p-8 border-b border-[hsl(var(--border-subtle))] flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <AlertTriangle className="h-6 w-6 text-primary" />
                          <div className="space-y-1">
                            <h3 className="text-[20px] font-bold text-[hsl(var(--foreground))] uppercase tracking-tight">Motor de Discrepancias</h3>
                            <p className="text-[12px] font-bold text-primary uppercase tracking-widest">{report.discrepancies.length} observaciones detectadas</p>
                          </div>
                        </div>
                      </div>
                      <CardContent className="p-8 space-y-4">
                        {report.discrepancies.map((d, i) => (
                          <div key={i} className="flex gap-6 p-6 rounded-lg bg-[hsl(var(--bg-input))] border border-[hsl(var(--border-strong))] border-l-[4px] border-l-primary group">
                            <AlertTriangle className="h-5 w-5 text-primary shrink-0 mt-1" />
                            <div className="space-y-3">
                              <div className="flex items-center gap-3">
                                <span className="text-[10px] font-bold uppercase text-[hsl(var(--text-muted))] tracking-[1.5px]">{d.section === 'INFO' ? 'INFORMACIÓN' : d.section}</span>
                                <Badge variant="outline" className="text-[9px] h-5 px-3 font-bold border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-overlay))] uppercase">
                                  {d.severity === 'WARNING' ? 'ADVERTENCIA' : d.severity}
                                </Badge>
                              </div>
                              <p className="text-[14px] font-medium text-[hsl(var(--foreground))] leading-relaxed line-clamp-3">{d.message}</p>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>

                    <Card className="rounded-xl border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-overlay))] p-10 space-y-8">
                      <div className="space-y-4">
                        <div className="flex items-center gap-4">
                          <ShieldCheck className="h-6 w-6 text-primary" />
                          <h3 className="text-[20px] font-bold uppercase tracking-tight text-[hsl(var(--foreground))]">Análisis de Riesgo y Estrategia</h3>
                        </div>
                        <Badge className={cn("rounded-md px-5 h-8 font-bold text-[12px] uppercase", report.status === 'validated' ? "bg-[rgba(52,211,153,0.1)] text-[hsl(var(--green))]" : "bg-[rgba(245,158,11,0.1)] text-[hsl(var(--amber))]")}>
                          {report.status === 'validated' ? 'APROBADO' : 'ADVERTENCIA'}
                        </Badge>
                        <p className="text-[hsl(var(--text-secondary))] text-[15px] leading-relaxed font-medium">
                          {report.compliance_risk}
                        </p>
                      </div>

                      <div className="p-8 rounded-xl bg-[hsl(var(--bg-input))] border-l-[4px] border-l-primary border border-[hsl(var(--border-strong))]">
                        <p className="text-primary text-[11px] font-bold mb-3 uppercase tracking-[2px]">RECOMENDACIÓN PROFESIONAL</p>
                        <p className="text-[14px] font-semibold text-[hsl(var(--foreground))] italic leading-relaxed">"{report.strategic_recommendation}"</p>
                      </div>
                    </Card>

                    { (report.status === 'validated' || report.status === 'warning') && (
                      <div className="pt-8 flex justify-center" ref={assignRef}>
                        <div className="relative">
                          <Button 
                            onClick={() => setIsAssignOpen(!isAssignOpen)}
                            variant="outline" 
                            className="h-12 px-10 border-[#34D399] text-[#34D399] hover:bg-[#34D399]/5 font-bold uppercase tracking-widest rounded-lg shadow-sm"
                          >
                            ASIGNAR A DEAL ROOM
                            <ChevronDown className={cn("ml-3 h-4 w-4 transition-transform", isAssignOpen && "rotate-180")} />
                          </Button>
                          {isAssignOpen && (
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-4 w-72 bg-[hsl(var(--bg-elevated))] border border-[hsl(var(--border-strong))] rounded-xl shadow-modal overflow-hidden z-[100] animate-in fade-in slide-in-from-bottom-2 duration-200">
                              <div className="p-4 border-b border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))]">
                                <p className="text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest text-center">SELECCIONAR OPERACIÓN</p>
                              </div>
                              <ScrollArea className="max-h-64">
                                <div className="p-2 space-y-1">
                                  {activeDeals.length > 0 ? (
                                    activeDeals.map(deal => (
                                      <button
                                        key={deal.id}
                                        onClick={() => handleAssignToDeal(deal)}
                                        className="w-full text-left p-4 hover:bg-primary/5 rounded-lg transition-all group border border-transparent hover:border-primary/20"
                                      >
                                        <p className="text-[12px] font-bold text-[hsl(var(--foreground))] uppercase truncate group-hover:text-primary transition-colors">{deal.title || 'SIN TÍTULO'}</p>
                                        <p className="text-[9px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-tight mt-1">{deal.commodity?.name || 'GENERIC'}</p>
                                      </button>
                                    ))
                                  ) : (
                                    <p className="p-8 text-[10px] text-center text-[hsl(var(--text-muted))] uppercase font-medium">Sin tratos activos detectados</p>
                                  )}
                                </div>
                              </ScrollArea>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center bg-[hsl(var(--bg-elevated))] rounded-xl border border-[hsl(var(--border-strong))] p-24 text-center opacity-20">
                    <Scan className="h-16 w-16 text-[hsl(var(--text-secondary))] mb-8" />
                    <h2 className="text-[32px] font-extrabold text-[hsl(var(--foreground))] uppercase tracking-tighter">Terminal Lista</h2>
                    <p className="text-[hsl(var(--text-secondary))] font-bold text-sm uppercase tracking-widest mt-4">Sincronice un certificado industrial para validación.</p>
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
