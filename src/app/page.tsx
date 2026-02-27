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
  LogIn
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
type ScanMode = 'LETTER' | 'A4' | 'AUTO';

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
    radarPos: { x: '25%', y: '45%' }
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
    radarPos: { x: '75%', y: '65%' }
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

  // Profile management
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
      mtcData: {
        heat: 'AL-FLEX-002',
        standard: 'ASTM B209',
        carbon: 0.05,
        manganese: 0.15,
        compliance: true
      }
    },
  ];

  const [commodities, setCommodities] = useState(initialCommodities);

  const auditsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'users', user.uid, 'complianceAudits'),
      orderBy('timestamp', 'desc'),
      limit(20)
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
      <div className="flex min-h-screen w-full bg-background text-foreground selection:bg-primary/30">
        <ArkhaSidebar activeTab={activeTab} onTabChange={setActiveTab} orgName={orgName} logo={orgLogo} onLogout={() => signOut(auth)} />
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

          <main className="p-6 space-y-6 max-w-[1280px] mx-auto animate-in fade-in duration-700">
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
                    <h1 className="text-2xl font-black tracking-tighter uppercase leading-none">{t.dashboard.nucleus} <span className="text-primary">{t.dashboard.nucleusSpan}</span></h1>
                    <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">{orgName} - {t.dashboard.nucleusDesc}</p>
                  </div>
                  <Button 
                    onClick={() => setActiveTab('agent')}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 font-black px-6 h-10 rounded-lg shadow-lg shadow-primary/20 group transition-all hover:scale-105"
                  >
                    <Zap className="h-3.5 w-3.5 fill-current" />
                    <span className="text-xs">{t.dashboard.initiate}</span>
                  </Button>
                </div>

                <div className="grid gap-4 md:grid-cols-4">
                  <StatCard title={t.dashboard.health} value="99.8%" icon={ShieldCheck} color="text-emerald-500" badge={t.stats.stable} description={t.stats.corridor} />
                  <StatCard title={t.dashboard.active} value={isAuditsLoading ? "..." : (audits?.length || 0) + 1240} icon={FileSearch} color="text-primary" badge="+12% AVG" description={t.stats.live} />
                  <StatCard title={t.dashboard.mitigation} value="24/7" icon={Zap} color="text-orange-500" badge={t.stats.aiEnabled} description={t.stats.autonomous} />
                  <StatCard title={t.dashboard.manual} value="85%" icon={Activity} color="text-cyan-500" badge={t.stats.saved} description={t.stats.efficiency} />
                </div>

                <div className="grid gap-6 md:grid-cols-3">
                  <div className="md:col-span-2 space-y-4">
                    <Card className="bg-card border-border shadow-2xl rounded-2xl overflow-hidden">
                      <CardHeader className="bg-muted/50 border-b border-border py-4">
                        <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em]">{t.dashboard.recent}</CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <Table>
                          <TableHeader className="bg-muted/30">
                            <TableRow className="border-border">
                              <TableHead className="text-[8px] font-black uppercase tracking-widest">{t.dashboard.date}</TableHead>
                              <TableHead className="text-[8px] font-black uppercase tracking-widest">{t.dashboard.riskLevel}</TableHead>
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

            {activeTab === 'branding' && (
              <div className="space-y-6">
                <Card className="bg-card border-border shadow-xl rounded-2xl p-6">
                  <h1 className="text-2xl font-black tracking-tighter uppercase leading-none">{t.branding.title}</h1>
                  <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest mt-2">{t.branding.desc}</p>
                </Card>

                <div className="grid gap-6 md:grid-cols-2">
                  <Card className="bg-card border-border shadow-xl rounded-2xl p-6 space-y-6">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase tracking-widest">{t.branding.orgName}</Label>
                        <Input 
                          value={orgName} 
                          onChange={(e) => setOrgName(e.target.value)}
                          className="font-black"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase tracking-widest">{t.branding.brandColor}</Label>
                        <div className="grid grid-cols-5 gap-2">
                          {brandPresets.map((preset) => (
                            <button
                              key={preset.name}
                              onClick={() => setPrimaryColor(preset.color)}
                              className={cn(
                                "aspect-square rounded-lg border-2 transition-all hover:scale-105",
                                primaryColor === preset.color ? "border-foreground scale-110 shadow-lg" : "border-transparent"
                              )}
                              style={{ backgroundColor: `hsl(${preset.color})` }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === 'agent' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row items-center justify-between bg-card p-6 rounded-2xl border border-border gap-4">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-black tracking-tighter uppercase">{t.sidebar.agent}</h1>
                    <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">{t.dashboard.nucleusDesc}</p>
                  </div>
                  <div className="flex gap-3">
                    <Button 
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="border-primary text-primary hover:bg-primary/5 gap-2 font-black px-4 h-10 rounded-lg text-xs"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>UPLOAD</span>
                    </Button>
                    <Button 
                      onClick={() => setIsCameraOpen(!isCameraOpen)}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 font-black px-4 h-10 rounded-lg shadow-lg shadow-primary/20 text-xs"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>{isCameraOpen ? t.camera.close : 'PHYSICAL SCAN'}</span>
                    </Button>
                  </div>
                </div>

                {isAnalyzing && (
                  <Card className="bg-card border-border border-dashed overflow-hidden">
                    <CardContent className="py-12 space-y-6 text-center">
                      <div className="relative inline-flex">
                        <Loader2 className="h-12 w-12 text-primary animate-spin" />
                      </div>
                      <div className="space-y-2 max-w-sm mx-auto">
                        <h3 className="text-sm font-black uppercase tracking-widest">{t.dashboard.syncing}</h3>
                        <Progress value={analysisProgress} className="h-1" />
                      </div>
                    </CardContent>
                  </Card>
                )}

                {isCameraOpen && !isAnalyzing && (
                  <div className="bg-card border border-border rounded-2xl overflow-hidden p-5 space-y-4 shadow-2xl animate-in zoom-in-95 duration-300 max-w-2xl mx-auto">
                    <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-black ring-1 ring-border">
                      <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
                    </div>
                    <div className="flex justify-center">
                      <Button onClick={captureImage} className="bg-primary font-black px-10 h-12 rounded-xl text-sm gap-2">
                        <Layers className="h-4 w-4" />
                        <span>{t.camera.capture}</span>
                      </Button>
                    </div>
                  </div>
                )}

                {analysisResult && !isAnalyzing && (
                  <div className="grid gap-6 md:grid-cols-2 animate-in fade-in duration-700">
                    <Card className="bg-card border-border shadow-xl overflow-hidden rounded-2xl">
                      <CardHeader className="bg-muted/50 border-b border-border py-4">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-xs font-black uppercase tracking-widest">{t.results.intelligence}</CardTitle>
                          <Badge className={cn(
                            "font-black text-[9px] px-3",
                            analysisResult.analysis.riskStatus === 'LOW' ? "bg-emerald-500" :
                            analysisResult.analysis.riskStatus === 'MEDIUM' ? "bg-orange-500" : "bg-red-500"
                          )}>
                            {t.results.risk}: {analysisResult.analysis.riskStatus}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="p-6 space-y-6">
                        <div className="p-4 rounded-xl bg-primary/5 border border-primary/10">
                          <p className="text-xs font-bold leading-relaxed italic">"{analysisResult.recommendation}"</p>
                        </div>
                      </CardContent>
                    </Card>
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

function AuthScreen() {
  const { auth } = useFirebase();
  const { language, t } = useLanguage();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (isLogin) {
        initiateEmailSignIn(auth, email, password);
      } else {
        initiateEmailSignUp(auth, email, password);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#0a0a0c] relative overflow-hidden font-body">
      {/* Background patterns */}
      <div className="absolute inset-0 radar-grid opacity-20 pointer-events-none" />
      <div className="absolute top-0 left-0 w-full h-1 bg-primary/20 animate-scan-line" />
      
      <div className="relative z-10 w-full max-w-md p-4 animate-in fade-in zoom-in duration-500">
        <Card className="bg-black/80 border-border/50 shadow-2xl backdrop-blur-xl rounded-2xl overflow-hidden">
          <CardHeader className="space-y-4 pb-8 border-b border-border/20 pt-8">
            <div className="flex justify-center">
              <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center ring-1 ring-primary/30">
                <Zap className="h-8 w-8 text-primary fill-current animate-pulse" />
              </div>
            </div>
            <div className="text-center space-y-1">
              <Badge variant="outline" className="text-primary border-primary/30 text-[8px] font-black tracking-[0.2em] mb-2 uppercase">
                {t.auth.access}
              </Badge>
              <CardTitle className="text-2xl font-black tracking-tighter uppercase text-white">
                {isLogin ? t.auth.login : t.auth.signup}
              </CardTitle>
              <CardDescription className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
                {t.auth.desc}
              </CardDescription>
            </div>
          </CardHeader>

          <form onSubmit={handleAuth}>
            <CardContent className="space-y-5 pt-8 px-8">
              <div className="space-y-2">
                <Label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground ml-1">{t.auth.email}</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground/40" />
                  <Input 
                    type="email" 
                    placeholder="operator@arkha.ai" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="bg-muted/30 border-border/40 pl-10 h-11 font-black text-sm placeholder:text-muted-foreground/20 focus:ring-primary/20"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground ml-1">{t.auth.password}</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground/40" />
                  <Input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="bg-muted/30 border-border/40 pl-10 h-11 font-black text-sm focus:ring-primary/20"
                  />
                </div>
              </div>
            </CardContent>
            
            <CardFooter className="flex flex-col gap-4 px-8 pb-10 pt-4">
              <Button 
                type="submit" 
                disabled={isLoading}
                className="w-full h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-black uppercase tracking-widest text-xs rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-95"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : isLogin ? (
                  <LogIn className="h-4 w-4 mr-2" />
                ) : (
                  <UserPlus className="h-4 w-4 mr-2" />
                )}
                {isLoading ? t.auth.processing : isLogin ? t.auth.login : t.auth.signup}
              </Button>
              
              <button 
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-[9px] font-black uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors mt-2"
              >
                {isLogin ? t.auth.noAccount : t.auth.hasAccount}
              </button>
            </CardFooter>
          </form>
        </Card>

        <div className="mt-8 text-center flex items-center justify-center gap-4 text-muted-foreground/30">
          <div className="h-px w-8 bg-muted-foreground/20" />
          <span className="text-[8px] font-black tracking-[0.3em] uppercase">ARKHA GLOBAL SECURE CORE v2.5</span>
          <div className="h-px w-8 bg-muted-foreground/20" />
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, badge, description }: any) {
  return (
    <Card className="bg-card border-border shadow-xl overflow-hidden group hover:border-primary/30 transition-all rounded-xl">
      <CardHeader className="flex flex-row items-center justify-between pb-1.5 px-4 pt-4">
        <CardTitle className="text-[8px] font-black uppercase tracking-[0.2em] text-muted-foreground">{title}</CardTitle>
        <div className={`p-1.5 rounded-lg bg-muted ${color} group-hover:scale-110 transition-transform`}>
          <Icon className="h-3.5 w-3.5" />
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        <div className="text-2xl font-black tracking-tighter mb-1.5">{value}</div>
        <div className="flex flex-col gap-1">
          <Badge variant="outline" className={`text-[8px] font-black px-2 py-0 rounded-full border-border bg-muted ${color} uppercase tracking-widest`}>
            {badge}
          </Badge>
          <p className="text-[8px] text-muted-foreground font-black uppercase tracking-widest">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function ArkhaSidebar({ activeTab, onTabChange, orgName, logo, onLogout }: { activeTab: TabType, onTabChange: (tab: TabType) => void, orgName: string, logo: string, onLogout: () => void }) {
  const { t } = useLanguage();
  const menuItems: { icon: any, label: string, tab: TabType }[] = [
    { icon: LayoutDashboard, label: t.sidebar.control, tab: 'control' },
    { icon: ShoppingBag, label: t.sidebar.marketplace, tab: 'marketplace' },
    { icon: FileSearch, label: t.sidebar.agent, tab: 'agent' },
    { icon: Radar, label: t.sidebar.border, tab: 'border' },
    { icon: Activity, label: t.sidebar.audit, tab: 'audit' },
    { icon: AlertTriangle, label: t.sidebar.risk, tab: 'risk' },
    { icon: Palette, label: t.sidebar.branding, tab: 'branding' },
  ];

  return (
    <Sidebar className="bg-background border-r border-border" style={{ "--sidebar-width": "14rem" } as any}>
      <SidebarHeader className="h-14 flex items-center px-4 border-b border-border">
        <div className="flex items-center gap-2 font-black text-lg tracking-tighter overflow-hidden">
          <Zap className="h-4 w-4 text-primary fill-current" />
          <span className="uppercase tracking-tighter truncate">{orgName}</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-3 py-6 space-y-1">
        <SidebarMenu>
          {menuItems.map((item, idx) => (
            <SidebarMenuItem key={idx}>
              <SidebarMenuButton 
                isActive={activeTab === item.tab}
                onClick={() => onTabChange(item.tab)}
                className={`w-full flex items-center gap-3 px-3 h-10 rounded-lg transition-all duration-300 group ${
                  activeTab === item.tab 
                    ? 'bg-primary/10 text-primary' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                <item.icon className={`h-4.5 w-4.5 shrink-0 transition-colors ${activeTab === item.tab ? 'text-primary' : ''}`} />
                <span className={`text-[9px] font-black uppercase tracking-widest ${activeTab === item.tab ? 'text-foreground' : ''}`}>
                  {item.label}
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-4 border-t border-border">
        <Button 
          variant="ghost" 
          onClick={onLogout}
          className="w-full justify-start text-[9px] font-black uppercase tracking-widest text-muted-foreground hover:text-destructive hover:bg-destructive/5 gap-3"
        >
          <LogOut className="h-4 w-4" />
          {t.sidebar.logout}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}