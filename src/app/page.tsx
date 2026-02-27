'use client';

import { useState, useRef, useEffect } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { initiateAnonymousSignIn, initiateEmailSignIn, initiateEmailSignUp } from '@/firebase/non-blocking-login';
import { signOut } from 'firebase/auth';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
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
  FileText,
  Sun,
  Moon,
  AlertTriangle,
  History,
  ArrowRight,
  ClipboardCheck,
  Search,
  Ship,
  Navigation,
  Anchor,
  Clock,
  Radar,
  Calendar as CalendarIcon,
  Filter,
  Download,
  Award,
  Fingerprint,
  RefreshCcw,
  Palette,
  Settings,
  Pencil,
  LogOut,
  Mail,
  Lock,
  UserPlus,
  LogIn,
  UserCheck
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
import { getLiveCommodityPrices, type CommodityPrice } from '@/ai/flows/market-data-flow';
import { collection, serverTimestamp, query, orderBy, limit, doc } from 'firebase/firestore';
import { addDocumentNonBlocking, updateDocumentNonBlocking, setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useLanguage } from '@/components/language-context';
import { useTheme } from '@/components/theme-context';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from 'date-fns';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type TabType = 'control' | 'agent' | 'risk' | 'border' | 'audit' | 'marketplace' | 'branding';

const brandPresets = [
  { name: 'ARKHA Original', color: '221 83% 53%' }, 
  { name: 'Ternium Industrial', color: '24 95% 53%' }, 
  { name: 'Alcoa Forest', color: '142 71% 45%' }, 
  { name: 'Deep Steel', color: '222 47% 11%' }, 
  { name: 'Royal Logistics', color: '262 83% 58%' }, 
];

const vesselMockData = [
  {
    id: 'v1',
    name: 'ARKHA EXPLORER',
    status: 'EN TRÁNSITO',
    cargo: 'Steel Coils - ASTM A36',
    compliance: 99.4,
    eta: '2h 15m',
    lat: '31.8577° N',
    lng: '116.6341° W',
    speed: '14.2 KN',
    geofence: 'OUTSIDE',
    sync: 'SYNCED',
    provider: 'Ternium Mexico',
    statusVariant: 'primary' as const,
  },
  {
    id: 'v2',
    name: 'MAERSK ENSENADA',
    status: 'DENTRO',
    cargo: 'Industrial Aluminum - 6061',
    compliance: 100,
    eta: '45m',
    lat: '31.8655° N',
    lng: '116.6201° W',
    speed: '8.5 KN',
    geofence: 'INSIDE',
    sync: 'SYNCED',
    provider: 'Alcoa North America',
    statusVariant: 'secondary' as const,
  }
];

export default function ArkhaGlobalApp() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<TabType>('control');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ComplianceOutput | null>(null);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const [livePrices, setLivePrices] = useState<CommodityPrice[]>([]);
  const [isSyncingMarket, setIsSyncingMarket] = useState(false);
  const [lastMarketSync, setLastMarketSync] = useState<Date | null>(null);

  const [orgName, setOrgName] = useState('ARKHA GLOBAL');
  const [primaryColor, setPrimaryColor] = useState('221 83% 53%');
  const [orgLogo, setOrgLogo] = useState('');
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const translate = (path: string) => {
    return path.split('.').reduce((obj, key) => obj?.[key], t) || path;
  };

  const userProfileQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'userProfiles', user.uid);
  }, [firestore, user]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileQuery);

  useEffect(() => {
    if (user && !isProfileLoading && !userProfile && firestore) {
      setDocumentNonBlocking(doc(firestore, 'userProfiles', user.uid), {
        id: user.uid,
        email: user.email || 'anonymous',
        firstName: user.displayName?.split(' ')[0] || 'Operator',
        lastName: user.displayName?.split(' ')[1] || 'Arkha',
        role: 'operator',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }, { merge: true });
    }
  }, [user, userProfile, isProfileLoading, firestore]);

  const initialCommodities = [
    { 
      id: '1', 
      ticker: 'STEEL',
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
      isLive: false,
    },
    { 
      id: '2', 
      ticker: 'OIL',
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
      isLive: false,
    },
    { 
      id: '3', 
      ticker: 'ALUMINUM',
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
      isLive: false,
    },
  ];

  const [commodities, setCommodities] = useState(initialCommodities);

  const auditsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'users', user.uid, 'complianceAudits'),
      orderBy('timestamp', 'desc'),
      limit(10)
    );
  }, [firestore, user]);
  const { data: audits, isLoading: isAuditsLoading } = useCollection(auditsQuery);

  useEffect(() => {
    if (activeTab === 'marketplace') {
      syncMarketData();
    }
  }, [activeTab]);

  useEffect(() => {
    document.documentElement.style.setProperty('--primary', primaryColor);
    document.documentElement.style.setProperty('--sidebar-primary', primaryColor);
    document.documentElement.style.setProperty('--ring', primaryColor);
  }, [primaryColor]);

  const syncMarketData = async () => {
    setIsSyncingMarket(true);
    try {
      const prices = await getLiveCommodityPrices();
      setLivePrices(prices);
      setLastMarketSync(new Date());
      
      const updatedCommodities = commodities.map(c => {
        const liveMatch = prices.find(p => p.id === c.ticker);
        if (liveMatch) {
           return { 
             ...c, 
             price: liveMatch.value, 
             unit: liveMatch.unit,
             isLive: true 
           };
        }
        return c;
      });
      setCommodities(updatedCommodities);
      
      if (prices.length > 0) {
        toast({
          title: language === 'es' ? "Sincronización de Mercado" : "Market Sync",
          description: "Precios globales actualizados vía Alpha Vantage.",
        });
      }
    } catch (error) {
      console.error('Market sync error:', error);
    } finally {
      setIsSyncingMarket(false);
    }
  };

  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isCameraOpen) {
      const getCameraPermission = async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
              facingMode: 'environment',
              width: { ideal: 1280 },
              height: { ideal: 960 }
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
        setIsCameraOpen(false);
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
        expertNotes: '',
        details: result.analysis.discrepancies,
        extractedData: result.extractedData
      });

      toast({
        title: language === 'es' ? "Análisis Completado" : "Analysis Ready",
        description: `Status: ${risk}. Audit logged in real-time.`,
      });
    } catch (error) {
      console.error('Analysis error:', error);
      toast({
        variant: "destructive",
        title: language === 'es' ? "Fallo en Análisis" : "Analysis Failure",
        description: "Error synchronizing intelligence core.",
      });
      setIsAnalyzing(false);
    }
  };

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      setIsCapturing(true);
      const context = canvasRef.current.getContext('2d');
      if (context) {
        const maxWidth = 1024; 
        const maxHeight = 768;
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
        const dataUri = canvasRef.current.toDataURL('image/jpeg', 0.7);
        
        setTimeout(() => {
          setIsCapturing(false);
          processAnalysis([{ dataUri }]);
        }, 300);
      }
    }
  };

  if (isUserLoading) return <div className="flex items-center justify-center min-h-screen bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!user) return <AuthScreen />;

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background text-foreground selection:bg-primary/30 font-headline">
        <ArkhaSidebar activeTab={activeTab} onTabChange={setActiveTab} orgName={orgName} logo={orgLogo} onLogout={() => signOut(auth)} />
        <SidebarInset className="bg-transparent border-none">
          <header className="flex h-14 items-center justify-between px-6 border-b border-border bg-background/80 backdrop-blur-2xl sticky top-0 z-50">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="hover:text-primary transition-colors" />
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="bg-primary/10 border-primary/20 text-primary text-[9px] font-black tracking-widest px-2 py-0.5">ARKHA v2.5</Badge>
                <div className="h-3 w-px bg-border" />
                <span className="text-[9px] font-bold uppercase tracking-widest">{orgName} - {translate('dashboard.nucleus')}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 hover:text-primary"
                onClick={toggleTheme}
              >
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                className="hover:text-primary text-[9px] font-black uppercase tracking-widest h-8"
                onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}
              >
                <Globe className="h-3.5 w-3.5 mr-2" />
                <span>{language === 'es' ? 'EN' : 'ES'}</span>
              </Button>
              <Avatar className="h-8 w-8 border border-border ring-1 ring-primary/20">
                <AvatarImage src={orgLogo || "https://picsum.photos/seed/arkha-admin/200"} />
                <AvatarFallback className="bg-muted text-primary text-[10px] font-black">{orgName.substring(0, 3)}</AvatarFallback>
              </Avatar>
            </div>
          </header>

          <main className="p-6 space-y-6 max-w-[1400px] mx-auto animate-in fade-in duration-700">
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
              <div className="space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-card p-6 rounded-2xl border border-border shadow-xl">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-black tracking-tighter uppercase leading-none">{translate('dashboard.nucleus')} <span className="text-primary">{translate('dashboard.nucleusSpan')}</span></h1>
                    <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">{orgName} - {translate('dashboard.nucleusDesc')}</p>
                  </div>
                  <Button 
                    onClick={() => setActiveTab('agent')}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 font-black px-6 h-10 rounded-lg shadow-lg shadow-primary/20 group transition-all hover:scale-105"
                  >
                    <Zap className="h-3.5 w-3.5 fill-current" />
                    <span className="text-xs">{translate('dashboard.initiate')}</span>
                  </Button>
                </div>

                <div className="grid gap-4 md:grid-cols-4">
                  <StatCard title={translate('dashboard.health')} value="99.8%" icon={ShieldCheck} color="text-emerald-500" badge={translate('stats.stable')} description={translate('stats.corridor')} />
                  <StatCard title={translate('dashboard.active')} value={isAuditsLoading ? "..." : (audits?.length || 0) + 1240} icon={FileSearch} color="text-primary" badge="+12% AVG" description={translate('stats.live')} />
                  <StatCard title={translate('dashboard.mitigation')} value="24/7" icon={Zap} color="text-orange-500" badge={translate('stats.aiEnabled')} description={translate('stats.autonomous')} />
                  <StatCard title={translate('dashboard.manual')} value="85%" icon={Activity} color="text-cyan-500" badge={translate('stats.saved')} description={translate('stats.efficiency')} />
                </div>

                <div className="grid gap-6 md:grid-cols-3">
                  <div className="md:col-span-2 space-y-4">
                    <Card className="bg-card border-border shadow-2xl rounded-2xl overflow-hidden">
                      <CardHeader className="bg-muted/50 border-b border-border py-4">
                        <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em]">{translate('dashboard.recent')}</CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <Table>
                          <TableHeader className="bg-muted/30">
                            <TableRow className="border-border">
                              <TableHead className="text-[8px] font-black uppercase tracking-widest">{translate('dashboard.date')}</TableHead>
                              <TableHead className="text-[8px] font-black uppercase tracking-widest">{translate('dashboard.riskLevel')}</TableHead>
                              <TableHead className="text-[8px] font-black uppercase tracking-widest">ENTITIES</TableHead>
                              <TableHead className="text-right text-[8px] font-black uppercase tracking-widest">STATUS</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {isAuditsLoading ? (
                              <TableRow><TableCell colSpan={4} className="text-center py-8"><Loader2 className="h-4 w-4 animate-spin mx-auto text-primary" /></TableCell></TableRow>
                            ) : audits?.slice(0, 5).map((audit) => (
                              <TableRow key={audit.id} className="border-border hover:bg-muted/30 transition-colors">
                                <TableCell className="text-[9px] font-bold">
                                  {audit.timestamp ? format(audit.timestamp.toDate(), 'HH:mm:ss') : '--'}
                                </TableCell>
                                <TableCell>
                                  <Badge className={cn(
                                    "text-[7px] font-black px-1.5 py-0",
                                    audit.riskStatus === 'LOW' ? "bg-emerald-500" :
                                    audit.riskStatus === 'MEDIUM' ? "bg-orange-500" : "bg-red-500"
                                  )}>
                                    {audit.riskStatus}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-[9px] font-bold uppercase truncate max-w-[120px]">
                                  {audit.extractedData?.entities?.[0]?.name || 'INTERNAL_OPS'}
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex justify-end items-center gap-1.5">
                                    <div className="h-1 w-1 rounded-full bg-emerald-500 animate-pulse" />
                                    <span className="text-[8px] font-black uppercase tracking-tighter">LOGGED</span>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'agent' && (
              <div className="space-y-6">
                {!isAnalyzing && !analysisResult && (
                  <Card className="bg-card border-border shadow-2xl rounded-3xl overflow-hidden min-h-[500px] flex flex-col items-center justify-center text-center p-12 border-dashed relative">
                    <div className="absolute inset-0 radar-grid opacity-10 pointer-events-none" />
                    <div className="space-y-6 relative z-10">
                      <div className="h-24 w-24 rounded-3xl bg-primary/10 border-2 border-primary/20 flex items-center justify-center mx-auto ring-8 ring-primary/5">
                        <Scan className="h-12 w-12 text-primary animate-pulse" />
                      </div>
                      <div className="space-y-2">
                        <h2 className="text-3xl font-black tracking-tighter uppercase">{translate('camera.title')}</h2>
                        <p className="text-muted-foreground text-[11px] font-bold uppercase tracking-widest max-w-sm mx-auto">{translate('camera.desc')}</p>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                        <Button 
                          onClick={() => setIsCameraOpen(true)}
                          className="h-14 px-8 bg-primary hover:bg-primary/90 text-primary-foreground font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-primary/20 gap-3"
                        >
                          <Camera className="h-5 w-5" />
                          {translate('camera.capture')}
                        </Button>
                        <Button 
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                          className="h-14 px-8 border-border hover:bg-muted font-black uppercase tracking-widest rounded-2xl gap-3"
                        >
                          <Upload className="h-5 w-5" />
                          {translate('branding.upload')}
                        </Button>
                      </div>
                    </div>
                  </Card>
                )}

                {isAnalyzing && (
                  <Card className="bg-card border-border shadow-2xl rounded-3xl p-12 flex flex-col items-center justify-center text-center min-h-[500px]">
                    <div className="space-y-8 w-full max-w-md">
                      <div className="relative h-48 w-48 mx-auto">
                        <div className="absolute inset-0 rounded-full border-4 border-primary/10 animate-spin-slow" />
                        <div className="absolute inset-4 rounded-full border-4 border-primary/40 border-t-primary animate-spin" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Zap className="h-12 w-12 text-primary animate-pulse" />
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div className="space-y-1">
                          <h3 className="text-xl font-black uppercase tracking-tight">{translate('dashboard.syncing')}</h3>
                          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">ARKHA CORE v2.5 - AI AGENT ACTIVE</p>
                        </div>
                        <div className="space-y-2">
                          <Progress value={analysisProgress} className="h-2" />
                          <div className="flex justify-between text-[8px] font-black uppercase tracking-widest">
                            <span>{analysisProgress.toFixed(0)}% ANALYZED</span>
                            <span>TIJUANA_CORE_SYNC</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                )}

                {analysisResult && (
                  <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
                    <Card className="bg-card border-border shadow-2xl rounded-3xl overflow-hidden">
                      <CardHeader className="bg-muted/50 border-b border-border py-6 px-8 flex flex-row items-center justify-between">
                        <div className="space-y-1">
                          <CardTitle className="text-xl font-black tracking-tighter uppercase">{translate('results.intelligence')}</CardTitle>
                          <CardDescription className="text-[9px] font-black uppercase tracking-widest">VALIDACIÓN TÉCNICA EXITOSA</CardDescription>
                        </div>
                        <Badge className={cn(
                          "px-4 py-1.5 text-xs font-black rounded-lg",
                          analysisResult.analysis.riskStatus === 'LOW' ? "bg-emerald-500" :
                          analysisResult.analysis.riskStatus === 'MEDIUM' ? "bg-orange-500" : "bg-red-500"
                        )}>
                          {translate('results.risk')}: {analysisResult.analysis.riskStatus}
                        </Badge>
                      </CardHeader>
                      <CardContent className="p-8 space-y-8">
                        <div className="grid gap-6 md:grid-cols-2">
                          <div className="space-y-4">
                            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">{translate('results.entities')}</h4>
                            <div className="space-y-3">
                              {analysisResult.extractedData.entities.map((e, i) => (
                                <div key={i} className="flex items-center gap-4 p-4 rounded-2xl bg-muted/30 border border-border">
                                  <div className="h-10 w-10 rounded-xl bg-background border border-border flex items-center justify-center">
                                    <Building2 className="h-5 w-5 text-muted-foreground" />
                                  </div>
                                  <div>
                                    <p className="text-xs font-black uppercase">{e.name}</p>
                                    <p className="text-[9px] font-bold text-muted-foreground">TAX ID: {e.taxId || 'N/A'}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="space-y-4">
                            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">{translate('results.tracking')}</h4>
                            <div className="space-y-3">
                              {analysisResult.extractedData.commodities.map((c, i) => (
                                <div key={i} className="flex items-center gap-4 p-4 rounded-2xl bg-muted/30 border border-border">
                                  <div className="h-10 w-10 rounded-xl bg-background border border-border flex items-center justify-center">
                                    <Layers className="h-5 w-5 text-muted-foreground" />
                                  </div>
                                  <div className="flex-1">
                                    <p className="text-xs font-black uppercase">{c.description}</p>
                                    <div className="flex items-center justify-between mt-1">
                                      <span className="text-[9px] font-bold text-muted-foreground">{c.quantity} {c.unit}</span>
                                      {c.heatNumber && <Badge variant="outline" className="text-[8px] font-black">HEAT: {c.heatNumber}</Badge>}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="p-6 rounded-2xl bg-primary/5 border border-primary/20 space-y-4">
                          <div className="flex items-center gap-3">
                            <Sparkles className="h-5 w-5 text-primary" />
                            <h4 className="text-[10px] font-black uppercase tracking-[0.2em]">{translate('results.recommendation')}</h4>
                          </div>
                          <p className="text-sm font-bold leading-relaxed">{analysisResult.recommendation}</p>
                        </div>
                      </CardContent>
                      <CardFooter className="bg-muted/30 border-t border-border p-6 flex justify-between">
                        <Button variant="ghost" className="font-black text-[10px] uppercase tracking-widest gap-2" onClick={() => setAnalysisResult(null)}>
                          <RefreshCcw className="h-4 w-4" />
                          NUEVO ANÁLISIS
                        </Button>
                        <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-black text-[10px] uppercase tracking-widest px-8 rounded-xl gap-2 shadow-lg shadow-primary/20">
                          <Download className="h-4 w-4" />
                          {translate('results.downloadCertificate')}
                        </Button>
                      </CardFooter>
                    </Card>

                    <div className="space-y-6">
                      <Card className="bg-card border-border shadow-xl rounded-3xl overflow-hidden">
                        <CardHeader className="py-4 px-6 bg-muted/50 border-b border-border">
                          <CardTitle className="text-[10px] font-black uppercase tracking-widest">{translate('results.discrepancy')}</CardTitle>
                        </CardHeader>
                        <CardContent className="p-6">
                          {analysisResult.analysis.discrepancies.length > 0 ? (
                            <div className="space-y-4">
                              {analysisResult.analysis.discrepancies.map((d, i) => (
                                <Alert key={i} variant={d.severity === 'ERROR' ? 'destructive' : 'default'} className="rounded-2xl border-2">
                                  <AlertTriangle className="h-4 w-4" />
                                  <AlertTitle className="text-[10px] font-black uppercase mb-1">{d.severity}</AlertTitle>
                                  <AlertDescription className="text-xs font-bold">{d.issue}</AlertDescription>
                                </Alert>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-8 space-y-4">
                              <div className="h-12 w-12 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto border border-emerald-500/20">
                                <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                              </div>
                              <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500">{translate('results.zeroDiscrepancies')}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      <Card className="bg-card border-border shadow-xl rounded-3xl overflow-hidden">
                        <CardHeader className="py-4 px-6 bg-muted/50 border-b border-border">
                          <CardTitle className="text-[10px] font-black uppercase tracking-widest">{translate('results.regional')}</CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 space-y-4">
                           <div className="flex items-start gap-4 p-4 rounded-2xl bg-muted/30 border border-border">
                             <Globe className="h-5 w-5 text-primary mt-1" />
                             <div>
                               <p className="text-[10px] font-black uppercase mb-1">CUMPLIMIENTO TIJUANA-OTAY</p>
                               <p className="text-xs font-bold leading-relaxed">{analysisResult.analysis.regionalCompliance}</p>
                             </div>
                           </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                )}

                <Dialog open={isCameraOpen} onOpenChange={setIsCameraOpen}>
                  <DialogContent className="max-w-4xl bg-[#050507] border-border/20 p-0 overflow-hidden rounded-[2.5rem]">
                    <DialogHeader className="p-6 border-b border-border/10 bg-black/40">
                      <DialogTitle className="text-xl font-black uppercase tracking-tighter text-white flex items-center gap-3">
                        <div className="h-8 w-8 rounded-lg bg-primary/20 flex items-center justify-center ring-1 ring-primary/30">
                          <Camera className="h-5 w-5 text-primary" />
                        </div>
                        {translate('camera.title')}
                      </DialogTitle>
                    </DialogHeader>
                    <div className="relative aspect-video bg-black flex items-center justify-center">
                      {!hasCameraPermission && hasCameraPermission !== null && (
                        <div className="text-center p-8 space-y-4">
                          <AlertTriangle className="h-12 w-12 text-destructive mx-auto" />
                          <p className="text-white font-black uppercase text-xs tracking-widest">{translate('camera.access')}</p>
                        </div>
                      )}
                      <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                      <div className="absolute inset-0 pointer-events-none">
                        <div className="absolute inset-[15%] border-2 border-primary/40 rounded-3xl">
                          <div className="absolute top-0 left-0 h-8 w-8 border-t-4 border-l-4 border-primary rounded-tl-xl" />
                          <div className="absolute top-0 right-0 h-8 w-8 border-t-4 border-r-4 border-primary rounded-tr-xl" />
                          <div className="absolute bottom-0 left-0 h-8 w-8 border-b-4 border-l-4 border-primary rounded-bl-xl" />
                          <div className="absolute bottom-0 right-0 h-8 w-8 border-b-4 border-r-4 border-primary rounded-br-xl" />
                          <div className="absolute inset-0 animate-scan-line bg-gradient-to-b from-primary/20 to-transparent h-1 w-full" />
                        </div>
                      </div>
                    </div>
                    <div className="p-8 bg-black/40 backdrop-blur-xl border-t border-border/10 flex justify-between items-center">
                      <Button variant="ghost" onClick={() => setIsCameraOpen(false)} className="text-white hover:text-primary font-black uppercase tracking-widest text-[10px]">
                        {translate('camera.close')}
                      </Button>
                      <Button 
                        onClick={captureImage} 
                        disabled={isCapturing}
                        className="h-14 px-10 bg-primary hover:bg-primary/90 text-primary-foreground font-black uppercase tracking-widest rounded-2xl shadow-2xl shadow-primary/40 gap-3 scale-110 active:scale-95 transition-all"
                      >
                        {isCapturing ? <Loader2 className="h-5 w-5 animate-spin" /> : <Scan className="h-5 w-5" />}
                        {translate('camera.capture')}
                      </Button>
                      <div className="w-24" />
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            )}

            {activeTab === 'border' && (
              <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
                {/* Radar Column */}
                <Card className="bg-card border-border shadow-2xl rounded-3xl overflow-hidden flex flex-col h-[750px] relative">
                  <div className="absolute top-6 left-1/2 -translate-x-1/2 z-10 text-center">
                    <h2 className="text-lg font-black tracking-[0.2em] uppercase text-foreground">{translate('logistics.vesselTracker')}</h2>
                    <Badge className="bg-primary/10 text-primary border-primary/20 text-[8px] font-black animate-pulse mt-1">AIS LIVE</Badge>
                  </div>
                  
                  <CardContent className="p-0 flex-1 relative bg-[#050507]">
                    <div className="absolute inset-0 radar-grid opacity-20 pointer-events-none" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="relative w-96 h-96 rounded-full border border-primary/10 flex items-center justify-center">
                        <div className="absolute w-[85%] h-[85%] rounded-full border border-primary/5" />
                        <div className="absolute w-[60%] h-[60%] rounded-full border border-primary/5" />
                        <div className="absolute w-[35%] h-[35%] rounded-full border border-primary/5" />
                        
                        <div className="z-10 bg-primary/20 p-2.5 rounded-full ring-2 ring-primary/40 animate-pulse">
                          <Anchor className="h-6 w-6 text-primary" />
                        </div>
                        
                        <div className="absolute inset-0 rounded-full animate-radar-sweep border-r-2 border-primary/40 shadow-[4px_0_20px_-4px_rgba(59,130,246,0.6)] origin-center" />

                        {vesselMockData.map((v, i) => (
                          <div 
                            key={v.id} 
                            className="absolute transition-all duration-1000 group cursor-crosshair"
                            style={{ left: v.id === 'v1' ? '28%' : '72%', top: v.id === 'v1' ? '42%' : '68%' }}
                          >
                            <div className="relative">
                              <div className="absolute inset-0 h-4 w-4 bg-primary rounded-full animate-ping-slow" />
                              <div className="h-3 w-3 bg-primary rounded-full shadow-[0_0_10px_rgba(59,130,246,1)]" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="absolute bottom-12 left-1/2 -translate-x-1/2 text-center">
                      <span className="text-[10px] font-black text-primary uppercase tracking-[0.3em]">ENSENADA PORT</span>
                    </div>

                    <div className="absolute bottom-6 left-6 right-6 flex justify-between gap-4">
                      <div className="bg-black/60 backdrop-blur-xl p-4 rounded-2xl border border-border/20 flex-1 text-center">
                        <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest mb-1">LAT / LNG FOCUS</p>
                        <p className="text-xs font-mono text-primary font-bold">31.8577° N / 116.6341° W</p>
                      </div>
                      <div className="bg-black/60 backdrop-blur-xl p-4 rounded-2xl border border-border/20 flex-1 text-center">
                        <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest mb-1">OPERATIONAL RADIUS</p>
                        <p className="text-xs font-mono text-primary font-bold">250 NAUTICAL MILES</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Info Column */}
                <div className="space-y-6">
                  <div className="space-y-4">
                    {vesselMockData.map((v) => (
                      <Card key={v.id} className="bg-card border-border shadow-xl hover:scale-[1.02] transition-all overflow-hidden rounded-2xl">
                        <CardContent className="p-5">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <div className={cn("h-10 w-1 bg-primary rounded-full", v.statusVariant === 'secondary' && "bg-emerald-500")} />
                              <div className="space-y-0.5">
                                <h3 className="text-sm font-black uppercase tracking-tight">{v.name}</h3>
                                <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">CARGO: {v.cargo}</p>
                              </div>
                            </div>
                            <Badge className={cn("text-[9px] font-black uppercase", v.statusVariant === 'secondary' ? "bg-emerald-500" : "bg-primary")}>
                              {v.status}
                            </Badge>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-2">
                              <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">{translate('logistics.complianceHealth')}</p>
                              <div className="flex items-center gap-2">
                                <Progress value={v.compliance} className="h-1.5 flex-1" />
                                <span className="text-[10px] font-black text-emerald-500">{v.compliance}%</span>
                              </div>
                            </div>
                            <div className="space-y-1">
                              <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">{translate('logistics.eta')}</p>
                              <p className="text-xs font-black flex items-center gap-2">
                                <Clock className="h-3.5 w-3.5 text-primary" />
                                {v.eta}
                              </p>
                            </div>
                            <div className="col-span-2">
                              <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest mb-2">{translate('logistics.syncStatus')}</p>
                              <div className="flex items-center gap-2 p-2 rounded-xl bg-muted/50 border border-border">
                                <RefreshCcw className="h-3 w-3 text-emerald-500 animate-spin-slow" />
                                <span className="text-[9px] font-black uppercase tracking-widest text-emerald-500">REAL-TIME SYNCED</span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  <Card className="bg-muted/30 border-border shadow-xl rounded-2xl p-6">
                    <div className="flex items-center gap-4 mb-6">
                      <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
                        <Truck className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h4 className="text-[10px] font-black uppercase tracking-widest">{translate('logistics.borderSync')}</h4>
                        <p className="text-[9px] text-muted-foreground font-bold">OTAY MESA - SMART SCHEDULING</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 rounded-xl bg-card border border-border">
                        <div className="space-y-0.5">
                          <p className="text-[10px] font-black">TRUCK-9921</p>
                          <p className="text-[8px] font-black text-muted-foreground uppercase">14:30 PM</p>
                        </div>
                        <Badge className="bg-emerald-500 text-[8px] font-black">CONFIRMED</Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl bg-card border border-border">
                        <div className="space-y-0.5">
                          <p className="text-[10px] font-black">TRUCK-8840</p>
                          <p className="text-[8px] font-black text-muted-foreground uppercase">16:15 PM</p>
                        </div>
                        <Badge className="bg-orange-500 text-[8px] font-black">DELAY SYNC</Badge>
                      </div>
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === 'marketplace' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-card p-6 rounded-2xl border border-border">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-black tracking-tighter uppercase leading-none">{translate('marketplace.title')}</h1>
                    <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">{translate('marketplace.desc')}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {lastMarketSync && (
                      <span className="text-[8px] font-black text-muted-foreground uppercase">Last Sync: {format(lastMarketSync, 'HH:mm:ss')}</span>
                    )}
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={syncMarketData}
                      disabled={isSyncingMarket}
                      className="border-primary text-primary h-9 font-black text-[9px] tracking-widest"
                    >
                      {isSyncingMarket ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <RefreshCcw className="h-3 w-3 mr-2" />}
                      {isSyncingMarket ? 'SYNCING' : 'REFRESH MARKET'}
                    </Button>
                  </div>
                </div>

                <div className="grid gap-6 md:grid-cols-3">
                  {commodities.map((item) => (
                    <Card key={item.id} className="bg-card border-border shadow-xl rounded-2xl overflow-hidden hover:border-primary/50 transition-all group">
                      <div className="h-40 bg-muted relative overflow-hidden">
                        <img 
                          src={`https://picsum.photos/seed/${item.ticker}/600/300`} 
                          alt={item.ticker}
                          className="w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="p-2 rounded-xl bg-primary/20 backdrop-blur-md border border-primary/30">
                              <item.icon className="h-5 w-5 text-primary" />
                            </div>
                            <span className="text-[10px] font-black text-white uppercase tracking-widest">{translate(item.name)}</span>
                          </div>
                          {item.isLive && (
                            <Badge className="bg-emerald-500 text-[8px] font-black animate-pulse px-3">LIVE MARKET</Badge>
                          )}
                        </div>
                      </div>
                      <CardContent className="p-6 space-y-6">
                        <div className="flex items-end justify-between">
                          <div className="space-y-1">
                            <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">{translate('marketplace.price')}</p>
                            <div className="flex items-center gap-2">
                              <span className="text-2xl font-black tracking-tighter">${item.price}</span>
                              <span className="text-[10px] font-black text-muted-foreground uppercase">{item.unit}</span>
                            </div>
                          </div>
                          <Badge variant="outline" className={cn(
                            "text-[9px] font-black px-3 py-1",
                            item.trend === 'up' ? "text-emerald-500 border-emerald-500/20 bg-emerald-500/5" : "text-red-500 border-red-500/20 bg-red-500/5"
                          )}>
                            {item.trend === 'up' ? <TrendingUp className="h-3 w-3 mr-1.5" /> : <TrendingDown className="h-3 w-3 mr-1.5" />}
                            {item.change}
                          </Badge>
                        </div>

                        <div className="space-y-3 py-4 border-y border-border/50">
                          <div className="flex items-center justify-between text-[10px] font-bold">
                            <span className="text-muted-foreground uppercase tracking-widest">{translate('marketplace.provider')}:</span>
                            <span className="uppercase font-black">{item.provider}</span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] font-bold">
                            <span className="text-muted-foreground uppercase tracking-widest">{translate('marketplace.grade')}:</span>
                            <span className="font-black">{item.grade}</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <Button variant="outline" className="text-[9px] font-black h-11 rounded-xl uppercase tracking-widest hover:bg-primary/5">{translate('marketplace.requestQuote')}</Button>
                          <Button className="text-[9px] font-black h-11 rounded-xl uppercase tracking-widest bg-primary shadow-lg shadow-primary/20">{translate('marketplace.buyNow')}</Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'branding' && (
              <div className="space-y-6">
                <Card className="bg-card border-border shadow-xl rounded-2xl p-8">
                  <h1 className="text-3xl font-black tracking-tighter uppercase leading-none">{translate('branding.title')}</h1>
                  <p className="text-muted-foreground text-[11px] font-bold uppercase tracking-widest mt-2 max-w-2xl">{translate('branding.desc')}</p>
                </Card>

                <div className="grid gap-6 md:grid-cols-2">
                  <Card className="bg-card border-border shadow-xl rounded-2xl p-8 space-y-8">
                    <div className="space-y-6">
                      <div className="space-y-3">
                        <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{translate('branding.orgName')}</Label>
                        <Input 
                          value={orgName} 
                          onChange={(e) => setOrgName(e.target.value)}
                          className="font-black h-12 text-lg focus:ring-primary/20 bg-muted/30"
                        />
                      </div>

                      <div className="space-y-3">
                        <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{translate('branding.brandColor')}</Label>
                        <div className="grid grid-cols-5 gap-3">
                          {brandPresets.map((preset) => (
                            <button
                              key={preset.name}
                              onClick={() => setPrimaryColor(preset.color)}
                              className={cn(
                                "aspect-square rounded-2xl border-4 transition-all hover:scale-105 active:scale-95",
                                primaryColor === preset.color ? "border-foreground scale-110 shadow-xl" : "border-transparent"
                              )}
                              style={{ backgroundColor: `hsl(${preset.color})` }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                    <Button className="w-full h-12 bg-primary font-black uppercase tracking-widest text-xs rounded-xl shadow-lg shadow-primary/20">{translate('branding.save')}</Button>
                  </Card>

                  <Card className="bg-card border-border shadow-xl rounded-2xl p-8 flex flex-col items-center justify-center text-center space-y-6 border-dashed">
                    <div className="h-24 w-24 rounded-3xl bg-muted/50 border-2 border-dashed border-border flex items-center justify-center group hover:border-primary/50 transition-colors cursor-pointer">
                      <Upload className="h-8 w-8 text-muted-foreground group-hover:text-primary" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-black uppercase">{translate('branding.logo')}</h4>
                      <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">SVG, PNG (Max 5MB)</p>
                    </div>
                    <Button variant="outline" className="h-10 px-8 font-black text-[10px] tracking-widest rounded-xl">{translate('branding.upload')}</Button>
                  </Card>
                </div>
              </div>
            )}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

function AuthScreen() {
  const { auth } = useFirebase();
  const { language, t } = useLanguage();
  const { toast } = useToast();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    const onError = (err: any) => {
      setIsLoading(false);
      console.error(err);
      toast({
        variant: "destructive",
        title: t.auth.error,
        description: err.message || "Invalid credentials provided.",
      });
    };

    if (isLogin) {
      initiateEmailSignIn(auth, email, password, onError);
    } else {
      initiateEmailSignUp(auth, email, password, onError);
    }
  };

  const handleGuestAccess = () => {
    setIsLoading(true);
    initiateAnonymousSignIn(auth, (err) => {
      setIsLoading(false);
      console.error(err);
      toast({
        variant: "destructive",
        title: "Guest Access Failed",
        description: err.message,
      });
    });
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#050507] relative overflow-hidden font-headline">
      <div className="absolute inset-0 radar-grid opacity-20 pointer-events-none" />
      <div className="absolute top-0 left-0 w-full h-1 bg-primary/30 animate-scan-line" />
      
      <div className="relative z-10 w-full max-w-md p-6 animate-in fade-in zoom-in duration-700">
        <Card className="bg-black/90 border-border/20 shadow-[0_0_50px_rgba(0,0,0,0.5)] backdrop-blur-2xl rounded-[2.5rem] overflow-hidden">
          <CardHeader className="space-y-6 pb-10 border-b border-border/10 pt-10">
            <div className="flex justify-center">
              <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center ring-1 ring-primary/30 border border-primary/20">
                <Zap className="h-8 w-8 text-primary fill-current animate-pulse" />
              </div>
            </div>
            <div className="text-center space-y-2">
              <Badge variant="outline" className="text-primary border-primary/30 text-[9px] font-black tracking-[0.3em] mb-2 uppercase px-3 py-1">
                {t.auth.access}
              </Badge>
              <CardTitle className="text-3xl font-black tracking-tighter uppercase text-white">
                {isLogin ? t.auth.login : t.auth.signup}
              </CardTitle>
              <CardDescription className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground/40">
                {t.auth.desc}
              </CardDescription>
            </div>
          </CardHeader>

          <form onSubmit={handleAuth}>
            <CardContent className="space-y-6 pt-10 px-10">
              <div className="space-y-2.5">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">{t.auth.email}</Label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-muted-foreground/30" />
                  <Input 
                    type="email" 
                    placeholder="operator@arkha.ai" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="bg-muted/10 border-border/20 pl-12 h-13 font-black text-sm placeholder:text-muted-foreground/20 focus:ring-primary/40 rounded-xl"
                  />
                </div>
              </div>
              <div className="space-y-2.5">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">{t.auth.password}</Label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-muted-foreground/30" />
                  <Input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="bg-muted/10 border-border/20 pl-12 h-13 font-black text-sm focus:ring-primary/40 rounded-xl"
                  />
                </div>
              </div>
            </CardContent>
            
            <CardFooter className="flex flex-col gap-4 px-10 pb-12 pt-6">
              <Button 
                type="submit" 
                disabled={isLoading}
                className="w-full h-13 bg-primary hover:bg-primary/90 text-primary-foreground font-black uppercase tracking-[0.2em] text-xs rounded-2xl shadow-xl shadow-primary/20 transition-all active:scale-95"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin mr-3" />
                ) : isLogin ? (
                  <LogIn className="h-5 w-5 mr-3" />
                ) : (
                  <UserPlus className="h-5 w-5 mr-3" />
                )}
                {isLoading ? t.auth.processing : isLogin ? t.auth.login : t.auth.signup}
              </Button>

              <div className="flex items-center gap-4 w-full py-2">
                <div className="h-px bg-border/10 flex-1" />
                <span className="text-[9px] font-black text-muted-foreground/30 uppercase tracking-widest">OR</span>
                <div className="h-px bg-border/10 flex-1" />
              </div>

              <Button 
                type="button" 
                variant="outline"
                onClick={handleGuestAccess}
                disabled={isLoading}
                className="w-full h-13 border-primary/20 text-primary hover:bg-primary/5 font-black uppercase tracking-[0.2em] text-xs rounded-2xl transition-all active:scale-95"
              >
                <UserCheck className="h-5 w-5 mr-3" />
                Acceso Rápido (Modo Demo)
              </Button>
              
              <button 
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground hover:text-primary transition-colors mt-4"
              >
                {isLogin ? t.auth.noAccount : t.auth.hasAccount}
              </button>
            </CardFooter>
          </form>
        </Card>

        <div className="mt-10 text-center flex items-center justify-center gap-6 text-muted-foreground/20">
          <div className="h-px w-10 bg-muted-foreground/10" />
          <span className="text-[9px] font-black tracking-[0.4em] uppercase">ARKHA CORE v2.5</span>
          <div className="h-px w-10 bg-muted-foreground/10" />
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, badge, description }: any) {
  return (
    <Card className="bg-card border-border shadow-xl overflow-hidden group hover:border-primary/40 transition-all rounded-2xl">
      <CardHeader className="flex flex-row items-center justify-between pb-2 px-5 pt-5">
        <CardTitle className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">{title}</CardTitle>
        <div className={`p-2 rounded-xl bg-muted ${color} group-hover:scale-110 transition-transform border border-border/50`}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="px-5 pb-5">
        <div className="text-3xl font-black tracking-tighter mb-2">{value}</div>
        <div className="flex flex-col gap-1.5">
          <Badge variant="outline" className={`text-[9px] font-black px-3 py-1 rounded-full border-border bg-muted ${color} uppercase tracking-widest`}>
            {badge}
          </Badge>
          <p className="text-[9px] text-muted-foreground font-black uppercase tracking-widest">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function ArkhaSidebar({ activeTab, onTabChange, orgName, logo, onLogout }: { activeTab: any, onTabChange: (tab: any) => void, orgName: string, logo: string, onLogout: () => void }) {
  const { t } = useLanguage();
  const menuItems: { icon: any, label: string, tab: TabType }[] = [
    { icon: LayoutDashboard, label: t.sidebar.control, tab: 'control' },
    { icon: ShoppingBag, label: t.sidebar.marketplace, tab: 'marketplace' },
    { icon: FileSearch, label: t.sidebar.agent, tab: 'agent' },
    { icon: Radar, label: t.sidebar.border, tab: 'border' },
    { icon: Activity, label: t.sidebar.audit, tab: 'audit' },
    { icon: Palette, label: t.sidebar.branding, tab: 'branding' },
  ];

  return (
    <Sidebar className="bg-background border-r border-border" style={{ "--sidebar-width": "16rem" } as any}>
      <SidebarHeader className="h-14 flex items-center px-6 border-b border-border">
        <div className="flex items-center gap-3 font-black text-xl tracking-tighter overflow-hidden">
          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20">
            <Zap className="h-5 w-5 text-primary fill-current" />
          </div>
          <span className="uppercase tracking-tighter truncate">{orgName}</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-4 py-8 space-y-1.5">
        <SidebarMenu>
          {menuItems.map((item, idx) => (
            <SidebarMenuItem key={idx}>
              <SidebarMenuButton 
                isActive={activeTab === item.tab}
                onClick={() => onTabChange(item.tab)}
                className={cn(
                  "w-full flex items-center gap-4 px-4 h-12 rounded-xl transition-all duration-300 group",
                  activeTab === item.tab 
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" 
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                <item.icon className={cn(
                  "h-5 w-5 shrink-0 transition-colors",
                  activeTab === item.tab ? "text-primary-foreground" : "text-muted-foreground"
                )} />
                <span className={cn(
                  "text-[10px] font-black uppercase tracking-[0.2em]",
                  activeTab === item.tab ? "text-primary-foreground" : "text-muted-foreground"
                )}>
                  {item.label}
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-6 border-t border-border">
        <Button 
          variant="ghost" 
          onClick={onLogout}
          className="w-full justify-start text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground hover:text-destructive hover:bg-destructive/5 gap-4 h-12 rounded-xl"
        >
          <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
            <LogOut className="h-4 w-4" />
          </div>
          {t.sidebar.logout}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
