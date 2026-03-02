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
  UserCheck,
  Info,
  Beaker,
  User,
  Wallet,
  Coins,
  Link as LinkIcon,
  ExternalLink,
  CreditCard,
  Banknote,
  ShieldEllipsis,
  ShieldAlert,
  Calendar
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from 'date-fns';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type TabType = 'control' | 'agent' | 'risk' | 'border' | 'audit' | 'marketplace' | 'branding' | 'payments';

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

  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentStep, setPaymentStep] = useState(0);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [walletBalance, setWalletBalance] = useState(42895.50);

  const [isRfqOpen, setIsRfqOpen] = useState(false);
  const [selectedCommodity, setSelectedCommodity] = useState<any>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const [commodities, setCommodities] = useState([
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
      location: 'Monterrey, MX', 
      provider: 'Ternium Mexico', 
      verified: true, 
      isLive: true,
      moq: '25 MT',
      incoterm: 'FOB',
      leadTime: '12-18 days',
      trustScore: 92,
      source: 'LME',
      docs: ['MTC', 'COA', 'CO']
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
      provider: 'Dragon Heavy Industries', 
      verified: true, 
      isLive: true,
      moq: '1,000 BBL',
      incoterm: 'CIF',
      leadTime: '30 days',
      trustScore: 98,
      source: 'CME',
      docs: ['COA', 'SGS']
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
      grade: 'Purity 99.7%', 
      location: 'Otay Warehouse', 
      provider: 'Alcoa North America', 
      verified: true, 
      isLive: true,
      moq: '10 MT',
      incoterm: 'DDP',
      leadTime: '7-14 days',
      trustScore: 95,
      source: 'Platts',
      docs: ['MTC', 'CO']
    },
  ]);

  const auditsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'users', user.uid, 'complianceAudits'), orderBy('timestamp', 'desc'), limit(10));
  }, [firestore, user]);
  const { data: audits, isLoading: isAuditsLoading } = useCollection(auditsQuery);

  useEffect(() => { if (activeTab === 'marketplace') syncMarketData(); }, [activeTab]);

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
      const updated = commodities.map(c => {
        const liveMatch = prices.find(p => p.id === c.ticker);
        return liveMatch ? { ...c, price: liveMatch.value, unit: liveMatch.unit, isLive: true } : c;
      });
      setCommodities(updated);
    } catch (error) { console.error(error); } finally { setIsSyncingMarket(false); }
  };

  const handlePurchase = (item: any) => {
    setIsProcessingPayment(true);
    setPaymentStep(0);
    setPaymentSuccess(false);

    const steps = [
      "VALIDANDO CONTRATO DIGITAL...",
      "CALCULANDO COMISIÓN DE RED...",
      "PREPARANDO TRANSFERENCIA SEGURA...",
      "REGISTRANDO OPERACIÓN EN RED...",
      "FINALIZANDO LIQUIDACIÓN..."
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      setPaymentStep(currentStep);
      currentStep++;
      if (currentStep >= steps.length) {
        clearInterval(interval);
        setTimeout(() => {
          setPaymentSuccess(true);
          const priceNum = parseFloat(item.price.replace(',', ''));
          setWalletBalance(prev => prev - priceNum); 
          toast({
            title: "LIQUIDACIÓN COMPLETADA",
            description: `Transacción finalizada con éxito para ${item.ticker}.`,
          });
        }, 800);
      }
    }, 1200);
  };

  const processAnalysis = async (docs: { dataUri: string }[]) => {
    if (!user || !firestore) return;
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setAnalysisProgress(0);
    
    const progressInterval = setInterval(() => {
      setAnalysisProgress(prev => {
        if (prev >= 95) {
          clearInterval(progressInterval);
          return 95;
        }
        return prev + 5;
      });
    }, 200);

    try {
      const result = await runComplianceAnalysis({ documents: docs, language: language });
      clearInterval(progressInterval);
      setAnalysisProgress(100);
      
      setTimeout(() => {
        setAnalysisResult(result);
        setIsAnalyzing(false);
        setIsCameraOpen(false);
      }, 800);

      addDocumentNonBlocking(collection(firestore, 'users', user.uid, 'complianceAudits'), {
        timestamp: serverTimestamp(),
        riskStatus: result.analysis.riskStatus,
        discrepanciesCount: result.analysis.discrepancies.length,
        processedBy: 'ARKHA_CORE_AGENT',
        recommendation: result.recommendation,
        extractedData: result.extractedData
      });
    } catch (error) { 
      clearInterval(progressInterval);
      console.error(error); 
      setIsAnalyzing(false); 
      toast({
        variant: "destructive",
        title: "Error de Análisis",
        description: "No se pudo procesar el documento. Intenta con una imagen más clara."
      });
    }
  };

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      setIsCapturing(true);
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const dataUri = canvasRef.current.toDataURL('image/jpeg', 0.7);
        setTimeout(() => { setIsCapturing(false); processAnalysis([{ dataUri }]); }, 300);
      }
    }
  };

  const handleOpenRfq = (item: any) => {
    setSelectedCommodity(item);
    setIsRfqOpen(true);
  };

  if (isUserLoading) return <div className="flex items-center justify-center min-h-screen bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!user) return <AuthScreen />;

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background text-foreground font-headline">
        <ArkhaSidebar activeTab={activeTab} onTabChange={setActiveTab} orgName={orgName} onLogout={() => signOut(auth)} />
        <SidebarInset className="bg-transparent border-none">
          <header className="flex h-14 items-center justify-between px-6 border-b border-border bg-background/80 backdrop-blur-2xl sticky top-0 z-50">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="hover:text-primary transition-colors" />
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="bg-primary/10 border-primary/20 text-primary text-[9px] font-black tracking-widest px-2 py-0.5">ARKHA v2.5</Badge>
                <div className="h-3 w-px bg-border" />
                <span className="text-[9px] font-bold uppercase tracking-widest">{orgName} - {t.dashboard.nucleus}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-primary" onClick={toggleTheme}>
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </Button>
              <Button variant="ghost" size="sm" className="hover:text-primary text-[9px] font-black uppercase tracking-widest h-8" onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}>
                <Globe className="h-3.5 w-3.5 mr-2" />
                <span>{language === 'es' ? 'EN' : 'ES'}</span>
              </Button>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full p-0 border border-border ring-1 ring-primary/20 hover:ring-primary/40 transition-all">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-muted text-primary text-[10px] font-black uppercase">{orgName.substring(0, 3)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 mt-2" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-primary">OPERADOR ACTIVO</p>
                      <p className="text-xs font-bold truncate">{user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setActiveTab('branding')} className="cursor-pointer text-[10px] font-black uppercase tracking-widest gap-2">
                    <Settings className="h-3.5 w-3.5" />
                    {t.sidebar.branding}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setActiveTab('payments')} className="cursor-pointer text-[10px] font-black uppercase tracking-widest gap-2">
                    <CreditCard className="h-3.5 w-3.5" />
                    CUENTA ARKHA
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => signOut(auth)} className="cursor-pointer text-[10px] font-black uppercase tracking-widest gap-2 text-destructive focus:text-destructive">
                    <LogOut className="h-3.5 w-3.5" />
                    {t.sidebar.logout}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="p-6 space-y-6 max-w-[1400px] mx-auto animate-in fade-in duration-700">
            <input type="file" ref={fileInputRef} className="hidden" multiple onChange={(e) => {
              const files = e.target.files;
              if (files) {
                 const documentPromises = Array.from(files).map(file => new Promise<{dataUri: string}>((resolve) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve({ dataUri: reader.result as string });
                    reader.readAsDataURL(file);
                 }));
                 Promise.all(documentPromises).then(processAnalysis);
              }
            }} />
            <canvas ref={canvasRef} className="hidden" />

            {activeTab === 'control' && (
              <div className="space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-card p-6 rounded-2xl border border-border shadow-xl">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-black tracking-tighter uppercase leading-none">{t.dashboard.nucleus} <span className="text-primary">{t.dashboard.nucleusSpan}</span></h1>
                    <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">{orgName} - {t.dashboard.nucleusDesc}</p>
                  </div>
                  <div className="flex gap-3">
                    <Button variant="outline" onClick={() => setActiveTab('payments')} className="border-primary/20 hover:bg-primary/5 text-primary gap-2 font-black px-6 h-10 rounded-lg transition-all">
                      <Wallet className="h-3.5 w-3.5" />
                      <span className="text-xs uppercase">CUENTA ARKHA</span>
                    </Button>
                    <Button onClick={() => setActiveTab('agent')} className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 font-black px-6 h-10 rounded-lg shadow-lg shadow-primary/20 group transition-all hover:scale-105">
                      <Zap className="h-3.5 w-3.5 fill-current" />
                      <span className="text-xs">{t.dashboard.initiate}</span>
                    </Button>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-4">
                  <StatCard title={t.dashboard.health} value="99.8%" icon={ShieldCheck} color="text-emerald-500" badge={t.stats.stable} description={t.stats.corridor} />
                  <StatCard title={t.dashboard.active} value={isAuditsLoading ? "..." : (audits?.length || 0) + 1240} icon={FileSearch} color="text-primary" badge="+12% AVG" description={t.stats.live} />
                  <StatCard title="LIQUIDACIÓN DIGITAL" value="0.002s" icon={RefreshCcw} color="text-primary" badge="VERIFICADO" description="Latencia promedio" />
                  <StatCard title={t.dashboard.manual} value="85%" icon={Activity} color="text-cyan-500" badge={t.stats.saved} description={t.stats.efficiency} />
                </div>
              </div>
            )}

            {activeTab === 'border' && (
              <div className="space-y-6">
                <Card className="bg-card border-border shadow-2xl rounded-3xl p-8 border-none bg-white">
                  <div className="space-y-2">
                    <h1 className="text-3xl font-black tracking-tighter uppercase leading-none text-slate-800">{t.logistics.title}</h1>
                    <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest max-w-2xl">{t.logistics.desc}</p>
                  </div>
                </Card>

                <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
                  <div className="space-y-6">
                    <Card className="bg-white border-border shadow-lg rounded-2xl overflow-hidden border-none">
                      <CardHeader className="py-4 px-6 border-b border-border/50 flex flex-row items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-1.5 rounded-lg bg-primary/10 border border-primary/20">
                            <Radar className="h-4 w-4 text-primary" />
                          </div>
                          <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-700">{t.logistics.vesselTracker}</CardTitle>
                        </div>
                        <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-[8px] font-black uppercase px-3 py-1">MONITOR SATELITAL LIVE</Badge>
                      </CardHeader>
                      <CardContent className="p-6 space-y-4">
                        {vesselMockData.map((v) => (
                          <div key={v.id} className="p-6 rounded-3xl border border-border/60 bg-slate-50/30 hover:shadow-md transition-all group">
                            <div className="flex items-start justify-between mb-8">
                              <div className="flex gap-4">
                                <div className="h-14 w-14 rounded-2xl bg-primary/5 flex items-center justify-center border border-primary/10">
                                  <Ship className="h-8 w-8 text-slate-700" />
                                </div>
                                <div className="space-y-1">
                                  <div className="flex items-center gap-3">
                                    <h3 className="text-xl font-black uppercase tracking-tighter text-slate-800">{v.name}</h3>
                                    <Badge className={cn("text-[8px] font-black uppercase px-2 py-0.5", v.status === 'DENTRO' ? "bg-emerald-500" : "bg-orange-500")}>
                                      {v.status}
                                    </Badge>
                                  </div>
                                  <div className="flex items-center gap-4 text-[9px] font-bold text-muted-foreground uppercase tracking-widest">
                                    <span className="flex items-center gap-1.5"><Navigation className="h-3 w-3" /> {v.lat}, {v.lng}</span>
                                    <span className="flex items-center gap-1.5"><Activity className="h-3 w-3 text-primary" /> {v.speed}</span>
                                    <span className="flex items-center gap-1.5 text-emerald-500"><CheckCircle2 className="h-3 w-3" /> {v.compliance}% COMPLIANCE</span>
                                  </div>
                                </div>
                              </div>
                              <div className="text-right space-y-1">
                                <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">ETA ENSENADA</p>
                                <p className="text-xl font-black text-primary">{v.eta}</p>
                                <Button variant="ghost" size="sm" className="h-7 text-[8px] font-black uppercase tracking-widest gap-2 bg-muted/50 hover:bg-muted mt-2 rounded-lg">
                                  <Eye className="h-3 w-3" /> DETAILS
                                </Button>
                              </div>
                            </div>

                            <div className="grid grid-cols-4 gap-4">
                              <div className="bg-white p-4 rounded-xl border border-border/40 space-y-1.5">
                                <p className="text-[7px] font-black text-muted-foreground uppercase tracking-widest">NOMBRE DEL BUQUE</p>
                                <p className="text-[10px] font-black uppercase truncate">{v.name}</p>
                              </div>
                              <div className="bg-white p-4 rounded-xl border border-border/40 space-y-1.5">
                                <p className="text-[7px] font-black text-muted-foreground uppercase tracking-widest">CARGO</p>
                                <p className="text-[10px] font-black uppercase truncate">{v.cargo}</p>
                              </div>
                              <div className="bg-white p-4 rounded-xl border border-border/40 space-y-2">
                                <p className="text-[7px] font-black text-muted-foreground uppercase tracking-widest">SALUD DE CARGA</p>
                                <Progress value={v.compliance} className="h-1 bg-primary/10" />
                              </div>
                              <div className="bg-white p-4 rounded-xl border border-border/40 space-y-1.5">
                                <p className="text-[7px] font-black text-muted-foreground uppercase tracking-widest">SINCRONIZACIÓN ADUANA</p>
                                <div className="flex items-center gap-1.5 text-emerald-500">
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span className="text-[9px] font-black uppercase tracking-widest">SYNCED</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>

                    <Card className="bg-white border-border shadow-lg rounded-2xl overflow-hidden border-none p-6">
                      <div className="flex items-center gap-3 mb-6">
                         <div className="p-1.5 rounded-lg bg-primary/10 border border-primary/20">
                            <Truck className="h-4 w-4 text-primary" />
                         </div>
                         <h3 className="text-xs font-black uppercase tracking-widest text-slate-700">{t.logistics.borderSync}</h3>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50/50 border border-border/50">
                          <div className="space-y-0.5">
                            <p className="text-[10px] font-black text-slate-800">UNIDAD-TRUCK-9921</p>
                            <p className="text-[8px] font-black text-muted-foreground uppercase">OTAY MESA - 14:30 PM</p>
                          </div>
                          <Badge className="bg-emerald-500 text-[8px] font-black uppercase px-3">CONFIRMED</Badge>
                        </div>
                        <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50/50 border border-border/50">
                          <div className="space-y-0.5">
                            <p className="text-[10px] font-black text-slate-800">UNIDAD-TRUCK-8840</p>
                            <p className="text-[8px] font-black text-muted-foreground uppercase">OTAY MESA - 16:15 PM</p>
                          </div>
                          <Badge className="bg-orange-500 text-[8px] font-black uppercase px-3">DELAY SYNC</Badge>
                        </div>
                      </div>
                    </Card>
                  </div>

                  <div className="space-y-6">
                    <Card className="bg-white border-border shadow-lg rounded-2xl overflow-hidden border-none h-[720px] flex flex-col">
                      <CardHeader className="py-4 px-6 border-b border-border/50">
                        <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-700">MAPA OPERATIVO</CardTitle>
                      </CardHeader>
                      <CardContent className="p-6 flex-1 flex flex-col">
                        <div className="flex-1 bg-slate-100/50 rounded-[2rem] border border-border/40 relative overflow-hidden flex flex-col items-center justify-center group">
                          <div className="absolute inset-0 radar-grid opacity-10 pointer-events-none" />
                          <div className="relative z-10 flex flex-col items-center gap-6">
                            <div className="h-20 w-20 rounded-full bg-primary/20 flex items-center justify-center ring-2 ring-primary/40 group-hover:scale-110 transition-transform duration-700">
                              <Anchor className="h-10 w-10 text-primary" />
                            </div>
                            <div className="space-y-1 text-center">
                              <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">MODO RADAR ACTIVO</p>
                              <div className="flex items-center justify-center gap-1">
                                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="text-[8px] font-black text-emerald-500 uppercase">TRACKING STABLE</span>
                              </div>
                            </div>
                          </div>
                          <div className="absolute top-1/4 left-1/3 h-4 w-4 rounded-full bg-primary/30 animate-pulse" />
                          <div className="absolute top-1/2 right-1/4 h-3 w-3 rounded-full bg-emerald-500/40" />
                        </div>
                        <div className="mt-6 space-y-4 pt-4 border-t border-border/40">
                          <div className="flex justify-between items-center">
                            <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">GEOCERCA ACTIVA</span>
                            <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">CORREDOR OTAY</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">LATENCIA OPERATIVA</span>
                            <span className="text-[9px] font-black text-primary uppercase tracking-widest">&lt; 2S</span>
                          </div>
                        </div>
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
                        <h2 className="text-3xl font-black tracking-tighter uppercase">{t.camera.title}</h2>
                        <p className="text-muted-foreground text-[11px] font-bold uppercase tracking-widest max-w-sm mx-auto">{t.camera.desc}</p>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                        <Button onClick={() => setIsCameraOpen(true)} className="h-14 px-8 bg-primary hover:bg-primary/90 text-primary-foreground font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-primary/20 gap-3">
                          <Camera className="h-5 w-5" /> {t.camera.capture}
                        </Button>
                        <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="h-14 px-8 border-border hover:bg-muted font-black uppercase tracking-widest rounded-2xl gap-3">
                          <Upload className="h-5 w-5" /> {t.branding.upload}
                        </Button>
                      </div>
                    </div>
                  </Card>
                )}
                {isAnalyzing && (
                  <Card className="bg-card border-border shadow-2xl rounded-[2.5rem] p-16 flex flex-col items-center justify-center text-center min-h-[550px] animate-in fade-in zoom-in duration-500">
                    <div className="space-y-12 w-full max-w-lg">
                      <div className="relative h-56 w-56 mx-auto">
                        <div className="absolute inset-0 rounded-full border-[12px] border-primary/5" />
                        <svg className="absolute inset-0 h-full w-full -rotate-90 transform" viewBox="0 0 100 100">
                          <circle
                            className="text-primary transition-all duration-300 ease-out"
                            strokeWidth="4"
                            strokeDasharray="283"
                            strokeDashoffset={283 - (283 * analysisProgress) / 100}
                            strokeLinecap="round"
                            stroke="currentColor"
                            fill="transparent"
                            r="45"
                            cx="50"
                            cy="50"
                          />
                        </svg>
                        <div className="absolute inset-6 rounded-full bg-primary/10 animate-ping-slow" />
                        <div className="absolute inset-8 rounded-full bg-white shadow-xl flex items-center justify-center border-2 border-primary/20">
                          <Zap className="h-16 w-16 text-primary animate-pulse" />
                        </div>
                      </div>
                      <div className="space-y-6">
                        <h3 className="text-xl font-black uppercase tracking-[0.15em] leading-tight text-slate-800">
                          {t.dashboard.syncing}
                        </h3>
                        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200 shadow-inner">
                           <div 
                             className="h-full bg-primary transition-all duration-300 ease-out rounded-full shadow-[0_0_15px_rgba(var(--primary),0.5)]" 
                             style={{ width: `${analysisProgress}%` }} 
                           />
                        </div>
                      </div>
                    </div>
                  </Card>
                )}
                {analysisResult && (
                  <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
                    <div className="space-y-6">
                      <Card className="bg-white border-border shadow-2xl rounded-3xl overflow-hidden border-none">
                        <CardHeader className="bg-slate-50 border-b border-border/50 py-6 px-8 flex flex-row items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-primary/10">
                              <Sparkles className="h-5 w-5 text-primary" />
                            </div>
                            <CardTitle className="text-xl font-black tracking-tighter uppercase text-slate-800">{t.results.intelligence}</CardTitle>
                          </div>
                          <Badge className={cn(
                            "px-4 py-1.5 text-[10px] font-black rounded-lg uppercase tracking-widest",
                            analysisResult.analysis.riskStatus === 'LOW' ? "bg-emerald-500" : 
                            analysisResult.analysis.riskStatus === 'CRITICAL' ? "bg-red-600 animate-pulse" : "bg-orange-500"
                          )}>
                            {t.results.risk}: {analysisResult.analysis.riskStatus}
                          </Badge>
                        </CardHeader>
                        <CardContent className="p-8 space-y-8">
                          <div className="space-y-4">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                              <Building2 className="h-3 w-3" /> {t.results.entities}
                            </h4>
                            <div className="grid gap-4 md:grid-cols-2">
                               {analysisResult.extractedData.entities.map((e, i) => (
                                 <div key={i} className="p-4 rounded-2xl bg-slate-50 border border-border/50 flex items-center gap-4 hover:shadow-md transition-all">
                                   <div className="h-10 w-10 rounded-xl bg-white border border-border/40 flex items-center justify-center text-primary font-black">
                                     {e.name.charAt(0)}
                                   </div>
                                   <div>
                                     <p className="text-[11px] font-black uppercase text-slate-800">{e.name}</p>
                                     <p className="text-[9px] font-bold text-muted-foreground uppercase">TAX ID: {e.taxId || 'NOT_DETECTED'}</p>
                                   </div>
                                 </div>
                               ))}
                            </div>
                          </div>
                          <div className="space-y-4">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                              <Verified className="h-3 w-3" /> {t.marketplace.inventory}
                            </h4>
                            <div className="rounded-2xl border border-border/50 overflow-hidden">
                              <Table>
                                <TableHeader className="bg-slate-50">
                                  <TableRow>
                                    <TableHead className="text-[9px] font-black uppercase tracking-widest">DESCRIPTION</TableHead>
                                    <TableHead className="text-[9px] font-black uppercase tracking-widest">HEAT NUMBER</TableHead>
                                    <TableHead className="text-[9px] font-black uppercase tracking-widest">QTY/UNIT</TableHead>
                                    <TableHead className="text-[9px] font-black uppercase tracking-widest text-right">STATUS</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {analysisResult.extractedData.commodities.map((item, idx) => (
                                    <TableRow key={idx} className="hover:bg-slate-50/50">
                                      <TableCell className="text-[10px] font-bold text-slate-700 uppercase">{item.description}</TableCell>
                                      <TableCell className="font-mono text-[10px] font-black text-primary">{item.heatNumber || 'N/A'}</TableCell>
                                      <TableCell className="text-[10px] font-bold text-slate-600">{item.quantity} {item.unit}</TableCell>
                                      <TableCell className="text-right">
                                        <Badge variant="outline" className="text-[8px] font-black uppercase text-emerald-500 border-emerald-500/20">VALIDATED</Badge>
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                          </div>
                          <div className="p-6 rounded-3xl bg-primary/5 border border-primary/20 flex gap-4">
                            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                               <Info className="h-5 w-5 text-primary" />
                            </div>
                            <div className="space-y-1">
                              <p className="text-[10px] font-black uppercase tracking-widest text-primary">{t.results.recommendation}</p>
                              <p className="text-sm font-bold text-slate-700 leading-relaxed">{analysisResult.recommendation}</p>
                            </div>
                          </div>
                        </CardContent>
                        <CardFooter className="bg-slate-50 border-t border-border/50 p-6 flex gap-4">
                           <Button className="flex-1 bg-primary hover:bg-primary/90 font-black uppercase tracking-widest text-[10px] h-12 rounded-xl gap-2 shadow-lg shadow-primary/20" onClick={() => setAnalysisResult(null)}>
                             <RefreshCcw className="h-4 w-4" /> NUEVO ANÁLISIS
                           </Button>
                           <Button variant="outline" className="flex-1 border-border font-black uppercase tracking-widest text-[10px] h-12 rounded-xl gap-2">
                             <Download className="h-4 w-4" /> CERTIFICADO
                           </Button>
                        </CardFooter>
                      </Card>
                    </div>
                    <div className="space-y-6">
                      <Card className="bg-white border-border shadow-2xl rounded-3xl overflow-hidden border-none p-8">
                        <div className="flex items-center gap-3 mb-6">
                           <div className="p-2 rounded-xl bg-orange-500/10">
                              <AlertTriangle className="h-5 w-5 text-orange-500" />
                           </div>
                           <h3 className="text-sm font-black uppercase tracking-widest text-slate-800">{t.results.discrepancy}</h3>
                        </div>
                        <div className="space-y-4">
                          {analysisResult.analysis.discrepancies.length > 0 ? (
                            analysisResult.analysis.discrepancies.map((d, i) => (
                              <div key={i} className="p-4 rounded-2xl border border-red-200 bg-red-50/30 space-y-2">
                                <div className="flex items-center justify-between">
                                  <Badge className="bg-red-500 text-[8px] font-black uppercase px-2">{d.severity}</Badge>
                                  <div className="flex gap-1">
                                    {d.sourceDocuments.map((src, j) => (
                                      <Badge key={j} variant="outline" className="text-[7px] font-black uppercase border-red-200 text-red-600">{src}</Badge>
                                    ))}
                                  </div>
                                </div>
                                <p className="text-[11px] font-bold text-red-900 leading-tight">{d.issue}</p>
                              </div>
                            ))
                          ) : (
                            <div className="text-center py-12 space-y-4">
                               <div className="h-16 w-16 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto">
                                 <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                               </div>
                               <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">{t.results.zeroDiscrepancies}</p>
                            </div>
                          )}
                        </div>
                        <div className="mt-12 pt-8 border-t border-border/50">
                          <h4 className="text-[9px] font-black uppercase tracking-widest text-muted-foreground mb-4">COMPLIMIENTO REGIONAL</h4>
                          <p className="text-[11px] font-bold text-slate-600 italic">"{analysisResult.analysis.regionalCompliance}"</p>
                        </div>
                      </Card>
                      <Card className="bg-slate-900 border-none shadow-2xl rounded-3xl p-8 text-white relative overflow-hidden">
                         <div className="absolute inset-0 radar-grid opacity-10 pointer-events-none" />
                         <div className="relative z-10 space-y-6">
                           <div className="flex items-center gap-3">
                              <ShieldCheck className="h-6 w-6 text-primary" />
                              <h3 className="text-xs font-black uppercase tracking-[0.2em]">FIRMA DIGITAL DE INTEGRIDAD</h3>
                           </div>
                           <div className="space-y-1.5 font-mono text-[9px] opacity-60 break-all leading-relaxed">
                             0x8f2a1b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1
                           </div>
                           <div className="pt-4 flex items-center gap-2 text-[10px] font-black text-emerald-400 uppercase tracking-widest">
                             <CheckCircle2 className="h-4 w-4" /> VERIFICADO_POR_ARKHA
                           </div>
                         </div>
                      </Card>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'audit' && (
              <div className="space-y-6">
                <Card className="bg-card border-border shadow-xl rounded-2xl p-8 border-none bg-white">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h1 className="text-3xl font-black tracking-tighter uppercase leading-none text-slate-800">{t.sidebar.audit}</h1>
                      <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">{orgName} - {t.dashboard.liveOps}</p>
                    </div>
                    <Button onClick={() => setActiveTab('agent')} className="bg-primary font-black uppercase tracking-widest text-xs h-11 px-8 rounded-xl shadow-lg shadow-primary/20 hover:scale-105 transition-transform">
                      {t.dashboard.initiate}
                    </Button>
                  </div>
                </Card>
                <div className="grid gap-6 md:grid-cols-3">
                  <StatCard title="TOTAL AUDITS" value={audits?.length || 0} icon={History} color="text-primary" badge="GLOBAL" description="Lifetime system logs" />
                  <StatCard title="CRITICAL RISKS" value={audits?.filter(a => a.riskStatus === 'CRITICAL').length || 0} icon={AlertTriangle} color="text-red-500" badge="ACTION REQUIRED" description="Pending mitigation" />
                  <StatCard title="AUTO-VALIDATED" value="94%" icon={CheckCircle2} color="text-emerald-500" badge="AI ENGINE" description="System reliability" />
                </div>
                <Card className="bg-white border-border shadow-lg rounded-2xl overflow-hidden border-none">
                  <Table>
                    <TableHeader className="bg-slate-50 border-b border-border/50">
                      <TableRow>
                        <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-700">{t.dashboard.auditId}</TableHead>
                        <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-700">{t.dashboard.date}</TableHead>
                        <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-700">{t.dashboard.riskLevel}</TableHead>
                        <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-700">DISCREPANCIES</TableHead>
                        <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-700 text-right">ACTIONS</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isAuditsLoading ? (
                        <TableRow>
                          <TableCell colSpan={5} className="h-48 text-center">
                            <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                          </TableCell>
                        </TableRow>
                      ) : audits && audits.length > 0 ? (
                        audits.map((audit) => (
                          <TableRow key={audit.id} className="hover:bg-slate-50/50 transition-colors border-b border-border/30">
                            <TableCell className="font-mono text-[10px] font-bold text-slate-700">#{audit.id.substring(0, 8).toUpperCase()}</TableCell>
                            <TableCell className="text-[10px] font-bold text-slate-600">
                              {audit.timestamp ? format(audit.timestamp.toDate(), 'PPp') : 'Pending...'}
                            </TableCell>
                            <TableCell>
                              <Badge className={cn(
                                "text-[8px] font-black uppercase px-2 py-0.5",
                                audit.riskStatus === 'LOW' ? "bg-emerald-500" : 
                                audit.riskStatus === 'MEDIUM' ? "bg-yellow-500" :
                                audit.riskStatus === 'HIGH' ? "bg-orange-500" : "bg-red-500"
                              )}>
                                {audit.riskStatus}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-[10px] font-bold text-slate-600">{audit.discrepanciesCount} DETECTED</TableCell>
                            <TableCell className="text-right">
                              <Button variant="ghost" size="sm" className="h-8 text-[9px] font-black uppercase tracking-widest hover:text-primary rounded-lg">
                                <FileText className="h-3 w-3 mr-2" /> DETAILS
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} className="h-48 text-center text-muted-foreground text-[10px] font-bold uppercase tracking-widest italic">
                            <div className="flex flex-col items-center gap-3">
                              <History className="h-8 w-8 opacity-20" />
                              No audit records found. Initiate a scan to start tracking.
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </Card>
              </div>
            )}

            {activeTab === 'marketplace' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-card p-6 rounded-2xl border border-border shadow-sm">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-black tracking-tighter uppercase">{t.marketplace.title}</h1>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{t.marketplace.desc}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={syncMarketData} disabled={isSyncingMarket} className="border-primary text-primary h-9 font-black text-[9px] tracking-widest px-4 rounded-xl">
                    {isSyncingMarket ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <RefreshCcw className="h-3 w-3 mr-2" />}
                    {isSyncingMarket ? 'SYNCING' : t.marketplace.inventory.toUpperCase()}
                  </Button>
                </div>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {commodities.map((item) => (
                    <Card key={item.id} className="bg-white border-border shadow-xl rounded-2xl overflow-hidden hover:border-primary/50 transition-all group flex flex-col">
                      <div className="h-44 bg-slate-100 relative overflow-hidden">
                        <img src={`https://picsum.photos/seed/${item.ticker}/600/300`} alt={item.ticker} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-90" />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                        
                        <div className="absolute top-4 left-4 flex gap-2">
                           <Badge className="bg-slate-900/80 backdrop-blur-md text-white border-none text-[8px] font-black uppercase px-2 py-0.5 tracking-widest">{item.grade}</Badge>
                           {item.verified && (
                             <Badge className="bg-primary/90 backdrop-blur-md text-white border-none text-[8px] font-black uppercase px-2 py-0.5 flex gap-1 items-center">
                               <Verified className="h-2.5 w-2.5" /> {t.marketplace.verified}
                             </Badge>
                           )}
                        </div>

                        <div className="absolute bottom-4 left-4 flex items-center gap-3">
                           <div className="p-2.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/20">
                              <item.icon className="h-5 w-5 text-white" />
                           </div>
                           <div>
                             <p className="text-[10px] font-black text-white uppercase tracking-widest">
                               {t.marketplace[item.ticker.toLowerCase() as keyof typeof t.marketplace] || item.name}
                             </p>
                             <p className="text-[8px] font-bold text-white/60 uppercase">{item.provider}</p>
                           </div>
                        </div>

                        <div className="absolute top-4 right-4">
                          <div className="bg-white/90 backdrop-blur-md rounded-xl p-2 border border-slate-200 flex flex-col items-center gap-0.5 shadow-xl">
                            <span className="text-[7px] font-black text-slate-500 uppercase">TRUST</span>
                            <span className="text-xs font-black text-primary leading-none">{item.trustScore}/100</span>
                          </div>
                        </div>
                      </div>

                      <CardContent className="p-6 space-y-6 flex-1 flex flex-col">
                        <div className="flex justify-between items-start">
                           <div className="space-y-1">
                             <div className="flex items-center gap-2">
                               <p className="text-[8px] font-black text-muted-foreground uppercase">{t.marketplace.price}</p>
                               <span className="h-3 w-px bg-border" />
                               <p className="text-[8px] font-black text-primary uppercase">{item.source} INDEX</p>
                             </div>
                             <div className="flex items-end gap-2">
                               <span className="text-2xl font-black tracking-tighter leading-none">${item.price}</span>
                               <span className="text-[10px] font-black text-muted-foreground uppercase mb-0.5">{item.unit}</span>
                             </div>
                             <p className="text-[7px] font-bold text-muted-foreground uppercase">{t.marketplace.updated}: 2m ago</p>
                           </div>
                           <Badge variant="outline" className={cn("text-[9px] font-black px-2 py-0.5 border-none", item.trend === 'up' ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600")}>
                             {item.trend === 'up' ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
                             {item.change}
                           </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-4 py-4 border-y border-slate-100">
                           <div className="space-y-1">
                             <p className="text-[7px] font-black text-muted-foreground uppercase tracking-widest">{t.marketplace.moq}</p>
                             <p className="text-[10px] font-black text-slate-800">{item.moq}</p>
                           </div>
                           <div className="space-y-1">
                             <p className="text-[7px] font-black text-muted-foreground uppercase tracking-widest">{t.marketplace.incoterm}</p>
                             <p className="text-[10px] font-black text-slate-800">{item.incoterm}</p>
                           </div>
                           <div className="space-y-1">
                             <p className="text-[7px] font-black text-muted-foreground uppercase tracking-widest">{t.marketplace.origin}</p>
                             <p className="text-[10px] font-black text-slate-800">{item.location}</p>
                           </div>
                           <div className="space-y-1">
                             <p className="text-[7px] font-black text-muted-foreground uppercase tracking-widest">{t.marketplace.leadTime}</p>
                             <p className="text-[10px] font-black text-slate-800">{item.leadTime}</p>
                           </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {item.docs.map(doc => (
                            <Badge key={doc} variant="outline" className="bg-slate-50 text-[7px] font-black uppercase text-slate-500 border-slate-200">
                              <CheckCircle2 className="h-2.5 w-2.5 mr-1 text-emerald-500" /> {doc} READY
                            </Badge>
                          ))}
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-2 mt-auto">
                           <Button variant="outline" onClick={() => handleOpenRfq(item)} className="text-[9px] font-black uppercase h-11 border-slate-200 text-slate-800 hover:bg-slate-50 rounded-xl">
                             {t.marketplace.requestQuote}
                           </Button>
                           <Button onClick={() => handlePurchase(item)} className="text-[9px] font-black uppercase h-11 bg-primary shadow-lg shadow-primary/20 rounded-xl gap-2">
                             <ShieldCheck className="h-3.5 w-3.5" />
                             {t.marketplace.instantSettle}
                           </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'payments' && (
              <div className="space-y-6">
                <Card className="bg-card border-border shadow-xl rounded-2xl p-8 border-none bg-white">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h1 className="text-3xl font-black tracking-tighter uppercase leading-none text-slate-800">{t.payments.title}</h1>
                      <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">{t.payments.desc}</p>
                    </div>
                    <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-black uppercase tracking-widest px-4 py-1.5 flex gap-2">
                      <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                      RED DE LIQUIDACIÓN ACTIVA
                    </Badge>
                  </div>
                </Card>

                <div className="grid gap-6 md:grid-cols-3">
                  <Card className="bg-slate-900 border-none shadow-2xl rounded-3xl p-8 text-white relative overflow-hidden">
                    <div className="absolute inset-0 radar-grid opacity-10 pointer-events-none" />
                    <div className="relative z-10 space-y-6">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-60">{t.payments.balance}</p>
                        <Banknote className="h-5 w-5 text-primary" />
                      </div>
                      <div className="space-y-1">
                        <h2 className="text-4xl font-black tracking-tighter">${walletBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</h2>
                        <p className="text-emerald-400 font-black text-sm uppercase tracking-widest">USD DIGITAL DISPONIBLE</p>
                      </div>
                      <div className="pt-4 border-t border-white/10 flex justify-between text-[10px] font-black uppercase">
                        <span className="opacity-60">COMISIÓN DE RED</span>
                        <span className="text-primary">PREFERENCIAL (L2)</span>
                      </div>
                    </div>
                  </Card>

                  <Card className="bg-white border-border shadow-xl rounded-3xl p-8 flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-primary/10">
                          <Verified className="h-5 w-5 text-primary" />
                        </div>
                        <h3 className="text-sm font-black uppercase tracking-widest text-slate-800">GARANTÍA DE CUMPLIMIENTO</h3>
                      </div>
                      <div className="space-y-1">
                        <p className="text-2xl font-black tracking-tighter">100% PROTEGIDO</p>
                        <p className="text-xs font-bold text-muted-foreground uppercase">RESPALDADO POR CONTRATOS DIGITALES</p>
                      </div>
                    </div>
                    <Button variant="outline" className="w-full mt-6 h-12 border-primary text-primary font-black uppercase text-xs tracking-widest">
                      GESTIONAR FONDOS
                    </Button>
                  </Card>

                  <Card className="bg-white border-border shadow-xl rounded-3xl p-8 flex flex-col justify-between border-dashed border-2 border-primary/20">
                    <div className="space-y-4 text-center">
                      <ShieldEllipsis className="h-10 w-10 text-primary mx-auto opacity-40" />
                      <div className="space-y-1">
                        <h3 className="text-xs font-black uppercase tracking-widest text-slate-800">CUSTODIA SEGURA</h3>
                        <p className="text-[9px] font-bold text-muted-foreground uppercase">SINCRONIZACIÓN BANCARIA ESTABLE</p>
                      </div>
                    </div>
                    <Button className="w-full mt-6 h-12 bg-primary font-black uppercase text-xs tracking-widest shadow-lg shadow-primary/20">
                      DEPOSITAR SALDO
                    </Button>
                  </Card>
                </div>

                <Card className="bg-white border-border shadow-lg rounded-2xl overflow-hidden border-none">
                  <CardHeader className="py-6 px-8 border-b border-border/50">
                    <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-700">{t.payments.transactions}</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader className="bg-slate-50">
                        <TableRow>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest px-8">ID DE OPERACIÓN</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">ACTIVO</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">MÉTODO</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">MONTO</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right px-8">ESTADO</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {[1, 2, 3].map((i) => (
                          <TableRow key={i} className="hover:bg-slate-50/50 transition-colors border-b border-border/30">
                            <TableCell className="px-8 font-mono text-[10px] font-bold text-primary flex items-center gap-2">
                              OPR-{Math.random().toString(16).substring(2, 10).toUpperCase()} <ExternalLink className="h-3 w-3 opacity-40 cursor-pointer" />
                            </TableCell>
                            <TableCell className="text-[10px] font-black uppercase">ACERO_MT_A36</TableCell>
                            <TableCell className="text-[10px] font-bold text-slate-600 uppercase">LIQUIDACIÓN_DIGITAL</TableCell>
                            <TableCell className="text-[10px] font-black">$7,240.50</TableCell>
                            <TableCell className="text-right px-8">
                              <Badge className="bg-emerald-500 text-[8px] font-black uppercase px-3 py-1">FINALIZADO</Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === 'branding' && (
              <div className="space-y-6">
                <Card className="bg-card border-border shadow-xl rounded-2xl p-8">
                  <h1 className="text-3xl font-black tracking-tighter uppercase leading-none">{t.branding.title}</h1>
                  <p className="text-muted-foreground text-[11px] font-bold uppercase tracking-widest mt-2">{t.branding.desc}</p>
                </Card>
                <div className="grid gap-6 md:grid-cols-2">
                  <Card className="bg-card border-border shadow-xl rounded-2xl p-8 space-y-6">
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase text-muted-foreground">{t.branding.orgName}</Label>
                      <Input value={orgName} onChange={(e) => setOrgName(e.target.value)} className="font-black h-12 text-lg bg-muted/30" />
                    </div>
                    <div className="space-y-4">
                       <Label className="text-[10px] font-black uppercase text-muted-foreground">{t.branding.brandColor}</Label>
                       <div className="grid grid-cols-5 gap-3">
                         {['221 83% 53%', '24 95% 53%', '142 71% 45%', '222 47% 11%', '262 83% 58%'].map((c) => (
                           <button key={c} onClick={() => setPrimaryColor(c)} className={cn("aspect-square rounded-2xl border-4 transition-all", primaryColor === c ? "border-foreground scale-110" : "border-transparent")} style={{ backgroundColor: `hsl(${c})` }} />
                         ))}
                       </div>
                    </div>
                    <Button className="w-full h-12 bg-primary font-black uppercase tracking-widest text-xs rounded-xl shadow-lg shadow-primary/20">{t.branding.save}</Button>
                  </Card>
                </div>
              </div>
            )}
          </main>
        </SidebarInset>
      </div>

      {/* Camera Dialog */}
      <Dialog open={isCameraOpen} onOpenChange={setIsCameraOpen}>
        <DialogContent className="max-w-4xl bg-[#050507] p-0 overflow-hidden rounded-[2.5rem] border-none">
          <div className="relative aspect-video bg-black flex items-center justify-center">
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
          <div className="p-8 bg-black/40 backdrop-blur-xl flex justify-between items-center">
            <Button variant="ghost" onClick={() => setIsCameraOpen(false)} className="text-white hover:text-primary font-black uppercase tracking-widest text-[10px]">CERRAR</Button>
            <Button onClick={captureImage} disabled={isCapturing} className="h-14 px-10 bg-primary hover:bg-primary/90 text-primary-foreground font-black uppercase tracking-widest rounded-2xl gap-3">
              {isCapturing ? <Loader2 className="h-5 w-5 animate-spin" /> : <Scan className="h-5 w-5" />} CAPTURAR
            </Button>
            <div className="w-24" />
          </div>
        </DialogContent>
      </Dialog>

      {/* RFQ Dialog */}
      <Dialog open={isRfqOpen} onOpenChange={setIsRfqOpen}>
        <DialogContent className="max-w-2xl bg-white p-8 rounded-[2.5rem] border-none shadow-2xl">
          <DialogHeader className="space-y-4">
             <div className="flex items-center gap-4">
               <div className="p-3 rounded-2xl bg-primary/10">
                 <ClipboardCheck className="h-6 w-6 text-primary" />
               </div>
               <div className="space-y-1">
                 <DialogTitle className="text-2xl font-black uppercase tracking-tighter text-slate-800">{t.marketplace.createRfq}</DialogTitle>
                 <DialogDescription className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">FORMULARIO TÉCNICO DE COTIZACIÓN INDUSTRIAL</DialogDescription>
               </div>
             </div>
          </DialogHeader>

          <div className="grid gap-6 py-6">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-6">
              <div className="h-16 w-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
                {selectedCommodity?.icon && <selectedCommodity.icon className="h-8 w-8 text-primary" />}
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{t.marketplace.provider}</p>
                <p className="text-xl font-black text-slate-800 uppercase leading-none">{selectedCommodity?.provider}</p>
                <div className="flex gap-2 items-center mt-2">
                  <Badge variant="outline" className="text-[8px] font-black uppercase bg-white">{selectedCommodity?.grade}</Badge>
                  <Badge variant="outline" className="text-[8px] font-black uppercase bg-white">{selectedCommodity?.location}</Badge>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest ml-1">CANTIDAD REQUERIDA ({selectedCommodity?.unit})</Label>
                <Input type="number" placeholder={`Min: ${selectedCommodity?.moq}`} className="h-12 font-black text-lg bg-slate-50 border-slate-200" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest ml-1">{t.marketplace.incoterm} PREFERIDO</Label>
                <Select defaultValue={selectedCommodity?.incoterm}>
                  <SelectTrigger className="h-12 font-black uppercase bg-slate-50 border-slate-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FOB">FOB - FREE ON BOARD</SelectItem>
                    <SelectItem value="CIF">CIF - COST, INSURANCE & FREIGHT</SelectItem>
                    <SelectItem value="DDP">DDP - DELIVERED DUTY PAID</SelectItem>
                    <SelectItem value="EXW">EXW - EX WORKS</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest ml-1">FECHA DE ENTREGA DESEADA</Label>
                <Input type="date" className="h-12 font-black bg-slate-50 border-slate-200" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest ml-1">MÉTODO DE LIQUIDACIÓN</Label>
                <Select defaultValue="instant">
                  <SelectTrigger className="h-12 font-black uppercase bg-slate-50 border-slate-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="instant">LIQUIDACIÓN INSTANTÁNEA ARKHA</SelectItem>
                    <SelectItem value="lc">CARTA DE CRÉDITO (LC)</SelectItem>
                    <SelectItem value="escrow">ESCROW SEGURO</SelectItem>
                    <SelectItem value="net30">NET 30 (CRÉDITO)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-3">
              <Label className="text-[10px] font-black uppercase tracking-widest ml-1">REQUERIMIENTOS ESPECIALES / CERTIFICACIONES</Label>
              <div className="flex flex-wrap gap-2">
                {['MTC', 'SGS INSPECTION', 'CO (ORIGIN)', 'INSURANCE'].map(cert => (
                  <Badge key={cert} variant="outline" className="px-4 py-1.5 text-[9px] font-black uppercase cursor-pointer hover:bg-primary hover:text-white transition-colors">
                    {cert}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="pt-6 border-t border-slate-100 flex gap-4">
            <Button variant="ghost" onClick={() => setIsRfqOpen(false)} className="h-12 flex-1 font-black uppercase tracking-widest text-xs">CANCELAR</Button>
            <Button onClick={() => {
              setIsRfqOpen(false);
              toast({
                title: "RFQ GENERADO",
                description: `Tu solicitud de cotización para ${selectedCommodity?.grade} ha sido enviada a ${selectedCommodity?.provider}.`,
              });
            }} className="h-12 flex-1 bg-primary font-black uppercase tracking-widest text-xs shadow-xl shadow-primary/20 gap-2">
              <FileText className="h-4 w-4" /> ENVIAR COTIZACIÓN
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Business Liquidation Simulation Dialog */}
      <Dialog open={isProcessingPayment} onOpenChange={(open) => !open && !paymentSuccess && setIsProcessingPayment(false)}>
        <DialogContent className="max-w-md bg-slate-950 border-primary/20 p-8 rounded-[2rem] text-center">
          {!paymentSuccess ? (
            <div className="space-y-8 py-4">
              <div className="relative h-24 w-24 mx-auto">
                <div className="absolute inset-0 rounded-full border-4 border-primary/10" />
                <div className="absolute inset-0 rounded-full border-t-4 border-primary animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <RefreshCcw className="h-8 w-8 text-primary animate-pulse" />
                </div>
              </div>
              <div className="space-y-3">
                <h3 className="text-xl font-black uppercase tracking-widest text-white">PROCESANDO LIQUIDACIÓN</h3>
                <p className="text-[11px] font-black text-primary animate-pulse tracking-[0.2em]">
                   {[
                    "VALIDANDO CONTRATO DIGITAL...",
                    "CALCULANDO COMISIÓN DE RED...",
                    "PREPARANDO TRANSFERENCIA SEGURA...",
                    "REGISTRANDO OPERACIÓN EN RED...",
                    "FINALIZANDO LIQUIDACIÓN..."
                  ][paymentStep]}
                </p>
              </div>
              <div className="bg-slate-900/50 p-4 rounded-xl border border-white/5 font-mono text-[9px] text-white/40 break-all">
                OPR-{Math.random().toString(16).substring(2, 34).toUpperCase()}
              </div>
            </div>
          ) : (
            <div className="space-y-8 py-4 animate-in fade-in zoom-in duration-500">
               <div className="h-24 w-24 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto border-2 border-emerald-500/20">
                 <CheckCircle2 className="h-12 w-12 text-emerald-500" />
               </div>
               <div className="space-y-2">
                 <h3 className="text-2xl font-black uppercase tracking-widest text-white">COMPRA EXITOSA</h3>
                 <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">LIQUIDACIÓN DIGITAL COMPLETADA CON ÉXITO</p>
               </div>
               <div className="bg-slate-900/80 p-6 rounded-2xl border border-emerald-500/20 space-y-4">
                 <div className="flex justify-between items-center text-[10px] font-black uppercase">
                   <span className="text-muted-foreground">ESTADO</span>
                   <span className="text-emerald-500">CONFIRMADO</span>
                 </div>
                 <div className="flex justify-between items-center text-[10px] font-black uppercase">
                   <span className="text-muted-foreground">RED</span>
                   <span className="text-primary">RED DE LIQUIDACIÓN ARKHA</span>
                 </div>
                 <div className="flex justify-between items-center text-[10px] font-black uppercase border-t border-white/5 pt-4">
                   <span className="text-muted-foreground">ID OPERACIÓN</span>
                   <span className="text-white font-mono truncate ml-4">OPR-{Math.random().toString(16).substring(2, 10).toUpperCase()}</span>
                 </div>
               </div>
               <Button onClick={() => setIsProcessingPayment(false)} className="w-full h-12 bg-primary font-black uppercase tracking-widest text-xs rounded-xl">
                 CERRAR RECIBO
               </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}

function AuthScreen() {
  const { auth } = useFirebase();
  const { t } = useLanguage();
  const { toast } = useToast();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const onError = (err: any) => { setIsLoading(false); toast({ variant: "destructive", title: t.auth.error, description: err.message }); };
    if (isLogin) initiateEmailSignIn(auth, email, password, onError);
    else initiateEmailSignUp(auth, email, password, onError);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#050507] relative overflow-hidden font-headline">
      <div className="absolute inset-0 radar-grid opacity-20 pointer-events-none" />
      <div className="relative z-10 w-full max-w-md p-6">
        <Card className="bg-black/90 border-border/20 shadow-2xl backdrop-blur-2xl rounded-[2.5rem] overflow-hidden">
          <CardHeader className="space-y-6 pb-10 border-b border-border/10 pt-10 text-center">
             <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto border border-primary/20">
               <Zap className="h-8 w-8 text-primary fill-current" />
             </div>
             <CardTitle className="text-3xl font-black tracking-tighter uppercase text-white">{isLogin ? t.auth.login : t.auth.signup}</CardTitle>
          </CardHeader>
          <form onSubmit={handleAuth}>
            <CardContent className="space-y-6 pt-10 px-10">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">OPERATOR EMAIL</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="bg-muted/10 border-border/20 h-13 font-black text-sm text-white" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">SECURITY TOKEN</Label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="bg-muted/10 border-border/20 h-13 font-black text-sm text-white" />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-4 px-10 pb-12 pt-6">
              <Button type="submit" disabled={isLoading} className="w-full h-13 bg-primary font-black uppercase tracking-[0.2em] text-xs rounded-2xl">
                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : isLogin ? <LogIn className="h-5 w-5 mr-3" /> : <UserPlus className="h-5 w-5 mr-3" />}
                {isLogin ? t.auth.login : t.auth.signup}
              </Button>
              <Button type="button" variant="outline" onClick={() => initiateAnonymousSignIn(auth)} className="w-full h-13 border-primary/20 text-primary font-black uppercase text-xs rounded-2xl">GUEST ACCESS (DEMO)</Button>
              <button type="button" onClick={() => setIsLogin(!isLogin)} className="text-[10px] font-black uppercase text-muted-foreground hover:text-primary transition-colors mt-4">{isLogin ? t.auth.noAccount : t.auth.hasAccount}</button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, badge, description }: any) {
  return (
    <Card className="bg-card border-border shadow-xl overflow-hidden group rounded-2xl">
      <CardHeader className="flex flex-row items-center justify-between pb-2 px-5 pt-5">
        <CardTitle className="text-[9px] font-black uppercase text-muted-foreground">{title}</CardTitle>
        <div className={`p-2 rounded-xl bg-muted ${color} border border-border/50`}><Icon className="h-4 w-4" /></div>
      </CardHeader>
      <CardContent className="px-5 pb-5">
        <div className="text-3xl font-black tracking-tighter mb-2">{value}</div>
        <Badge variant="outline" className={`text-[9px] font-black px-3 py-1 rounded-full ${color} uppercase`}>{badge}</Badge>
        <p className="text-[9px] text-muted-foreground font-black uppercase mt-2">{description}</p>
      </CardContent>
    </Card>
  );
}

function ArkhaSidebar({ activeTab, onTabChange, orgName, onLogout }: { activeTab: any, onTabChange: (tab: any) => void, orgName: string, onLogout: () => void }) {
  const { t } = useLanguage();
  const menuItems: { icon: any, label: string, tab: TabType }[] = [
    { icon: LayoutDashboard, label: t.sidebar.control, tab: 'control' },
    { icon: ShoppingBag, label: t.sidebar.marketplace, tab: 'marketplace' },
    { icon: Banknote, label: t.sidebar.payments, tab: 'payments' },
    { icon: FileSearch, label: t.sidebar.agent, tab: 'agent' },
    { icon: Radar, label: t.sidebar.border, tab: 'border' },
    { icon: Activity, label: t.sidebar.audit, tab: 'audit' },
    { icon: Palette, label: t.sidebar.branding, tab: 'branding' },
  ];
  return (
    <Sidebar className="bg-background border-r border-border" style={{ "--sidebar-width": "16rem" } as any}>
      <SidebarHeader className="h-14 flex items-center px-6 border-b border-border">
        <div className="flex items-center gap-3 font-black text-xl tracking-tighter">
          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20"><Zap className="h-5 w-5 text-primary fill-current" /></div>
          <span className="uppercase truncate">{orgName}</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-4 py-8 space-y-4">
        {menuItems.map((item, idx) => (
          <button 
            key={idx} 
            onClick={() => onTabChange(item.tab)} 
            className={cn(
              "w-full flex items-center gap-4 px-4 h-14 rounded-2xl transition-all group", 
              activeTab === item.tab 
                ? "bg-primary text-primary-foreground shadow-xl shadow-primary/30" 
                : "text-muted-foreground hover:bg-muted/50"
            )}
          >
            <item.icon className={cn("h-5 w-5 shrink-0", activeTab === item.tab ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary")} />
            <span 
              className={cn(
                "text-[10px] font-black uppercase tracking-[0.2em]", 
                activeTab === item.tab ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary"
              )}
            >
              {item.label}
            </span>
          </button>
        ))}
      </SidebarContent>
      <SidebarFooter className="p-6 border-t border-border">
        <Button variant="ghost" onClick={onLogout} className="w-full justify-start text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground hover:text-destructive h-12 rounded-xl gap-4 transition-colors">
          <LogOut className="h-4 w-4" /> {t.sidebar.logout}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
