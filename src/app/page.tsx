'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase } from '@/firebase';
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
  Pencil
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
import { addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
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
  { name: 'ARKHA Original', color: '221 83% 53%' }, // Blue
  { name: 'Ternium Industrial', color: '24 95% 53%' }, // Orange
  { name: 'Alcoa Forest', color: '142 71% 45%' }, // Green
  { name: 'Deep Steel', color: '222 47% 11%' }, // Dark
  { name: 'Royal Logistics', color: '262 83% 58%' }, // Purple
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

const truckMockData = [
  {
    id: 't1',
    id_unit: 'ARK-772-TJ',
    driver: 'Juan P.',
    status: 'IN_TRANSIT',
    appointment: '14:30',
    delay: 'NONE',
    cargo: 'Steel Coils',
    sync: 'READY'
  },
  {
    id: 't2',
    id_unit: 'ARK-891-OT',
    driver: 'M. Gomez',
    status: 'DELAYED',
    appointment: '15:15',
    delay: '+20m',
    cargo: 'Aluminum Pipes',
    sync: 'REPROGRAMMING'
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
  
  const [selectedMtc, setSelectedMtc] = useState<any>(null);
  const [isCertificateOpen, setIsCertificateOpen] = useState(false);
  
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [scanMode, setScanMode] = useState<ScanMode>('AUTO');
  const [isCapturing, setIsCapturing] = useState(false);

  const [livePrices, setLivePrices] = useState<CommodityPrice[]>([]);
  const [isSyncingMarket, setIsSyncingMarket] = useState(false);
  const [lastMarketSync, setLastMarketSync] = useState<Date | null>(null);

  // White Label State
  const [orgName, setOrgName] = useState('ARKHA GLOBAL');
  const [primaryColor, setPrimaryColor] = useState('221 83% 53%');
  const [orgLogo, setOrgLogo] = useState('');
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  // Dynamic CSS Injection for White Labeling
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

  const approveAudit = (auditId: string) => {
    if (!user || !firestore) return;
    const auditRef = doc(firestore, 'users', user.uid, 'complianceAudits', auditId);
    updateDocumentNonBlocking(auditRef, {
      validatedByExpert: true,
      expertNotes: 'Validated for Tijuana Border Entry'
    });
    toast({
      title: "Audit Validated",
      description: "Document signed and verified by expert.",
    });
  };

  if (isUserLoading) return <div className="flex items-center justify-center min-h-screen bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!user) return <LandingPage onStart={() => initiateAnonymousSignIn(auth)} />;

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background text-foreground selection:bg-primary/30">
        <ArkhaSidebar activeTab={activeTab} onTabChange={setActiveTab} orgName={orgName} logo={orgLogo} />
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
                  <div className="space-y-4">
                    <Card className="bg-card border-border shadow-xl rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-4">
                      <div className="p-4 bg-primary/10 rounded-full border border-primary/20">
                        <Award className="h-8 w-8 text-primary" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-xs font-black uppercase tracking-widest">SISTEMA INTEGRAL</h3>
                        <p className="text-[9px] font-bold text-muted-foreground uppercase leading-relaxed">{orgName} - NÚCLEO DE VALIDACIÓN</p>
                      </div>
                      <Button variant="outline" size="sm" className="w-full text-[9px] font-black border-border">
                        DOWNLOAD SYSTEM SPECS
                      </Button>
                    </Card>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'branding' && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <Card className="bg-card border-border shadow-xl rounded-2xl overflow-hidden p-6">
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
                              title={preset.name}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase tracking-widest">{t.branding.logo}</Label>
                        <div className="flex items-center gap-4 p-4 border border-dashed border-border rounded-xl">
                          <Avatar className="h-16 w-16 border-2 border-primary">
                            <AvatarImage src={orgLogo} />
                            <AvatarFallback className="font-black text-lg">{orgName.substring(0, 2)}</AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col gap-2">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="text-[9px] font-black uppercase h-8"
                              onClick={() => toast({ title: "Upload Triggered", description: "Simulating logo upload..." })}
                            >
                              <Upload className="h-3 w-3 mr-2" />
                              {t.branding.upload}
                            </Button>
                            <p className="text-[8px] text-muted-foreground uppercase font-bold">PNG, SVG or JPG. Max 2MB.</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <Button className="w-full bg-primary font-black uppercase tracking-widest text-xs h-12 shadow-xl shadow-primary/20">
                      {t.branding.save}
                    </Button>
                  </Card>

                  <Card className="bg-card border-border shadow-xl rounded-2xl p-6 space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground">{t.branding.preview}</h3>
                    <div className="border border-border rounded-xl overflow-hidden">
                      <div className="h-12 bg-muted flex items-center justify-between px-4 border-b border-border">
                        <div className="flex items-center gap-2">
                          <Zap className="h-3 w-3 text-primary fill-current" />
                          <span className="text-[10px] font-black uppercase tracking-tighter">{orgName}</span>
                        </div>
                        <div className="flex gap-2">
                          <div className="h-2 w-2 rounded-full bg-primary" />
                          <div className="h-2 w-8 rounded-full bg-muted-foreground/20" />
                        </div>
                      </div>
                      <div className="p-6 space-y-4 bg-background min-h-[200px]">
                         <div className="h-4 w-3/4 bg-primary/10 rounded-full" />
                         <div className="grid grid-cols-3 gap-2">
                           <div className="h-16 bg-primary/5 border border-primary/10 rounded-lg flex items-center justify-center">
                             <Zap className="h-4 w-4 text-primary" />
                           </div>
                           <div className="h-16 bg-muted rounded-lg" />
                           <div className="h-16 bg-muted rounded-lg" />
                         </div>
                         <Button className="w-full h-8 bg-primary rounded-lg pointer-events-none" />
                      </div>
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === 'audit' && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col md:flex-row items-center justify-between bg-card p-6 rounded-2xl border border-border gap-4">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-black tracking-tighter uppercase leading-none">{t.sidebar.audit}</h1>
                    <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">REGISTRO HISTÓRICO DE VALIDACIÓN UNIVERSAL</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="h-9 text-[9px] font-black uppercase tracking-widest border-border">
                      <Filter className="h-3.5 w-3.5 mr-2" /> {language === 'es' ? 'FILTRAR' : 'FILTER'}
                    </Button>
                    <Button variant="outline" size="sm" className="h-9 text-[9px] font-black uppercase tracking-widest border-border">
                      <Download className="h-3.5 w-3.5 mr-2" /> {language === 'es' ? 'EXPORTAR' : 'EXPORT'}
                    </Button>
                  </div>
                </div>

                <Card className="bg-card border-border shadow-2xl rounded-2xl overflow-hidden">
                  <CardHeader className="bg-muted/50 border-b border-border py-4">
                    <CardTitle className="text-xs font-black uppercase tracking-widest">HISTORIAL DE OPERACIONES</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader className="bg-muted/30">
                        <TableRow className="border-border">
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">{t.dashboard.date}</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">{t.dashboard.auditId}</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">{t.dashboard.riskLevel}</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">DISCREPANCIAS</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">{t.dashboard.expertStatus}</TableHead>
                          <TableHead className="text-right text-[10px] font-black uppercase tracking-widest">ACCIONES</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {isAuditsLoading ? (
                          <TableRow>
                            <TableCell colSpan={6} className="h-24 text-center">
                              <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                            </TableCell>
                          </TableRow>
                        ) : audits?.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={6} className="h-24 text-center text-muted-foreground text-xs font-bold uppercase">
                              NO SE ENCONTRARON REGISTROS
                            </TableCell>
                          </TableRow>
                        ) : (
                          audits?.map((audit) => (
                            <TableRow key={audit.id} className="border-border hover:bg-muted/30 transition-colors">
                              <TableCell className="text-[10px] font-bold">
                                {audit.timestamp ? format(audit.timestamp.toDate(), 'dd/MM/yy HH:mm') : '--'}
                              </TableCell>
                              <TableCell className="text-[10px] font-black font-mono text-primary">
                                #{audit.id.substring(0, 8).toUpperCase()}
                              </TableCell>
                              <TableCell>
                                <Badge className={cn(
                                  "text-[8px] font-black px-2 py-0",
                                  audit.riskStatus === 'LOW' ? "bg-emerald-500" :
                                  audit.riskStatus === 'MEDIUM' ? "bg-orange-500" : "bg-red-500"
                                )}>
                                  {audit.riskStatus}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-[10px] font-bold">
                                {audit.discrepanciesCount} DETECTADAS
                              </TableCell>
                              <TableCell>
                                {audit.validatedByExpert ? (
                                  <div className="flex items-center gap-1.5 text-emerald-500">
                                    <Verified className="h-3 w-3" />
                                    <span className="text-[9px] font-black uppercase">VALIDADO</span>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-1.5 text-muted-foreground">
                                    <Clock className="h-3 w-3" />
                                    <span className="text-[9px] font-black uppercase">PENDIENTE</span>
                                  </div>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                  {!audit.validatedByExpert && audit.manualReviewRequired && (
                                    <Button 
                                      size="sm" 
                                      onClick={() => approveAudit(audit.id)}
                                      className="h-7 text-[8px] font-black uppercase tracking-widest bg-primary hover:bg-primary/90 text-white"
                                    >
                                      VALIDAR
                                    </Button>
                                  )}
                                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary">
                                    <Eye className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === 'agent' && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col md:flex-row items-center justify-between bg-card p-6 rounded-2xl border border-border gap-4">
                  <div className="space-y-1 text-center md:text-left">
                    <h1 className="text-2xl font-black tracking-tighter uppercase">{t.sidebar.agent}</h1>
                    <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">{t.dashboard.nucleusDesc}</p>
                  </div>
                  <div className="flex gap-3">
                    <Button 
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="border-primary/40 text-primary hover:bg-primary/5 gap-2 font-black px-4 h-10 rounded-lg text-xs"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>UPLOAD</span>
                    </Button>
                    <Button 
                      onClick={() => {
                        setIsCameraOpen(!isCameraOpen);
                        setAnalysisResult(null);
                      }}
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
                        <Zap className="h-5 w-5 text-primary fill-current absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                      </div>
                      <div className="space-y-2 max-w-sm mx-auto">
                        <h3 className="text-sm font-black uppercase tracking-widest">{t.dashboard.syncing}</h3>
                        <Progress value={analysisProgress} className="h-1 bg-muted" />
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tighter">
                          {analysisProgress < 40 ? "EXTRACTING OCR DATA..." : 
                           analysisProgress < 75 ? "CROSS-REFERENCING DOCUMENTS..." : "VALIDATING COMPLIANCE..."}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {isCameraOpen && !isAnalyzing && (
                  <div className="bg-card border border-border rounded-2xl overflow-hidden p-5 space-y-4 shadow-2xl animate-in zoom-in-95 duration-300 max-w-2xl mx-auto">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-1.5 bg-primary/20 rounded-lg border border-primary/30">
                          <Scan className="h-4 w-4 text-primary" />
                        </div>
                        <h2 className="text-sm font-black uppercase tracking-tighter">{t.camera.title}</h2>
                      </div>
                      <div className="flex items-center gap-2">
                        {(['AUTO', 'LETTER', 'A4'] as ScanMode[]).map((mode) => (
                          <button 
                            key={mode}
                            onClick={() => setScanMode(mode)}
                            className={cn(
                              "text-[7px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border transition-all",
                              scanMode === mode 
                                ? "bg-primary border-primary text-primary-foreground" 
                                : "bg-muted border-border text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {mode}
                          </button>
                        ))}
                        <Button variant="ghost" size="icon" onClick={() => setIsCameraOpen(false)} className="hover:text-red-500 h-8 w-8">
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-black ring-1 ring-border">
                      {!isCapturing && (
                        <div className="absolute top-0 left-0 w-full h-[1px] bg-primary/80 shadow-[0_0_15px_rgba(37,99,235,1)] z-20 animate-scan-line" />
                      )}
                      {isCapturing && (
                        <div className="absolute inset-0 bg-white z-50 animate-flash" />
                      )}
                      <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className={cn(
                          "transition-all duration-500 border border-primary/20 border-dashed rounded-lg flex items-center justify-center",
                          scanMode === 'LETTER' ? "w-[75%] h-[85%]" : 
                          scanMode === 'A4' ? "w-[70%] h-[90%]" : "w-[80%] h-[80%]"
                        )}>
                          <Sparkles className="h-5 w-5 text-primary animate-spin-slow" />
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-center">
                      <Button 
                        onClick={captureImage} 
                        disabled={isCapturing}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground font-black px-10 h-12 rounded-xl text-sm gap-2 shadow-xl shadow-primary/20"
                      >
                        {isCapturing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Layers className="h-4 w-4" />}
                        <span>{t.camera.capture}</span>
                      </Button>
                    </div>
                  </div>
                )}

                {analysisResult && !isAnalyzing && (
                  <div className="space-y-6 animate-in fade-in duration-700">
                    <div className="grid gap-6 md:grid-cols-2">
                      <Card className="bg-card border-border shadow-xl overflow-hidden rounded-2xl">
                        <CardHeader className="bg-muted/50 border-b border-border py-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <History className="h-4 w-4 text-primary" />
                              <CardTitle className="text-xs font-black uppercase tracking-widest">{t.results.intelligence}</CardTitle>
                            </div>
                            <Badge className={cn(
                              "font-black text-[9px] px-3",
                              analysisResult.analysis.riskStatus === 'LOW' ? "bg-emerald-500 text-white" :
                              analysisResult.analysis.riskStatus === 'MEDIUM' ? "bg-orange-500 text-white" : "bg-red-500 text-white"
                            )}>
                              {t.results.risk}: {analysisResult.analysis.riskStatus}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="p-6 space-y-6">
                          <div className="space-y-3">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{t.results.entities}</h4>
                            <div className="grid gap-2">
                              {analysisResult.extractedData.entities.map((ent, idx) => (
                                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-muted border border-border">
                                  <div className="flex items-center gap-3">
                                    <div className="p-2 bg-primary/10 rounded-lg">
                                      <Building2 className="h-3.5 w-3.5 text-primary" />
                                    </div>
                                    <span className="text-xs font-black uppercase tracking-tight">{ent.name}</span>
                                  </div>
                                  {ent.taxId && <Badge variant="outline" className="text-[8px] font-bold">{ent.taxId}</Badge>}
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-3">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{t.results.tracking}</h4>
                            <div className="grid gap-2">
                              {analysisResult.extractedData.commodities.map((item, idx) => (
                                <div key={idx} className="p-3 rounded-xl bg-muted border border-border space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-black uppercase">{item.description}</span>
                                    <span className="text-[10px] font-bold">{item.quantity} {item.unit}</span>
                                  </div>
                                  {item.heatNumber && (
                                    <div className="flex items-center gap-2">
                                      <Badge variant="outline" className="text-[8px] font-black text-primary border-primary/20">HEAT: {item.heatNumber}</Badge>
                                      {item.weight && <span className="text-[8px] font-bold text-muted-foreground">{item.weight} KG</span>}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="bg-card border-border shadow-xl overflow-hidden rounded-2xl">
                        <CardHeader className="bg-muted/50 border-b border-border py-4">
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 text-orange-500" />
                            <CardTitle className="text-xs font-black uppercase tracking-widest">{t.results.discrepancy}</CardTitle>
                          </div>
                        </CardHeader>
                        <CardContent className="p-6 space-y-6">
                          {analysisResult.analysis.discrepancies.length === 0 ? (
                            <div className="py-12 text-center space-y-3">
                              <div className="inline-flex p-3 rounded-full bg-emerald-500/10 text-emerald-500">
                                <CheckCircle2 className="h-8 w-8" />
                              </div>
                              <p className="text-sm font-black uppercase tracking-widest">{t.results.zeroDiscrepancies}</p>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {analysisResult.analysis.discrepancies.map((disc, idx) => (
                                <div key={idx} className={cn(
                                  "p-4 rounded-xl border border-dashed space-y-2",
                                  disc.severity === 'ERROR' ? "bg-red-500/5 border-red-500/20" : "bg-orange-500/5 border-orange-500/20"
                                )}>
                                  <div className="flex items-center justify-between">
                                    <Badge className={disc.severity === 'ERROR' ? "bg-red-500" : "bg-orange-500"}>
                                      {disc.severity}
                                    </Badge>
                                    <div className="flex gap-1">
                                      {disc.sourceDocuments.map((doc, i) => (
                                        <Badge key={i} variant="outline" className="text-[7px] font-black uppercase">{doc}</Badge>
                                      ))}
                                    </div>
                                  </div>
                                  <p className="text-xs font-bold leading-relaxed">{disc.issue}</p>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="p-4 rounded-xl bg-primary/5 border border-primary/10 space-y-2">
                            <div className="flex items-center gap-2 text-primary">
                              <Zap className="h-3.5 w-3.5 fill-current" />
                              <h4 className="text-[10px] font-black uppercase tracking-widest">{t.results.recommendation}</h4>
                            </div>
                            <p className="text-xs font-bold leading-relaxed italic">"{analysisResult.recommendation}"</p>
                          </div>

                          <div className="flex items-center justify-between pt-4 border-t border-border">
                            <div className="flex items-center gap-2">
                              <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                              <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{t.results.regional}</span>
                            </div>
                            <span className="text-[10px] font-bold">{analysisResult.analysis.regionalCompliance}</span>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    <div className="flex justify-center gap-4">
                      <Button 
                        variant="outline" 
                        onClick={() => {
                          setAnalysisResult(null);
                          setIsCameraOpen(true);
                        }}
                        className="h-12 px-8 rounded-xl font-black uppercase text-xs tracking-widest border-border"
                      >
                        <Scan className="h-4 w-4 mr-2" />
                        NUEVO ESCANEO
                      </Button>
                      <Button 
                        onClick={() => setIsCertificateOpen(true)}
                        className="h-12 px-8 rounded-xl font-black uppercase text-xs tracking-widest bg-primary hover:bg-primary/90 text-white shadow-xl shadow-primary/20"
                      >
                        <Award className="h-4 w-4 mr-2" />
                        {t.results.downloadCertificate}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'border' && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <Card className="bg-card border-border shadow-xl rounded-2xl overflow-hidden p-6">
                  <h1 className="text-3xl font-black tracking-tighter uppercase leading-none">{t.logistics.title}</h1>
                  <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest mt-2">{t.logistics.desc}</p>
                </Card>

                <div className="grid gap-6 lg:grid-cols-3">
                  <div className="lg:col-span-2 space-y-6">
                    <Card className="bg-card border-border shadow-xl overflow-hidden rounded-2xl">
                      <CardHeader className="bg-muted/50 border-b border-border py-4 flex flex-row items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Ship className="h-4 w-4 text-primary" />
                          <CardTitle className="text-xs font-black uppercase tracking-widest">{t.logistics.vesselTracker}</CardTitle>
                        </div>
                        <Badge variant="outline" className="text-[8px] font-black uppercase tracking-widest bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                          LIVE AIS FEED
                        </Badge>
                      </CardHeader>
                      <CardContent className="p-6 space-y-6">
                        {vesselMockData.map((v) => (
                          <div key={v.id} className="p-5 rounded-xl border border-border bg-muted/30 space-y-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className="p-3 bg-primary/10 rounded-xl border border-primary/20">
                                  <Ship className="h-6 w-6 text-primary" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h3 className="text-xl font-black uppercase tracking-tighter">{v.name}</h3>
                                    <Badge className={cn(
                                      "text-[8px] font-black px-2 py-0.5",
                                      v.geofence === 'INSIDE' ? "bg-emerald-500" : "bg-orange-500"
                                    )}>
                                      {v.status}
                                    </Badge>
                                  </div>
                                  <div className="flex items-center gap-4 mt-1 text-[9px] font-bold text-muted-foreground uppercase">
                                    <span className="flex items-center gap-1"><Navigation className="h-3 w-3" /> {v.lat}, {v.lng}</span>
                                    <span className="flex items-center gap-1"><Zap className="h-3 w-3" /> {v.speed}</span>
                                    <span className="flex items-center gap-1 text-emerald-500"><ShieldCheck className="h-3 w-3" /> {v.compliance}% COMPLIANCE</span>
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">ETA ENSENADA</p>
                                <p className="text-xl font-black text-primary">{v.eta}</p>
                                <Button variant="ghost" size="sm" className="h-6 text-[8px] font-black uppercase mt-1">
                                  <Eye className="h-3 w-3 mr-1" /> DETAILS
                                </Button>
                              </div>
                            </div>
                            
                            <div className="grid grid-cols-4 gap-4 pt-4 border-t border-border">
                              <div>
                                <p className="text-[7px] font-black text-muted-foreground uppercase tracking-widest">NOMBRE DEL BUQUE</p>
                                <p className="text-[10px] font-bold uppercase">{v.name}</p>
                              </div>
                              <div>
                                <p className="text-[7px] font-black text-muted-foreground uppercase tracking-widest">CARGO</p>
                                <p className="text-[10px] font-bold uppercase">{v.cargo}</p>
                              </div>
                              <div>
                                <p className="text-[7px] font-black text-muted-foreground uppercase tracking-widest">SALUD DE CARGA</p>
                                <Progress value={v.compliance} className="h-1.5 mt-1" />
                              </div>
                              <div className="text-right">
                                <p className="text-[7px] font-black text-muted-foreground uppercase tracking-widest">SINCRONIZACIÓN ADUANA</p>
                                <div className="flex items-center justify-end gap-1 text-emerald-500">
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span className="text-[9px] font-black uppercase tracking-widest">{v.sync}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>

                    <Card className="bg-card border-border shadow-xl overflow-hidden rounded-2xl">
                      <CardHeader className="bg-muted/50 border-b border-border py-4">
                        <div className="flex items-center gap-2">
                          <Truck className="h-4 w-4 text-primary" />
                          <CardTitle className="text-xs font-black uppercase tracking-widest">{t.logistics.borderSync}</CardTitle>
                        </div>
                      </CardHeader>
                      <CardContent className="p-0">
                        <Table>
                          <TableHeader className="bg-muted/30">
                            <TableRow className="border-border">
                              <TableHead className="text-[9px] font-black uppercase tracking-widest">{t.logistics.truckId}</TableHead>
                              <TableHead className="text-[9px] font-black uppercase tracking-widest">CONDUCTOR</TableHead>
                              <TableHead className="text-[9px] font-black uppercase tracking-widest">{t.logistics.appointment}</TableHead>
                              <TableHead className="text-right text-[9px] font-black uppercase tracking-widest">STATUS</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {truckMockData.map((truck) => (
                              <TableRow key={truck.id} className="border-border hover:bg-muted/30 transition-colors">
                                <TableCell className="text-[10px] font-black">{truck.id_unit}</TableCell>
                                <TableCell className="text-[10px] font-bold uppercase">{truck.driver}</TableCell>
                                <TableCell className="text-[10px] font-bold">
                                  <div className="flex flex-col">
                                    <span>{truck.appointment}</span>
                                    {truck.delay !== 'NONE' && <span className="text-[8px] text-orange-500 font-black">{truck.delay} DELAY</span>}
                                  </div>
                                </TableCell>
                                <TableCell className="text-right">
                                  <Badge className={cn(
                                    "text-[7px] font-black uppercase",
                                    truck.sync === 'READY' ? "bg-emerald-500" : "bg-primary"
                                  )}>
                                    {truck.sync}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="space-y-6">
                    <Card className="bg-card border-border shadow-xl overflow-hidden rounded-2xl">
                      <CardHeader className="bg-muted/50 border-b border-border py-4">
                        <CardTitle className="text-xs font-black uppercase tracking-widest">MAPA OPERATIVO</CardTitle>
                      </CardHeader>
                      <CardContent className="p-6">
                        <div className="aspect-square bg-muted/40 rounded-2xl border border-border relative flex items-center justify-center overflow-hidden">
                          {/* Minimalist Radar View */}
                          <div className="absolute inset-0 grid grid-cols-6 grid-rows-6 opacity-20 pointer-events-none">
                            {Array.from({ length: 36 }).map((_, i) => (
                              <div key={i} className="border-[0.5px] border-border" />
                            ))}
                          </div>
                          
                          <div className="flex flex-col items-center gap-3 relative z-10">
                            <div className="p-4 bg-primary/10 rounded-full border border-primary/20 shadow-inner">
                              <Anchor className="h-10 w-10 text-primary/60" />
                            </div>
                            <p className="text-[10px] font-black text-primary/40 uppercase tracking-[0.3em]">MODO RADAR ACTIVO</p>
                          </div>
                          
                          {/* Vessel Dots (Blips) */}
                          {vesselMockData.map((v) => (
                            <div 
                              key={v.id} 
                              className="absolute h-3 w-3 bg-primary rounded-full shadow-[0_0_10px_rgba(var(--primary),0.6)] animate-pulse"
                              style={{ left: v.radarPos.x, top: v.radarPos.y }}
                            />
                          ))}
                        </div>
                        
                        <div className="mt-6 space-y-2">
                           <div className="flex items-center justify-between">
                              <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">GEOCERCA ACTIVA</span>
                              <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">CORREDOR OTAY</span>
                           </div>
                           <div className="flex items-center justify-between">
                              <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">LATENCIA AIS</span>
                              <span className="text-[9px] font-black text-primary uppercase tracking-widest">&lt; 2S</span>
                           </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'risk' && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col gap-1 bg-card p-6 rounded-2xl border border-border shadow-xl">
                  <h1 className="text-2xl font-black tracking-tighter uppercase leading-none">{t.sidebar.risk}</h1>
                  <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">MONITOR DE MITIGACIÓN Y SALUD ESTRATÉGICA</p>
                </div>

                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  <Card className="bg-card border-border shadow-xl rounded-2xl overflow-hidden">
                    <CardHeader className="bg-emerald-500/10 border-b border-emerald-500/20 py-4">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-emerald-600" />
                        <CardTitle className="text-xs font-black uppercase tracking-widest text-emerald-700">SALUD DEL SISTEMA</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6 text-center space-y-4">
                      <div className="text-5xl font-black tracking-tighter text-emerald-500">99.4%</div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground leading-tight">
                        INTEGRIDAD DOCUMENTAL GLOBAL <br /> EN EL CORREDOR TIJUANA
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === 'marketplace' && (
              <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="text-2xl font-black tracking-tighter uppercase">{t.marketplace.title}</h1>
                      <div className="flex items-center gap-2">
                        <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">{t.marketplace.desc}</p>
                        {lastMarketSync && (
                          <Badge variant="outline" className="text-[7px] font-black uppercase text-emerald-500 border-emerald-500/20">
                            SYNCED: {format(lastMarketSync, 'HH:mm:ss')}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={syncMarketData}
                      disabled={isSyncingMarket}
                      className="h-8 text-[9px] font-black uppercase tracking-widest border-border bg-card hover:bg-muted"
                    >
                      {isSyncingMarket ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <RefreshCcw className="h-3 w-3 mr-2" />}
                      {isSyncingMarket ? 'SYNCING...' : 'SYNC MARKET'}
                    </Button>
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  {commodities.map((item) => (
                    <Card key={item.id} className="bg-card border-border rounded-2xl overflow-hidden group hover:border-primary/40 transition-all shadow-xl border">
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className="p-3 rounded-xl bg-muted border border-border group-hover:scale-105 transition-all duration-500">
                              <item.icon className="h-6 w-6" style={{ color: item.color }} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="text-lg font-black uppercase tracking-tighter">{t[item.name.split('.')[0]][item.name.split('.')[1]]}</h3>
                                {item.verified && <Verified className="h-3.5 w-3.5 text-primary" />}
                                {item.isLive && (
                                  <Badge className="bg-emerald-500 text-white animate-pulse text-[6px] font-black px-1.5 h-3.5 border-none">
                                    LIVE MARKET
                                  </Badge>
                                )}
                              </div>
                              <div className="flex flex-col gap-1 mt-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">{t.marketplace.provider}:</span>
                                  <span className="text-[9px] font-bold">{item.provider}</span>
                                  <div className="flex items-center gap-1">
                                    <Star className="h-2 w-2 fill-primary text-primary" />
                                    <span className="text-[8px] font-black text-primary">{item.reputation}</span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3">
                                  <Badge variant="outline" className="text-[7px] font-black uppercase tracking-widest border-border text-muted-foreground">{item.grade}</Badge>
                                  <div className="flex items-center gap-1 text-[7px] font-black text-muted-foreground uppercase">
                                    <MapPin className="h-2 w-2" />
                                    {item.location}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xl font-black tracking-tighter">${item.price} <span className="text-[10px] text-muted-foreground">/{item.unit}</span></div>
                            <div className={cn(
                              "flex items-center justify-end gap-1 text-[9px] font-black uppercase tracking-widest mt-0.5",
                              item.trend === 'up' ? "text-emerald-500" : "text-red-500"
                            )}>
                              {item.trend === 'up' ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
                              {item.change}
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 p-3 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Package className="h-3.5 w-3.5 text-primary" />
                            <div>
                              <p className="text-[7px] font-black text-primary uppercase tracking-widest">{t.marketplace.inventory}</p>
                              <p className="text-[10px] font-bold">{item.stock}</p>
                            </div>
                          </div>
                          <div className="flex flex-col items-end">
                            <div className="flex items-center gap-1.5 text-emerald-500">
                              <ShieldCheck className="h-3 w-3" />
                              <span className="text-[7px] font-black uppercase tracking-widest">{t.marketplace.complianceLinked}</span>
                            </div>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => setSelectedMtc(item)}
                              className="h-4 px-1 text-[7px] font-black uppercase tracking-widest text-primary hover:text-primary-foreground hover:bg-primary mt-1"
                            >
                              <Eye className="h-2.5 w-2.5 mr-1" />
                              {t.marketplace.viewMtc}
                            </Button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 mt-4">
                          <Button 
                            variant="outline" 
                            className="rounded-lg h-9 font-black uppercase text-[9px] tracking-widest border-border hover:bg-muted"
                            onClick={() => toast({ title: "RFQ Sent", description: "Request for Quotation sent to provider." })}
                          >
                            {t.marketplace.requestQuote}
                          </Button>
                          <Button 
                            className="rounded-lg h-9 font-black uppercase text-[9px] tracking-widest bg-primary hover:bg-primary/90 text-primary-foreground"
                            onClick={() => toast({ title: "Order Initiated", description: "Direct buy transaction triggered." })}
                          >
                            {t.marketplace.buyNow}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <Dialog open={!!selectedMtc} onOpenChange={() => setSelectedMtc(null)}>
                  <DialogContent className="bg-card border-border max-w-sm rounded-2xl shadow-2xl">
                    <DialogHeader>
                      <DialogTitle className="text-lg font-black uppercase tracking-tighter flex items-center gap-2">
                        <FileText className="h-4 w-4 text-primary" />
                        {t.marketplace.mtcTitle}
                      </DialogTitle>
                    </DialogHeader>
                    {selectedMtc && (
                      <div className="space-y-4 py-2">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="p-3 bg-muted border border-border rounded-xl">
                            <p className="text-[7px] font-black text-primary uppercase tracking-widest">{t.marketplace.heatNumber}</p>
                            <p className="text-sm font-black">{selectedMtc.mtcData.heat}</p>
                          </div>
                          <div className="p-3 bg-muted border border-border rounded-xl">
                            <p className="text-[7px] font-black text-primary uppercase tracking-widest">{t.marketplace.standard}</p>
                            <p className="text-sm font-black">{selectedMtc.mtcData.standard}</p>
                          </div>
                        </div>
                        <Alert className="bg-emerald-500/5 border-emerald-500/20 rounded-xl py-2">
                          <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                          <AlertTitle className="text-emerald-500 font-black uppercase tracking-widest text-[8px]">VERIFIED</AlertTitle>
                          <AlertDescription className="text-emerald-500/60 text-[7px] font-bold uppercase">
                            Technical requirements met. Validated by {orgName} Core.
                          </AlertDescription>
                        </Alert>
                      </div>
                    )}
                  </DialogContent>
                </Dialog>
              </div>
            )}
          </main>
          
          <Dialog open={isCertificateOpen} onOpenChange={setIsCertificateOpen}>
            <DialogContent className="max-w-xl p-0 overflow-hidden border-none bg-transparent shadow-none">
              <Card className="bg-white text-slate-900 border-[12px] border-slate-100 rounded-none shadow-2xl overflow-hidden relative">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-primary/5 rounded-tr-full pointer-events-none" />
                
                <CardHeader className="text-center pt-10 pb-6 border-b border-slate-100 relative">
                  <div className="flex justify-center mb-4">
                    <div className="p-3 bg-primary rounded-xl">
                      <Zap className="h-8 w-8 text-white fill-current" />
                    </div>
                  </div>
                  <CardTitle className="text-2xl font-black tracking-tighter uppercase leading-none text-slate-900">
                    {t.certificate.title}
                  </CardTitle>
                  <p className="text-[10px] font-black tracking-[0.3em] text-primary uppercase mt-2">
                    {t.certificate.subtitle}
                  </p>
                </CardHeader>
                
                <CardContent className="p-10 space-y-8">
                  <div className="grid grid-cols-2 gap-8">
                    <div className="space-y-1">
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{t.certificate.issuedTo}</p>
                      <p className="text-sm font-black uppercase tracking-tight">{orgName}</p>
                    </div>
                    <div className="space-y-1 text-right">
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{t.certificate.validUntil}</p>
                      <p className="text-sm font-black uppercase tracking-tight">{format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'dd/MM/yyyy')}</p>
                    </div>
                  </div>

                  <div className="p-6 bg-slate-50 border border-slate-100 rounded-xl space-y-4">
                    <h4 className="text-[9px] font-black text-primary uppercase tracking-widest border-b border-slate-200 pb-2">
                      {t.certificate.technicalData}
                    </h4>
                    <div className="grid grid-cols-2 gap-y-4 gap-x-6">
                      <div className="space-y-0.5">
                        <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest">COMMODITY</p>
                        <p className="text-[10px] font-black uppercase">{analysisResult?.extractedData.commodities[0]?.description || 'STEEL_PRODUCT'}</p>
                      </div>
                      <div className="space-y-0.5 text-right">
                        <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest">HEAT_NUMBER</p>
                        <p className="text-[10px] font-black font-mono text-primary">{analysisResult?.extractedData.commodities[0]?.heatNumber || 'HT-NUCLEUS-001'}</p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest">COMPLIANCE_STATUS</p>
                        <div className="flex items-center gap-1.5 text-emerald-600">
                          <CheckCircle2 className="h-3 w-3" />
                          <span className="text-[10px] font-black uppercase">FULL_COMPLIANCE</span>
                        </div>
                      </div>
                      <div className="space-y-0.5 text-right">
                        <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest">REGIONAL_INTEGRITY</p>
                        <p className="text-[10px] font-black uppercase">OTAY_MESA_APPROVED</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-6">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-slate-900 text-white rounded-lg">
                        <Fingerprint className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest">{t.certificate.seal}</p>
                        <p className="text-[8px] font-mono text-slate-600 break-all max-w-[180px]">{orgName.substring(0, 3)}-SEC-0x{Math.random().toString(16).substring(2, 10).toUpperCase()}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1 opacity-20 rotate-12">
                      <div className="w-16 h-16 border-4 border-emerald-500 rounded-full flex items-center justify-center">
                        <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                      </div>
                      <span className="text-[7px] font-black text-emerald-500 uppercase tracking-widest">VERIFIED</span>
                    </div>
                  </div>
                </CardContent>
                <div className="bg-slate-900 p-4 flex justify-center gap-4">
                  <Button size="sm" onClick={() => window.print()} className="bg-white text-slate-900 hover:bg-slate-100 font-black text-[9px] uppercase tracking-widest h-8 px-6">
                    <Download className="h-3 w-3 mr-2" /> PRINT CERTIFICATE
                  </Button>
                  <Button size="sm" onClick={() => setIsCertificateOpen(false)} variant="ghost" className="text-white hover:bg-white/10 font-black text-[9px] uppercase tracking-widest h-8 px-6">
                    CLOSE
                  </Button>
                </div>
              </Card>
            </DialogContent>
          </Dialog>
        </SidebarInset>
      </div>
    </SidebarProvider>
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

function ArkhaSidebar({ activeTab, onTabChange, orgName, logo }: { activeTab: TabType, onTabChange: (tab: TabType) => void, orgName: string, logo: string }) {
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
          {logo ? (
            <img src={logo} className="h-6 w-6 object-contain" alt="Logo" />
          ) : (
            <Zap className="h-4 w-4 text-primary fill-current" />
          )}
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
                    ? 'bg-primary/10 text-primary shadow-sm' 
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
      <SidebarFooter className="px-4 py-6 border-t border-border">
        <div className="p-3 rounded-lg bg-muted border border-border space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-1 h-1 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse" />
            <span className="text-[8px] font-black uppercase tracking-widest">{t.sidebar.globalOps}</span>
          </div>
          <p className="text-[7px] font-bold text-muted-foreground uppercase tracking-widest leading-relaxed">{t.sidebar.status}</p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function LandingPage({ onStart }: { onStart: () => void }) {
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground selection:bg-primary/30 font-body transition-colors border-none">
      <nav className="w-full flex items-center justify-between h-16 px-8 lg:px-12 sticky top-0 bg-background/90 backdrop-blur-md z-50 border-b border-border">
        <div className="flex items-center gap-2 font-black text-xl tracking-tighter">
          <Zap className="h-5 w-5 text-primary fill-current" />
          <span>ARKHA</span>
        </div>

        <div className="hidden md:flex items-center gap-8">
          <button onClick={onStart} className="text-[8px] font-black uppercase tracking-widest text-muted-foreground hover:text-foreground transition-all">{t.nav.marketplace}</button>
          <button onClick={onStart} className="text-[8px] font-black uppercase tracking-widest text-muted-foreground hover:text-foreground transition-all">{t.nav.rfqs}</button>
          <button onClick={onStart} className="text-[8px] font-black uppercase tracking-widest text-muted-foreground hover:text-foreground transition-all">{t.nav.suppliers}</button>
        </div>

        <div className="flex items-center gap-4">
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
            className="hover:text-primary text-[8px] font-black uppercase tracking-widest h-8"
            onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}
          >
            <Globe className="h-3 w-3 mr-2" />
            <span>{language === 'es' ? 'EN' : 'ES'}</span>
          </Button>
          <Button 
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-black rounded-lg px-5 h-9 shadow-lg shadow-primary/10 text-[8px] uppercase tracking-widest" 
            onClick={onStart}
          >
            {t.nav.activate}
          </Button>
        </div>
      </nav>

      <main className="flex-1 container mx-auto px-8 lg:px-12 py-12 lg:py-16">
        <div className="max-w-3xl mb-16 space-y-6 animate-in fade-in slide-in-from-bottom-6 duration-1000">
          <Badge variant="outline" className="text-primary border-primary/20 bg-primary/5 px-3 py-0.5 font-black text-[8px] tracking-[0.2em] uppercase rounded-full">
            {t.hero.badge}
          </Badge>
          <h1 className="text-4xl lg:text-7xl font-black tracking-tighter leading-tight uppercase">
            {t.hero.title1} <br />
            <span className="text-primary">{t.hero.title2}</span>
          </h1>
          <p className="text-sm lg:text-base text-muted-foreground max-w-lg font-bold leading-relaxed">
            {t.hero.desc}
          </p>
          <Button onClick={onStart} className="h-12 px-8 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-black uppercase tracking-widest shadow-xl shadow-primary/20 text-xs">
            {t.nav.activate}
          </Button>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <FeatureCard title={t.features.agent.title} desc={t.features.agent.desc} icon={<FileSearch className="h-4 w-4 text-primary" />} />
          <FeatureCard title={t.features.risk.title} desc={t.features.risk.desc} icon={<ShieldCheck className="h-4 w-4 text-primary" />} />
          <FeatureCard title={t.features.ops.title} desc={t.features.ops.desc} icon={<Zap className="h-4 w-4 text-primary" />} />
        </div>
      </main>

      <footer className="border-t border-border py-8 bg-background">
        <div className="container mx-auto px-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2 font-black text-base">
            <Zap className="h-3.5 w-3.5 text-primary fill-current" />
            <span>ARKHA GLOBAL</span>
          </div>
          <p className="text-muted-foreground text-[7px] font-black uppercase tracking-[0.3em]">
            © 2026 ARKHA GLOBAL. TIJUANA - OTAY MESA - ENSENADA.
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ title, desc, icon }: any) {
  return (
    <div className="p-6 rounded-xl bg-card border border-border hover:border-primary/20 transition-all duration-500 cursor-pointer flex flex-col gap-3 shadow-sm group">
      <div className="p-2.5 bg-muted w-fit rounded-lg group-hover:bg-primary/10 transition-colors">{icon}</div>
      <div className="space-y-1">
        <h3 className="text-lg font-black uppercase tracking-tight">{title}</h3>
        <p className="text-xs leading-relaxed font-bold text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}
