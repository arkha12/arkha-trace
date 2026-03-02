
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
  Calendar,
  Handshake,
  Workflow,
  FileCheck,
  ArrowLeft,
  Plus,
  MoreVertical,
  ChevronRight,
  ShieldQuestion,
  MessageSquare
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

type TabType = 'control' | 'deals' | 'marketplace' | 'agent' | 'border' | 'branding' | 'payments';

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
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Queries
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

  const createDeal = (commodity: any) => {
    if (!user || !firestore) return;
    const newDeal = {
      status: 'NEGOTIATION',
      commodity: commodity.grade,
      sellerId: commodity.provider,
      buyerId: user.uid,
      amount: parseFloat(commodity.price.replace(',', '')),
      quantity: parseInt(commodity.moq),
      unit: commodity.unit,
      riskScore: 5,
      disputeProbability: 12,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      documents: [
        { type: 'CONTRATO', status: 'READY', url: '#' },
        { type: 'MTC', status: 'PENDING', url: '#' },
        { type: 'PACKING LIST', status: 'PENDING', url: '#' },
        { type: 'FACTURA', status: 'PENDING', url: '#' }
      ],
      activity: [
        { time: '12:02 PM', user: 'SYSTEM', action: 'DEAL_ROOM_OPENED', desc: 'Operación iniciada automáticamente.' },
        { time: '12:05 PM', user: 'ARKHA AI', action: 'DOC_VALIDATED', desc: 'Contrato base validado por inteligencia regional.' }
      ]
    };
    addDocumentNonBlocking(collection(firestore, 'deals'), newDeal);
    setActiveTab('deals');
    setIsRfqOpen(false);
    toast({
      title: "ARKHA DEAL ROOM CREADO",
      description: `Operación iniciada para ${commodity.grade} con ${commodity.provider}.`,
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
            { time: format(new Date(), 'hh:mm a'), user: user.email?.split('@')[0].toUpperCase(), action: 'FUNDS_DEPOSITED', desc: `Depósito de $${deal.amount.toLocaleString()} confirmado en Escrow.` }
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
              riskScore: result.analysis.riskStatus === 'LOW' ? 2 : 15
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
                      <AvatarFallback className="bg-muted text-primary text-[10px] font-black uppercase">{user.email?.substring(0, 2)}</AvatarFallback>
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
                        {deals.map((deal) => (
                          <Card key={deal.id} className="bg-white border-border shadow-lg rounded-2xl overflow-hidden hover:border-primary/50 transition-all border-none">
                            <div className="p-6 grid gap-6 lg:grid-cols-[1fr_300px_350px]">
                              <div className="space-y-6">
                                <div className="flex items-start justify-between">
                                  <div className="flex gap-4">
                                    <div className="h-12 w-12 rounded-xl bg-slate-100 flex items-center justify-center">
                                      <Handshake className="h-6 w-6 text-slate-800" />
                                    </div>
                                    <div>
                                      <h3 className="text-xl font-black uppercase tracking-tighter text-slate-800">{deal.commodity}</h3>
                                      <div className="flex gap-3 text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1">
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
                                        <span className="text-xs font-black text-slate-800">{deal.disputeProbability}%</span>
                                      </div>
                                      <Progress value={deal.disputeProbability} className="h-1 bg-slate-200" />
                                    </div>
                                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                                       <div className="flex items-center gap-2 text-[9px] font-black text-emerald-500 uppercase">
                                         <CheckCircle2 className="h-3 w-3" /> CUMPLIMIENTO REGIONAL VALIDADO
                                       </div>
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
                                <div className="flex gap-2">
                                  <Button onClick={() => setSelectedDealId(deal.id)} className="w-full bg-primary hover:bg-primary/90 font-black uppercase text-[10px] h-10 rounded-xl gap-2">
                                    <Eye className="h-3.5 w-3.5" /> ENTRAR AL DEAL ROOM
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <Card className="bg-card border-border shadow-xl rounded-2xl p-20 flex flex-col items-center justify-center text-center space-y-6 border-dashed">
                        <div className="h-20 w-20 rounded-full bg-slate-100 flex items-center justify-center">
                          <Handshake className="h-10 w-10 text-slate-300" />
                        </div>
                        <div className="space-y-2">
                          <h3 className="text-xl font-black uppercase text-slate-800">SIN OPERACIONES ACTIVAS</h3>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Inicia un Deal desde el Marketplace para activar tu centro de control.</p>
                        </div>
                        <Button onClick={() => setActiveTab('marketplace')} className="bg-primary px-8 h-12 rounded-xl font-black uppercase text-xs">MARKETPLACE</Button>
                      </Card>
                    )}
                  </>
                ) : (
                  // DEEP DEAL ROOM VIEW
                  <div className="space-y-6 animate-in slide-in-from-right duration-500">
                    <div className="flex items-center justify-between bg-white p-6 rounded-2xl shadow-xl">
                      <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" onClick={() => setSelectedDealId(null)} className="h-10 w-10 rounded-full hover:bg-slate-100">
                          <ArrowLeft className="h-5 w-5" />
                        </Button>
                        <div className="space-y-1">
                          <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-black tracking-tighter uppercase text-slate-800">{selectedDeal?.commodity}</h1>
                            <Badge className="bg-primary text-[10px] font-black uppercase px-3 py-1 rounded-lg">DEAL #{selectedDeal?.id.substring(0, 8).toUpperCase()}</Badge>
                          </div>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">PROVEEDOR: {selectedDeal?.sellerId} • COMPRADOR: {user.email?.split('@')[0].toUpperCase()}</p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <Button variant="outline" className="h-10 text-[10px] font-black uppercase tracking-widest gap-2 rounded-xl border-slate-200">
                          <MessageSquare className="h-4 w-4" /> CHAT DE TRATO
                        </Button>
                        <Button className="h-10 bg-primary text-[10px] font-black uppercase tracking-widest gap-2 rounded-xl shadow-lg shadow-primary/20">
                          <Download className="h-4 w-4" /> DESCARGAR CONTRATO
                        </Button>
                      </div>
                    </div>

                    {/* BLOQUE 4: ACCIONES CRÍTICAS */}
                    {selectedDeal?.status === 'NEGOTIATION' && (
                      <Card className="bg-orange-500 border-none shadow-xl rounded-2xl p-6 text-white">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-xl bg-white/20 flex items-center justify-center animate-pulse">
                              <ShieldAlert className="h-6 w-6 text-white" />
                            </div>
                            <div className="space-y-1">
                              <h3 className="text-lg font-black uppercase tracking-tighter">ACCIÓN REQUERIDA: FONDEAR OPERACIÓN</h3>
                              <p className="text-[10px] font-bold uppercase opacity-80">La negociación ha sido validada por ARKHA AI. Se requiere el depósito en Escrow para proceder.</p>
                            </div>
                          </div>
                          <Button onClick={() => handlePurchase(selectedDeal)} className="bg-white text-orange-600 hover:bg-white/90 font-black uppercase text-xs h-12 px-8 rounded-xl">
                            FONDEAR $ {selectedDeal.amount.toLocaleString()}
                          </Button>
                        </div>
                      </Card>
                    )}

                    <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
                      <div className="space-y-6">
                        {/* BLOQUE 2: DOCUMENTOS CENTRALIZADOS */}
                        <Card className="bg-white border-none shadow-xl rounded-2xl overflow-hidden">
                          <CardHeader className="bg-slate-50 border-b border-slate-100 py-4 px-6 flex flex-row items-center justify-between">
                            <div className="flex items-center gap-3">
                              <FileCheck className="h-4 w-4 text-slate-700" />
                              <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-700">BIBLIOTECA DE DOCUMENTOS DEL DEAL</CardTitle>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()} className="text-[10px] font-black uppercase text-primary hover:bg-primary/5 rounded-lg gap-2">
                              <Plus className="h-3.5 w-3.5" /> SUBIR DOCUMENTO
                            </Button>
                          </CardHeader>
                          <CardContent className="p-0">
                            <Table>
                              <TableHeader className="bg-slate-50/50">
                                <TableRow>
                                  <TableHead className="text-[9px] font-black uppercase tracking-widest">DOCUMENTO</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase tracking-widest">ESTATUS IA</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase tracking-widest">FECHA</TableHead>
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
                                        "text-[8px] font-black uppercase border-none px-2",
                                        doc.status === 'VALIDATED' || doc.status === 'READY' ? "bg-emerald-50 text-emerald-600" : 
                                        doc.status === 'PENDING' ? "bg-slate-100 text-slate-500" : "bg-red-50 text-red-600"
                                      )}>
                                        {doc.status === 'VALIDATED' || doc.status === 'READY' ? <CheckCircle2 className="h-2.5 w-2.5 mr-1" /> : 
                                         doc.status === 'PENDING' ? <Clock className="h-2.5 w-2.5 mr-1" /> : <AlertTriangle className="h-2.5 w-2.5 mr-1" />}
                                        {doc.status}
                                      </Badge>
                                    </TableCell>
                                    <TableCell className="text-[9px] font-bold text-muted-foreground">OCT 24, 2023</TableCell>
                                    <TableCell className="text-right">
                                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full"><MoreVertical className="h-4 w-4" /></Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </CardContent>
                        </Card>

                        {/* BLOQUE 3: ESCROW TIMELINE VISUAL */}
                        <Card className="bg-white border-none shadow-xl rounded-2xl overflow-hidden">
                          <CardHeader className="bg-slate-50 border-b border-slate-100 py-4 px-6">
                            <div className="flex items-center gap-3">
                              <Wallet className="h-4 w-4 text-slate-700" />
                              <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-700">FLUJO FINANCIERO (ESCROW)</CardTitle>
                            </div>
                          </CardHeader>
                          <CardContent className="p-8">
                            <div className="grid grid-cols-4 gap-4 relative">
                              <div className="absolute top-5 left-0 w-full h-0.5 bg-slate-100 -z-0" />
                              {[
                                { label: 'ESCROW CREADO', status: 'COMPLETE', icon: Plus },
                                { label: 'FONDOS DEPOSITADOS', status: selectedDeal?.status !== 'NEGOTIATION' ? 'COMPLETE' : 'PENDING', icon: Banknote },
                                { label: 'INSPECCIÓN APROBADA', status: 'PENDING', icon: ShieldCheck },
                                { label: 'LIQUIDACIÓN FINAL', status: 'PENDING', icon: Zap }
                              ].map((step, i) => (
                                <div key={i} className="flex flex-col items-center gap-3 relative z-10">
                                  <div className={cn(
                                    "h-10 w-10 rounded-full flex items-center justify-center border-4 transition-all duration-700",
                                    step.status === 'COMPLETE' ? "bg-primary border-primary/20 text-white" : "bg-white border-slate-100 text-slate-300 shadow-inner"
                                  )}>
                                    <step.icon className="h-5 w-5" />
                                  </div>
                                  <span className={cn(
                                    "text-[9px] font-black uppercase tracking-widest text-center max-w-[80px]",
                                    step.status === 'COMPLETE' ? "text-primary" : "text-slate-400"
                                  )}>{step.label}</span>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                          <CardFooter className="bg-slate-900 p-6 text-white flex justify-between items-center">
                            <div className="space-y-1">
                              <p className="text-[9px] font-black text-primary uppercase">BALANCE ACTUAL EN CUSTODIA</p>
                              <p className="text-2xl font-black">${selectedDeal?.status === 'NEGOTIATION' ? '0.00' : selectedDeal?.amount.toLocaleString()}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-[9px] font-black opacity-60 uppercase">MÉTODO DE LIQUIDACIÓN</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Zap className="h-3 w-3 text-primary fill-primary" />
                                <span className="text-[10px] font-black uppercase">ARKHA INSTANT SETTLE</span>
                              </div>
                            </div>
                          </CardFooter>
                        </Card>
                      </div>

                      {/* BLOQUE 1: ACTIVITY FEED */}
                      <Card className="bg-white border-none shadow-xl rounded-2xl flex flex-col h-[700px]">
                        <CardHeader className="bg-slate-50 border-b border-slate-100 py-4 px-6 flex flex-row items-center justify-between">
                          <div className="flex items-center gap-3">
                            <History className="h-4 w-4 text-slate-700" />
                            <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-700">HISTORIAL VIVO DEL DEAL</CardTitle>
                          </div>
                          <Badge className="bg-emerald-500/10 text-emerald-500 border-none text-[8px] font-black uppercase">REAL-TIME</Badge>
                        </CardHeader>
                        <ScrollArea className="flex-1 p-6">
                          <div className="space-y-8 relative">
                            <div className="absolute left-4 top-2 bottom-2 w-px bg-slate-100" />
                            {selectedDeal?.activity?.map((act: any, i: number) => (
                              <div key={i} className="flex gap-4 relative z-10 group">
                                <div className={cn(
                                  "h-8 w-8 rounded-lg flex items-center justify-center shrink-0 border border-white shadow-md transition-transform group-hover:scale-110",
                                  act.user === 'ARKHA AI' ? "bg-primary text-white" : "bg-white text-slate-600"
                                )}>
                                  {act.user === 'ARKHA AI' ? <Zap className="h-4 w-4" /> : <User className="h-4 w-4" />}
                                </div>
                                <div className="space-y-1 pb-2">
                                  <div className="flex items-center gap-3">
                                    <span className="text-[9px] font-black text-primary uppercase">{act.user}</span>
                                    <span className="text-[9px] font-bold text-muted-foreground">{act.time}</span>
                                  </div>
                                  <p className="text-xs font-black uppercase text-slate-800 tracking-tight leading-tight">{act.action.replace(/_/g, ' ')}</p>
                                  <p className="text-[10px] font-medium text-slate-600 leading-relaxed">{act.desc}</p>
                                </div>
                              </div>
                            ))}
                            {/* NEW EVENTS PLACEHOLDER */}
                            <div className="flex gap-4 opacity-40 italic">
                               <div className="h-8 w-8 rounded-lg bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center shrink-0">
                                 <div className="h-2 w-2 rounded-full bg-slate-300 animate-pulse" />
                               </div>
                               <p className="text-[10px] self-center">Esperando siguiente acción operativa...</p>
                            </div>
                          </div>
                        </ScrollArea>
                        <CardFooter className="p-4 bg-slate-50 border-t border-slate-100">
                          <Button variant="ghost" className="w-full text-[9px] font-black uppercase tracking-widest text-slate-500 hover:text-primary">
                            VER AUDIT LOG COMPLETO <ArrowRight className="h-3 w-3 ml-2" />
                          </Button>
                        </CardFooter>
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
                  <Button variant="outline" size="sm" onClick={syncMarketData} disabled={isSyncingMarket} className="border-primary text-primary h-9 font-black text-[9px] tracking-widest px-4 rounded-xl">
                    {isSyncingMarket ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <RefreshCcw className="h-3 w-3 mr-2" />}
                    SYNC ARKHA INDEX
                  </Button>
                </div>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {commodities.map((item) => (
                    <Card key={item.id} className="bg-white border-border shadow-xl rounded-2xl overflow-hidden hover:border-primary/50 transition-all group flex flex-col">
                      <div className="h-44 bg-slate-100 relative overflow-hidden">
                        <img src={`https://picsum.photos/seed/${item.ticker}/600/300`} alt={item.ticker} className="w-full h-full object-cover opacity-90" />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                        <div className="absolute top-4 left-4 flex gap-2">
                           <Badge className="bg-slate-900/80 backdrop-blur-md text-white border-none text-[8px] font-black uppercase px-2 py-0.5">{item.grade}</Badge>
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
                           <p className="text-[10px] font-black text-white uppercase tracking-widest">{t.marketplace[item.ticker.toLowerCase() as keyof typeof t.marketplace] || item.name}</p>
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
                             <p className="text-[7px] font-black text-muted-foreground uppercase tracking-widest">{t.marketplace.moq}</p>
                             <p className="text-[10px] font-black text-slate-800">{item.moq}</p>
                           </div>
                           <div className="space-y-1">
                             <p className="text-[7px] font-black text-muted-foreground uppercase tracking-widest">{t.marketplace.incoterm}</p>
                             <p className="text-[10px] font-black text-slate-800">{item.incoterm}</p>
                           </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-2 mt-auto">
                           <Button variant="outline" onClick={() => { setSelectedCommodity(item); setIsRfqOpen(true); }} className="text-[9px] font-black uppercase h-11 border-slate-200 text-slate-800 hover:bg-slate-50 rounded-xl">
                             {t.marketplace.requestQuote}
                           </Button>
                           <Button onClick={() => createDeal(item)} className="text-[9px] font-black uppercase h-11 bg-primary shadow-lg shadow-primary/20 rounded-xl gap-2">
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
                          SINCRONIZANDO INTELIGENCIA MULTI-DOCUMENTO...
                        </h3>
                        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200 shadow-inner">
                           <div className="h-full bg-primary transition-all duration-300 ease-out rounded-full shadow-[0_0_15px_rgba(var(--primary),0.5)]" style={{ width: `${analysisProgress}%` }} />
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
                            <div className="p-2 rounded-xl bg-primary/10"><Sparkles className="h-5 w-5 text-primary" /></div>
                            <CardTitle className="text-xl font-black tracking-tighter uppercase text-slate-800">INTELIGENCIA EXTRAÍDA</CardTitle>
                          </div>
                          <Badge className="px-4 py-1.5 text-[10px] font-black rounded-lg uppercase bg-emerald-500">
                            RIESGO: {analysisResult.analysis.riskStatus}
                          </Badge>
                        </CardHeader>
                        <CardContent className="p-8 space-y-8">
                          <div className="space-y-4">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">RESULTADOS MTC / CALIDAD</h4>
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
                            <Info className="h-5 w-5 text-primary shrink-0" />
                            <div className="space-y-1">
                              <p className="text-[10px] font-black uppercase tracking-widest text-primary">RECOMENDACIÓN</p>
                              <p className="text-sm font-bold text-slate-700 leading-relaxed">{analysisResult.recommendation}</p>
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
                <Card className="bg-white border-border shadow-xl rounded-2xl p-8 border-none">
                  <div className="space-y-1">
                    <h1 className="text-3xl font-black tracking-tighter uppercase leading-none text-slate-800">{t.logistics.title}</h1>
                    <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest max-w-2xl">{t.logistics.desc}</p>
                  </div>
                </Card>

                <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
                  <div className="space-y-6">
                    <Card className="bg-white border-border shadow-lg rounded-2xl overflow-hidden border-none">
                      <CardHeader className="py-4 px-6 border-b border-border/50 flex flex-row items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Radar className="h-4 w-4 text-primary" />
                          <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-700">{t.logistics.vesselTracker}</CardTitle>
                        </div>
                        <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-[8px] font-black uppercase px-3 py-1">MONITOR SATELITAL LIVE</Badge>
                      </CardHeader>
                      <CardContent className="p-6 space-y-4">
                        {[
                          { id: 'v1', name: 'ARKHA EXPLORER', status: 'EN TRÁNSITO', cargo: 'Steel Coils - ASTM A36', compliance: 99.4, eta: '2h 15m', lat: '31.8577° N', lng: '116.6341° W', speed: '14.2 KN' },
                          { id: 'v2', name: 'MAERSK ENSENADA', status: 'DENTRO', cargo: 'Industrial Aluminum - 6061', compliance: 100, eta: '45m', lat: '31.8655° N', lng: '116.6201° W', speed: '8.5 KN' }
                        ].map((v) => (
                          <div key={v.id} className="p-6 rounded-3xl border border-border/60 bg-slate-50/30 hover:shadow-md transition-all">
                            <div className="flex items-start justify-between mb-8">
                              <div className="flex gap-4">
                                <div className="h-14 w-14 rounded-2xl bg-primary/5 flex items-center justify-center border border-primary/10">
                                  <Ship className="h-8 w-8 text-slate-700" />
                                </div>
                                <div className="space-y-1">
                                  <div className="flex items-center gap-3">
                                    <h3 className="text-xl font-black uppercase tracking-tighter text-slate-800">{v.name}</h3>
                                    <Badge className={cn("text-[8px] font-black uppercase px-2 py-0.5", v.status === 'DENTRO' ? "bg-emerald-500" : "bg-orange-500")}>{v.status}</Badge>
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
                              </div>
                            </div>
                            <div className="grid grid-cols-4 gap-4">
                              <div className="bg-white p-4 rounded-xl border border-border/40 space-y-1.5"><p className="text-[7px] font-black text-muted-foreground uppercase">NOMBRE DEL BUQUE</p><p className="text-[10px] font-black uppercase truncate">{v.name}</p></div>
                              <div className="bg-white p-4 rounded-xl border border-border/40 space-y-1.5"><p className="text-[7px] font-black text-muted-foreground uppercase">CARGO</p><p className="text-[10px] font-black uppercase truncate">{v.cargo}</p></div>
                              <div className="bg-white p-4 rounded-xl border border-border/40 space-y-2"><p className="text-[7px] font-black text-muted-foreground uppercase">SALUD DE CARGA</p><Progress value={v.compliance} className="h-1 bg-primary/10" /></div>
                              <div className="bg-white p-4 rounded-xl border border-border/40 space-y-1.5"><p className="text-[7px] font-black text-muted-foreground uppercase">SINCRONIZACIÓN ADUANA</p><div className="flex items-center gap-1.5 text-emerald-500"><CheckCircle2 className="h-3 w-3" /><span className="text-[9px] font-black uppercase">SYNCED</span></div></div>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </div>

                  <Card className="bg-white border-border shadow-lg rounded-2xl overflow-hidden border-none h-[720px] flex flex-col">
                    <CardHeader className="py-4 px-6 border-b border-border/50"><CardTitle className="text-xs font-black uppercase tracking-widest text-slate-700">MAPA OPERATIVO</CardTitle></CardHeader>
                    <CardContent className="p-6 flex-1 flex flex-col">
                      <div className="flex-1 bg-slate-100/50 rounded-[2rem] border border-border/40 relative overflow-hidden flex flex-col items-center justify-center group">
                        <div className="absolute inset-0 radar-grid opacity-10 pointer-events-none" />
                        <div className="relative z-10 flex flex-col items-center gap-6">
                          <div className="h-20 w-20 rounded-full bg-primary/20 flex items-center justify-center ring-2 ring-primary/40"><Anchor className="h-10 w-10 text-primary" /></div>
                          <div className="space-y-1 text-center"><p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">MODO RADAR ACTIVO</p><div className="flex items-center justify-center gap-1"><div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /><span className="text-[8px] font-black text-emerald-500 uppercase">TRACKING STABLE</span></div></div>
                        </div>
                      </div>
                      <div className="mt-6 space-y-4 pt-4 border-t border-border/40">
                        <div className="flex justify-between items-center"><span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">GEOCERCA ACTIVA</span><span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">CORREDOR OTAY</span></div>
                        <div className="flex justify-between items-center"><span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">LATENCIA OPERATIVA</span><span className="text-[9px] font-black text-primary uppercase tracking-widest">&lt; 2S</span></div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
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
                    <Button className="w-full h-12 bg-primary font-black uppercase tracking-widest text-xs rounded-xl">{t.branding.save}</Button>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === 'payments' && (
              <div className="space-y-6">
                <Card className="bg-white border-border shadow-xl rounded-2xl p-8 border-none">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h1 className="text-3xl font-black tracking-tighter uppercase leading-none text-slate-800">{t.payments.title}</h1>
                      <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">{t.payments.desc}</p>
                    </div>
                    <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-black uppercase tracking-widest px-4 py-1.5 flex gap-2">
                      <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> RED DE LIQUIDACIÓN ACTIVA
                    </Badge>
                  </div>
                </Card>
                <div className="grid gap-6 md:grid-cols-3">
                  <Card className="bg-slate-900 border-none shadow-2xl rounded-3xl p-8 text-white relative overflow-hidden">
                    <div className="absolute inset-0 radar-grid opacity-10 pointer-events-none" />
                    <div className="relative z-10 space-y-6">
                      <p className="text-[10px] font-black uppercase tracking-widest opacity-60">{t.payments.balance}</p>
                      <h2 className="text-4xl font-black tracking-tighter">${walletBalance.toLocaleString()}</h2>
                      <p className="text-emerald-400 font-black text-sm uppercase tracking-widest">USD DIGITAL DISPONIBLE</p>
                    </div>
                  </Card>
                </div>
              </div>
            )}
          </main>
        </SidebarInset>
      </div>

      {/* Dialogs */}
      <Dialog open={isCameraOpen} onOpenChange={setIsCameraOpen}>
        <DialogContent className="max-w-4xl bg-[#050507] p-0 overflow-hidden rounded-[2.5rem] border-none">
          <div className="relative aspect-video bg-black">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-[15%] border-2 border-primary/40 rounded-3xl">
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

      <Dialog open={isProcessingPayment} onOpenChange={(open) => !open && !paymentSuccess && setIsProcessingPayment(false)}>
        <DialogContent className="max-w-md bg-slate-950 border-primary/20 p-8 rounded-[2rem] text-center">
          {!paymentSuccess ? (
            <div className="space-y-8 py-4">
              <div className="relative h-24 w-24 mx-auto">
                <div className="absolute inset-0 rounded-full border-4 border-primary/10" />
                <div className="absolute inset-0 rounded-full border-t-4 border-primary animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center"><RefreshCcw className="h-8 w-8 text-primary animate-pulse" /></div>
              </div>
              <div className="space-y-3">
                <h3 className="text-xl font-black uppercase tracking-widest text-white">PROCESANDO LIQUIDACIÓN</h3>
                <p className="text-[11px] font-black text-primary animate-pulse tracking-[0.2em]">
                   {["VALIDANDO CONTRATO DIGITAL...", "CALCULANDO COMISIÓN DE RED...", "PREPARANDO TRANSFERENCIA SEGURA...", "REGISTRANDO OPERACIÓN EN RED...", "FINALIZANDO LIQUIDACIÓN..."][paymentStep]}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-8 py-4 animate-in fade-in zoom-in duration-500">
               <div className="h-24 w-24 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto border-2 border-emerald-500/20"><CheckCircle2 className="h-12 w-12 text-emerald-500" /></div>
               <div className="space-y-2">
                 <h3 className="text-2xl font-black uppercase tracking-widest text-white">LIQUIDACIÓN EXITOSA</h3>
                 <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">OPERACIÓN REGISTRADA EN RED DE LIQUIDACIÓN</p>
               </div>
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
            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                 <Label className="text-[10px] font-black uppercase text-muted-foreground">CANTIDAD REQUERIDA ({selectedCommodity?.unit})</Label>
                 <Input defaultValue={selectedCommodity?.moq} className="font-black h-12" />
               </div>
               <div className="space-y-2">
                 <Label className="text-[10px] font-black uppercase text-muted-foreground">FECHA LÍMITE DE ENTREGA</Label>
                 <Input type="date" className="font-black h-12" />
               </div>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground">INCOTERM PREFERIDO</Label>
              <Select defaultValue={selectedCommodity?.incoterm}>
                <SelectTrigger className="h-12 font-black">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="FOB">FOB (Free on Board)</SelectItem>
                  <SelectItem value="CIF">CIF (Cost, Insurance, Freight)</SelectItem>
                  <SelectItem value="DDP">DDP (Delivered Duty Paid)</SelectItem>
                </SelectContent>
              </Select>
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
             <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto border border-primary/20"><Zap className="h-8 w-8 text-primary fill-current" /></div>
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
              <Button type="button" variant="outline" onClick={() => initiateAnonymousSignIn(auth)} className="w-full h-13 border-primary/20 text-primary font-black uppercase text-xs rounded-2xl">ACCESO RÁPIDO (MODO DEMO)</Button>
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
    { icon: Handshake, label: t.sidebar.deals, tab: 'deals' },
    { icon: ShoppingBag, label: t.sidebar.marketplace, tab: 'marketplace' },
    { icon: FileSearch, label: t.sidebar.agent, tab: 'agent' },
    { icon: Radar, label: t.sidebar.border, tab: 'border' },
    { icon: Palette, label: t.sidebar.branding, tab: 'branding' },
    { icon: Banknote, label: t.sidebar.payments, tab: 'payments' },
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
            <span className={cn("text-[10px] font-black uppercase tracking-[0.2em]", activeTab === item.tab ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary")}>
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
