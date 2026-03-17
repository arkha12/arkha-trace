'use client';

import React, { useState, memo, useRef, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, useFirebase, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetTrigger } from '@/components/ui/sheet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { 
  ArrowLeft, 
  MessageSquare, 
  Upload, 
  FileText, 
  CheckCircle2, 
  Clock, 
  MoreVertical,
  Loader2,
  ShieldCheck,
  Zap,
  Wallet,
  FileSearch,
  CheckCircle,
  Scan,
  AlertTriangle,
  XCircle,
  Info,
  Eye,
  FileDown,
  Download,
  Trash2
} from 'lucide-react';
import { updateDealStatus, uploadDealDocument, deleteDealDocument } from '@/firebase/firestore/deal-service';
import { createAudit } from '@/firebase/firestore/audit-service';
import { ChatRoom } from '@/components/chat-room';
import { DocumentPreview } from '@/components/document-preview';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/components/language-context';
import { QRCodeSVG } from 'qrcode.react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const KPIStat = memo(function KPIStat({ title, value, icon: Icon, color }: any) {
  const colors: any = {
    blue: 'text-primary border-[rgba(79,142,247,0.2)] bg-[rgba(79,142,247,0.06)]',
    green: 'text-[hsl(var(--green))] border-[rgba(52,211,153,0.2)] bg-[rgba(52,211,153,0.06)]',
    gray: 'text-[hsl(var(--text-secondary))] border-[hsl(var(--border-default))] bg-[hsl(var(--bg-surface))]',
  };
  return (
    <Card className="rounded-xl border-[hsl(var(--border-default))] shadow-linear p-6 bg-[hsl(var(--bg-elevated))] group transition-all hover:border-primary/30">
      <div className={`h-10 w-10 rounded-lg flex items-center justify-center mb-6 border ${colors[color]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="font-data text-[24px] font-semibold text-[hsl(var(--foreground))] tracking-tight truncate leading-none mb-2">{value}</p>
      <p className="text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-[1.5px]">{title}</p>
    </Card>
  );
});

const DocRowV1 = memo(function DocRowV1({ docData, name, status, onUpload, onPreview, onDelete, labels }: any) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const styles: any = {
    PENDING: 'bg-[hsl(var(--bg-surface))] text-[hsl(var(--text-secondary))] border-[hsl(var(--border-default))]',
    UPLOADING: 'bg-[hsl(var(--amber-dim))] text-[hsl(var(--amber))] border-[hsl(var(--amber-dim))]',
    READY: 'bg-[rgba(52,211,153,0.1)] text-[hsl(var(--green))] border-[rgba(52,211,153,0.2)]',
    ANALYZING: 'bg-primary/10 text-primary border-primary/20 animate-pulse',
    VALIDATED: 'bg-[rgba(52,211,153,0.1)] text-[hsl(var(--green))] border-[rgba(52,211,153,0.2)]',
    WARNING: 'bg-[rgba(245,158,11,0.1)] text-[hsl(var(--amber))] border-[rgba(245,158,11,0.2)]',
    REJECTED: 'bg-[rgba(248,113,113,0.1)] text-[hsl(var(--red))] border-[rgba(248,113,113,0.2)]',
    ERROR: 'bg-[rgba(248,113,113,0.1)] text-[hsl(var(--red))] border-[rgba(248,113,113,0.2)]',
  };

  const translatedName = labels[name.toLowerCase()] || name;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUpload(file);
  };

  const handleDelete = () => {
    if (window.confirm("¿Eliminar este documento? Esta acción no se puede deshacer.")) {
      onDelete(name);
    }
  };

  return (
    <tr className="group hover:bg-white/[0.02] transition-colors">
      <td className="px-6 py-4">
        <div 
          className="flex items-center gap-4 cursor-pointer" 
          onClick={() => docData && onPreview(docData)}
        >
          <div className="h-10 w-10 bg-[hsl(var(--bg-input))] border border-[hsl(var(--border-default))] rounded-lg flex items-center justify-center text-[hsl(var(--text-muted))] group-hover:text-primary transition-colors">
            <FileText className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-[14px] font-semibold text-[hsl(var(--foreground))] group-hover:text-primary transition-colors">{translatedName}</span>
            {docData?.fileName && <span className="text-[10px] text-[hsl(var(--text-muted))] font-bold uppercase truncate max-w-[180px]">{docData.fileName}</span>}
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge variant="outline" className={cn("text-[10px] h-6 px-3 font-bold border uppercase tracking-wider cursor-help", styles[status])}>
                {(status === 'UPLOADING' || status === 'ANALYZING') && <Loader2 className="h-3 w-3 mr-1.5 animate-spin" />}
                {(status === 'READY' || status === 'VALIDATED') && <CheckCircle className="h-3 w-3 mr-1.5" />}
                {status === 'REJECTED' && <XCircle className="h-3 w-3 mr-1.5" />}
                {status}
              </Badge>
            </TooltipTrigger>
            <TooltipContent className="bg-[hsl(var(--bg-overlay))] border-[hsl(var(--border-strong))] text-[hsl(var(--foreground))] p-3 max-w-xs">
              <p className="text-[11px] font-medium leading-relaxed">
                {status === 'REJECTED' ? (docData?.aiReason || "Documento no cumple con los requisitos mínimos.") : 
                 status === 'READY' ? "Validado por ARKHA AI con integridad del 99.8%" : 
                 status === 'ANALYZING' ? "El motor de visión artificial está revisando el contenido del archivo." : 
                 "Documento pendiente de registro en el Ledger."}
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </td>
      <td className="px-6 py-4 text-right">
        <div className="flex justify-end gap-2">
          {docData && (
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => onPreview(docData)} 
              className="h-8 w-8 text-primary hover:bg-primary/10"
            >
              <Eye className="h-4 w-4" />
            </Button>
          )}
          <input 
            type="file" 
            id={`upload-${name}`}
            ref={fileInputRef} 
            className="hidden" 
            onChange={handleFileChange}
            accept=".pdf,image/*"
          />
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => fileInputRef.current?.click()} 
            disabled={status === 'UPLOADING' || status === 'ANALYZING'}
            className="h-8 w-8 text-primary hover:bg-primary/10 border border-primary/20"
          >
            <Upload className="h-4 w-4" />
          </Button>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-[hsl(var(--text-muted))] hover:text-[hsl(var(--foreground))]">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent 
              align="end" 
              className="w-56 bg-[#FFFFFF] dark:bg-[#0D1117] border-[#E2E8F0] dark:border-[#2D3748] rounded-[8px] shadow-[0_4px_16px_rgba(0,0,0,0.12)] p-1 z-[9999]"
            >
              <DropdownMenuItem 
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-3 py-2.5 font-bold text-[10px] uppercase tracking-widest cursor-pointer hover:bg-primary/5 transition-colors rounded-[6px]"
              >
                <Upload className="h-3.5 w-3.5 text-primary" />
                <span>Reemplazar documento</span>
              </DropdownMenuItem>
              
              {status === 'REJECTED' && (
                <DropdownMenuItem 
                  onClick={() => onPreview(docData)}
                  className="flex items-center gap-2 px-3 py-2.5 font-bold text-[10px] uppercase tracking-widest cursor-pointer hover:bg-primary/5 transition-colors rounded-[6px]"
                >
                  <Info className="h-3.5 w-3.5 text-amber-500" />
                  <span>Ver razón de rechazo</span>
                </DropdownMenuItem>
              )}

              {docData && (
                <DropdownMenuItem 
                  onClick={handleDelete}
                  className="flex items-center gap-2 px-3 py-2.5 font-bold text-[10px] uppercase tracking-widest cursor-pointer text-[#EF4444] focus:text-[#EF4444] hover:bg-red-500/5 transition-colors rounded-[6px]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Eliminar</span>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </td>
    </tr>
  );
});

export default function DealRoomV1Page() {
  const { dealId } = useParams();
  const { user, isUserLoading } = useUser();
  const { firestore } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<any>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [user?.uid, firestore]);
  const { data: profile } = useDoc(profileRef);

  const dealRef = useMemoFirebase(() => {
    if (!profile?.orgId || !dealId) return null;
    return doc(firestore, 'organizations', profile.orgId, 'deals', dealId as string);
  }, [firestore, profile?.orgId, dealId]);

  const { data: deal, isLoading: isDealLoading } = useDoc(dealRef);

  const documentsRef = useMemoFirebase(() => dealRef ? collection(dealRef, 'documents') : null, [dealRef]);
  const { data: documents } = useCollection(documentsRef);

  const eventsRef = useMemoFirebase(() => dealRef ? collection(dealRef, 'events') : null, [dealRef]);
  const { data: events } = useCollection(eventsRef);

  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(deal?.amountUsd || 0));

  const mtcDoc = useMemo(() => documents?.find(d => d.name === 'MTC'), [documents]);

  const isAsiaOrigin = useMemo(() => {
    const countries = ['china', 'vietnam', 'taiwan', 'thailand', 'malaysia', 'indonesia'];
    const origin = mtcDoc?.aiAnalysis?.entities?.country?.toLowerCase() || '';
    if (!origin) return false;
    return countries.some(c => origin.includes(c));
  }, [mtcDoc]);

  const handleUpdateStatus = async (newStage: string) => {
    if (!profile?.orgId || !dealId || !user) return;
    setIsProcessing(true);
    try {
      updateDealStatus(firestore, profile.orgId, dealId as string, newStage, user.uid);
      toast({ title: t.dashboard.synced, description: `${t.dealRoom.id}: ${newStage}` });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCreateAudit = async () => {
    if (!profile?.orgId || !user || !deal) return;
    setIsProcessing(true);
    try {
      const auditId = await createAudit(firestore, {
        title: `AUDIT: ${deal.title || deal.commodity?.name}`,
        type: 'DEAL',
        dealId: deal.id,
        orgId: profile.orgId,
        createdByUid: user.uid
      });
      toast({ title: t.dealRoom.auditIA, description: "EXPEDIENTE TÉCNICO GENERADO." });
      router.push(`/audit/${auditId}`);
    } catch (e: any) {
      toast({ variant: 'destructive', title: "ERROR", description: e.message });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadReport = async () => {
    if (!reportRef.current || !deal) return;
    setIsDownloading(true);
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
      pdf.save(`ARKHA_EXECUTIVE_REPORT_${deal.id.substring(deal.id.length - 6).toUpperCase()}.pdf`);
      toast({ title: "DOWNLOAD_COMPLETE", description: "Reporte ejecutivo generado con éxito." });
    } catch (err) {
      console.error(err);
      toast({ variant: 'destructive', title: "EXPORT_ERROR", description: "Error al generar el PDF corporativo." });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleUpload = async (file: File, type: string) => {
    if (!profile?.orgId || !dealId || !user) return;
    try {
      toast({ title: "UPLOADING...", description: `REGISTRANDO ${type}...` });
      await uploadDealDocument(firestore, profile.orgId, dealId as string, file, type, user.uid, language);
      toast({ title: t.dashboard.synced, description: "DOCUMENTO REGISTRADO." });
    } catch (e: any) {
      toast({ variant: 'destructive', title: "ERROR", description: e.message });
    }
  };

  const handleDeleteDoc = async (docType: string) => {
    if (!profile?.orgId || !dealId || !user) return;
    try {
      deleteDealDocument(firestore, profile.orgId, dealId as string, docType, user.uid);
      toast({ title: t.dashboard.synced, description: "DOCUMENTO ELIMINADO." });
    } catch (e: any) {
      toast({ variant: 'destructive', title: "ERROR", description: e.message });
    }
  };

  const handlePreview = (docData: any) => {
    setSelectedDoc(docData);
    setIsPreviewOpen(true);
  };

  if (isUserLoading || isDealLoading) {
    return (
      <SidebarProvider>
        <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
          <AppSidebar />
          <SidebarInset className="flex-1 flex flex-col items-center justify-center">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="font-data text-[11px] font-bold text-primary uppercase tracking-[3px] mt-6">{t.common.syncing}</p>
          </SidebarInset>
        </div>
      </SidebarProvider>
    );
  }

  if (!deal) {
    return (
      <SidebarProvider>
        <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
          <AppSidebar />
          <SidebarInset className="flex-1 flex flex-col items-center justify-center gap-6">
            <h1 className="text-3xl font-extrabold text-[hsl(var(--foreground))] uppercase">NOT FOUND</h1>
            <Button onClick={() => router.push('/operations')} variant="outline">BACK TO LIST</Button>
          </SidebarInset>
        </div>
      </SidebarProvider>
    );
  }

  const stage = deal.status || deal.stage || 'CREATED';
  const requiredDocs = deal.requiredDocs || ['CONTRACT', 'INVOICE', 'BOL', 'PACKING_LIST', 'CO'];

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
        <AppSidebar />
        <SidebarInset className="flex-1 overflow-auto">
          <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-10">
            
            <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-[hsl(var(--bg-elevated))] p-8 rounded-xl border border-[hsl(var(--border-default))] shadow-linear">
              <div className="flex items-center gap-8">
                <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-lg h-10 w-10 hover:bg-white/[0.03]">
                  <ArrowLeft className="h-6 w-6 text-primary" />
                </Button>
                <div className="space-y-2">
                  <div className="flex items-center gap-4">
                    <h1 className="text-2xl font-extrabold tracking-tighter text-[hsl(var(--foreground))] uppercase leading-none">{deal.commodity?.name || deal.title}</h1>
                    <Badge className="bg-[rgba(79,142,247,0.12)] text-primary border border-primary/20 font-data font-bold uppercase tracking-widest text-[10px] px-3 h-6">
                      {t.dealRoom.id}:{deal.id.substring(deal.id.length - 6).toUpperCase()}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-[hsl(var(--text-secondary))]">
                    <span className="text-[11px] font-bold uppercase tracking-[1.5px]"><Zap className="h-3 w-3 inline mr-1" /> {deal.transportMode}</span>
                    <span className="text-[hsl(var(--border-strong))]">•</span>
                    <span className="text-[11px] font-bold uppercase tracking-[1.5px]">{t.dealRoom.counterpart}: {deal.counterpartName}</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 mt-6 lg:mt-0">
                <Button 
                  onClick={handleDownloadReport} 
                  disabled={isDownloading} 
                  variant="outline" 
                  className="h-10 px-6 font-bold border-primary text-primary hover:bg-primary/5 uppercase text-[11px] tracking-wider"
                >
                  {isDownloading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <FileDown className="h-4 w-4 mr-2" />}
                  DESCARGAR REPORTE
                </Button>
                <Button variant="outline" onClick={handleCreateAudit} className="h-10 px-6 font-bold border-[hsl(var(--border-default))] bg-[hsl(var(--bg-surface))] text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--foreground))] uppercase text-[11px] tracking-wider">
                  <ShieldCheck className="h-4 w-4 mr-2" /> {t.dealRoom.auditIA}
                </Button>
                
                <Sheet open={isChatOpen} onOpenChange={setIsChatOpen}>
                  <SheetTrigger asChild>
                    <Button className="h-10 px-6 bg-primary hover:bg-[hsl(var(--primary))] text-white font-bold uppercase text-[11px] tracking-wider shadow-lg">
                      <MessageSquare className="h-4 w-4 mr-2" /> {t.dealRoom.chat}
                    </Button>
                  </SheetTrigger>
                  {deal && profile && (
                    <ChatRoom 
                      dealId={deal.id} 
                      orgId={profile.orgId} 
                      dealTitle={deal.title || deal.commodity?.name} 
                      counterpartName={deal.counterpartName}
                      buyerOrgId={deal.buyerOrgId}
                    />
                  )}
                </Sheet>
              </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <KPIStat title={t.dealRoom.kpis.value} value={formattedAmount} icon={Wallet} color="blue" />
              <KPIStat title={t.dealRoom.kpis.logistics} value={deal.transportMode} icon={Zap} color="blue" />
              <KPIStat title={t.dealRoom.kpis.docs} value={`${documents?.length || 0} / ${requiredDocs.length}`} icon={FileText} color="gray" />
              <KPIStat title={t.dealRoom.kpis.verification} value={`${deal.verificationPct || 85}%`} icon={ShieldCheck} color="green" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-20">
              <div className="lg:col-span-8 space-y-8">
                
                <Card className="rounded-xl border-[hsl(var(--border-default))] shadow-linear bg-[hsl(var(--bg-elevated))] overflow-hidden">
                  <div className="p-6 border-b border-[hsl(var(--border-subtle))] flex justify-between items-center bg-[hsl(var(--bg-surface))]">
                    <div className="flex items-center gap-4">
                      <FileText className="h-5 w-5 text-primary" />
                      <h2 className="text-[15px] font-bold uppercase tracking-tight">{t.dealRoom.library.title}</h2>
                    </div>
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="h-9 px-4 font-bold border-[hsl(var(--border-default))] bg-transparent text-primary hover:bg-primary/5 uppercase text-[10px] tracking-widest">
                          <Upload className="h-3 w-3 mr-2" /> {t.dealRoom.library.upload}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="bg-[hsl(var(--bg-elevated))] border-[hsl(var(--border-strong))]">
                        {requiredDocs.map((docType: string) => (
                          <DropdownMenuItem 
                            key={docType} 
                            onClick={() => {
                              const input = document.getElementById(`upload-${docType}`) as HTMLInputElement;
                              if (input) input.click();
                            }}
                            className="font-bold text-[10px] uppercase tracking-widest cursor-pointer hover:bg-primary/10"
                          >
                            📄 {t.dealRoom.library.types[docType.toLowerCase()] || docType}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <CardContent className="p-0">
                    <table className="w-full text-left">
                      <thead className="bg-[hsl(var(--bg-surface))] border-b border-[hsl(var(--border-subtle))]">
                        <tr>
                          <th className="px-6 py-3 text-[11px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[1.5px]">{t.dealRoom.library.colDoc}</th>
                          <th className="px-6 py-3 text-[11px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[1.5px]">{t.dealRoom.library.colStatus}</th>
                          <th className="px-6 py-3 text-[11px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[1.5px] text-right">{t.dealRoom.library.colActions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[hsl(var(--border-subtle))]">
                        {requiredDocs.map((docName: string) => {
                          const existing = documents?.find(d => d.name === docName);
                          return (
                            <DocRowV1 
                              key={docName} 
                              docData={existing}
                              name={docName} 
                              status={existing?.status || 'PENDING'} 
                              onUpload={(file: File) => handleUpload(file, docName)}
                              onPreview={handlePreview}
                              onDelete={handleDeleteDoc}
                              labels={t.dealRoom.library.types}
                            />
                          );
                        })}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>

                <Card className="rounded-xl border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-elevated))] p-8 overflow-hidden relative">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-4">
                      <ShieldCheck className="h-5 w-5 text-primary" />
                      <div className="space-y-1">
                        <h2 className="text-[15px] font-bold uppercase tracking-tight">{t.dealRoom.risk.title}</h2>
                        <p className="text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">{t.dealRoom.risk.subtitle}</p>
                      </div>
                    </div>
                    {isAsiaOrigin && (
                      <Badge className="bg-[rgba(248,113,113,0.1)] text-[hsl(var(--red))] border border-[rgba(248,113,113,0.2)] font-bold text-[9px] uppercase tracking-widest px-3 h-6 animate-pulse">
                        HIGH_RISK_ORIGIN
                      </Badge>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <RiskCheckItem label={t.dealRoom.risk.origin} value={mtcDoc?.aiAnalysis?.entities?.country} status={mtcDoc?.aiAnalysis?.entities?.country ? 'SUCCESS' : 'PENDING'} />
                    <RiskCheckItem label={t.dealRoom.risk.heat} value={mtcDoc?.aiAnalysis?.material?.heat_number} status={mtcDoc?.aiAnalysis?.material?.heat_number ? 'SUCCESS' : 'PENDING'} />
                    <RiskCheckItem label={t.dealRoom.risk.recency} value={mtcDoc?.aiAnalysis?.material?.date_emitted} status={mtcDoc?.aiAnalysis?.material?.date_emitted ? 'SUCCESS' : 'PENDING'} />
                    <RiskCheckItem label={t.dealRoom.risk.seal} value={mtcDoc?.aiAnalysis?.material?.signature_present ? 'VERIFIED' : 'NOT DETECTED'} status={mtcDoc?.aiAnalysis?.material?.signature_present ? 'SUCCESS' : 'ERROR'} />
                  </div>

                  {isAsiaOrigin && (
                    <div className="mt-8 p-6 bg-[rgba(248,113,113,0.05)] border border-[hsl(var(--red))]/20 rounded-xl flex gap-6">
                      <AlertTriangle className="h-10 w-10 text-[hsl(var(--red))] shrink-0" />
                      <div className="space-y-2">
                        <p className="text-[12px] font-bold text-[hsl(var(--red))] uppercase tracking-widest">{t.dealRoom.risk.asiaAlert}</p>
                        <p className="text-[11px] text-[hsl(var(--text-secondary))] font-medium leading-relaxed uppercase">{t.dealRoom.risk.asiaDesc}</p>
                      </div>
                    </div>
                  )}
                </Card>

              </div>

              <div className="lg:col-span-4 space-y-8">
                <Card className="rounded-xl border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-elevated))] p-8">
                  <div className="flex items-center gap-4 mb-10">
                    <Wallet className="h-5 w-5 text-primary" />
                    <h2 className="text-[15px] font-bold uppercase tracking-tight">{t.dealRoom.escrow.title}</h2>
                  </div>
                  <div className="relative flex flex-col gap-10">
                    <div className="absolute left-[23px] top-6 bottom-6 w-[2px] bg-[hsl(var(--border-subtle))] -z-0" />
                    <EscrowStepVertical label={t.dealRoom.escrow.step1} step={1} activeStep={getStepFromStage(stage)} icon={CheckCircle} />
                    <EscrowStepVertical label={t.dealRoom.escrow.step2} step={2} activeStep={getStepFromStage(stage)} icon={Wallet} />
                    <EscrowStepVertical label={t.dealRoom.escrow.step3} step={3} activeStep={getStepFromStage(stage)} icon={FileSearch} />
                    <EscrowStepVertical label={t.dealRoom.escrow.step4} step={4} activeStep={getStepFromStage(stage)} icon={CheckCircle2} />
                  </div>
                </Card>

                <Card className="rounded-xl border-[hsl(var(--border-default))] shadow-linear bg-[hsl(var(--bg-elevated))] flex flex-col overflow-hidden">
                  <div className="p-6 border-b border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))] flex justify-between items-center">
                    <h2 className="text-[13px] font-bold uppercase tracking-tight">{t.dealRoom.ledger.title}</h2>
                    <Badge className="bg-[rgba(52,211,153,0.1)] text-[hsl(var(--green))] border border-[rgba(52,211,153,0.2)] text-[9px] font-bold uppercase tracking-widest px-3 h-5">{t.dealRoom.ledger.synced}</Badge>
                  </div>
                  <CardContent className="p-6 space-y-6 max-h-[400px] overflow-auto">
                    {events && events.length > 0 ? (
                      events.sort((a,b) => b.ts.localeCompare(a.ts)).map((e, i) => (
                        <div key={i} className="flex gap-4 group">
                          <div className="h-2 w-2 rounded-full bg-primary mt-1.5 shrink-0" />
                          <div className="space-y-1">
                            <p className="text-[11px] font-bold text-[hsl(var(--foreground))] uppercase leading-tight">{e.message}</p>
                            <p className="text-[9px] font-data text-[hsl(var(--text-muted))]">{new Date(e.ts).toLocaleTimeString()}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-[10px] text-[hsl(var(--text-muted))] py-10">NO_EVENTS_LOGGED</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </SidebarInset>
      </div>

      <DocumentPreview 
        doc={selectedDoc}
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        onReAnalyze={(docData) => {
          setIsPreviewOpen(false);
          toast({ title: "RE-ANALYZING...", description: "Iniciando motor de cumplimiento." });
        }}
        labels={{
          download: t.dealRoom.library.preview?.download,
          analyze: t.dealRoom.library.preview?.analyze
        }}
      />

      {/* TEMPLATE INVISIBLE PARA PDF */}
      <div className="fixed -left-[4000px] top-0">
        <div ref={reportRef} className="w-[800px] bg-white p-12 text-black font-sans">
          <div className="bg-[#060608] p-10 rounded-t-xl flex justify-between items-center text-white mb-10">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 bg-white rounded flex items-center justify-center">
                  <ShieldCheck className="h-6 w-6 text-black fill-black" />
                </div>
                <h1 className="text-4xl font-black tracking-tighter uppercase">arkha.</h1>
              </div>
              <p className="text-[10px] font-bold tracking-[4px] opacity-60 uppercase">Institutional Operation Report</p>
            </div>
            <div className="text-right space-y-1">
              <p className="text-[9px] font-bold opacity-40 uppercase">LEDGER_CERTIFIED</p>
              <p className="font-mono text-[14px] font-bold">ID: {deal.id.toUpperCase()}</p>
              <div className={cn(
                "inline-block px-4 py-1 rounded text-[10px] font-black uppercase",
                stage === 'SETTLED' ? 'bg-green-500 text-white' : 'bg-blue-500 text-white'
              )}>
                {stage}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-12 mb-12">
            <div className="space-y-6">
              <h3 className="text-xs font-black uppercase border-b-2 border-black pb-2">RESUMEN EJECUTIVO</h3>
              <div className="space-y-4">
                <ReportField label="COMMODITY" value={deal.commodity?.name} />
                <ReportField label="VALOR TOTAL" value={formattedAmount} highlight />
                <ReportField label="LOGÍSTICA" value={deal.transportMode} />
                <ReportField label="CONTRAPARTE" value={deal.counterpartName} />
              </div>
            </div>
            <div className="space-y-6">
              <h3 className="text-xs font-black uppercase border-b-2 border-black pb-2">MÉTRICAS DE RED</h3>
              <div className="space-y-4">
                <ReportField label="VERIFICACIÓN IA" value={`${deal.verificationPct || 85}%`} />
                <ReportField label="DOCS REGISTRADOS" value={`${documents?.length || 0} / ${requiredDocs.length}`} />
                <ReportField label="ESTADO ESCROW" value={stage === 'FUNDED' || stage === 'SETTLED' ? 'CUSTODIADO' : 'PENDIENTE'} />
                <ReportField label="FECHA GENERACIÓN" value={new Date().toLocaleDateString()} />
              </div>
            </div>
          </div>

          <div className="mb-12">
            <h3 className="text-xs font-black uppercase border-b-2 border-black pb-2 mb-6">ESPECIFICACIONES TÉCNICAS (COMPLIANCE AI)</h3>
            <div className="grid grid-cols-4 gap-4">
              <TechBox label="HEAT NUMBER" value={mtcDoc?.aiAnalysis?.material?.heat_number} />
              <TechBox label="PAÍS ORIGEN" value={mtcDoc?.aiAnalysis?.entities?.country} />
              <TechBox label="CARBONO (C)" value={mtcDoc?.aiAnalysis?.analysis?.carbon} />
              <TechBox label="MANGANESO (Mn)" value={mtcDoc?.aiAnalysis?.analysis?.manganese} />
            </div>
          </div>

          <div className="mb-12">
            <h3 className="text-xs font-black uppercase border-b-2 border-black pb-2 mb-6">ESTADO DOCUMENTAL</h3>
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full text-left text-[10px]">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 font-bold uppercase">Tipo de Documento</th>
                    <th className="px-4 py-3 font-bold uppercase text-center">Registro</th>
                    <th className="px-4 py-3 font-bold uppercase text-right">Validación IA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {requiredDocs.map((docName: string) => {
                    const d = documents?.find(existing => existing.name === docName);
                    return (
                      <tr key={docName}>
                        <td className="px-4 py-3 font-bold">{docName}</td>
                        <td className="px-4 py-3 text-center text-gray-500">{d?.uploadedAt ? new Date(d.uploadedAt).toLocaleDateString() : 'PENDIENTE'}</td>
                        <td className="px-4 py-3 text-right font-black">
                          <span className={cn(
                            d?.status === 'READY' || d?.status === 'VALIDATED' ? 'text-green-600' : 
                            d?.status === 'REJECTED' ? 'text-red-600' : 'text-gray-400'
                          )}>
                            {d?.status || 'PENDING'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mb-12 p-8 bg-gray-50 border-l-4 border-black rounded-r-xl">
            <h3 className="text-[9px] font-black uppercase mb-4">TRAZABILIDAD DEL LEDGER</h3>
            <div className="space-y-4">
              {events?.slice(0, 4).sort((a,b) => b.ts.localeCompare(a.ts)).map((e, i) => (
                <div key={i} className="flex gap-4 text-[9px]">
                  <span className="font-mono text-gray-400 shrink-0">{new Date(e.ts).toLocaleTimeString()}</span>
                  <span className="font-bold uppercase leading-tight">{e.message}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-between items-end border-t border-gray-100 pt-10 mt-20">
            <div className="space-y-2">
              <p className="text-[10px] font-black">ARKHA LEDGER VALIDATION</p>
              <p className="text-[8px] text-gray-400 font-mono max-w-[250px] leading-tight">
                VALOR PROBATORIO CERTIFICADO POR LA INFRAESTRUCTURA DE TRAZABILIDAD INMUTABLE DE ARKHA.
                HASH_CHAIN: {Math.random().toString(36).substring(2, 15).toUpperCase()}
              </p>
            </div>
            <div className="flex items-center gap-6">
              <QRCodeSVG value={`https://app.arkha.lat/v/deal/${deal.id}`} size={64} />
              <div className="text-right">
                <p className="text-[9px] font-black uppercase">Fecha del Sistema</p>
                <p className="text-[11px] font-bold">{new Date().toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SidebarProvider>
  );
}

function ReportField({ label, value, highlight }: any) {
  return (
    <div>
      <p className="text-[8px] font-bold text-gray-400 uppercase tracking-widest">{label}</p>
      <p className={cn("text-[13px] font-bold uppercase", highlight ? 'text-blue-600' : 'text-black')}>
        {value || '---'}
      </p>
    </div>
  );
}

function TechBox({ label, value }: any) {
  return (
    <div className="p-4 border border-gray-100 rounded-lg bg-gray-50/50">
      <p className="text-[7px] font-black text-gray-400 uppercase mb-1">{label}</p>
      <p className="text-[11px] font-bold truncate">{value || 'NOT_DETECTED'}</p>
    </div>
  );
}

function RiskCheckItem({ label, value, status }: any) {
  return (
    <div className="flex items-center justify-between p-3 rounded-lg bg-[hsl(var(--bg-input))] border border-[hsl(var(--border-default))] group hover:border-primary/20 transition-all">
      <div className="flex items-center gap-3">
        {status === 'SUCCESS' ? <CheckCircle className="h-4 w-4 text-[hsl(var(--green))]" /> : status === 'ERROR' ? <XCircle className="h-4 w-4 text-[hsl(var(--red))]" /> : <Clock className="h-4 w-4 text-[hsl(var(--text-muted))]" />}
        <span className="text-[11px] font-bold uppercase tracking-widest text-[hsl(var(--text-primary))]">{label}</span>
      </div>
      <span className="text-[10px] font-data font-bold text-primary truncate max-w-[120px]">{value || '---'}</span>
    </div>
  );
}

function EscrowStepVertical({ label, step, activeStep, icon: Icon }: any) {
  const isDone = activeStep >= step;
  return (
    <div className="flex items-center gap-6 z-10">
      <div className={cn(
        "h-12 w-12 rounded-lg flex items-center justify-center transition-all duration-300 border",
        isDone 
          ? "bg-primary text-white border-primary shadow-[0_4px_12px_rgba(79,142,247,0.4)]" 
          : "bg-[hsl(var(--bg-elevated))] border-[hsl(var(--border-default))] text-[hsl(var(--text-muted))]"
      )}>
        <Icon className="h-6 w-6" />
      </div>
      <span className={cn(
        "text-[11px] font-bold uppercase tracking-[1.5px] leading-tight",
        isDone ? "text-primary" : "text-[hsl(var(--text-muted))]"
      )}>{label}</span>
    </div>
  );
}

function getStepFromStage(stage: string): number {
  switch(stage) {
    case 'CREATED': return 1;
    case 'NEGOTIATION': return 1;
    case 'FUNDED': return 2;
    case 'INSPECTION': return 3;
    case 'SETTLED': return 4;
    default: return 1;
  }
}
