
'use client';

import { useState, useRef, useEffect } from 'react';
import { useUser, useFirebase } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Truck, 
  Loader2, 
  ShieldCheck, 
  Activity, 
  FileSearch, 
  Zap,
  Globe,
  LayoutDashboard,
  MapPin, 
  CheckCircle2, 
  Camera,
  X,
  Upload,
  Scan,
  Layers,
  Sparkles,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  ArrowRightLeft,
  Droplets,
  Building2,
  HardHat,
  Star,
  Verified,
  Package,
  Eye,
  FileText
} from "lucide-react";
import { Badge } from '@/components/ui/badge';
import { 
  Sidebar, 
  SidebarContent, 
  SidebarFooter, 
  SidebarHeader, 
  SidebarMenu, 
  SidebarMenuButton, 
  SidebarMenuItem, 
  SidebarProvider,
  SidebarTrigger,
  SidebarInset
} from '@/components/ui/sidebar';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { runComplianceAnalysis, type ComplianceOutput } from '@/ai/flows/compliance-agent-flow';
import { collection, serverTimestamp } from 'firebase/firestore';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

type TabType = 'control' | 'agent' | 'risk' | 'border' | 'audit' | 'expert' | 'marketplace';
type ScanMode = 'LETTER' | 'A4' | 'AUTO';

const commodityMockData = [
  { 
    id: '1', 
    name: 'marketplace.steel', 
    price: '840.00', 
    unit: 'MT', 
    change: '+2.4%', 
    trend: 'up', 
    icon: HardHat, 
    grade: 'ASTM A36', 
    location: 'Tijuana Yard', 
    color: '#2563eb',
    provider: 'Ternium Mexico',
    reputation: 4.9,
    stock: '450 MT',
    verified: true,
    mtcData: {
      heat: 'HT-99281-B',
      standard: 'ASTM A36 / NMX-B-254',
      carbon: 0.22,
      manganese: 0.85,
      compliance: true
    }
  },
  { 
    id: '2', 
    name: 'marketplace.oil', 
    price: '72.45', 
    unit: 'BBL', 
    change: '-1.1%', 
    trend: 'down', 
    icon: Droplets, 
    grade: 'WTI Crude', 
    location: 'Ensenada Port', 
    color: '#f59e0b',
    provider: 'Dragon Heavy Industries',
    reputation: 4.7,
    stock: '12,000 BBL',
    verified: true,
    mtcData: {
      heat: 'BBL-OIL-X91',
      standard: 'API 5L Grade B',
      carbon: 0.18,
      manganese: 1.20,
      compliance: true
    }
  },
  { 
    id: '3', 
    name: 'marketplace.aluminum', 
    price: '2,450.00', 
    unit: 'MT', 
    change: '+0.8%', 
    trend: 'up', 
    icon: Building2, 
    grade: '6061-T6', 
    location: 'Otay Warehouse', 
    color: '#10b981',
    provider: 'Alcoa North America',
    reputation: 4.8,
    stock: '120 MT',
    verified: true,
    mtcData: {
      heat: 'AL-FLEX-002',
      standard: 'ASTM B209',
      carbon: 0.05,
      manganese: 0.15,
      compliance: true
    }
  },
  { 
    id: '4', 
    name: 'marketplace.scrap', 
    price: '380.00', 
    unit: 'MT', 
    change: '+5.2%', 
    trend: 'up', 
    icon: ArrowRightLeft, 
    grade: 'HMS 1/2', 
    location: 'Tecate Recycling', 
    color: '#8b5cf6',
    provider: 'EcoSteel Tijuana',
    reputation: 4.5,
    stock: '800 MT',
    verified: false,
    mtcData: {
      heat: 'REC-BATCH-10',
      standard: 'ISRI 200',
      carbon: 0.45,
      manganese: 0.60,
      compliance: true
    }
  },
];

export default function ArkhaGlobalApp() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  const { language, setLanguage, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabType>('control');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ComplianceOutput | null>(null);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  
  // Marketplace States
  const [selectedMtc, setSelectedMtc] = useState<any>(null);
  
  // Camera States
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [scanMode, setScanMode] = useState<ScanMode>('AUTO');
  const [isCapturing, setIsCapturing] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isCameraOpen) {
      const getCameraPermission = async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
              facingMode: 'environment',
              width: { ideal: 1920 },
              height: { ideal: 1080 }
            } 
          });
          setHasCameraPermission(true);
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } catch (error) {
          console.error('Error accessing camera:', error);
          setHasCameraPermission(false);
          toast({
            variant: 'destructive',
            title: t.camera.access,
            description: t.camera.allow,
          });
        }
      };
      getCameraPermission();
    }
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [isCameraOpen, t.camera.access, t.camera.allow, toast]);

  useEffect(() => {
    if (isAnalyzing) {
      setAnalysisProgress(0);
      const interval = setInterval(() => {
        setAnalysisProgress(prev => Math.min(prev + (Math.random() * 15), 95));
      }, 500);
      return () => clearInterval(interval);
    }
  }, [isAnalyzing]);

  const processAnalysis = async (docs: { dataUri: string }[]) => {
    if (!user || !firestore) return;
    setIsAnalyzing(true);
    setAnalysisResult(null);

    try {
      const result = await runComplianceAnalysis({
        documents: docs,
        language: language
      });

      setAnalysisProgress(100);
      setTimeout(() => {
        setAnalysisResult(result);
        setIsAnalyzing(false);
      }, 500);
      
      const risk = result.analysis.riskStatus;
      const requiresReview = risk === 'HIGH' || risk === 'CRITICAL';

      addDocumentNonBlocking(collection(firestore, 'users', user.uid, 'complianceAudits'), {
        timestamp: serverTimestamp(),
        riskStatus: risk,
        discrepanciesCount: result.analysis.discrepancies.length,
        processedBy: 'ARKHA_CORE_AGENT',
        recommendation: result.recommendation,
        regionalContext: 'TIJUANA_BORDER_OPS',
        manualReviewRequired: requiresReview,
        validatedByExpert: false,
        expertNotes: ''
      });

      toast({
        title: language === 'es' ? "Análisis Completado" : "Analysis Ready",
        description: `Status: ${risk}. ${requiresReview ? (language === 'es' ? "Requiere validación experta." : "Expert validation required.") : ""}`,
      });
      setIsCameraOpen(false);
    } catch (error) {
      console.error('Analysis error:', error);
      toast({
        variant: "destructive",
        title: language === 'es' ? "Fallo en Análisis" : "Analysis Failure",
        description: "Error synchronizing intelligence core. Try a smaller file or better lighting.",
      });
      setIsAnalyzing(false);
    }
  };

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      setIsCapturing(true);
      const context = canvasRef.current.getContext('2d');
      if (context) {
        const maxWidth = 1600; // Redimensionamos para OCR óptimo y evitar límites de 413
        const maxHeight = 1200;
        let width = videoRef.current.videoWidth;
        let height = videoRef.current.videoHeight;

        if (width > maxWidth) {
          height *= maxWidth / width;
          width = maxWidth;
        }
        if (height > maxHeight) {
          width *= maxHeight / height;
          height = maxHeight;
        }

        canvasRef.current.width = width;
        canvasRef.current.height = height;
        context.drawImage(videoRef.current, 0, 0, width, height);
        const dataUri = canvasRef.current.toDataURL('image/jpeg', 0.8);
        
        setTimeout(() => {
          setIsCapturing(false);
          processAnalysis([{ dataUri }]);
        }, 300);
      }
    }
  };

  const handleRequestRFQ = (itemName: string, provider: string) => {
    toast({
      title: language === 'es' ? "RFQ Solicitado" : "RFQ Requested",
      description: language === 'es' 
        ? `Se ha enviado la solicitud de cotización para ${t[itemName.split('.')[0]][itemName.split('.')[1]]} a ${provider}.`
        : `Request for quote for ${t[itemName.split('.')[0]][itemName.split('.')[1]]} has been sent to ${provider}.`,
    });
  };

  const handleDirectBuy = (itemName: string, price: string, unit: string) => {
    toast({
      title: language === 'es' ? "Transacción Iniciada" : "Transaction Initiated",
      description: language === 'es'
        ? `Iniciando compra directa de ${t[itemName.split('.')[0]][itemName.split('.')[1]]} a $${price}/${unit}.`
        : `Initiating direct buy of ${t[itemName.split('.')[0]][itemName.split('.')[1]]} at $${price}/${unit}.`,
    });
  };

  if (isUserLoading) return <div className="flex items-center justify-center min-h-screen bg-[#050505]"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!user) return <LandingPage onStart={() => initiateAnonymousSignIn(auth)} />;

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-[#050505] text-white selection:bg-primary/30">
        <ArkhaSidebar activeTab={activeTab} onTabChange={setActiveTab} />
        <SidebarInset className="bg-transparent border-none">
          <header className="flex h-16 items-center justify-between px-8 border-b border-white/5 bg-[#050505]/80 backdrop-blur-2xl sticky top-0 z-50">
            <div className="flex items-center gap-6">
              <SidebarTrigger className="text-white hover:text-primary transition-colors" />
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="bg-primary/10 border-primary/20 text-primary text-[10px] font-black tracking-[0.2em] px-3 py-1">ARKHA CORE v2.5</Badge>
                <div className="h-4 w-px bg-white/10" />
                <span className="text-[10px] font-bold text-white uppercase tracking-widest">{t.dashboard.nucleus} {t.dashboard.nucleusSpan}</span>
              </div>
            </div>
            <div className="flex items-center gap-5">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-white hover:text-primary text-[10px] font-black uppercase tracking-widest"
                onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}
              >
                <Globe className="h-4 w-4 mr-2" />
                <span>{language === 'es' ? 'EN' : 'ES'}</span>
              </Button>
              <Avatar className="h-9 w-9 border border-white/10 ring-2 ring-primary/20">
                <AvatarImage src="https://picsum.photos/seed/arkha-admin/200" />
                <AvatarFallback className="bg-[#111] text-primary font-black">ARK</AvatarFallback>
              </Avatar>
            </div>
          </header>

          <main className="p-8 space-y-8 max-w-[1440px] mx-auto animate-in fade-in duration-700">
            <input type="file" ref={fileInputRef} className="hidden" multiple onChange={(e) => {
              const files = e.target.files;
              if (files && files.length > 0) {
                 const documentPromises = Array.from(files).map(file => {
                    return new Promise<{dataUri: string}>((resolve) => {
                      const reader = new FileReader();
                      reader.onloadend = () => resolve({ dataUri: reader.result as string });
                      reader.readAsDataURL(file);
                    });
                  });
                  Promise.all(documentPromises).then(processAnalysis);
              }
            }} />
            <canvas ref={canvasRef} className="hidden" />

            {activeTab === 'control' && (
              <div className="space-y-8">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-[#0a0a0a] p-8 rounded-[2rem] border border-white/5 shadow-2xl">
                  <div className="space-y-2">
                    <h1 className="text-3xl font-black tracking-tighter uppercase leading-none text-white">{t.dashboard.nucleus} <span className="text-primary">{t.dashboard.nucleusSpan}</span></h1>
                    <p className="text-white/60 text-xs font-bold uppercase tracking-widest">{t.dashboard.nucleusDesc}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button 
                      onClick={() => { setActiveTab('agent'); }}
                      className="bg-primary hover:bg-primary/90 text-white gap-3 font-black px-8 h-12 rounded-xl shadow-lg shadow-primary/20 group transition-all hover:scale-105"
                    >
                      <Zap className="h-4 w-4 fill-current" />
                      <span>{t.dashboard.initiate}</span>
                    </Button>
                  </div>
                </div>

                <div className="grid gap-6 md:grid-cols-4">
                  <StatCard title={t.dashboard.health} value="99.8%" icon={ShieldCheck} color="text-emerald-400" badge={t.stats.stable} description={t.stats.corridor} />
                  <StatCard title={t.dashboard.active} value="1,240" icon={FileSearch} color="text-primary" badge="+12% AVG" description={t.stats.live} />
                  <StatCard title={t.dashboard.mitigation} value="24/7" icon={Zap} color="text-orange-400" badge={t.stats.aiEnabled} description={t.stats.autonomous} />
                  <StatCard title={t.dashboard.manual} value="85%" icon={Activity} color="text-cyan-400" badge={t.stats.saved} description={t.stats.efficiency} />
                </div>
              </div>
            )}

            {activeTab === 'marketplace' && (
              <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                <div className="flex flex-col gap-2">
                  <h1 className="text-3xl font-black tracking-tighter uppercase text-white">{t.marketplace.title}</h1>
                  <p className="text-white/60 text-xs font-bold uppercase tracking-widest">{t.marketplace.desc}</p>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  {commodityMockData.map((item) => (
                    <Card key={item.id} className="bg-[#0a0a0a] border-white/5 rounded-[2rem] overflow-hidden group hover:border-primary/40 transition-all shadow-xl border">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between gap-6">
                          <div className="flex items-center gap-4">
                            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 group-hover:scale-110 transition-all duration-500">
                              <item.icon className="h-7 w-7" style={{ color: item.color }} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="text-xl font-black text-white uppercase tracking-tighter">{t[item.name.split('.')[0]][item.name.split('.')[1]]}</h3>
                                {item.verified && <Verified className="h-4 w-4 text-primary" />}
                              </div>
                              <div className="flex flex-col gap-1.5 mt-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-[9px] font-black text-white/30 uppercase tracking-widest">{t.marketplace.provider}:</span>
                                  <span className="text-[10px] font-bold text-white">{item.provider}</span>
                                  <div className="flex items-center gap-1">
                                    <Star className="h-2.5 w-2.5 fill-primary text-primary" />
                                    <span className="text-[9px] font-black text-primary">{item.reputation}</span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3">
                                  <Badge variant="outline" className="text-[8px] font-black uppercase tracking-widest border-white/5 text-white/40">{item.grade}</Badge>
                                  <div className="flex items-center gap-1 text-[8px] font-black text-white/30 uppercase">
                                    <MapPin className="h-2.5 w-2.5" />
                                    {item.location}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-black text-white tracking-tighter">${item.price} <span className="text-xs text-white/40">/{item.unit}</span></div>
                            <div className={cn(
                              "flex items-center justify-end gap-1 text-[10px] font-black uppercase tracking-widest mt-1",
                              item.trend === 'up' ? "text-emerald-400" : "text-red-400"
                            )}>
                              {item.trend === 'up' ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                              {item.change}
                            </div>
                          </div>
                        </div>

                        <div className="mt-6 p-4 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-1.5 bg-primary/10 rounded-lg">
                              <Package className="h-4 w-4 text-primary" />
                            </div>
                            <div>
                              <p className="text-[8px] font-black text-primary uppercase tracking-widest mb-0.5">{t.marketplace.inventory}</p>
                              <p className="text-xs font-bold text-white">{item.stock}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                             <div className="flex flex-col items-end">
                                <div className="flex items-center gap-1.5 text-emerald-400">
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  <span className="text-[8px] font-black uppercase tracking-widest">{t.marketplace.complianceLinked}</span>
                                </div>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => setSelectedMtc(item)}
                                  className="h-5 px-1.5 text-[8px] font-black uppercase tracking-widest text-primary hover:text-white hover:bg-primary/20 mt-1"
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  {t.marketplace.viewMtc}
                                </Button>
                             </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mt-6">
                          <Button 
                            variant="outline" 
                            onClick={() => handleRequestRFQ(item.name, item.provider)}
                            className="rounded-xl h-12 font-black uppercase text-[10px] tracking-widest border-white/5 hover:bg-white/5 text-white"
                          >
                            {t.marketplace.requestQuote}
                          </Button>
                          <Button 
                            onClick={() => handleDirectBuy(item.name, item.price, item.unit)}
                            className="rounded-xl h-12 font-black uppercase text-[10px] tracking-widest bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/10"
                          >
                            {t.marketplace.buyNow}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <Dialog open={!!selectedMtc} onOpenChange={() => setSelectedMtc(null)}>
                  <DialogContent className="bg-[#0a0a0a] border-white/5 text-white max-w-lg rounded-[1.5rem] shadow-2xl">
                    <DialogHeader>
                      <DialogTitle className="text-xl font-black uppercase tracking-tighter flex items-center gap-3">
                        <FileText className="h-5 w-5 text-primary" />
                        {t.marketplace.mtcTitle}
                      </DialogTitle>
                      <DialogDescription className="text-white/40 font-bold uppercase tracking-widest text-[9px]">
                        ARKHA INTELLIGENCE CORE VALIDATION
                      </DialogDescription>
                    </DialogHeader>
                    {selectedMtc && (
                      <div className="space-y-6 py-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1.5 p-4 bg-white/[0.02] border border-white/5 rounded-xl">
                            <p className="text-[8px] font-black text-primary uppercase tracking-[0.2em]">{t.marketplace.heatNumber}</p>
                            <p className="text-lg font-black text-white">{selectedMtc.mtcData.heat}</p>
                          </div>
                          <div className="space-y-1.5 p-4 bg-white/[0.02] border border-white/5 rounded-xl">
                            <p className="text-[8px] font-black text-primary uppercase tracking-[0.2em]">{t.marketplace.standard}</p>
                            <p className="text-lg font-black text-white">{selectedMtc.mtcData.standard}</p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <h4 className="text-[9px] font-black uppercase tracking-[0.2em] text-white/30">{t.marketplace.chemical}</h4>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="flex items-center justify-between p-3 bg-white/[0.01] border border-white/5 rounded-lg">
                              <span className="text-[10px] font-black text-white/50">Carbon (C)</span>
                              <span className="text-xs font-bold text-white">{selectedMtc.mtcData.carbon}%</span>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-white/[0.01] border border-white/5 rounded-lg">
                              <span className="text-[10px] font-black text-white/50">Manganese (Mn)</span>
                              <span className="text-xs font-bold text-white">{selectedMtc.mtcData.manganese}%</span>
                            </div>
                          </div>
                        </div>

                        <Alert className="bg-emerald-500/5 border-emerald-500/20 rounded-xl">
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          <AlertTitle className="text-emerald-400 font-black uppercase tracking-widest text-[10px]">CERTIFICATE VERIFIED</AlertTitle>
                          <AlertDescription className="text-emerald-400/60 text-[9px] font-bold uppercase tracking-tight">
                            Material meets all requirements for {selectedMtc.mtcData.standard}. Validated by Gemini 1.5 Flash.
                          </AlertDescription>
                        </Alert>
                      </div>
                    )}
                  </DialogContent>
                </Dialog>
              </div>
            )}

            {activeTab === 'agent' && (
              <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col md:flex-row items-center justify-between bg-[#0a0a0a] p-8 rounded-[2rem] border border-white/5 gap-6">
                  <div className="space-y-2 text-center md:text-left">
                    <h1 className="text-3xl font-black tracking-tighter uppercase text-white">{t.sidebar.agent}</h1>
                    <p className="text-white/60 text-xs font-bold uppercase tracking-widest">{t.dashboard.nucleusDesc}</p>
                  </div>
                  <div className="flex gap-4">
                    <Button 
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isAnalyzing || isCameraOpen}
                      className="bg-white/5 border border-white/5 hover:bg-white/10 text-white gap-3 font-black px-6 h-12 rounded-xl"
                    >
                      <Upload className="h-4 w-4" />
                      <span>UPLOAD DOC</span>
                    </Button>
                    <Button 
                      onClick={() => setIsCameraOpen(!isCameraOpen)}
                      disabled={isAnalyzing}
                      className="bg-primary hover:bg-primary/90 text-white gap-3 font-black px-6 h-12 rounded-xl shadow-lg shadow-primary/20"
                    >
                      <Camera className="h-4 w-4" />
                      <span>{isCameraOpen ? t.camera.close : 'PHYSICAL SCAN'}</span>
                    </Button>
                  </div>
                </div>

                {isCameraOpen && (
                  <div className="bg-[#0a0a0a] border border-white/5 rounded-[2rem] overflow-hidden p-6 space-y-6 shadow-2xl animate-in zoom-in-95 duration-300 max-w-4xl mx-auto">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-primary/20 rounded-lg border border-primary/30">
                          <Scan className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h2 className="text-lg font-black text-white uppercase tracking-tighter">{t.camera.title}</h2>
                          <div className="flex items-center gap-3 mt-1.5">
                             {(['AUTO', 'LETTER', 'A4'] as ScanMode[]).map((mode) => (
                               <button 
                                 key={mode}
                                 onClick={() => setScanMode(mode)}
                                 className={cn(
                                   "text-[8px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border transition-all",
                                   scanMode === mode 
                                    ? "bg-primary border-primary text-white" 
                                    : "bg-white/5 border-white/5 text-white/30 hover:text-white"
                                 )}
                               >
                                 {mode}
                               </button>
                             ))}
                          </div>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => setIsCameraOpen(false)} className="text-white hover:text-red-400">
                        <X className="h-5 w-5" />
                      </Button>
                    </div>
                    
                    <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-black ring-2 ring-white/5 group">
                      {!isCapturing && !isAnalyzing && (
                        <div className="absolute top-0 left-0 w-full h-[1px] bg-primary/80 shadow-[0_0_15px_rgba(37,99,235,1)] z-20 animate-scan-line" />
                      )}

                      {isCapturing && (
                        <div className="absolute inset-0 bg-white z-50 animate-flash" />
                      )}

                      <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
                      
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className={cn(
                          "transition-all duration-500 border border-primary/20 border-dashed rounded-lg flex items-center justify-center relative",
                          scanMode === 'LETTER' ? "w-[75%] h-[85%]" : 
                          scanMode === 'A4' ? "w-[70%] h-[90%]" : "w-[80%] h-[80%]"
                        )}>
                          <div className="absolute -top-1 -left-1 w-12 h-12 border-t-2 border-l-2 border-primary rounded-tl-xl animate-pulse" />
                          <div className="absolute -top-1 -right-1 w-12 h-12 border-t-2 border-r-2 border-primary rounded-tr-xl animate-pulse" />
                          <div className="absolute -bottom-1 -left-1 w-12 h-12 border-b-2 border-l-2 border-primary rounded-bl-xl animate-pulse" />
                          <div className="absolute -bottom-1 -right-1 w-12 h-12 border-b-2 border-r-2 border-primary rounded-br-xl animate-pulse" />
                          
                          <div className="flex flex-col items-center gap-4">
                            <Sparkles className="h-6 w-6 text-primary animate-spin-slow" />
                            <span className="text-[8px] font-black text-white uppercase tracking-[0.3em] bg-primary/30 px-4 py-1.5 rounded-full backdrop-blur-md border border-white/5">
                              {t.camera.desc}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-center pt-2">
                      <Button 
                        onClick={captureImage} 
                        disabled={isAnalyzing || isCapturing || hasCameraPermission === false}
                        className="bg-primary hover:bg-primary/90 text-white font-black px-12 h-16 rounded-2xl text-base gap-3 shadow-xl shadow-primary/20 group active:scale-95 transition-all"
                      >
                        {isCapturing ? <Loader2 className="h-6 w-6 animate-spin" /> : <Layers className="h-6 w-6 group-hover:scale-110 transition-transform" />}
                        <span>{t.camera.capture}</span>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

function StatCard({ title, value, icon: Icon, color, badge, description }: any) {
  return (
    <Card className="bg-[#0a0a0a] border-white/5 text-white shadow-xl overflow-hidden group hover:border-primary/30 transition-all rounded-2xl">
      <CardHeader className="flex flex-row items-center justify-between pb-2 px-6 pt-6">
        <CardTitle className="text-[9px] font-black uppercase tracking-[0.2em] text-white/50">{title}</CardTitle>
        <div className={`p-2 rounded-lg bg-white/[0.02] ${color} group-hover:scale-110 transition-transform`}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="px-6 pb-6">
        <div className="text-3xl font-black tracking-tighter mb-2 text-white">{value}</div>
        <div className="flex flex-col gap-1.5">
          <Badge variant="outline" className={`text-[9px] font-black px-3 py-0.5 rounded-full border-white/5 bg-white/[0.02] ${color} uppercase tracking-widest`}>
            {badge}
          </Badge>
          <p className="text-[9px] text-white/40 font-black uppercase tracking-widest">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function ArkhaSidebar({ activeTab, onTabChange }: { activeTab: TabType, onTabChange: (tab: TabType) => void }) {
  const { t } = useLanguage();
  const menuItems: { icon: any, label: string, tab: TabType }[] = [
    { icon: LayoutDashboard, label: t.sidebar.control, tab: 'control' },
    { icon: ShoppingBag, label: t.sidebar.marketplace, tab: 'marketplace' },
    { icon: FileSearch, label: t.sidebar.agent, tab: 'agent' },
    { icon: Activity, label: t.sidebar.audit, tab: 'audit' },
  ];

  return (
    <Sidebar className="bg-[#050505] border-r border-white/5">
      <SidebarHeader className="h-16 flex items-center px-6 border-b border-white/5">
        <div className="flex items-center gap-3 font-black text-xl tracking-tighter text-white">
          <Zap className="h-5 w-5 text-primary fill-current" />
          <span className="uppercase tracking-tighter">ARKHA</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-4 py-8 space-y-1">
        <SidebarMenu>
          {menuItems.map((item, idx) => (
            <SidebarMenuItem key={idx}>
              <SidebarMenuButton 
                isActive={activeTab === item.tab}
                onClick={() => onTabChange(item.tab)}
                className={`w-full flex items-center gap-4 px-4 h-11 rounded-xl transition-all duration-300 group ${
                  activeTab === item.tab 
                    ? 'bg-primary/10 text-white shadow-sm' 
                    : 'text-white/50 hover:text-white hover:bg-white/[0.03]'
                }`}
              >
                <item.icon className={`h-5 w-5 shrink-0 transition-colors ${activeTab === item.tab ? 'text-primary' : ''}`} />
                <span className={`text-[10px] font-black uppercase tracking-widest ${activeTab === item.tab ? 'text-white' : ''}`}>
                  {item.label}
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="px-6 py-8 border-t border-white/5">
        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse" />
            <span className="text-[9px] font-black text-white uppercase tracking-widest">{t.sidebar.globalOps}</span>
          </div>
          <p className="text-[8px] font-bold text-white/40 uppercase tracking-widest leading-relaxed">{t.sidebar.status}</p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function LandingPage({ onStart }: { onStart: () => void }) {
  const { language, setLanguage, t } = useLanguage();
  return (
    <div className="flex flex-col min-h-screen bg-[#050505] text-white selection:bg-primary/30 font-body">
      <nav className="w-full flex items-center justify-between h-20 px-8 lg:px-16 sticky top-0 bg-[#050505]/90 backdrop-blur-md z-50 border-b border-white/5">
        <div className="flex items-center gap-3 font-black text-xl tracking-tighter">
          <Zap className="h-6 w-6 text-primary fill-current" />
          <span>ARKHA</span>
        </div>

        <div className="hidden md:flex items-center gap-10">
          <button onClick={onStart} className="text-[9px] font-black uppercase tracking-widest text-white/60 hover:text-white transition-all">{t.nav.marketplace}</button>
          <button className="text-[9px] font-black uppercase tracking-widest text-white/60 hover:text-white transition-all">{t.nav.rfqs}</button>
          <button className="text-[9px] font-black uppercase tracking-widest text-white/60 hover:text-white transition-all">{t.nav.suppliers}</button>
        </div>

        <div className="flex items-center gap-6">
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-white hover:text-primary text-[9px] font-black uppercase tracking-widest"
            onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}
          >
            <Globe className="h-3 w-3 mr-2" />
            <span>{language === 'es' ? 'EN' : 'ES'}</span>
          </Button>
          <Button 
            className="bg-primary hover:bg-primary/90 text-white font-black rounded-lg px-6 h-10 shadow-lg shadow-primary/10 text-[9px] uppercase tracking-widest" 
            onClick={onStart}
          >
            {t.nav.activate}
          </Button>
        </div>
      </nav>

      <main className="flex-1 container mx-auto px-8 lg:px-16 py-16 lg:py-24">
        <div className="max-w-4xl mb-24 space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-1000">
          <Badge variant="outline" className="text-primary border-primary/20 bg-primary/5 px-4 py-1 font-black text-[9px] tracking-[0.2em] uppercase rounded-full">
            {t.hero.badge}
          </Badge>
          <h1 className="text-5xl lg:text-7xl font-black tracking-tighter leading-[0.9] uppercase text-white">
            {t.hero.title1} <br />
            <span className="text-primary">{t.hero.title2}</span>
          </h1>
          <p className="text-base lg:text-lg text-white/50 max-w-xl font-bold leading-relaxed">
            {t.hero.desc}
          </p>
          <Button onClick={onStart} className="h-14 px-10 rounded-xl bg-primary hover:bg-primary/90 text-white font-black uppercase tracking-widest shadow-xl shadow-primary/20">
            {t.nav.activate}
          </Button>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <FeatureCard title={t.features.agent.title} desc={t.features.agent.desc} icon={<FileSearch className="h-5 w-5 text-primary" />} />
          <FeatureCard title={t.features.risk.title} desc={t.features.risk.desc} icon={<ShieldCheck className="h-5 w-5 text-primary" />} />
          <FeatureCard title={t.features.ops.title} desc={t.features.ops.desc} icon={<Zap className="h-5 w-5 text-primary" />} />
        </div>
      </main>

      <footer className="border-t border-white/5 py-12 bg-[#050505]">
        <div className="container mx-auto px-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-3 font-black text-lg text-white">
            <Zap className="h-4 w-4 text-primary fill-current" />
            <span>ARKHA GLOBAL</span>
          </div>
          <p className="text-white/20 text-[8px] font-black uppercase tracking-[0.3em]">
            © 2026 ARKHA GLOBAL. TIJUANA - OTAY MESA - ENSENADA.
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ title, desc, icon }: any) {
  return (
    <div className="p-8 rounded-[1.5rem] bg-[#0a0a0a] border border-white/5 hover:border-primary/20 transition-all duration-500 cursor-pointer flex flex-col gap-4 shadow-sm group">
      <div className="p-3 bg-white/[0.02] w-fit rounded-lg group-hover:bg-primary/10 transition-colors">{icon}</div>
      <div className="space-y-2">
        <h3 className="text-xl font-black uppercase tracking-tight text-white">{title}</h3>
        <p className="text-sm leading-relaxed font-bold text-white/40">{desc}</p>
      </div>
    </div>
  );
}
