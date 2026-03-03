'use client';

import { useState, useRef, useEffect } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { initiateAnonymousSignIn, initiateEmailSignIn, initiateEmailSignUp } from '@/firebase/non-blocking-login';
import { signOut } from 'firebase/auth';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { 
  Loader2, 
  ShieldCheck, 
  Activity, 
  FileSearch, 
  Zap,
  Globe,
  LayoutDashboard,
  Navigation, 
  CheckCircle2, 
  Camera,
  Upload,
  Scan,
  Sparkles,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Droplets,
  HardHat,
  Verified,
  Eye,
  FileText,
  Sun,
  Moon,
  AlertTriangle,
  History,
  ArrowRight,
  Ship,
  Anchor,
  Clock,
  Radar,
  RefreshCcw,
  Palette,
  LogOut,
  LogIn,
  UserPlus,
  User,
  Wallet,
  Banknote,
  ShieldAlert,
  Handshake,
  Workflow,
  FileCheck,
  ArrowLeft,
  Plus,
  MoreVertical,
  MessageSquare,
  Plane,
  Truck,
  Settings,
  Scale,
  CalendarClock,
  SearchCode,
  MapPin,
  Check
} from "lucide-react";
import { Badge } from '@/components/ui/badge';
import { 
  Sidebar, 
  SidebarContent, 
  SidebarFooter, 
  SidebarHeader, 
  SidebarProvider,
  SidebarTrigger,
  SidebarInset
} from '@/components/ui/sidebar';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { runComplianceAnalysis, type ComplianceOutput } from '@/ai/flows/compliance-agent-flow';
import { getLiveCommodityPrices, type CommodityPrice } from '@/ai/flows/market-data-flow';
import { collection, query, orderBy, limit, doc } from 'firebase/firestore';
import { addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useLanguage } from '@/components/language-context';
import { useTheme } from '@/components/theme-context';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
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
import { ScrollArea } from '@/components/ui/scroll-area';

type TabType = 'control' | 'deals' | 'marketplace' | 'agent' | 'border' | 'audit' | 'branding' | 'payments';
type TransportType = 'MARITIME' | 'AIR' | 'TERRESTRIAL';

export default function ArkhaGlobalApp() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<TabType>('control');
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ComplianceOutput | null>(null);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [livePrices, setLivePrices] = useState<CommodityPrice[]>([]);
  const [isSyncingMarket, setIsSyncingMarket] = useState(false);

  const [orgName, setOrgName] = useState('ARKHA GLOBAL');
  const [primaryColor, setPrimaryColor] = useState('221 83% 53%');

  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentStep, setPaymentStep] = useState(0);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [walletBalance, setWalletBalance] = useState(42895.50);

  const [isRfqOpen, setIsRfqOpen] = useState(false);
  const [selectedCommodity, setSelectedCommodity] = useState<any>(null);
  const [rfqTransport, setRfqTransport] = useState<TransportType>('TERRESTRIAL');
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const dealsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'deals'), orderBy('createdAt', 'desc'), limit(10));
  }, [firestore, user]);
  const { data: deals, isLoading: isDealsLoading } = useCollection(dealsQuery);

  const selectedDeal = deals?.find(d => d.id === selectedDealId);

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
      moq: '25 MT',
      incoterm: 'FOB',
      leadTime: '12-18 days',
      trustScore: 92,
      source: 'LME',
      docs: ['MTC', 'COA']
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
      moq: '1,000 BBL',
      incoterm: 'CIF',
      leadTime: '30 days',
      trustScore: 98,
      source: 'CME',
      docs: ['COA', 'SGS']
    }
  ]);

  useEffect(() => {
    document.documentElement.style.setProperty('--primary', primaryColor);
    document.documentElement.style.setProperty('--sidebar-primary', primaryColor);
  }, [primaryColor]);

  const syncMarketData = async () => {
    setIsSyncingMarket(true);
    try {
      const prices = await getLiveCommodityPrices();
      setLivePrices(prices);
      const updated = commodities.map(c => {
        const liveMatch = prices.find(p => p.id === c.ticker);
        return liveMatch ? { ...c, price: liveMatch.value, unit: liveMatch.unit } : c;
      });
      setCommodities(updated);
    } catch (error) { console.error(error); } finally { setIsSyncingMarket(false); }
  };

  const getTransportIcon = (type?: TransportType) => {
    switch (type) {
      case 'MARITIME': return Ship;
      case 'AIR': return Plane;
      case 'TERRESTRIAL': return Truck;
      default: return Truck;
    }
  };

  const getRequiredDocs = (type: TransportType) => {
    const base = [
      { type: 'CONTRATO', status: 'READY', url: '#' },
      { type: 'FACTURA', status: 'PENDING', url: '#' },
      { type: 'MTC', status: 'PENDING', url: '#' }
    ];
    if (type === 'MARITIME') return [...base, { type: 'BILL OF LADING', status: 'PENDING', url: '#' }];
    if (type === 'AIR') return [...base, { type: 'AIR WAYBILL', status: 'PENDING', url: '#' }];
    return [...base, { type: 'CARTA PORTE', status: 'PENDING', url: '#' }];
  };

  const getMilestones = (type: TransportType) => {
    const base = [
      { label: 'SALIDA PLANTA', status: 'COMPLETE', timestamp: '08:45 AM' },
      { label: 'EN TRÁNSITO', status: 'ACTIVE', timestamp: '-' },
    ];
    if (type === 'MARITIME') return [...base, { label: 'ZARPE PUERTO', status: 'PENDING', timestamp: '-' }, { label: 'ATRAQUE DESTINO', status: 'PENDING', timestamp: '-' }, { label: 'ENTREGA FINAL', status: 'PENDING', timestamp: '-' }];
    if (type === 'AIR') return [...base, { label: 'DESPEGUE', status: 'PENDING', timestamp: '-' }, { label: 'ATERRIZAJE', status: 'PENDING', timestamp: '-' }, { label: 'ENTREGA FINAL', status: 'PENDING', timestamp: '-' }];
    return [...base, { label: 'CRUCE FRONTERA', status: 'PENDING', timestamp: '-' }, { label: 'RECINTO ADUANAL', status: 'PENDING', timestamp: '-' }, { label: 'ENTREGA FINAL', status: 'PENDING', timestamp: '-' }];
  };

  const createDeal = (commodity: any) => {
    if (!user || !firestore) return;
    const newDeal = {
      status: 'NEGOTIATION',
      transportType: rfqTransport,
      commodity: commodity.grade,
      sellerId: commodity.provider,
      buyerId: user.uid,
      amount: parseFloat(commodity.price.replace(',', '')),
      quantity: parseInt(commodity.moq),
      unit: commodity.unit,
      complianceScore: 85,
      riskScore: 5,
      disputeProbability: 12,
      delayProbability: 18,
      inspectionProbability: 5,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      documents: getRequiredDocs(rfqTransport),
      logisticsMilestones: getMilestones(rfqTransport),
      activity: [
        { time: format(new Date(), 'hh:mm a'), user: 'SYSTEM', action: 'DEAL_ROOM_OPENED', desc: `Operación ${rfqTransport} iniciada automáticamente.` },
        { time: format(new Date(), 'hh:mm a'), user: 'ARKHA AI', action: 'DOC_VALIDATED', desc: 'Contrato base validado por inteligencia regional.' }
      ]
    };
    addDocumentNonBlocking(collection(firestore, 'deals'), newDeal);
    setActiveTab('deals');
    setIsRfqOpen(false);
    toast({
      title: "ARKHA DEAL ROOM CREADO",
      description: `Operación ${rfqTransport} para ${commodity.grade} iniciada.`,
    });
  };

  const handlePurchase = (deal: any) => {
    setIsProcessingPayment(true);
    setPaymentStep(0);
    setPaymentSuccess(false);
    const steps = ["VALIDANDO CONTRATO DIGITAL...", "CALCULANDO COMISIÓN DE RED...", "PREPARANDO TRANSFERENCIA SEGURA...", "REGISTRANDO OPERACIÓN EN RED...", "FINALIZANDO LIQUIDACIÓN..."];
    let currentStep = 0;
    const interval = setInterval(() => {
      setPaymentStep(currentStep);
      currentStep++;
      if (currentStep >= steps.length) {
        clearInterval(interval);
        setTimeout(() => {
          setPaymentSuccess(true);
          const newActivity = [
            ...(deal.activity || []),
            { time: format(new Date(), 'hh:mm a'), user: user.email?.split('@')[0]?.toUpperCase() || 'ANONYMOUS', action: 'FUNDS_DEPOSITED', desc: `Depósito de $${deal.amount.toLocaleString()} confirmado en Escrow.` }
          ];
          updateDocumentNonBlocking(doc(firestore, 'deals', deal.id), { 
            status: 'FUNDED', 
            updatedAt: new Date().toISOString(),
            activity: newActivity
          });
          setWalletBalance(prev => prev - deal.amount); 
        }, 800);
      }
    }, 1000);
  };

  const processAnalysis = async (docs: { dataUri: string }[]) => {
    if (!user || !firestore) return;
    setIsAnalyzing(true);
    setAnalysisProgress(0);
    const progressInterval = setInterval(() => {
      setAnalysisProgress(prev => Math.min(prev + 5, 95));
    }, 150);
    try {
      const result = await runComplianceAnalysis({ documents: docs, language: language });
      clearInterval(progressInterval);
      setAnalysisProgress(100);
      setTimeout(() => {
        setAnalysisResult(result);
        setIsAnalyzing(false);
        setIsCameraOpen(false);
        if (selectedDealId) {
          const deal = deals?.find(d => d.id === selectedDealId);
          if (deal) {
            const updatedDocs = deal.documents.map((d: any) => 
              d.type === 'MTC' ? { ...d, status: result.analysis.riskStatus === 'LOW' ? 'VALIDATED' : 'RISK_DETECTED' } : d
            );
            const newActivity = [
              ...(deal.activity || []),
              { time: format(new Date(), 'hh:mm a'), user: 'ARKHA AI', action: 'DOC_ANALYZED', desc: `Análisis de MTC completado. Riesgo: ${result.analysis.riskStatus}.` }
            ];
            updateDocumentNonBlocking(doc(firestore, 'deals', selectedDealId), { 
              documents: updatedDocs,
              activity: newActivity,
              riskScore: result.analysis.riskStatus === 'LOW' ? 2 : 15,
              complianceScore: result.analysis.riskStatus === 'LOW' ? 98 : 75
            });
          }
        }
      }, 800);
    } catch (error) { 
      clearInterval(progressInterval);
      setIsAnalyzing(false); 
      toast({ variant: "destructive", title: "Error de Análisis", description: "Fallo en el motor de visión." });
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

  if (isUserLoading) return <div className="flex items-center justify-center min-h-screen bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!user) return <AuthScreen />;

  const TransportIcon = getTransportIcon(selectedDeal?.transportType);

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background text-foreground font-headline">
        <ArkhaSidebar activeTab={activeTab} onTabChange={(tab) => { setActiveTab(tab); setSelectedDealId(null); }} orgName={orgName} onLogout={() => signOut(auth)} />
        <SidebarInset>
          <header className="flex h-14 items-center justify-between px-6 border-b border-border bg-background/80 backdrop-blur-2xl sticky top-0 z-50">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="hover:text-primary transition-colors" />
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="bg-primary/10 border-primary/20 text-primary text-[9px] font-black tracking-widest px-2 py-0.5 uppercase">ARKHA TOS v3.5</Badge>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-primary" onClick={toggleTheme}>
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </Button>
              <Button variant="ghost" size="sm" className="hover:text-primary text-[9px] font-black uppercase tracking-widest h-8" onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}>
                <Globe className="h-3.5 w-3.5 mr-2" /> {language === 'es' ? 'EN' : 'ES'}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full p-0 border border-border ring-1 ring-primary/20 hover:ring-primary/40 transition-all">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-muted text-primary text-[10px] font-black uppercase">{user.email?.substring(0, 2) || user.uid.substring(0, 2)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 mt-2" align="end">
                  <DropdownMenuLabel className="text-[10px] font-black uppercase tracking-widest text-primary">OPERADOR ACTIVO</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setActiveTab('branding')} className="cursor-pointer text-[10px] font-black uppercase tracking-widest gap-2"><Settings className="h-3.5 w-3.5" /> {t.sidebar.branding}</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => signOut(auth)} className="cursor-pointer text-[10px] font-black uppercase tracking-widest gap-2 text-destructive"><LogOut className="h-3.5 w-3.5" /> {t.sidebar.logout}</DropdownMenuItem>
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
                    <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">{orgName} - TRADE OPERATING SYSTEM</p>
                  </div>
                  <div className="flex gap-3">
                    <Button onClick={() => setActiveTab('deals')} className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 font-black px-6 h-10 rounded-lg shadow-lg group">
                      <Workflow className="h-3.5 w-3.5" />
                      <span className="text-xs">IR A DEAL ROOMS</span>
                    </Button>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-4">
                  <StatCard title="SALUD DE RED" value="99.8%" icon={ShieldCheck} color="text-emerald-500" badge="STABLE" description="ARKHA Network Uptime" />
                  <StatCard title="FONDOS CUSTODIADOS" value={`$${walletBalance.toLocaleString()}`} icon={Banknote} color="text-primary" badge="VERIFIED" description="Digital Settlement Reserve" />
                  <StatCard title="OPERACIONES ACTIVAS" value={deals?.length || 0} icon={Handshake} color="text-cyan-500" badge="LIVE" description="Total Active Deals" />
                  <StatCard title="RIESGO DETECTADO" value="1.2%" icon={ShieldAlert} color="text-red-500" badge="LOW" description="Global Compliance Risk" />
                </div>
              </div>
            )}

            {activeTab === 'deals' && (
              <div className="space-y-6">
                {!selectedDealId ? (
                  <>
                    <Card className="bg-white border-border shadow-xl rounded-2xl p-8 border-none">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <h1 className="text-3xl font-black tracking-tighter uppercase leading-none text-slate-800">{t.deals.title}</h1>
                          <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">{t.deals.desc}</p>
                        </div>
                        <Button onClick={() => setActiveTab('marketplace')} className="bg-primary font-black uppercase text-xs h-11 px-8 rounded-xl shadow-lg shadow-primary/20">
                          NUEVA OPERACIÓN
                        </Button>
                      </div>
                    </Card>

                    {isDealsLoading ? (
                      <div className="flex justify-center py-20"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>
                    ) : deals && deals.length > 0 ? (
                      <div className="grid gap-6">
                        {deals.map((deal) => {
                          const CurrentIcon = getTransportIcon(deal.transportType);
                          return (
                            <Card key={deal.id} className="bg-white border-border shadow-lg rounded-2xl overflow-hidden hover:border-primary/50 transition-all border-none">
                              <div className="p-6 grid gap-6 lg:grid-cols-[1fr_300px_350px]">
                                <div className="space-y-6">
                                  <div className="flex items-start justify-between">
                                    <div className="flex gap-4">
                                      <div className="h-12 w-12 rounded-xl bg-slate-100 flex items-center justify-center">
                                        <CurrentIcon className="h-6 w-6 text-slate-800" />
                                      </div>
                                      <div>
                                        <h3 className="text-xl font-black uppercase tracking-tighter text-slate-800">{deal.commodity}</h3>
                                        <div className="flex gap-3 text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1">
                                          <Badge variant="outline" className="text-[8px] font-black">{deal.transportType}</Badge>
                                          <span>#{deal.id.substring(0, 8).toUpperCase()}</span>
                                          <span>|</span>
                                          <span>PROVIDER: {deal.sellerId}</span>
                                        </div>
                                      </div>
                                    </div>
                                    <Badge className={cn(
                                      "text-[10px] font-black uppercase px-4 py-1.5 rounded-lg",
                                      deal.status === 'FUNDED' ? "bg-emerald-500" : 
                                      deal.status === 'SETTLED' ? "bg-primary" : "bg-orange-500"
                                    )}>
                                      {t.deals.timeline[deal.status.toLowerCase() as keyof typeof t.deals.timeline]}
                                    </Badge>
                                  </div>

                                  <div className="relative pt-6 pb-2">
                                     <div className="absolute top-[2.2rem] left-0 w-full h-1 bg-slate-100 rounded-full" />
                                     <div 
                                       className="absolute top-[2.2rem] left-0 h-1 bg-primary rounded-full transition-all duration-1000" 
                                       style={{ width: `${['NEGOTIATION', 'FUNDED', 'SHIPPING', 'DELIVERED', 'SETTLED'].indexOf(deal.status) * 25}%` }} 
                                     />
                                     <div className="flex justify-between relative z-10">
                                       {['NEGOTIATION', 'FUNDED', 'SHIPPING', 'DELIVERED', 'SETTLED'].map((s, i) => (
                                         <div key={s} className="flex flex-col items-center gap-2 group">
                                           <div className={cn(
                                             "h-6 w-6 rounded-full border-4 transition-all",
                                             ['NEGOTIATION', 'FUNDED', 'SHIPPING', 'DELIVERED', 'SETTLED'].indexOf(deal.status) >= i 
                                               ? "bg-primary border-primary/20" 
                                               : "bg-white border-slate-100"
                                           )}>
                                             {['NEGOTIATION', 'FUNDED', 'SHIPPING', 'DELIVERED', 'SETTLED'].indexOf(deal.status) > i && <CheckCircle2 className="h-full w-full p-0.5 text-white" />}
                                           </div>
                                           <span className={cn(
                                             "text-[8px] font-black uppercase tracking-widest",
                                             ['NEGOTIATION', 'FUNDED', 'SHIPPING', 'DELIVERED', 'SETTLED'].indexOf(deal.status) >= i ? "text-primary" : "text-muted-foreground"
                                           )}>
                                             {t.deals.timeline[s.toLowerCase() as keyof typeof t.deals.timeline]}
                                           </span>
                                         </div>
                                       ))}
                                     </div>
                                  </div>
                                </div>

                                <div className="bg-slate-50 rounded-2xl p-6 space-y-4 border border-slate-100">
                                   <div className="flex items-center gap-3">
                                     <div className="p-2 rounded-lg bg-orange-500/10"><ShieldAlert className="h-4 w-4 text-orange-500" /></div>
                                     <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-800">{t.deals.risk}</h4>
                                   </div>
                                   <div className="space-y-4">
                                      <div className="space-y-1.5">
                                        <div className="flex justify-between items-end">
                                          <span className="text-[9px] font-bold text-muted-foreground uppercase">{t.deals.disputeProb}</span>
                                          <span className="text-xs font-black text-slate-800">{deal.disputeProbability || 0}%</span>
                                        </div>
                                        <Progress value={deal.disputeProbability || 0} className="h-1 bg-slate-200" />
                                      </div>
                                   </div>
                                </div>

                                <div className="bg-slate-900 rounded-2xl p-6 text-white space-y-6 relative overflow-hidden flex flex-col justify-between">
                                  <div className="absolute inset-0 radar-grid opacity-10 pointer-events-none" />
                                  <div className="space-y-1">
                                    <p className="text-[10px] font-black uppercase tracking-widest opacity-60">{t.deals.escrow}</p>
                                    <h2 className="text-3xl font-black tracking-tighter">${deal.amount.toLocaleString()}</h2>
                                    <p className="text-[9px] font-bold text-primary uppercase">LIQUIDACIÓN USD DIGITAL</p>
                                  </div>
                                  <Button onClick={() => setSelectedDealId(deal.id)} className="w-full bg-primary hover:bg-primary/90 font-black uppercase text-[10px] h-10 rounded-xl gap-2">
                                    <Eye className="h-3.5 w-3.5" /> ENTRAR AL DEAL ROOM
                                  </Button>
                                </div>
                              </div>
                            </Card>
                          );
                        })}
                      </div>
                    ) : (
                      <Card className="bg-card border-border shadow-xl rounded-2xl p-20 flex flex-col items-center justify-center text-center space-y-6 border-dashed">
                        <div className="h-20 w-20 rounded-full bg-slate-100 flex items-center justify-center">
                          <Handshake className="h-10 w-10 text-slate-300" />
                        </div>
                        <div className="space-y-2">
                          <h3 className="text-xl font-black uppercase text-slate-800">SIN OPERACIONES ACTIVAS</h3>
                        </div>
                        <Button onClick={() => setActiveTab('marketplace')} className="bg-primary px-8 h-12 rounded-xl font-black uppercase text-xs">MARKETPLACE</Button>
                      </Card>
                    )}
                  </>
                ) : (
                  <div className="space-y-6 animate-in slide-in-from-right duration-500">
                    <div className="flex items-center justify-between bg-white p-6 rounded-2xl shadow-xl border border-slate-100">
                      <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" onClick={() => setSelectedDealId(null)} className="h-10 w-10 rounded-full hover:bg-slate-100">
                          <ArrowLeft className="h-5 w-5" />
                        </Button>
                        <div className="space-y-1">
                          <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-black tracking-tighter uppercase text-slate-800">{selectedDeal?.commodity}</h1>
                            <Badge className="bg-primary text-[10px] font-black uppercase px-3 py-1 rounded-lg">DEAL #{selectedDeal?.id.substring(0, 8).toUpperCase()}</Badge>
                            <Badge variant="outline" className="text-[10px] font-black uppercase flex gap-2">
                              <TransportIcon className="h-3 w-3" /> {selectedDeal?.transportType}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-8">
                         <div className="text-center">
                           <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">MONTO TOTAL</p>
                           <p className="text-xl font-black text-slate-800">${selectedDeal?.amount.toLocaleString()}</p>
                         </div>
                         <div className="h-10 w-px bg-slate-100" />
                         <div className="text-center">
                           <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">COMPLIANCE HEALTH</p>
                           <div className="flex items-center gap-2">
                             <span className={cn("text-xl font-black", (selectedDeal?.complianceScore || 0) > 90 ? "text-emerald-500" : "text-orange-500")}>
                               {selectedDeal?.complianceScore || 0}%
                             </span>
                             <ShieldCheck className={cn("h-4 w-4", (selectedDeal?.complianceScore || 0) > 90 ? "text-emerald-500" : "text-orange-500")} />
                           </div>
                         </div>
                         <Button variant="outline" className="h-10 text-[10px] font-black uppercase tracking-widest gap-2 rounded-xl">
                          <MessageSquare className="h-4 w-4" /> CHAT
                        </Button>
                      </div>
                    </div>

                    {selectedDeal?.status === 'NEGOTIATION' && (
                      <Card className="bg-orange-500 border-none shadow-xl rounded-2xl p-6 text-white overflow-hidden relative">
                        <div className="absolute inset-0 radar-grid opacity-10 pointer-events-none" />
                        <div className="flex items-center justify-between relative z-10">
                          <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-xl bg-white/20 flex items-center justify-center">
                              <ShieldAlert className="h-6 w-6 text-white" />
                            </div>
                            <div className="space-y-1">
                              <h3 className="text-lg font-black uppercase tracking-tighter">ACCIÓN REQUERIDA: FONDEAR OPERACIÓN EN ESCROW</h3>
                              <p className="text-[10px] font-bold opacity-80 uppercase tracking-widest">DEPÓSITO DE SEGURIDAD PARA INICIAR LOGÍSTICA</p>
                            </div>
                          </div>
                          <Button onClick={() => handlePurchase(selectedDeal)} className="bg-white text-orange-600 hover:bg-white/90 font-black uppercase text-xs h-12 px-8 rounded-xl shadow-lg">
                            FONDEAR $ {selectedDeal.amount.toLocaleString()}
                          </Button>
                        </div>
                      </Card>
                    )}

                    <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
                      <div className="space-y-6">
                        
                        <div className="grid grid-cols-2 gap-6">
                          {/* Risk Engine Card */}
                          <Card className="bg-white border-none shadow-xl rounded-2xl overflow-hidden">
                            <CardHeader className="bg-slate-900 text-white py-4 px-6 flex flex-row items-center justify-between">
                              <div className="flex items-center gap-3">
                                <SearchCode className="h-4 w-4 text-primary" />
                                <CardTitle className="text-[10px] font-black uppercase tracking-widest">MOTOR DE RIESGO IA</CardTitle>
                              </div>
                              <Badge variant="outline" className="text-[8px] font-black border-primary/40 text-primary">PREDICTIVE</Badge>
                            </CardHeader>
                            <CardContent className="p-6 space-y-4">
                              <div className="grid gap-4">
                                <div className="space-y-1.5">
                                  <div className="flex justify-between items-end">
                                    <span className="text-[9px] font-bold text-muted-foreground uppercase">PROBABILIDAD DISPUTA</span>
                                    <span className="text-xs font-black">{selectedDeal?.disputeProbability}%</span>
                                  </div>
                                  <Progress value={selectedDeal?.disputeProbability} className="h-1.5 bg-slate-100" />
                                </div>
                                <div className="space-y-1.5">
                                  <div className="flex justify-between items-end">
                                    <span className="text-[9px] font-bold text-muted-foreground uppercase">PROBABILIDAD RETRASO</span>
                                    <span className="text-xs font-black">{selectedDeal?.delayProbability}%</span>
                                  </div>
                                  <Progress value={selectedDeal?.delayProbability} className="h-1.5 bg-slate-100" />
                                </div>
                                <div className="space-y-1.5">
                                  <div className="flex justify-between items-end">
                                    <span className="text-[9px] font-bold text-muted-foreground uppercase">PROBABILIDAD INSPECCIÓN</span>
                                    <span className="text-xs font-black">{selectedDeal?.inspectionProbability}%</span>
                                  </div>
                                  <Progress value={selectedDeal?.inspectionProbability} className="h-1.5 bg-slate-100" />
                                </div>
                              </div>
                            </CardContent>
                          </Card>

                          {/* Logistics Milestones */}
                          <Card className="bg-white border-none shadow-xl rounded-2xl overflow-hidden">
                            <CardHeader className="bg-slate-50 border-b border-slate-100 py-4 px-6">
                              <div className="flex items-center gap-3">
                                <MapPin className="h-4 w-4 text-slate-700" />
                                <CardTitle className="text-[10px] font-black uppercase tracking-widest text-slate-700">HITOS LOGÍSTICOS</CardTitle>
                              </div>
                            </CardHeader>
                            <CardContent className="p-6">
                               <div className="space-y-4">
                                 {(selectedDeal?.logisticsMilestones || getMilestones(selectedDeal?.transportType || 'TERRESTRIAL')).map((m: any, idx: number) => (
                                   <div key={idx} className="flex items-center justify-between">
                                      <div className="flex items-center gap-3">
                                        <div className={cn(
                                          "h-5 w-5 rounded-full flex items-center justify-center",
                                          m.status === 'COMPLETE' ? "bg-emerald-500 text-white" : 
                                          m.status === 'ACTIVE' ? "bg-primary animate-pulse text-white" : "bg-slate-100 text-slate-300"
                                        )}>
                                          {m.status === 'COMPLETE' ? <Check className="h-3 w-3" /> : <div className="h-1.5 w-1.5 rounded-full bg-current" />}
                                        </div>
                                        <span className={cn("text-[10px] font-black uppercase tracking-tight", m.status === 'PENDING' ? "text-slate-400" : "text-slate-700")}>{m.label}</span>
                                      </div>
                                      <span className="text-[9px] font-bold text-muted-foreground uppercase">{m.timestamp}</span>
                                   </div>
                                 ))}
                               </div>
                            </CardContent>
                          </Card>
                        </div>

                        <Card className="bg-white border-none shadow-xl rounded-2xl overflow-hidden">
                          <CardHeader className="bg-slate-50 border-b border-slate-100 py-4 px-6 flex flex-row items-center justify-between">
                            <div className="flex items-center gap-3">
                              <FileCheck className="h-4 w-4 text-slate-700" />
                              <CardTitle className="text-[10px] font-black uppercase tracking-widest text-slate-700">BIBLIOTECA DE DOCUMENTOS ({selectedDeal?.transportType})</CardTitle>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()} className="text-[10px] font-black uppercase text-primary rounded-lg gap-2">
                              <Plus className="h-3.5 w-3.5" /> SUBIR
                            </Button>
                          </CardHeader>
                          <CardContent className="p-0">
                            <Table>
                              <TableHeader className="bg-slate-50/50">
                                <TableRow>
                                  <TableHead className="text-[9px] font-black uppercase tracking-widest">DOCUMENTO</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase tracking-widest">ESTATUS IA</TableHead>
                                  <TableHead className="text-right"></TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedDeal?.documents?.map((doc: any, i: number) => (
                                  <TableRow key={i} className="hover:bg-slate-50/50 border-slate-100">
                                    <TableCell>
                                      <div className="flex items-center gap-3">
                                        <div className="p-2 rounded-lg bg-slate-100"><FileText className="h-4 w-4 text-slate-600" /></div>
                                        <span className="text-[10px] font-black text-slate-800 uppercase">{doc.type}</span>
                                      </div>
                                    </TableCell>
                                    <TableCell>
                                      <Badge variant="outline" className={cn(
                                        "text-[8px] font-black uppercase border-none px-2 py-0.5",
                                        doc.status === 'VALIDATED' || doc.status === 'READY' ? "bg-emerald-50 text-emerald-600" : 
                                        doc.status === 'RISK_DETECTED' ? "bg-red-50 text-red-600" : "bg-slate-100 text-slate-500"
                                      )}>
                                        {doc.status}
                                      </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                      <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="h-4 w-4" /></Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </CardContent>
                        </Card>

                        <Card className="bg-white border-none shadow-xl rounded-2xl overflow-hidden">
                          <CardHeader className="bg-slate-50 border-b border-slate-100 py-4 px-6">
                            <div className="flex items-center gap-3">
                              <Banknote className="h-4 w-4 text-slate-700" />
                              <CardTitle className="text-[10px] font-black uppercase tracking-widest text-slate-700">FLUJO FINANCIERO (ESCROW)</CardTitle>
                            </div>
                          </CardHeader>
                          <CardContent className="p-8">
                            <div className="grid grid-cols-4 gap-4 relative">
                              {[
                                { label: 'ESCROW CREADO', status: 'COMPLETE', icon: Plus },
                                { label: 'FONDOS DEPOSITADOS', status: selectedDeal?.status !== 'NEGOTIATION' ? 'COMPLETE' : 'PENDING', icon: Wallet },
                                { label: 'INSPECCIÓN OK', status: 'PENDING', icon: ShieldCheck },
                                { label: 'LIQUIDACIÓN FINAL', status: 'PENDING', icon: Zap }
                              ].map((step, i) => (
                                <div key={i} className="flex flex-col items-center gap-3 relative z-10">
                                  <div className={cn(
                                    "h-12 w-12 rounded-2xl flex items-center justify-center border-4 transition-all duration-500",
                                    step.status === 'COMPLETE' ? "bg-primary border-primary/20 text-white shadow-lg" : "bg-white border-slate-100 text-slate-300"
                                  )}>
                                    <step.icon className="h-6 w-6" />
                                  </div>
                                  <span className="text-[9px] font-black uppercase tracking-widest text-center leading-tight max-w-[80px]">{step.label}</span>
                                </div>
                              ))}
                              {/* Connector Lines */}
                              <div className="absolute top-6 left-0 w-full h-0.5 bg-slate-100 -z-0" />
                            </div>
                          </CardContent>
                        </Card>
                      </div>

                      <Card className="bg-white border-none shadow-xl rounded-2xl flex flex-col h-[750px]">
                        <CardHeader className="bg-slate-50 border-b border-slate-100 py-4 px-6 flex flex-row items-center justify-between">
                          <div className="flex items-center gap-3">
                            <History className="h-4 w-4 text-slate-700" />
                            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-slate-700">HISTORIAL VIVO DE OPERACIÓN</CardTitle>
                          </div>
                          <Badge className="bg-emerald-500/10 text-emerald-500 text-[8px] font-black uppercase animate-pulse">LIVE TRACK</Badge>
                        </CardHeader>
                        <ScrollArea className="flex-1 p-6">
                          <div className="space-y-8 relative">
                            {selectedDeal?.activity?.map((act: any, i: number) => (
                              <div key={i} className="flex gap-4 relative z-10">
                                <div className={cn(
                                  "h-8 w-8 rounded-lg flex items-center justify-center shrink-0 border shadow-sm",
                                  act.user === 'ARKHA AI' ? "bg-slate-900 text-primary border-slate-800" : "bg-white text-slate-600 border-slate-100"
                                )}>
                                  {act.user === 'ARKHA AI' ? <Zap className="h-4 w-4" /> : <User className="h-4 w-4" />}
                                </div>
                                <div className="space-y-1 pb-2 border-b border-slate-50 w-full">
                                  <div className="flex items-center gap-3">
                                    <span className="text-[9px] font-black text-primary uppercase">{act.user}</span>
                                    <span className="text-[9px] font-bold text-muted-foreground">{act.time}</span>
                                  </div>
                                  <p className="text-xs font-black uppercase text-slate-800 tracking-tight leading-tight">{act.action}</p>
                                  <p className="text-[10px] font-medium text-slate-600 leading-relaxed">{act.desc}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </Card>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'marketplace' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-card p-6 rounded-2xl border border-border shadow-sm">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-black tracking-tighter uppercase">{t.marketplace.title}</h1>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{t.marketplace.desc}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={syncMarketData} disabled={isSyncingMarket} className="border-primary text-primary h-9 font-black text-[9px] px-4 rounded-xl">
                    <RefreshCcw className={cn("h-3 w-3 mr-2", isSyncingMarket && "animate-spin")} />
                    SYNC ARKHA INDEX
                  </Button>
                </div>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {commodities.map((item) => (
                    <Card key={item.id} className="bg-white border-border shadow-xl rounded-2xl overflow-hidden hover:border-primary/50 transition-all group flex flex-col">
                      <div className="h-44 bg-slate-100 relative overflow-hidden">
                        <img src={`https://picsum.photos/seed/${item.ticker}/600/300`} alt={item.ticker} className="w-full h-full object-cover opacity-90" />
                        <div className="absolute top-4 left-4 flex gap-2">
                           <Badge className="bg-slate-900/80 backdrop-blur-md text-white text-[8px] font-black uppercase px-2 py-0.5">{item.grade}</Badge>
                           {item.verified && <Badge className="bg-primary/90 text-white text-[8px] font-black uppercase px-2 py-0.5 flex gap-1"><Verified className="h-2.5 w-2.5" /> VERIFIED</Badge>}
                        </div>
                      </div>

                      <CardContent className="p-6 space-y-6 flex-1 flex flex-col">
                        <div className="flex justify-between items-start">
                           <div className="space-y-1">
                             <p className="text-[8px] font-black text-primary uppercase">{item.source} INDEX</p>
                             <div className="flex items-end gap-2">
                               <span className="text-2xl font-black tracking-tighter leading-none">${item.price}</span>
                               <span className="text-[10px] font-black text-muted-foreground uppercase mb-0.5">{item.unit}</span>
                             </div>
                           </div>
                           <Badge variant="outline" className={cn("text-[9px] font-black px-2 py-0.5 border-none", item.trend === 'up' ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600")}>
                             {item.trend === 'up' ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />} {item.change}
                           </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-4 py-4 border-y border-slate-100">
                           <div className="space-y-1">
                             <p className="text-[7px] font-black text-muted-foreground uppercase">{t.marketplace.moq}</p>
                             <p className="text-[10px] font-black text-slate-800">{item.moq}</p>
                           </div>
                           <div className="space-y-1">
                             <p className="text-[7px] font-black text-muted-foreground uppercase">{t.marketplace.incoterm}</p>
                             <p className="text-[10px] font-black text-slate-800">{item.incoterm}</p>
                           </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-2 mt-auto">
                           <Button variant="outline" onClick={() => { setSelectedCommodity(item); setIsRfqOpen(true); }} className="text-[9px] font-black uppercase h-11 border-slate-200 rounded-xl">
                             {t.marketplace.requestQuote}
                           </Button>
                           <Button onClick={() => { setSelectedCommodity(item); setIsRfqOpen(true); }} className="text-[9px] font-black uppercase h-11 bg-primary shadow-lg shadow-primary/20 rounded-xl gap-2">
                             <Workflow className="h-3.5 w-3.5" /> ABRIR DEAL ROOM
                           </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'agent' && (
              <div className="space-y-6">
                {!isAnalyzing && !analysisResult && (
                  <Card className="bg-card border-border shadow-2xl rounded-3xl overflow-hidden min-h-[500px] flex flex-col items-center justify-center text-center p-12 border-dashed relative">
                    <div className="absolute inset-0 radar-grid opacity-10 pointer-events-none" />
                    <div className="space-y-6 relative z-10">
                      <div className="h-24 w-24 rounded-3xl bg-primary/10 border-2 border-primary/20 flex items-center justify-center mx-auto">
                        <Scan className="h-12 w-12 text-primary animate-pulse" />
                      </div>
                      <div className="space-y-2">
                        <h2 className="text-3xl font-black tracking-tighter uppercase">{t.camera.title}</h2>
                        <p className="text-muted-foreground text-[11px] font-bold uppercase tracking-widest">{t.camera.desc}</p>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                        <Button onClick={() => setIsCameraOpen(true)} className="h-14 px-8 bg-primary text-primary-foreground font-black uppercase rounded-2xl gap-3">
                          <Camera className="h-5 w-5" /> {t.camera.capture}
                        </Button>
                        <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="h-14 px-8 border-border font-black uppercase rounded-2xl gap-3">
                          <Upload className="h-5 w-5" /> {t.branding.upload}
                        </Button>
                      </div>
                    </div>
                  </Card>
                )}
                {isAnalyzing && (
                  <Card className="bg-card shadow-2xl rounded-[2.5rem] p-16 flex flex-col items-center justify-center text-center min-h-[550px]">
                    <div className="space-y-12 w-full max-w-lg">
                      <div className="relative h-56 w-56 mx-auto">
                        <div className="absolute inset-0 rounded-full border-[12px] border-primary/5" />
                        <svg className="absolute inset-0 h-full w-full -rotate-90 transform" viewBox="0 0 100 100">
                          <circle className="text-primary" strokeWidth="4" strokeDasharray="283" strokeDashoffset={283 - (283 * analysisProgress) / 100} strokeLinecap="round" stroke="currentColor" fill="transparent" r="45" cx="50" cy="50" />
                        </svg>
                        <div className="absolute inset-8 rounded-full bg-white shadow-xl flex items-center justify-center">
                          <Zap className="h-16 w-16 text-primary animate-pulse" />
                        </div>
                      </div>
                      <div className="space-y-6">
                        <h3 className="text-xl font-black uppercase tracking-widest text-slate-800">SINCRONIZANDO INTELIGENCIA MULTI-DOCUMENTO...</h3>
                        <Progress value={analysisProgress} className="h-2.5" />
                      </div>
                    </div>
                  </Card>
                )}
                {analysisResult && (
                  <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
                    <div className="space-y-6">
                      <Card className="bg-white border-none shadow-2xl rounded-3xl overflow-hidden">
                        <CardHeader className="bg-slate-50 py-6 px-8 flex flex-row items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Sparkles className="h-5 w-5 text-primary" />
                            <CardTitle className="text-xl font-black tracking-tighter uppercase">INTELIGENCIA EXTRAÍDA</CardTitle>
                          </div>
                          <Badge className="px-4 py-1.5 text-[10px] font-black uppercase bg-emerald-500">RIESGO: {analysisResult.analysis.riskStatus}</Badge>
                        </CardHeader>
                        <CardContent className="p-8 space-y-8">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="text-[9px] font-black uppercase">DESCRIPTION</TableHead>
                                <TableHead className="text-[9px] font-black uppercase">HEAT NUMBER</TableHead>
                                <TableHead className="text-[9px] font-black uppercase text-right">STATUS</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {analysisResult.extractedData.commodities.map((item, idx) => (
                                <TableRow key={idx}>
                                  <TableCell className="text-[10px] font-bold uppercase">{item.description}</TableCell>
                                  <TableCell className="font-mono text-[10px] font-black text-primary">{item.heatNumber || 'N/A'}</TableCell>
                                  <TableCell className="text-right">
                                    <Badge variant="outline" className="text-[8px] font-black uppercase text-emerald-500">VALIDATED</Badge>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                          <div className="p-6 rounded-3xl bg-primary/5 border border-primary/20 flex gap-4">
                            <div className="space-y-1">
                              <p className="text-[10px] font-black uppercase text-primary">RECOMENDACIÓN</p>
                              <p className="text-sm font-bold text-slate-700">{analysisResult.recommendation}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'border' && (
              <div className="space-y-6">
                <Card className="bg-white border-none shadow-xl rounded-2xl p-8">
                  <h1 className="text-3xl font-black tracking-tighter uppercase leading-none text-slate-800">{t.logistics.title}</h1>
                </Card>
                <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
                  <Card className="bg-white border-none shadow-lg rounded-2xl overflow-hidden">
                    <CardHeader className="py-4 px-6 border-b flex flex-row items-center justify-between">
                      <div className="flex items-center gap-3"><Radar className="h-4 w-4 text-primary" /><CardTitle className="text-xs font-black uppercase text-slate-700">{t.logistics.vesselTracker}</CardTitle></div>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                      <div className="p-6 rounded-3xl border border-border/60 bg-slate-50/30">
                        <div className="flex items-start justify-between mb-8">
                          <div className="flex gap-4">
                            <Ship className="h-10 w-10 text-slate-700" />
                            <div className="space-y-1">
                              <h3 className="text-xl font-black uppercase text-slate-800">ARKHA EXPLORER</h3>
                              <Badge className="text-[8px] font-black uppercase bg-emerald-500">EN TRÁNSITO</Badge>
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-4 gap-4">
                          <div className="bg-white p-4 rounded-xl border border-border/40"><p className="text-[7px] font-black uppercase">CARGO</p><p className="text-[10px] font-black">STEEL COILS</p></div>
                          <div className="bg-white p-4 rounded-xl border border-border/40"><p className="text-[7px] font-black uppercase">COMPLIANCE</p><p className="text-[10px] font-black text-emerald-500">99.4%</p></div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === 'audit' && (
              <div className="space-y-6">
                <Card className="bg-white border-none shadow-xl rounded-2xl p-8">
                  <h1 className="text-3xl font-black tracking-tighter uppercase leading-none text-slate-800">{t.sidebar.audit}</h1>
                </Card>
                <div className="grid gap-6 md:grid-cols-3">
                  <StatCard title="TOTAL AUDITADO" value="$1.2M" icon={Scale} color="text-primary" badge="Q1 2024" description="Volumen total procesado" />
                  <StatCard title="SCORE PROMEDIO" value="94.2%" icon={ShieldCheck} color="text-emerald-500" badge="+2.1%" description="Cumplimiento organizacional" />
                  <StatCard title="DISCREPANCIAS" value="14" icon={AlertTriangle} color="text-orange-500" badge="RESOLVED" description="Incidentes detectados" />
                </div>
                <Card className="bg-white border-none shadow-xl rounded-2xl overflow-hidden">
                   <CardHeader className="bg-slate-50 border-b border-slate-100 py-4 px-6 flex flex-row items-center justify-between">
                      <div className="flex items-center gap-3"><History className="h-4 w-4 text-slate-700" /><CardTitle className="text-[10px] font-black uppercase tracking-widest text-slate-700">LOG GLOBAL DE AUDITORÍA</CardTitle></div>
                      <Button variant="outline" size="sm" className="text-[9px] font-black uppercase rounded-lg">EXPORTAR REPORTE</Button>
                   </CardHeader>
                   <CardContent className="p-0">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-[9px] font-black uppercase">ID DEAL</TableHead>
                            <TableHead className="text-[9px] font-black uppercase">COMMODITY</TableHead>
                            <TableHead className="text-[9px] font-black uppercase">FECHA</TableHead>
                            <TableHead className="text-[9px] font-black uppercase">CUMPLIMIENTO</TableHead>
                            <TableHead className="text-[9px] font-black uppercase text-right">AUDITOR</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {deals?.map((deal) => (
                            <TableRow key={deal.id}>
                              <TableCell className="text-[10px] font-bold">#{deal.id.substring(0, 8).toUpperCase()}</TableCell>
                              <TableCell className="text-[10px] font-bold uppercase">{deal.commodity}</TableCell>
                              <TableCell className="text-[10px] font-medium">{format(new Date(deal.createdAt), 'dd/MM/yyyy')}</TableCell>
                              <TableCell>
                                <Badge variant="outline" className="bg-emerald-50 text-emerald-600 border-none font-black text-[8px]">{deal.complianceScore}% OK</Badge>
                              </TableCell>
                              <TableCell className="text-right text-[10px] font-black text-primary">ARKHA AI</TableCell>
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
                </Card>
                <Card className="bg-card border-border shadow-xl rounded-2xl p-8 space-y-6 max-w-md">
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase text-muted-foreground">{t.branding.orgName}</Label>
                      <Input value={orgName} onChange={(e) => setOrgName(e.target.value)} className="font-black h-12" />
                    </div>
                    <div className="space-y-4">
                       <Label className="text-[10px] font-black uppercase text-muted-foreground">{t.branding.brandColor}</Label>
                       <div className="grid grid-cols-5 gap-3">
                         {['221 83% 53%', '24 95% 53%', '142 71% 45%', '222 47% 11%', '262 83% 58%'].map((c) => (
                           <button key={c} onClick={() => setPrimaryColor(c)} className={cn("aspect-square rounded-2xl border-4 transition-all", primaryColor === c ? "border-foreground" : "border-transparent")} style={{ backgroundColor: `hsl(${c})` }} />
                         ))}
                       </div>
                    </div>
                    <Button className="w-full h-12 bg-primary font-black uppercase tracking-widest text-xs rounded-xl">{t.branding.save}</Button>
                </Card>
              </div>
            )}

            {activeTab === 'payments' && (
              <div className="space-y-6">
                <Card className="bg-white border-none shadow-xl rounded-2xl p-8">
                  <h1 className="text-3xl font-black tracking-tighter uppercase leading-none text-slate-800">{t.payments.title}</h1>
                </Card>
                <Card className="bg-slate-900 border-none shadow-2xl rounded-3xl p-8 text-white max-w-sm">
                    <div className="space-y-6">
                      <p className="text-[10px] font-black uppercase opacity-60">{t.payments.balance}</p>
                      <h2 className="text-4xl font-black tracking-tighter">${walletBalance.toLocaleString()}</h2>
                      <p className="text-[10px] font-black uppercase text-primary">LIQUIDACIÓN USD DIGITAL (L2)</p>
                    </div>
                </Card>
              </div>
            )}
          </main>
        </SidebarInset>
      </div>

      <Dialog open={isCameraOpen} onOpenChange={setIsCameraOpen}>
        <DialogContent className="max-w-4xl bg-[#050507] p-0 overflow-hidden rounded-[2.5rem] border-none">
          <div className="relative aspect-video bg-black">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
          </div>
          <div className="p-8 bg-black/40 backdrop-blur-xl flex justify-between items-center">
            <Button onClick={captureImage} disabled={isCapturing} className="h-14 px-10 bg-primary text-primary-foreground font-black uppercase rounded-2xl gap-3">
              {isCapturing ? <Loader2 className="h-5 w-5 animate-spin" /> : <Scan className="h-5 w-5" />} CAPTURAR
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isProcessingPayment} onOpenChange={(open) => !open && !paymentSuccess && setIsProcessingPayment(false)}>
        <DialogContent className="max-w-md bg-slate-950 border-none p-8 rounded-[2rem] text-center">
          {!paymentSuccess ? (
            <div className="space-y-8 py-4">
              <RefreshCcw className="h-12 w-12 text-primary animate-spin mx-auto" />
              <h3 className="text-xl font-black uppercase text-white">PROCESANDO LIQUIDACIÓN</h3>
              <p className="text-[11px] font-black text-primary animate-pulse tracking-widest">
                 {["VALIDANDO CONTRATO DIGITAL...", "CALCULANDO COMISIÓN DE RED...", "PREPARANDO TRANSFERENCIA SEGURA...", "REGISTRANDO OPERACIÓN EN RED...", "FINALIZANDO LIQUIDACIÓN..."][paymentStep]}
              </p>
            </div>
          ) : (
            <div className="space-y-8 py-4">
               <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
               <h3 className="text-2xl font-black uppercase text-white">LIQUIDACIÓN EXITOSA</h3>
               <Button onClick={() => setIsProcessingPayment(false)} className="w-full h-12 bg-primary font-black uppercase tracking-widest text-xs rounded-xl">CERRAR RECIBO</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isRfqOpen} onOpenChange={setIsRfqOpen}>
        <DialogContent className="max-w-xl bg-white p-8 rounded-[2rem] border-none">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black uppercase tracking-tighter">SOLICITUD DE OPERACIÓN (RFQ)</DialogTitle>
            <DialogDescription className="text-[10px] font-bold text-muted-foreground uppercase">ESPECIFIQUE LOS TÉRMINOS PARA EL DEAL ROOM</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground">TIPO DE TRANSPORTE</Label>
              <Select defaultValue={rfqTransport} onValueChange={(v) => setRfqTransport(v as TransportType)}>
                <SelectTrigger className="h-12 font-black">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MARITIME" className="font-bold">🚢 MARÍTIMO (Sea Freight)</SelectItem>
                  <SelectItem value="AIR" className="font-bold">✈️ AÉREO (Air Freight)</SelectItem>
                  <SelectItem value="TERRESTRIAL" className="font-bold">🚛 TERRESTE (Land Transport)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                 <Label className="text-[10px] font-black uppercase text-muted-foreground">CANTIDAD ({selectedCommodity?.unit})</Label>
                 <Input defaultValue={selectedCommodity?.moq} className="font-black h-12" />
               </div>
               <div className="space-y-2">
                 <Label className="text-[10px] font-black uppercase text-muted-foreground">INCOTERM</Label>
                 <Input defaultValue={selectedCommodity?.incoterm} className="font-black h-12" />
               </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsRfqOpen(false)} className="font-black uppercase text-xs h-12 rounded-xl">CANCELAR</Button>
            <Button onClick={() => createDeal(selectedCommodity)} className="bg-primary font-black uppercase text-xs h-12 px-8 rounded-xl shadow-lg shadow-primary/20">CREAR DEAL ROOM</Button>
          </DialogFooter>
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
    const onError = (err: any) => { 
      setIsLoading(false); 
      toast({ variant: "destructive", title: t.auth.error, description: err.message }); 
    };
    if (isLogin) initiateEmailSignIn(auth, email, password, onError);
    else initiateEmailSignUp(auth, email, password, onError);
  };

  const handleAnonymousAuth = () => {
    setIsLoading(true);
    initiateAnonymousSignIn(auth, (err) => {
      setIsLoading(false);
      toast({ variant: "destructive", title: t.auth.error, description: err.message });
    });
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#050507] relative font-headline">
      <div className="absolute inset-0 radar-grid opacity-20 pointer-events-none" />
      <Card className="bg-black/90 border border-white/10 shadow-2xl backdrop-blur-2xl rounded-[2.5rem] w-full max-w-md p-10 relative z-10">
        <div className="text-center space-y-4 mb-10">
           <Zap className="h-12 w-12 text-primary mx-auto animate-pulse" />
           <div className="space-y-1">
             <h1 className="text-3xl font-black text-white uppercase tracking-tighter">{isLogin ? 'ACCESO OPERADOR' : 'REGISTRO ARKHA'}</h1>
             <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Trade Operating System v3.5</p>
           </div>
        </div>
        
        <form onSubmit={handleAuth} className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Email Corporativo</Label>
              <Input 
                type="email" 
                placeholder="nombre@empresa.com" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required 
                className="bg-white/5 border-white/10 text-white font-black h-12 focus:ring-primary focus:border-primary rounded-xl" 
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Contraseña</Label>
              <Input 
                type="password" 
                placeholder="••••••••" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                required 
                className="bg-white/5 border-white/10 text-white font-black h-12 focus:ring-primary focus:border-primary rounded-xl" 
              />
            </div>
          </div>

          <div className="space-y-3 pt-4">
            <Button type="submit" disabled={isLoading} className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-black uppercase text-xs rounded-xl shadow-lg shadow-primary/20">
              {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : (isLogin ? 'INGRESAR AL NÚCLEO' : 'CREAR CUENTA ARKHA')}
            </Button>
            
            <Button 
              type="button" 
              variant="outline" 
              onClick={handleAnonymousAuth} 
              disabled={isLoading}
              className="w-full h-12 border-white/10 bg-transparent text-white font-black uppercase text-xs rounded-xl hover:bg-white/5"
            >
              ACCESO DEMO (INVITADO)
            </Button>
          </div>

          <div className="text-center pt-2">
            <button 
              type="button" 
              onClick={() => setIsLogin(!isLogin)} 
              className="text-[10px] font-black text-muted-foreground hover:text-primary transition-colors uppercase tracking-widest"
            >
              {isLogin ? '¿NO TIENES CUENTA? REGÍSTRATE' : '¿YA TIENES CUENTA? INICIA SESIÓN'}
            </button>
          </div>
        </form>
      </Card>
      
      <div className="absolute bottom-10 text-[9px] font-black text-white/20 uppercase tracking-[0.3em]">
        ARKHA GLOBAL SYSTEMS © 2026 • SECURE PROTOCOL
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, badge, description }: any) {
  return (
    <Card className="bg-card border-border shadow-xl overflow-hidden rounded-2xl p-5 space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-[9px] font-black text-muted-foreground uppercase">{title}</p>
        <div className={cn("p-2 rounded-xl bg-muted", color)}><Icon className="h-4 w-4" /></div>
      </div>
      <div>
        <h2 className="text-3xl font-black tracking-tighter">{value}</h2>
        <Badge variant="outline" className={cn("text-[9px] font-black mt-2 uppercase", color)}>{badge}</Badge>
        <p className="text-[9px] text-muted-foreground font-black uppercase mt-2">{description}</p>
      </div>
    </Card>
  );
}

function ArkhaSidebar({ activeTab, onTabChange, orgName, onLogout }: { activeTab: any, onTabChange: (tab: any) => void, orgName: string, onLogout: () => void }) {
  const { t } = useLanguage();
  const menuItems: { icon: any, label: string, tab: TabType }[] = [
    { icon: LayoutDashboard, label: t.sidebar.control, tab: 'control' },
    { icon: Handshake, label: t.sidebar.deals, tab: 'deals' },
    { icon: ShoppingBag, label: t.sidebar.marketplace, tab: 'marketplace' },
    { icon: FileSearch, label: t.sidebar.agent, tab: 'agent' },
    { icon: Radar, label: t.sidebar.border, tab: 'border' },
    { icon: History, label: t.sidebar.audit, tab: 'audit' },
    { icon: Palette, label: t.sidebar.branding, tab: 'branding' },
    { icon: Banknote, label: t.sidebar.payments, tab: 'payments' },
  ];
  return (
    <Sidebar className="bg-background border-r" style={{ "--sidebar-width": "16rem" } as any}>
      <SidebarHeader className="h-14 flex items-center px-6 border-b">
        <div className="flex items-center gap-3 font-black text-xl uppercase tracking-tighter">
          <Zap className="h-5 w-5 text-primary" />
          <span className="truncate">{orgName}</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-4 py-8 space-y-4">
        {menuItems.map((item, idx) => (
          <button 
            key={idx} 
            onClick={() => onTabChange(item.tab)} 
            className={cn(
              "w-full flex items-center gap-4 px-4 h-14 rounded-2xl transition-all", 
              activeTab === item.tab ? "bg-primary text-white shadow-lg" : "text-muted-foreground hover:bg-muted"
            )}
          >
            <item.icon className="h-5 w-5 shrink-0" />
            <span className="text-[10px] font-black uppercase tracking-widest">{item.label}</span>
          </button>
        ))}
      </SidebarContent>
      <SidebarFooter className="p-6 border-t">
        <Button variant="ghost" onClick={onLogout} className="w-full justify-start text-[10px] font-black uppercase gap-4 text-muted-foreground hover:text-destructive">
          <LogOut className="h-4 w-4" /> {t.sidebar.logout}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
