
'use client';

import { useState, useRef, useEffect } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Truck, 
  Plus, 
  Loader2, 
  Bell, 
  ShieldCheck, 
  Activity, 
  History, 
  AlertTriangle, 
  MapPin, 
  CheckCircle2, 
  FileSearch, 
  Zap,
  Globe,
  LayoutDashboard,
  Search,
  ArrowUpRight,
  BarChart3,
  Container,
  Clock,
  UserCheck,
  Camera,
  X,
  Upload,
  Maximize,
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
  ShieldAlert,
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
import { collection, query, orderBy, limit, serverTimestamp, doc, where } from 'firebase/firestore';
import { addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Progress } from '@/components/ui/progress';
import { useLanguage } from '@/components/language-context';
import { format } from 'date-fns';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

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

  // Initialize camera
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

  // Simulated progress for analysis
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
        const maxWidth = 1920;
        const maxHeight = 1080;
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
  if (!user) return <LandingPage onStart={() => initiateAnonymousSignIn(auth)} onMarketplace={() => initiateAnonymousSignIn(auth)} />;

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

          <main className="p-8 space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-700">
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
              <>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-[#0a0a0a] p-8 rounded-[2rem] border border-white/5 shadow-2xl">
                  <div className="space-y-2">
                    <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-white">{t.dashboard.nucleus} <span className="text-primary">{t.dashboard.nucleusSpan}</span></h1>
                    <p className="text-white text-sm font-bold uppercase tracking-widest">{t.dashboard.nucleusDesc}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button 
                      onClick={() => { setActiveTab('agent'); }}
                      className="bg-primary hover:bg-primary/90 text-white gap-3 font-black px-10 h-14 rounded-2xl shadow-xl shadow-primary/20 group"
                    >
                      <Zap className="h-5 w-5 fill-current" />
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
              </>
            )}

            {activeTab === 'marketplace' && (
              <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                <div className="flex flex-col gap-2">
                  <h1 className="text-4xl font-black tracking-tighter uppercase text-white">{t.marketplace.title}</h1>
                  <p className="text-white text-sm font-bold uppercase tracking-widest">{t.marketplace.desc}</p>
                </div>

                <div className="grid gap-8 lg:grid-cols-2">
                  {commodityMockData.map((item) => (
                    <Card key={item.id} className="bg-[#0a0a0a] border-white/10 rounded-[2.5rem] overflow-hidden group hover:border-primary/50 transition-all shadow-2xl border">
                      <CardContent className="p-8">
                        <div className="flex items-start justify-between gap-6">
                          <div className="flex items-center gap-5">
                            <div className="p-5 rounded-3xl bg-white/[0.03] border border-white/10 group-hover:scale-110 transition-all duration-500">
                              <item.icon className="h-8 w-8 text-white" style={{ color: item.color }} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="text-2xl font-black text-white uppercase tracking-tighter">{t[item.name.split('.')[0]][item.name.split('.')[1]]}</h3>
                                {item.verified && <Verified className="h-5 w-5 text-primary" />}
                              </div>
                              <div className="flex flex-col gap-2 mt-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">{t.marketplace.provider}:</span>
                                  <span className="text-[11px] font-bold text-white">{item.provider}</span>
                                  <div className="flex items-center gap-1">
                                    <Star className="h-3 w-3 fill-primary text-primary" />
                                    <span className="text-[10px] font-black text-primary">{item.reputation}</span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4">
                                  <Badge variant="outline" className="text-[9px] font-black uppercase tracking-widest border-white/10 text-white/50">{item.grade}</Badge>
                                  <div className="flex items-center gap-1 text-[9px] font-black text-white/40 uppercase">
                                    <MapPin className="h-3 w-3" />
                                    {item.location}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-3xl font-black text-white tracking-tighter">${item.price} <span className="text-sm text-white/40">/{item.unit}</span></div>
                            <div className={cn(
                              "flex items-center justify-end gap-1 text-[11px] font-black uppercase tracking-widest mt-1",
                              item.trend === 'up' ? "text-emerald-400" : "text-red-400"
                            )}>
                              {item.trend === 'up' ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                              {item.change}
                            </div>
                          </div>
                        </div>

                        <div className="mt-8 p-6 rounded-2xl bg-primary/5 border border-primary/10 flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="p-2 bg-primary/10 rounded-xl">
                              <Package className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <p className="text-[9px] font-black text-primary uppercase tracking-widest mb-0.5">{t.marketplace.inventory}</p>
                              <p className="text-sm font-bold text-white">{item.stock}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                             <div className="flex flex-col items-end">
                                <div className="flex items-center gap-2 text-emerald-400">
                                  <ShieldCheck className="h-4 w-4" />
                                  <span className="text-[9px] font-black uppercase tracking-widest">{t.marketplace.complianceLinked}</span>
                                </div>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => setSelectedMtc(item)}
                                  className="h-6 px-2 text-[8px] font-black uppercase tracking-widest text-primary hover:text-white hover:bg-primary/20 mt-1"
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  {t.marketplace.viewMtc}
                                </Button>
                             </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mt-8">
                          <Button 
                            variant="outline" 
                            onClick={() => handleRequestRFQ(item.name, item.provider)}
                            className="rounded-2xl h-16 font-black uppercase text-[11px] tracking-widest border-white/10 hover:bg-white/5 text-white"
                          >
                            {t.marketplace.requestQuote}
                          </Button>
                          <Button 
                            onClick={() => handleDirectBuy(item.name, item.price, item.unit)}
                            className="rounded-2xl h-16 font-black uppercase text-[11px] tracking-widest bg-primary hover:bg-primary/90 text-white shadow-xl shadow-primary/20"
                          >
                            {t.marketplace.buyNow}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* MTC Preview Dialog */}
                <Dialog open={!!selectedMtc} onOpenChange={() => setSelectedMtc(null)}>
                  <DialogContent className="bg-[#0a0a0a] border-white/10 text-white max-w-2xl rounded-[2rem]">
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3">
                        <FileText className="h-6 w-6 text-primary" />
                        {t.marketplace.mtcTitle}
                      </DialogTitle>
                      <DialogDescription className="text-white/60 font-bold uppercase tracking-widest text-[10px]">
                        ARKHA INTELLIGENCE CORE VALIDATION
                      </DialogDescription>
                    </DialogHeader>
                    {selectedMtc && (
                      <div className="space-y-8 py-6">
                        <div className="grid grid-cols-2 gap-6">
                          <div className="space-y-2 p-5 bg-white/[0.03] border border-white/10 rounded-2xl">
                            <p className="text-[9px] font-black text-primary uppercase tracking-[0.2em]">{t.marketplace.heatNumber}</p>
                            <p className="text-xl font-black text-white">{selectedMtc.mtcData.heat}</p>
                          </div>
                          <div className="space-y-2 p-5 bg-white/[0.03] border border-white/10 rounded-2xl">
                            <p className="text-[9px] font-black text-primary uppercase tracking-[0.2em]">{t.marketplace.standard}</p>
                            <p className="text-xl font-black text-white">{selectedMtc.mtcData.standard}</p>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40">{t.marketplace.chemical}</h4>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-xl">
                              <span className="text-[11px] font-black text-white/60">Carbon (C)</span>
                              <span className="text-sm font-bold text-white">{selectedMtc.mtcData.carbon}%</span>
                            </div>
                            <div className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-xl">
                              <span className="text-[11px] font-black text-white/60">Manganese (Mn)</span>
                              <span className="text-sm font-bold text-white">{selectedMtc.mtcData.manganese}%</span>
                            </div>
                          </div>
                        </div>

                        <Alert className="bg-emerald-500/10 border-emerald-500/30 rounded-2xl">
                          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                          <AlertTitle className="text-emerald-400 font-black uppercase tracking-widest text-xs">CERTIFICATE VERIFIED</AlertTitle>
                          <AlertDescription className="text-emerald-400/80 text-[10px] font-bold uppercase tracking-tight">
                            Material meets all specified requirements for {selectedMtc.mtcData.standard}. Validated by Gemini 1.5 Flash.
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
                <div className="flex flex-col md:flex-row items-center justify-between bg-[#0a0a0a] p-8 rounded-[2rem] border border-white/10 gap-6">
                  <div className="space-y-2 text-center md:text-left">
                    <h1 className="text-4xl font-black tracking-tighter uppercase text-white">{t.sidebar.agent}</h1>
                    <p className="text-white text-sm font-bold uppercase tracking-widest">{t.dashboard.nucleusDesc}</p>
                  </div>
                  <div className="flex gap-4">
                    <Button 
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isAnalyzing || isCameraOpen}
                      className="bg-white/5 border border-white/10 hover:bg-white/10 text-white gap-3 font-black px-8 h-14 rounded-2xl"
                    >
                      <Upload className="h-5 w-5" />
                      <span>UPLOAD DOC</span>
                    </Button>
                    <Button 
                      onClick={() => setIsCameraOpen(!isCameraOpen)}
                      disabled={isAnalyzing}
                      className="bg-primary hover:bg-primary/90 text-white gap-3 font-black px-8 h-14 rounded-2xl shadow-lg shadow-primary/20"
                    >
                      <Camera className="h-5 w-5" />
                      <span>{isCameraOpen ? t.camera.close : 'PHYSICAL SCAN'}</span>
                    </Button>
                  </div>
                </div>

                {isCameraOpen && (
                  <div className="bg-[#0a0a0a] border border-white/10 rounded-[2rem] overflow-hidden p-8 space-y-6 shadow-2xl animate-in zoom-in-95 duration-300">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-5">
                        <div className="p-3 bg-primary/20 rounded-xl border border-primary/30">
                          <Scan className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <h2 className="text-xl font-black text-white uppercase tracking-tighter">{t.camera.title}</h2>
                          <div className="flex items-center gap-4 mt-2">
                             {(['AUTO', 'LETTER', 'A4'] as ScanMode[]).map((mode) => (
                               <button 
                                 key={mode}
                                 onClick={() => setScanMode(mode)}
                                 className={cn(
                                   "text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full border transition-all",
                                   scanMode === mode 
                                    ? "bg-primary border-primary text-white" 
                                    : "bg-white/5 border-white/10 text-white/40 hover:text-white"
                                 )}
                               >
                                 {mode}
                               </button>
                             ))}
                          </div>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => setIsCameraOpen(false)} className="text-white hover:text-red-400">
                        <X className="h-6 w-6" />
                      </Button>
                    </div>
                    
                    <div className="relative min-h-[600px] lg:min-h-[850px] rounded-3xl overflow-hidden bg-black ring-4 ring-white/5 group">
                      {!isCapturing && !isAnalyzing && (
                        <div className="absolute top-0 left-0 w-full h-[2px] bg-primary/60 shadow-[0_0_20px_rgba(37,99,235,0.8)] z-20 animate-scan-line" />
                      )}

                      {isCapturing && (
                        <div className="absolute inset-0 bg-white z-50 animate-flash" />
                      )}

                      <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
                      
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className={cn(
                          "transition-all duration-500 border-2 border-primary/30 border-dashed rounded-lg flex items-center justify-center relative",
                          scanMode === 'LETTER' ? "w-[75%] h-[85%]" : 
                          scanMode === 'A4' ? "w-[70%] h-[90%]" : "w-[80%] h-[80%]"
                        )}>
                          <div className="absolute -top-1 -left-1 w-16 h-16 border-t-4 border-l-4 border-primary rounded-tl-2xl animate-pulse" />
                          <div className="absolute -top-1 -right-1 w-16 h-16 border-t-4 border-r-4 border-primary rounded-tr-2xl animate-pulse" />
                          <div className="absolute -bottom-1 -left-1 w-16 h-16 border-b-4 border-l-4 border-primary rounded-bl-2xl animate-pulse" />
                          <div className="absolute -bottom-1 -right-1 w-16 h-16 border-b-4 border-r-4 border-primary rounded-br-2xl animate-pulse" />
                          
                          <div className="flex flex-col items-center gap-6">
                            <div className="w-20 h-20 border-2 border-primary/20 rounded-full flex items-center justify-center bg-black/20 backdrop-blur-sm">
                              <Sparkles className="h-8 w-8 text-primary animate-spin-slow" />
                            </div>
                            <div className="flex flex-col items-center gap-2">
                              <span className="text-[10px] font-black text-white uppercase tracking-[0.4em] bg-primary/40 px-6 py-2 rounded-full backdrop-blur-md border border-primary/30">
                                {t.camera.desc}
                              </span>
                              <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[8px] tracking-[0.2em] font-black uppercase">
                                {scanMode} RECOGNITION ACTIVE
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-center pt-4">
                      <Button 
                        onClick={captureImage} 
                        disabled={isAnalyzing || isCapturing || hasCameraPermission === false}
                        className="bg-primary hover:bg-primary/90 text-white font-black px-20 h-20 rounded-[2.5rem] text-lg gap-4 shadow-2xl shadow-primary/30 group active:scale-95 transition-all"
                      >
                        {isCapturing ? <Loader2 className="h-7 w-7 animate-spin" /> : <Layers className="h-7 w-7 group-hover:scale-110 transition-transform" />}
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
    <Card className="bg-[#0a0a0a] border-white/10 text-white shadow-2xl overflow-hidden group hover:border-primary/40 transition-all rounded-[2rem]">
      <CardHeader className="flex flex-row items-center justify-between pb-2 px-8 pt-8">
        <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-white">{title}</CardTitle>
        <div className={`p-2.5 rounded-xl bg-white/5 ${color} group-hover:scale-110 transition-transform shadow-lg`}>
          <Icon className="h-5 w-5" />
        </div>
      </CardHeader>
      <CardContent className="px-8 pb-8">
        <div className="text-4xl font-black tracking-tighter mb-3 text-white">{value}</div>
        <div className="flex flex-col gap-2">
          <Badge variant="outline" className={`text-[10px] font-black px-4 py-1 rounded-full border-white/10 bg-white/5 ${color} uppercase tracking-widest`}>
            {badge}
          </Badge>
          <p className="text-[10px] text-white font-black uppercase tracking-widest">{description}</p>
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
    { icon: UserCheck, label: t.sidebar.expert, tab: 'expert' },
    { icon: ShieldCheck, label: t.sidebar.risk, tab: 'risk' },
    { icon: Truck, label: t.sidebar.border, tab: 'border' },
    { icon: Activity, label: t.sidebar.audit, tab: 'audit' },
  ];

  return (
    <Sidebar className="bg-[#050505] border-r border-white/10">
      <SidebarHeader className="h-20 flex items-center px-8 border-b border-white/10">
        <div className="flex items-center gap-4 font-black text-2xl tracking-tighter text-white">
          <div className="bg-primary/20 p-2.5 rounded-xl border border-primary/40 ring-4 ring-primary/10">
            <Zap className="h-6 w-6 text-primary fill-current" />
          </div>
          <span className="uppercase tracking-tighter text-white">ARKHA</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-5 py-10 space-y-2">
        <SidebarMenu>
          {menuItems.map((item, idx) => (
            <SidebarMenuItem key={idx}>
              <SidebarMenuButton 
                isActive={activeTab === item.tab}
                onClick={() => onTabChange(item.tab)}
                className={`w-full flex items-center gap-5 px-5 py-5 rounded-2xl transition-all duration-300 relative group overflow-hidden h-14 ${
                  activeTab === item.tab 
                    ? 'bg-white/10 text-white shadow-xl' 
                    : 'text-white hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                {activeTab === item.tab && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary shadow-[0_0_15px_rgba(37,99,235,1)]" />
                )}
                <item.icon className={`h-6 w-6 shrink-0 transition-colors ${activeTab === item.tab ? 'text-primary' : 'text-white'}`} />
                <span className={`text-[11px] font-black uppercase tracking-[0.3em] whitespace-nowrap transition-all ${activeTab === item.tab ? 'translate-x-1 text-white' : 'text-white'}`}>
                  {item.label}
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="px-8 py-10 border-t border-white/10">
        <div className="p-6 rounded-[2rem] bg-white/[0.03] border border-white/10 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.8)] animate-pulse" />
            <span className="text-[11px] font-black text-white uppercase tracking-widest">{t.sidebar.globalOps}</span>
          </div>
          <p className="text-[10px] font-black text-white uppercase tracking-[0.2em] leading-relaxed">{t.sidebar.status}</p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function LandingPage({ onStart, onMarketplace }: { onStart: () => void, onMarketplace: () => void }) {
  const { language, setLanguage, t } = useLanguage();
  return (
    <div className="flex flex-col min-h-screen bg-[#050505] text-white selection:bg-primary/30 font-body">
      <nav className="w-full flex items-center justify-between h-20 px-8 lg:px-16 sticky top-0 bg-[#050505]/90 backdrop-blur-md z-50 border-b border-white/5">
        <div className="flex items-center gap-4 font-black text-xl tracking-tighter">
          <div className="bg-primary/20 p-2 rounded-lg border border-primary/40 shadow-lg">
            <Zap className="h-6 w-6 text-primary fill-current" />
          </div>
          <span className="text-white">ARKHA</span>
        </div>

        <div className="hidden md:flex items-center gap-8">
          <button onClick={onMarketplace} className="text-white hover:text-primary font-black text-[9px] uppercase tracking-[0.2em] transition-all opacity-80 hover:opacity-100">{t.nav.marketplace}</button>
          <button className="text-white hover:text-primary font-black text-[9px] uppercase tracking-[0.2em] transition-all opacity-80 hover:opacity-100">{t.nav.rfqs}</button>
          <button className="text-white hover:text-primary font-black text-[9px] uppercase tracking-[0.2em] transition-all opacity-80 hover:opacity-100">{t.nav.suppliers}</button>
          <button className="text-white hover:text-primary font-black text-[9px] uppercase tracking-[0.2em] transition-all opacity-80 hover:opacity-100">{t.nav.logistics}</button>
        </div>

        <div className="flex items-center gap-6 lg:gap-8">
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-white hover:text-primary text-[9px] font-black uppercase tracking-widest px-0"
            onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}
          >
            <Globe className="h-3 w-3 mr-2" />
            <span>{language === 'es' ? 'EN' : 'ES'}</span>
          </Button>
          <button 
            className="text-white hover:text-primary font-black text-[9px] uppercase tracking-[0.15em] transition-all whitespace-nowrap opacity-80" 
            onClick={onStart}
          >
            {t.nav.login}
          </button>
          <Button 
            className="bg-primary hover:bg-primary/90 text-white font-black rounded-lg px-6 h-10 shadow-xl shadow-primary/20 text-[9px] uppercase tracking-widest transition-transform active:scale-95" 
            onClick={onStart}
          >
            {t.nav.activate}
          </Button>
        </div>
      </nav>

      <main className="flex-1 container mx-auto px-8 lg:px-16 py-12 lg:py-24">
        <div className="max-w-5xl mb-24 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000">
          <Badge variant="outline" className="text-primary border-primary/30 bg-primary/5 px-4 py-1 font-black text-[9px] tracking-[0.3em] uppercase rounded-full">
            {t.hero.badge}
          </Badge>
          <h1 className="text-5xl lg:text-7xl xl:text-8xl font-black tracking-tighter leading-[0.9] uppercase text-white">
            {t.hero.title1} <br />
            <span className="text-primary">{t.hero.title2}</span>
          </h1>
          <p className="text-lg lg:text-xl text-white/70 max-w-2xl font-bold leading-snug">
            {t.hero.desc}
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
          <FeatureCard title={t.features.agent.title} desc={t.features.agent.desc} icon={<FileSearch className="h-6 w-6 text-primary" />} />
          <FeatureCard title={t.features.risk.title} desc={t.features.risk.desc} icon={<ShieldCheck className="h-6 w-6 text-primary" />} />
          <FeatureCard title={t.features.ops.title} desc={t.features.ops.desc} icon={<Zap className="h-6 w-6 text-primary" />} />
        </div>
      </main>

      <footer className="border-t border-white/5 py-16 bg-[#050505]">
        <div className="container mx-auto px-8 lg:px-16 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-3 font-black text-lg text-white">
            <Zap className="h-5 w-5 text-white fill-current" />
            <span className="text-white font-black">ARKHA GLOBAL</span>
          </div>
          <p className="text-white/30 text-[8px] font-black uppercase tracking-[0.4em] text-center md:text-right">
            © 2026 ARKHA GLOBAL. TIJUANA - OTAY MESA - ENSENADA.
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ title, desc, icon }: any) {
  return (
    <div className="group p-8 lg:p-10 rounded-[2rem] bg-[#0a0a0a] border border-white/5 hover:border-primary/40 transition-all duration-500 cursor-pointer flex flex-col gap-6 shadow-lg relative overflow-hidden">
      <div className="absolute -right-6 -top-6 w-24 h-24 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-all" />
      <div className="p-4 bg-primary/10 w-fit rounded-xl group-hover:scale-110 transition-transform shadow-md">{icon}</div>
      <div className="space-y-3 text-white">
        <h3 className="text-2xl font-black uppercase tracking-tight group-hover:text-primary transition-colors">{title}</h3>
        <p className="text-base leading-relaxed font-bold text-white/60 group-hover:text-white/80 transition-colors">{desc}</p>
      </div>
    </div>
  );
}
