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
  Maximize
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

type TabType = 'control' | 'agent' | 'risk' | 'border' | 'audit' | 'expert';

export default function ArkhaGlobalApp() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  const { language, setLanguage, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabType>('control');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ComplianceOutput | null>(null);
  
  // Camera States
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const recentAuditsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'users', user.uid, 'complianceAudits'),
      orderBy('timestamp', 'desc'),
      limit(5)
    );
  }, [firestore, user?.uid]);
  const { data: recentAudits } = useCollection(recentAuditsQuery);

  const pendingReviewQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'users', user.uid, 'complianceAudits'),
      where('validatedByExpert', '==', false),
      where('riskStatus', 'in', ['HIGH', 'CRITICAL']),
      orderBy('timestamp', 'desc')
    );
  }, [firestore, user?.uid]);
  const { data: pendingAudits } = useCollection(pendingReviewQuery);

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

  const processAnalysis = async (docs: { dataUri: string }[]) => {
    if (!user || !firestore) return;
    setIsAnalyzing(true);
    setAnalysisResult(null);

    try {
      const result = await runComplianceAnalysis({
        documents: docs,
        language: language
      });

      setAnalysisResult(result);
      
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
      toast({
        variant: "destructive",
        title: language === 'es' ? "Fallo en Análisis" : "Analysis Failure",
        description: "Error synchronizing intelligence core.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const documentPromises = Array.from(files).map(file => {
      return new Promise<{dataUri: string}>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve({ dataUri: reader.result as string });
        reader.readAsDataURL(file);
      });
    });

    const docs = await Promise.all(documentPromises);
    await processAnalysis(docs);
    if (e.target) e.target.value = '';
  };

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
        const dataUri = canvasRef.current.toDataURL('image/jpeg', 0.9);
        processAnalysis([{ dataUri }]);
      }
    }
  };

  const handleExpertValidation = (auditId: string) => {
    if (!user || !firestore) return;
    updateDocumentNonBlocking(doc(firestore, 'users', user.uid, 'complianceAudits', auditId), {
      validatedByExpert: true,
      expertNotes: 'Validated by Regional Expert'
    });
    toast({
      title: language === 'es' ? "Validación Exitosa" : "Validation Successful",
      description: language === 'es' ? "Operación aprobada por experto." : "Operation approved by expert.",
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
            <div className="flex items-center gap-6 text-white">
              <SidebarTrigger className="text-white hover:text-primary transition-colors" />
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="bg-primary/10 border-primary/20 text-primary text-[10px] font-black tracking-[0.2em] px-3 py-1">ARKHA CORE v2.2</Badge>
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
                <Globe className="h-4 w-4 mr-2 text-white" />
                <span className="text-white">{language === 'es' ? 'EN' : 'ES'}</span>
              </Button>
              <Button variant="ghost" size="icon" className="text-white hover:text-primary hover:bg-white/5 relative">
                <Bell className="h-5 w-5 text-white" />
                <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 bg-primary rounded-full" />
              </Button>
              <Avatar className="h-9 w-9 border border-white/10 ring-2 ring-primary/20">
                <AvatarImage src="https://picsum.photos/seed/arkha-admin/200" />
                <AvatarFallback className="bg-[#111] text-primary font-black">ARK</AvatarFallback>
              </Avatar>
            </div>
          </header>

          <main className="p-8 space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-700">
            <input type="file" ref={fileInputRef} className="hidden" multiple onChange={handleFileUpload} />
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
                      <span className="text-white">{t.dashboard.initiate}</span>
                    </Button>
                  </div>
                </div>

                <div className="grid gap-6 md:grid-cols-4">
                  <StatCard title={t.dashboard.health} value="99.8%" icon={ShieldCheck} color="text-emerald-400" badge={t.stats.stable} description={t.stats.corridor} />
                  <StatCard title={t.dashboard.active} value="1,240" icon={FileSearch} color="text-primary" badge="+12% AVG" description={t.stats.live} />
                  <StatCard title={t.dashboard.mitigation} value="24/7" icon={Zap} color="text-orange-400" badge={t.stats.aiEnabled} description={t.stats.autonomous} />
                  <StatCard title={t.dashboard.manual} value="85%" icon={Activity} color="text-cyan-400" badge={t.stats.saved} description={t.stats.efficiency} />
                </div>

                <div className="grid lg:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-black uppercase tracking-tighter flex items-center gap-3 text-white">
                        <Clock className="h-5 w-5 text-primary" />
                        {t.dashboard.recentAudits}
                      </h2>
                    </div>
                    <div className="space-y-4">
                      {recentAudits?.map((audit) => (
                        <div key={audit.id} className="p-6 rounded-3xl bg-[#0a0a0a] border border-white/10 flex gap-5 items-center group hover:border-primary/50 transition-all shadow-xl">
                          <div className={`p-4 rounded-2xl shrink-0 border border-white/10 ${
                            audit.riskStatus === 'LOW' ? 'bg-emerald-400/10' : 
                            audit.riskStatus === 'MEDIUM' ? 'bg-orange-400/10' : 'bg-red-400/10'
                          }`}>
                            {audit.riskStatus === 'LOW' ? (
                              <ShieldCheck className="h-5 w-5 text-emerald-400" />
                            ) : (
                              <AlertTriangle className="h-5 w-5 text-orange-400" />
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <h4 className="text-[10px] font-black text-white uppercase tracking-wider">
                                {audit.processedBy}
                              </h4>
                              <span className="text-[10px] font-black text-white uppercase tracking-widest">
                                {audit.timestamp ? format(audit.timestamp.toDate(), 'HH:mm:ss') : '...'}
                              </span>
                            </div>
                            <p className="text-[12px] text-white leading-relaxed font-bold">
                              {audit.recommendation}
                            </p>
                          </div>
                          <Badge className={`${
                            audit.riskStatus === 'LOW' ? 'bg-emerald-500/20 text-emerald-400' : 
                            audit.riskStatus === 'MEDIUM' ? 'bg-orange-500/20 text-orange-400' : 'bg-red-500/20 text-red-400'
                          } font-black text-[9px]`}>
                            {audit.riskStatus}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-black uppercase tracking-tighter flex items-center gap-3 text-white">
                        <MapPin className="h-5 w-5 text-primary" />
                        {t.dashboard.liveOps}
                      </h2>
                    </div>
                    <div className="space-y-4">
                      {logisticsStatus.map((log, idx) => (
                        <div key={idx} className="p-6 rounded-3xl bg-[#0a0a0a] border border-white/10 flex gap-5 items-center group hover:border-primary/50 transition-all shadow-xl">
                          <div className={`p-4 rounded-2xl ${log.bg} shrink-0 border border-white/10 group-hover:scale-110 transition-transform`}>
                            <log.icon className={`h-5 w-5 ${log.color}`} />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <h4 className="text-[10px] font-black text-white uppercase tracking-wider">{log.title}</h4>
                              <span className="text-[10px] font-black text-white uppercase tracking-widest">{log.time}</span>
                            </div>
                            <p className="text-[12px] text-white leading-relaxed font-bold">{log.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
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
                      <Upload className="h-5 w-5 text-white" />
                      <span className="text-white">UPLOAD DOC</span>
                    </Button>
                    <Button 
                      onClick={() => setIsCameraOpen(!isCameraOpen)}
                      disabled={isAnalyzing}
                      className="bg-primary hover:bg-primary/90 text-white gap-3 font-black px-8 h-14 rounded-2xl shadow-lg shadow-primary/20"
                    >
                      <Camera className="h-5 w-5 text-white" />
                      <span className="text-white">{isCameraOpen ? t.camera.close : 'PHYSICAL SCAN'}</span>
                    </Button>
                  </div>
                </div>

                {isCameraOpen && (
                  <div className="bg-[#0a0a0a] border border-white/10 rounded-[2rem] overflow-hidden p-8 space-y-6 shadow-2xl animate-in zoom-in-95 duration-300">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Maximize className="h-6 w-6 text-primary" />
                        <h2 className="text-xl font-black text-white uppercase tracking-tighter">{t.camera.title}</h2>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => setIsCameraOpen(false)} className="text-white hover:text-red-400">
                        <X className="h-6 w-6" />
                      </Button>
                    </div>
                    
                    <div className="relative min-h-[500px] lg:min-h-[750px] rounded-3xl overflow-hidden bg-black ring-4 ring-white/5">
                      <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
                      <div className="absolute inset-0 border-[40px] md:border-[80px] border-black/60 pointer-events-none">
                        <div className="w-full h-full border-2 border-primary/50 border-dashed rounded-lg flex items-center justify-center relative">
                           {/* Document focus lines */}
                          <div className="absolute top-10 left-10 w-20 h-20 border-t-4 border-l-4 border-primary rounded-tl-xl" />
                          <div className="absolute top-10 right-10 w-20 h-20 border-t-4 border-r-4 border-primary rounded-tr-xl" />
                          <div className="absolute bottom-10 left-10 w-20 h-20 border-b-4 border-l-4 border-primary rounded-bl-xl" />
                          <div className="absolute bottom-10 right-10 w-20 h-20 border-b-4 border-r-4 border-primary rounded-br-xl" />
                          
                          <div className="flex flex-col items-center gap-4">
                            <div className="w-24 h-24 border-2 border-primary/30 rounded-full animate-pulse flex items-center justify-center">
                              <FileSearch className="h-8 w-8 text-primary/50" />
                            </div>
                            <span className="text-[10px] font-black text-primary uppercase tracking-[0.3em] bg-black/40 px-4 py-2 rounded-full backdrop-blur-md border border-primary/20">Alinear Hoja Completa</span>
                          </div>
                        </div>
                      </div>
                      {hasCameraPermission === false && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/80 px-10 text-center">
                          <Alert variant="destructive" className="bg-red-500/10 border-red-500/20 max-w-md">
                            <AlertTriangle className="h-5 w-5" />
                            <AlertTitle>{t.camera.access}</AlertTitle>
                            <AlertDescription>{t.camera.allow}</AlertDescription>
                          </Alert>
                        </div>
                      )}
                    </div>

                    <div className="flex justify-center pt-4">
                      <Button 
                        onClick={captureImage} 
                        disabled={isAnalyzing || hasCameraPermission === false}
                        className="bg-primary hover:bg-primary/90 text-white font-black px-16 h-16 rounded-[2rem] text-lg gap-4 shadow-2xl shadow-primary/30"
                      >
                        {isAnalyzing ? <Loader2 className="h-6 w-6 animate-spin" /> : <CheckCircle2 className="h-6 w-6" />}
                        <span className="text-white">{t.camera.capture}</span>
                      </Button>
                    </div>
                  </div>
                )}

                {isAnalyzing && (
                  <div className="space-y-4 p-8 rounded-[2rem] bg-[#0a0a0a] border border-white/10">
                    <div className="flex items-center justify-between text-xs font-black uppercase tracking-widest text-primary">
                      <span>{t.dashboard.syncing}</span>
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    </div>
                    <Progress value={65} className="h-2 bg-white/10" />
                  </div>
                )}

                {analysisResult && (
                  <div className="grid gap-8 lg:grid-cols-3">
                    <div className="lg:col-span-2 space-y-8">
                      <Card className="bg-[#0a0a0a] border-white/10 rounded-[2rem] overflow-hidden shadow-2xl">
                        <CardHeader className="border-b border-white/10 px-8 py-6 bg-white/[0.02]">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-lg font-black uppercase tracking-widest flex items-center gap-3 text-white">
                              <FileSearch className="h-5 w-5 text-primary" />
                              {t.results.intelligence}
                            </CardTitle>
                            <Badge className={`${
                              analysisResult.analysis.riskStatus === 'LOW' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 
                              analysisResult.analysis.riskStatus === 'MEDIUM' ? 'bg-orange-500/20 text-orange-400 border-orange-500/30' : 
                              'bg-red-500/20 text-red-400 border-red-500/30'
                            } font-black uppercase tracking-widest px-4 py-1.5`}>
                              {t.results.risk}: {analysisResult.analysis.riskStatus}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="p-8 space-y-8">
                          <div className="grid md:grid-cols-2 gap-8">
                            <div className="space-y-4">
                              <h3 className="text-[10px] font-black text-white uppercase tracking-[0.2em]">{t.results.entities}</h3>
                              <div className="space-y-2">
                                {analysisResult.extractedData.entities.map((e, i) => (
                                  <div key={i} className="p-4 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                                    <span className="font-bold text-sm text-white">{e.name}</span>
                                    <Badge variant="outline" className="text-[10px] border-white text-white font-black">{e.taxId || 'VERIFIED'}</Badge>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div className="space-y-4">
                              <h3 className="text-[10px] font-black text-white uppercase tracking-[0.2em]">{t.results.tracking}</h3>
                              <div className="space-y-2">
                                {analysisResult.extractedData.commodities.map((c, i) => (
                                  <div key={i} className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-1">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-sm text-white">{c.description}</span>
                                      <span className="text-primary font-black text-xs">{c.quantity} {c.unit}</span>
                                    </div>
                                    {c.heatNumber && <div className="text-[10px] text-white font-mono font-black uppercase tracking-widest">HEAT: {c.heatNumber}</div>}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <div className="p-8 rounded-[2rem] bg-primary/10 border border-primary/20 space-y-4 shadow-xl">
                        <h3 className="text-sm font-black uppercase tracking-widest flex items-center gap-2 text-primary">
                          <Zap className="h-4 w-4 fill-current text-primary" />
                          {t.results.recommendation}
                        </h3>
                        <p className="text-lg font-bold text-white leading-relaxed italic">
                          "{analysisResult.recommendation}"
                        </p>
                      </div>
                    </div>

                    <div className="space-y-8">
                      <div className="p-8 rounded-[2rem] bg-[#0a0a0a] border border-white/10 space-y-6 shadow-2xl">
                        <h3 className="text-sm font-black uppercase tracking-widest flex items-center gap-2 text-white">
                          <AlertTriangle className="h-4 w-4 text-orange-400" />
                          {t.results.discrepancy}
                        </h3>
                        <div className="space-y-4">
                          {analysisResult.analysis.discrepancies.length === 0 ? (
                            <div className="text-center py-10 space-y-2">
                              <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto opacity-20" />
                              <p className="text-[10px] font-black text-white uppercase tracking-widest">{t.results.zeroDiscrepancies}</p>
                            </div>
                          ) : (
                            analysisResult.analysis.discrepancies.map((d, i) => (
                              <div key={i} className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                                <Badge variant="outline" className="text-[10px] text-orange-400 border-orange-400 font-black">{d.severity}</Badge>
                                <p className="text-[12px] font-bold leading-relaxed text-white">{d.issue}</p>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'expert' && (
              <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                <div className="flex flex-col gap-2">
                  <h1 className="text-4xl font-black tracking-tighter uppercase text-white">{t.sidebar.expert}</h1>
                  <p className="text-white text-sm font-bold uppercase tracking-widest">{t.dashboard.pendingReview}</p>
                </div>

                <div className="grid gap-6">
                  {(!pendingAudits || pendingAudits.length === 0) ? (
                    <div className="flex flex-col items-center justify-center py-24 bg-[#0a0a0a] rounded-[2rem] border border-white/10 space-y-4 shadow-inner">
                      <CheckCircle2 className="h-20 w-20 text-emerald-400 opacity-20" />
                      <p className="text-white font-black uppercase tracking-widest text-sm">{t.dashboard.noPending}</p>
                    </div>
                  ) : (
                    pendingAudits.map((audit) => (
                      <Card key={audit.id} className="bg-[#0a0a0a] border-white/10 rounded-[2rem] overflow-hidden group hover:border-primary/50 transition-all shadow-2xl">
                        <CardContent className="p-8 text-white">
                          <div className="flex flex-col lg:flex-row gap-8 items-start lg:items-center">
                            <div className="shrink-0 p-6 rounded-3xl bg-red-400/10 border border-red-400/20">
                              <AlertTriangle className="h-10 w-10 text-red-400" />
                            </div>
                            <div className="flex-1 space-y-4">
                              <div className="flex items-center gap-3">
                                <Badge className="bg-red-500/20 text-red-400 font-black uppercase tracking-widest px-4 py-1">{audit.riskStatus}</Badge>
                                <span className="text-[10px] font-black text-white uppercase tracking-widest">
                                  {audit.timestamp ? format(audit.timestamp.toDate(), 'PPP p') : '...'}
                                </span>
                              </div>
                              <div className="space-y-2">
                                <h3 className="text-[10px] font-black text-white uppercase tracking-[0.2em]">{t.results.recommendation}</h3>
                                <p className="text-lg font-bold text-white leading-relaxed italic">"{audit.recommendation}"</p>
                              </div>
                              <div className="pt-4 flex items-center gap-4">
                                <Button 
                                  onClick={() => handleExpertValidation(audit.id)}
                                  className="bg-emerald-500 hover:bg-emerald-600 text-white font-black px-10 h-12 rounded-xl gap-2 shadow-xl shadow-emerald-500/20"
                                >
                                  <CheckCircle2 className="h-5 w-5 text-white" />
                                  <span className="text-white">{t.dashboard.approve}</span>
                                </Button>
                              </div>
                            </div>
                            <div className="w-full lg:w-80 p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
                              <h4 className="text-[10px] font-black text-white uppercase tracking-widest flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-primary" />
                                {t.results.regional}
                              </h4>
                              <p className="text-[11px] font-black text-white uppercase tracking-widest">{audit.regionalContext}</p>
                              <div className="h-px bg-white/10 w-full" />
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-black text-white uppercase tracking-widest">Issues Found</span>
                                <span className="text-[10px] font-black text-red-400 uppercase tracking-widest">{audit.discrepanciesCount}</span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            )}

            {(activeTab === 'risk' || activeTab === 'border' || activeTab === 'audit') && (
              <div className="flex flex-col items-center justify-center py-40 space-y-8 animate-in fade-in duration-1000">
                <div className="relative">
                  <div className="absolute inset-0 bg-primary/30 blur-[100px] rounded-full" />
                  <BarChart3 className="h-32 w-32 text-primary relative animate-pulse" />
                </div>
                <div className="text-center space-y-3">
                  <h2 className="text-3xl font-black uppercase tracking-tighter text-white">
                    {activeTab === 'risk' ? t.sidebar.risk : activeTab === 'border' ? t.sidebar.border : t.sidebar.audit}
                  </h2>
                  <p className="text-white text-sm font-black uppercase tracking-[0.4em]">{t.sidebar.status}</p>
                </div>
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

const logisticsStatus = [
  { title: "Otay Mesa Port", desc: "Batch H-8241 validated. Pre-clearance issued for autonomous entry.", time: "Just now", icon: ShieldCheck, color: "text-emerald-400", bg: "bg-emerald-400/10" },
  { title: "Risk Detection", desc: "Invoice-MTC discrepancy found in Shipment #9123. Delayed.", time: "12m ago", icon: AlertTriangle, color: "text-red-400", bg: "bg-red-400/10" },
  { title: "Customs Clearance", desc: "Consignment CTR-91234 cleared Ensenada Port. En-route.", time: "1h ago", icon: Truck, color: "text-primary", bg: "bg-primary/10" }
];

function ArkhaSidebar({ activeTab, onTabChange }: { activeTab: TabType, onTabChange: (tab: TabType) => void }) {
  const { t } = useLanguage();
  const menuItems: { icon: any, label: string, tab: TabType }[] = [
    { icon: LayoutDashboard, label: t.sidebar.control, tab: 'control' },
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

function LandingPage({ onStart }: { onStart: () => void }) {
  const { language, setLanguage, t } = useLanguage();
  return (
    <div className="flex flex-col min-h-screen bg-[#050505] text-white selection:bg-primary/30 font-body">
      <nav className="container mx-auto px-10 h-28 flex items-center justify-between">
        <div className="flex items-center gap-4 font-black text-3xl tracking-tighter text-white">
          <div className="bg-primary/20 p-3 rounded-xl border border-primary/40 ring-8 ring-primary/5 shadow-2xl">
            <Zap className="h-8 w-8 text-primary fill-current" />
          </div>
          <span className="text-white">ARKHA</span>
        </div>
        <div className="flex items-center gap-8">
          <div className="hidden lg:flex items-center gap-8 mr-8">
            <button className="text-white hover:text-primary font-black text-[11px] uppercase tracking-[0.4em] transition-colors">{t.nav.marketplace}</button>
            <button className="text-white hover:text-primary font-black text-[11px] uppercase tracking-[0.4em] transition-colors">{t.nav.rfqs}</button>
            <button className="text-white hover:text-primary font-black text-[11px] uppercase tracking-[0.4em] transition-colors">{t.nav.suppliers}</button>
            <button className="text-white hover:text-primary font-black text-[11px] uppercase tracking-[0.4em] transition-colors">{t.nav.logistics}</button>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-white hover:text-primary text-[11px] font-black uppercase tracking-widest"
            onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}
          >
            <Globe className="h-5 w-5 mr-2 text-white" />
            <span className="text-white">{language === 'es' ? 'EN' : 'ES'}</span>
          </Button>
          <button className="text-white hover:text-primary font-black text-[12px] uppercase tracking-[0.4em] transition-colors" onClick={onStart}>{t.nav.login}</button>
          <Button className="bg-primary hover:bg-primary/90 text-white font-black rounded-2xl px-12 h-16 shadow-2xl shadow-primary/40 text-sm uppercase tracking-widest" onClick={onStart}>
            <span className="text-white">{t.nav.activate}</span>
          </Button>
        </div>
      </nav>

      <main className="flex-1 container mx-auto px-10 py-20 lg:py-40">
        <div className="max-w-5xl mb-32 space-y-16">
          <Badge variant="outline" className="text-primary border-primary/40 bg-primary/10 px-8 py-3 font-black text-[12px] tracking-[0.6em] uppercase rounded-full shadow-lg">
            {t.hero.badge}
          </Badge>
          <h1 className="text-8xl lg:text-[12rem] font-black tracking-tighter leading-[0.8] uppercase text-white drop-shadow-2xl">
            {t.hero.title1} <br />
            <span className="text-primary">{t.hero.title2}</span>
          </h1>
          <p className="text-4xl text-white max-w-4xl font-black leading-tight">
            {t.hero.desc}
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-12">
          <FeatureCard title={t.features.agent.title} desc={t.features.agent.desc} icon={<FileSearch className="h-10 w-10 text-primary" />} />
          <FeatureCard title={t.features.risk.title} desc={t.features.risk.desc} icon={<ShieldCheck className="h-10 w-10 text-primary" />} />
          <FeatureCard title={t.features.ops.title} desc={t.features.ops.desc} icon={<Zap className="h-10 w-10 text-primary" />} />
        </div>
      </main>

      <footer className="border-t border-white/10 py-32 bg-[#050505]">
        <div className="container mx-auto px-10 flex flex-col md:flex-row justify-between items-center gap-16">
          <div className="flex items-center gap-4 font-black text-3xl text-white">
            <Zap className="h-8 w-8 text-white" />
            <span className="text-white">ARKHA GLOBAL</span>
          </div>
          <p className="text-white text-[11px] font-black uppercase tracking-[0.8em]">
            © 2026 ARKHA GLOBAL. TIJUANA - OTAY MESA - ENSENADA.
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ title, desc, icon }: any) {
  return (
    <div className="group p-16 rounded-[4rem] bg-[#0a0a0a] border border-white/10 hover:border-primary/60 transition-all duration-700 cursor-pointer flex flex-col gap-12 shadow-2xl">
      <div className="p-8 bg-primary/10 w-fit rounded-[2rem] group-hover:bg-primary/25 transition-all group-hover:scale-110 shadow-xl">{icon}</div>
      <div className="space-y-6 text-white">
        <h3 className="text-4xl font-black uppercase tracking-tight group-hover:text-primary transition-colors text-white">{title}</h3>
        <p className="text-xl leading-relaxed font-bold text-white">{desc}</p>
      </div>
    </div>
  );
}
