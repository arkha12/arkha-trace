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
  Check,
  ChevronDown,
  ChevronRight,
  Star,
  HelpCircle,
  Home
} from "lucide-react";
import { Badge } from '@/components/ui/badge';
import { 
  Sidebar, 
  SidebarContent, 
  SidebarFooter, 
  SidebarHeader, 
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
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
import { Separator } from '@/components/ui/separator';

type TabType = 'control' | 'deals' | 'marketplace' | 'agent' | 'border' | 'branding' | 'payments';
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

  const [orgName, setOrgName] = useState('arkha');

  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentStep, setPaymentStep] = useState(0);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [walletBalance, setWalletBalance] = useState(124895.50);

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
      name: 'Acero Estructural', 
      price: '840.00', 
      unit: 'MT', 
      change: '+0.4%', 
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
      source: 'LME Index',
      docs: ['MTC', 'COA']
    },
    { 
      id: '2', 
      ticker: 'OIL', 
      name: 'Crudo Pesado', 
      price: '72.45', 
      unit: 'BBL', 
      change: '-0.1%', 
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
      source: 'CME Market',
      docs: ['COA', 'SGS']
    }
  ]);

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
      { type: 'MASTER CONTRACT', status: 'READY', url: '#' },
      { type: 'COMMERCIAL INVOICE', status: 'PENDING', url: '#' },
      { type: 'MTC (MILL TEST)', status: 'PENDING', url: '#' }
    ];
    if (type === 'MARITIME') return [...base, { type: 'BILL OF LADING', status: 'PENDING', url: '#' }];
    if (type === 'AIR') return [...base, { type: 'AIR WAYBILL', status: 'PENDING', url: '#' }];
    return [...base, { type: 'CONSIGNMENT NOTE', status: 'PENDING', url: '#' }];
  };

  const getMilestones = (type: TransportType) => {
    const base = [
      { label: 'PLANT DISPATCH', status: 'COMPLETE', timestamp: '08:45 AM' },
      { label: 'IN TRANSIT', status: 'ACTIVE', timestamp: '-' },
    ];
    if (type === 'MARITIME') return [...base, { label: 'VESSEL DEPARTURE', status: 'PENDING', timestamp: '-' }, { label: 'PORT ARRIVAL', status: 'PENDING', timestamp: '-' }, { label: 'FINAL DELIVERY', status: 'PENDING', timestamp: '-' }];
    if (type === 'AIR') return [...base, { label: 'FLIGHT DEPARTURE', status: 'PENDING', timestamp: '-' }, { label: 'CARGO ARRIVAL', status: 'PENDING', timestamp: '-' }, { label: 'FINAL DELIVERY', status: 'PENDING', timestamp: '-' }];
    return [...base, { label: 'BORDER CROSSING', status: 'PENDING', timestamp: '-' }, { label: 'CUSTOMS CLEARANCE', status: 'PENDING', timestamp: '-' }, { label: 'FINAL DELIVERY', status: 'PENDING', timestamp: '-' }];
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
        { time: format(new Date(), 'hh:mm a'), user: 'SYSTEM', action: 'PROTOCOL_INITIATED', desc: `Operation ${rfqTransport} opened in channel.` },
        { time: format(new Date(), 'hh:mm a'), user: 'SYSTEM', action: 'MASTER_AGREEMENT_VALIDATED', desc: 'Standard contract terms verified.' }
      ]
    };
    addDocumentNonBlocking(collection(firestore, 'deals'), newDeal);
    setActiveTab('deals');
    setIsRfqOpen(false);
    toast({
      title: "DEAL ROOM INITIALIZED",
      description: `Operational channel for ${commodity.grade} is now active.`,
    });
  };

  const handlePurchase = (deal: any) => {
    setIsProcessingPayment(true);
    setPaymentStep(0);
    setPaymentSuccess(false);
    const steps = ["VALIDATING DIGITAL AGREEMENT...", "CALCULATING SETTLEMENT FEES...", "PREPARING ESCROW TRANSFER...", "REGISTERING TRANSACTION...", "SETTLEMENT COMPLETE."];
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
            { time: format(new Date(), 'hh:mm a'), user: user.email?.split('@')[0]?.toUpperCase() || 'ANONYMOUS', action: 'CAPITAL_ESCROWED', desc: `Payment of $${deal.amount.toLocaleString()} secured in escrow.` }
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
              d.type.includes('MTC') ? { ...d, status: result.analysis.riskStatus === 'LOW' ? 'VERIFIED' : 'RISK_DETECTED' } : d
            );
            const newActivity = [
              ...(deal.activity || []),
              { time: format(new Date(), 'hh:mm a'), user: 'SYSTEM', action: 'COMPLIANCE_VERIFIED', desc: `Document verification completed. Risk Rating: ${result.analysis.riskStatus}.` }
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
      toast({ variant: "destructive", title: "Verification Error", description: "System failure during protocol analysis." });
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
      <div className="flex min-h-screen w-full bg-background text-foreground overflow-hidden">
        <ArkhaSidebar activeTab={activeTab} onTabChange={(tab) => { setActiveTab(tab); setSelectedDealId(null); }} orgName={orgName} onLogout={() => signOut(auth)} />
        <SidebarInset className="relative flex flex-col h-screen w-full overflow-hidden">
          <header className="flex h-14 w-full items-center justify-between px-6 border-b border-border bg-white z-20 shrink-0">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="-ml-1 hover:text-primary transition-colors h-8 w-8" />
              <Separator orientation="vertical" className="h-4" />
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  {activeTab === 'control' ? 'Centro de Control' : activeTab.toUpperCase()}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={toggleTheme}>
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
              <Button variant="ghost" className="text-[10px] font-bold uppercase tracking-widest h-8 px-2 text-muted-foreground" onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}>
                {language === 'es' ? 'EN' : 'ES'}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-9 flex items-center gap-2 px-2 hover:bg-slate-50 rounded-md">
                    <Avatar className="h-7 w-7 rounded-full border border-border">
                      <AvatarFallback className="bg-primary text-white text-[9px] font-bold uppercase">{user.email?.substring(0, 2) || user.uid.substring(0, 2)}</AvatarFallback>
                    </Avatar>
                    <span className="text-xs font-semibold hidden md:block">{user.email?.split('@')[0]}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 mt-2 rounded-lg shadow-xl border" align="end">
                  <DropdownMenuLabel className="text-[10px] font-bold uppercase text-muted-foreground px-3 py-2">Configuración</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setActiveTab('branding')} className="cursor-pointer text-sm gap-3 px-3 py-2"><Settings className="h-4 w-4" /> Red</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => signOut(auth)} className="cursor-pointer text-sm gap-3 px-3 py-2 text-destructive"><LogOut className="h-4 w-4" /> Cerrar Sesión</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <ScrollArea className="flex-1 w-full h-full">
            <main className="p-8 space-y-8 max-w-7xl mx-auto animate-in fade-in duration-500 pb-20">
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
                <div className="space-y-8">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-bold tracking-tight">Bienvenido, {user.email?.split('@')[0]}</h1>
                    <p className="text-muted-foreground text-sm">Resumen operativo de tus canales comerciales.</p>
                  </div>
                  <div className="grid gap-6 md:grid-cols-4">
                    <StatCard title="Integridad de Red" value="99.9%" icon={ShieldCheck} color="text-primary" badge="Nominal" description="Estado del sistema" />
                    <StatCard title="Saldo Disponible" value={`$${walletBalance.toLocaleString()}`} icon={Banknote} color="text-primary" badge="USD" description="Fondos liquidables" />
                    <StatCard title="Operaciones Activas" value={deals?.length || 0} icon={Handshake} color="text-primary" badge="Live" description="Deal Rooms" />
                    <StatCard title="Salud de Cumplimiento" value="98%" icon={ShieldAlert} color="text-primary" badge="Secure" description="Rating Global" />
                  </div>
                </div>
              )}

              {activeTab === 'deals' && (
                <div className="space-y-6">
                  {!selectedDealId ? (
                    <>
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <h1 className="text-2xl font-bold tracking-tight">Canales Operativos (Deal Rooms)</h1>
                          <p className="text-muted-foreground text-sm">Gestión unificada de operaciones de comercio industrial.</p>
                        </div>
                        <Button onClick={() => setActiveTab('marketplace')} className="bg-primary text-white font-semibold">
                          Nueva Operación
                        </Button>
                      </div>

                      {isDealsLoading ? (
                        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
                      ) : deals && deals.length > 0 ? (
                        <div className="grid gap-4">
                          {deals.map((deal) => {
                            const CurrentIcon = getTransportIcon(deal.transportType);
                            return (
                              <Card key={deal.id} className="hover:border-primary/50 transition-all cursor-pointer" onClick={() => setSelectedDealId(deal.id)}>
                                <CardContent className="p-6">
                                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                                    <div className="flex gap-4 items-center">
                                      <div className="h-12 w-12 bg-secondary flex items-center justify-center rounded-xl shrink-0">
                                        <CurrentIcon className="h-6 w-6 text-primary" />
                                      </div>
                                      <div>
                                        <div className="flex items-center gap-2">
                                          <h3 className="font-bold text-lg">{deal.commodity}</h3>
                                          <Badge variant="secondary" className="text-[10px] font-bold uppercase">{deal.transportType}</Badge>
                                        </div>
                                        <p className="text-sm text-muted-foreground">ID: {deal.id.substring(0, 8).toUpperCase()} • Proveedor: {deal.sellerId}</p>
                                      </div>
                                    </div>

                                    <div className="flex-1 max-w-sm space-y-2">
                                      <div className="flex justify-between items-center text-xs font-semibold uppercase text-muted-foreground">
                                        <span>Estado Operativo</span>
                                        <span className="text-primary">{deal.status}</span>
                                      </div>
                                      <Progress value={(['NEGOTIATION', 'FUNDED', 'SHIPPING', 'DELIVERED', 'SETTLED'].indexOf(deal.status) + 1) * 20} className="h-2" />
                                    </div>

                                    <div className="flex items-center gap-6">
                                      <div className="text-right">
                                        <p className="text-xs font-semibold text-muted-foreground uppercase">Monto</p>
                                        <p className="text-lg font-bold">${deal.amount.toLocaleString()}</p>
                                      </div>
                                      <Button variant="ghost" size="icon" className="rounded-full"><ChevronRight className="h-5 w-5" /></Button>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            );
                          })}
                        </div>
                      ) : (
                        <Card className="border-dashed py-20 flex flex-col items-center justify-center text-center space-y-4">
                          <div className="h-16 w-16 bg-muted flex items-center justify-center rounded-full">
                            <Handshake className="h-8 w-8 text-muted-foreground" />
                          </div>
                          <div className="space-y-1">
                            <h3 className="font-bold text-lg">Sin operaciones activas</h3>
                            <p className="text-sm text-muted-foreground">Inicia tu primera solicitud desde el Marketplace.</p>
                          </div>
                          <Button onClick={() => setActiveTab('marketplace')} className="font-semibold">Explorar Mercado</Button>
                        </Card>
                      )}
                    </>
                  ) : (
                    <DealRoom deal={selectedDeal} onBack={() => setSelectedDealId(null)} onPurchase={handlePurchase} onUpload={() => fileInputRef.current?.click()} t={t} />
                  )}
                </div>
              )}

              {activeTab === 'marketplace' && (
                <Marketplace commodities={commodities} onRfq={(c) => { setSelectedCommodity(c); setIsRfqOpen(true); }} t={t} onSync={syncMarketData} isSyncing={isSyncingMarket} />
              )}

              {activeTab === 'agent' && (
                <ComplianceAgent isAnalyzing={isAnalyzing} analysisResult={analysisResult} analysisProgress={analysisProgress} onCapture={() => setIsCameraOpen(true)} onUpload={() => fileInputRef.current?.click()} onReset={() => setAnalysisResult(null)} t={t} />
              )}
              
              {(activeTab === 'border' || activeTab === 'branding' || activeTab === 'payments') && (
                <div className="min-h-[400px] flex items-center justify-center border-2 border-dashed rounded-3xl">
                  <div className="text-center space-y-3">
                    <Activity className="h-12 w-12 text-muted-foreground mx-auto" />
                    <h3 className="text-lg font-bold uppercase tracking-widest">Protocolo en Desarrollo</h3>
                    <p className="text-sm text-muted-foreground">Módulo de {activeTab.toUpperCase()} estará disponible en la próxima actualización de red.</p>
                  </div>
                </div>
              )}
            </main>
          </ScrollArea>
        </SidebarInset>
      </div>

      <Dialog open={isCameraOpen} onOpenChange={setIsCameraOpen}>
        <DialogContent className="max-w-4xl bg-black p-0 overflow-hidden rounded-xl border-none">
          <div className="relative aspect-video bg-black">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
          </div>
          <div className="p-6 bg-slate-900 flex justify-between items-center">
            <Button onClick={captureImage} disabled={isCapturing} className="h-12 px-10 bg-white text-slate-900 font-bold hover:bg-slate-100 transition-colors gap-3">
              {isCapturing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scan className="h-4 w-4" />} Capturar Documento
            </Button>
            <Button variant="ghost" onClick={() => setIsCameraOpen(false)} className="text-white">Cancelar</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isProcessingPayment} onOpenChange={(open) => !open && !paymentSuccess && setIsProcessingPayment(false)}>
        <DialogContent className="max-w-md p-8 text-center space-y-8">
          {!paymentSuccess ? (
            <div className="space-y-6">
              <div className="h-20 w-20 bg-primary/10 flex items-center justify-center mx-auto rounded-full">
                <RefreshCcw className="h-10 w-10 text-primary animate-spin" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold">Ejecutando Liquidación</h3>
                <p className="text-sm text-muted-foreground animate-pulse">
                   {["VALIDANDO CONTRATO DIGITAL...", "CALCULANDO COMISIONES...", "PREPARANDO ESCROW...", "REGISTRANDO OPERACIÓN...", "LIQUIDACIÓN COMPLETADA."][paymentStep]}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
               <div className="h-20 w-20 bg-green-100 flex items-center justify-center mx-auto rounded-full">
                 <CheckCircle2 className="h-10 w-10 text-green-600" />
               </div>
               <div className="space-y-2">
                 <h3 className="text-xl font-bold">Operación Verificada</h3>
                 <p className="text-sm text-muted-foreground">La transacción ha sido registrada exitosamente en la red de liquidación.</p>
               </div>
               <div className="p-4 bg-muted rounded-lg text-left space-y-1">
                 <p className="text-[10px] font-bold text-muted-foreground uppercase">ID DE OPERACIÓN</p>
                 <p className="text-xs font-mono break-all text-primary">ARKH_TX_{Math.random().toString(36).substring(2, 15).toUpperCase()}</p>
               </div>
               <Button onClick={() => setIsProcessingPayment(false)} className="w-full h-11">Cerrar Recibo</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isRfqOpen} onOpenChange={setIsRfqOpen}>
        <DialogContent className="max-w-xl p-8">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Iniciar Solicitud (RFQ)</DialogTitle>
            <DialogDescription>Especifica los términos logísticos para activar el canal.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            <div className="space-y-2">
              <Label className="text-xs font-bold text-muted-foreground uppercase">Modo de Transporte</Label>
              <Select defaultValue={rfqTransport} onValueChange={(v) => setRfqTransport(v as TransportType)}>
                <SelectTrigger className="h-12">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MARITIME">🚢 Marítimo (Sea Freight)</SelectItem>
                  <SelectItem value="AIR">✈️ Aéreo (Air Freight)</SelectItem>
                  <SelectItem value="TERRESTRIAL">🚛 Terrestre (Land Transport)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                 <Label className="text-xs font-bold text-muted-foreground uppercase">Cantidad ({selectedCommodity?.unit})</Label>
                 <Input defaultValue={selectedCommodity?.moq} className="h-12" />
               </div>
               <div className="space-y-2">
                 <Label className="text-xs font-bold text-muted-foreground uppercase">Incoterm</Label>
                 <Input defaultValue={selectedCommodity?.incoterm} className="h-12" />
               </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsRfqOpen(false)} className="h-11 px-6">Cancelar</Button>
            <Button onClick={() => createDeal(selectedCommodity)} className="h-11 px-8">Abrir Deal Room</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}

function DealRoom({ deal, onBack, onPurchase, onUpload, t }: any) {
  if (!deal) return null;

  return (
    <div className="space-y-8 animate-in slide-in-from-right duration-300">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={onBack} className="rounded-full h-10 w-10">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="space-y-0.5">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight">{deal.commodity}</h1>
              <Badge className="bg-primary text-white">#{deal.id.substring(0, 8).toUpperCase()}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">Centro operativo del trato industrial</p>
          </div>
        </div>
        <div className="flex items-center gap-8">
           <div className="text-right">
             <p className="text-xs font-semibold text-muted-foreground uppercase">Valor de Liquidación</p>
             <p className="text-xl font-bold">${deal.amount.toLocaleString()} USD</p>
           </div>
           <div className="h-10 w-px bg-border" />
           <div className="text-right">
             <p className="text-xs font-semibold text-muted-foreground uppercase">Salud de Cumplimiento</p>
             <div className="flex items-center gap-2 justify-end">
               <span className={cn("text-xl font-bold", deal.complianceScore > 90 ? "text-green-600" : "text-orange-600")}>
                 {deal.complianceScore}%
               </span>
               <ShieldCheck className={cn("h-5 w-5", deal.complianceScore > 90 ? "text-green-600" : "text-orange-600")} />
             </div>
           </div>
        </div>
      </div>

      {deal.status === 'NEGOTIATION' && (
        <Card className="bg-primary text-white border-none shadow-lg">
          <CardContent className="p-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 bg-white/20 flex items-center justify-center rounded-xl">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold">Acción Requerida: Fondear Operación</h3>
                <p className="text-sm opacity-80">Deposita los fondos en el Escrow digital para iniciar el protocolo logístico.</p>
              </div>
            </div>
            <Button onClick={() => onPurchase(deal)} className="bg-white text-primary hover:bg-white/90 font-bold px-8 h-12">
              Depositar $ {deal.amount.toLocaleString()}
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <SearchCode className="h-4 w-4" /> Motor de Riesgo IA
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-end text-xs font-bold">
                    <span>PROBABILIDAD DE DISPUTA</span>
                    <span className="text-primary">{deal.disputeProbability}%</span>
                  </div>
                  <Progress value={deal.disputeProbability} className="h-2" />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-end text-xs font-bold">
                    <span>PROBABILIDAD DE RETRASO</span>
                    <span className="text-primary">{deal.delayProbability}%</span>
                  </div>
                  <Progress value={deal.delayProbability} className="h-2" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="h-4 w-4" /> Hitos Logísticos
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                 {deal.logisticsMilestones.map((m: any, idx: number) => (
                   <div key={idx} className="flex items-center justify-between group">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "h-5 w-5 rounded-full flex items-center justify-center border transition-all",
                          m.status === 'COMPLETE' ? "bg-green-100 text-green-600 border-green-200" : 
                          m.status === 'ACTIVE' ? "bg-blue-50 border-blue-200 text-blue-600 animate-pulse" : "bg-muted border-transparent text-muted-foreground"
                        )}>
                          {m.status === 'COMPLETE' ? <Check className="h-3 w-3" /> : <div className="h-1.5 w-1.5 bg-current rounded-full" />}
                        </div>
                        <span className={cn("text-xs font-semibold", m.status === 'PENDING' ? "text-muted-foreground" : "text-foreground")}>{m.label}</span>
                      </div>
                      <span className="text-[10px] font-bold text-muted-foreground">{m.timestamp}</span>
                   </div>
                 ))}
              </CardContent>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <CardHeader className="border-b bg-muted/30 flex flex-row items-center justify-between py-4">
              <CardTitle className="text-sm font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <FileCheck className="h-4 w-4" /> Repositorio de Documentación
              </CardTitle>
              <Button size="sm" onClick={onUpload} className="h-8 gap-2 font-bold text-xs">
                <Plus className="h-3.5 w-3.5" /> SUBIR
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-muted/10">
                  <TableRow>
                    <TableHead className="text-[10px] font-bold uppercase py-3">Tipo de Documento</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase py-3">Validación Sistema</TableHead>
                    <TableHead className="text-right py-3"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deal.documents.map((doc: any, i: number) => (
                    <TableRow key={i} className="group h-14">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                          <span className="text-sm font-semibold">{doc.type}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn(
                          "text-[10px] font-bold px-2 py-0.5 rounded-full border-none",
                          doc.status === 'VERIFIED' || doc.status === 'READY' ? "bg-green-100 text-green-700" : 
                          doc.status === 'RISK_DETECTED' ? "bg-red-100 text-red-700" : "bg-muted text-muted-foreground"
                        )}>
                          {doc.status === 'VERIFIED' ? 'VALIDADO IA' : doc.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" className="rounded-full opacity-0 group-hover:opacity-100 transition-opacity"><MoreVertical className="h-4 w-4" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <Card className="flex flex-col h-[600px] border-none shadow-lg">
          <CardHeader className="border-b py-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <History className="h-4 w-4" /> Historial de Operación
              </CardTitle>
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-[10px] font-bold text-green-600 uppercase">Live</span>
              </div>
            </div>
          </CardHeader>
          <ScrollArea className="flex-1 p-6">
            <div className="space-y-6 relative border-l-2 border-muted ml-3 pl-6">
              {deal.activity?.map((act: any, i: number) => (
                <div key={i} className="relative group">
                  <div className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 bg-primary rounded-full border-2 border-white ring-4 ring-white" />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-primary uppercase">{act.user}</span>
                      <span className="text-[10px] text-muted-foreground">{act.time}</span>
                    </div>
                    <p className="text-sm font-bold leading-none">{act.action}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{act.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </Card>
      </div>
    </div>
  );
}

function Marketplace({ commodities, onRfq, t, onSync, isSyncing }: any) {
  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Marketplace de Commodities</h1>
          <p className="text-muted-foreground text-sm">Descubrimiento de activos industriales con verificación institucional.</p>
        </div>
        <Button variant="outline" onClick={onSync} disabled={isSyncing} className="rounded-full h-10 gap-2 border-border">
          <RefreshCcw className={cn("h-4 w-4", isSyncing && "animate-spin")} />
          Sincronizar Mercado
        </Button>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {commodities.map((item: any) => (
          <Card key={item.id} className="overflow-hidden hover:shadow-xl transition-shadow border-none shadow-md group">
            <div className="h-48 bg-muted relative overflow-hidden">
              <img src={`https://picsum.photos/seed/${item.ticker}/600/300`} alt={item.ticker} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
              <div className="absolute top-4 left-4 flex gap-2">
                 <Badge className="bg-white/90 text-black backdrop-blur-sm border-none font-bold text-[10px] uppercase px-3 py-1 rounded-full">{item.grade}</Badge>
                 {item.verified && <Badge className="bg-primary/90 text-white backdrop-blur-sm border-none font-bold text-[10px] uppercase px-3 py-1 rounded-full flex gap-1"><Verified className="h-3 w-3" /> VERIFICADO</Badge>}
              </div>
            </div>
            <CardContent className="p-6 space-y-6">
              <div className="flex justify-between items-start">
                 <div className="space-y-1">
                   <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{item.source}</p>
                   <div className="flex items-baseline gap-2">
                     <span className="text-2xl font-bold tracking-tight">${item.price}</span>
                     <span className="text-xs font-bold text-muted-foreground">{item.unit}</span>
                   </div>
                 </div>
                 <Badge variant="secondary" className={cn("font-bold px-2 py-1 gap-1", item.trend === 'up' ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700")}>
                   {item.trend === 'up' ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />} {item.change}
                 </Badge>
              </div>

              <div className="grid grid-cols-2 gap-y-4 py-4 border-y border-muted/50">
                 <div className="space-y-1">
                   <p className="text-[10px] font-bold text-muted-foreground uppercase">Pedido Mínimo (MOQ)</p>
                   <p className="text-sm font-bold">{item.moq}</p>
                 </div>
                 <div className="space-y-1">
                   <p className="text-[10px] font-bold text-muted-foreground uppercase">Incoterm / Origen</p>
                   <p className="text-sm font-bold">{item.incoterm} / {item.location.split(',')[0]}</p>
                 </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                 <Button variant="outline" onClick={() => onRfq(item)} className="rounded-full font-bold h-11 border-border">
                   Cotizar (RFQ)
                 </Button>
                 <Button onClick={() => onRfq(item)} className="rounded-full font-bold h-11 bg-primary">
                   Iniciar Trato
                 </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ComplianceAgent({ isAnalyzing, analysisResult, analysisProgress, onCapture, onUpload, onReset, t }: any) {
  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Agente de Cumplimiento IA</h1>
        <p className="text-sm text-muted-foreground">Verificación automatizada de documentos físicos y protocolos de comercio.</p>
      </div>

      {!isAnalyzing && !analysisResult && (
        <div className="bg-white border-2 border-dashed rounded-3xl min-h-[450px] flex flex-col items-center justify-center text-center p-12 group transition-colors hover:border-primary/50 relative overflow-hidden">
          <div className="h-24 w-24 bg-primary/5 flex items-center justify-center rounded-full mb-8 group-hover:bg-primary/10 transition-all">
            <Scan className="h-10 w-10 text-primary" />
          </div>
          <div className="space-y-3 mb-10">
            <h2 className="text-2xl font-bold tracking-tight">Listo para Verificación</h2>
            <p className="text-muted-foreground max-w-sm mx-auto">Sube o captura fotos de documentos comerciales para un análisis de riesgo en tiempo real.</p>
          </div>
          <div className="flex gap-4">
            <Button onClick={onCapture} className="h-12 px-10 rounded-full font-bold shadow-lg shadow-primary/20">
              <Camera className="h-5 w-5 mr-3" /> Capturar Documento
            </Button>
            <Button variant="outline" onClick={onUpload} className="h-12 px-10 rounded-full font-bold border-border">
              <Upload className="h-5 w-5 mr-3" /> Subir PDF/JPG
            </Button>
          </div>
        </div>
      )}

      {isAnalyzing && (
        <div className="bg-white border rounded-3xl p-20 flex flex-col items-center justify-center text-center min-h-[450px]">
          <div className="space-y-12 w-full max-w-sm">
            <div className="relative h-40 w-40 mx-auto">
              <div className="absolute inset-0 border-4 border-muted rounded-full" />
              <div className="absolute inset-0 flex items-center justify-center">
                <RefreshCcw className="h-16 w-16 text-primary animate-spin" />
              </div>
            </div>
            <div className="space-y-4">
              <h3 className="text-lg font-bold">Analizando Protocolo con IA...</h3>
              <Progress value={analysisProgress} className="h-2" />
            </div>
          </div>
        </div>
      )}

      {analysisResult && (
        <div className="space-y-8 animate-in fade-in duration-500">
          <Card className="rounded-3xl border-none shadow-xl overflow-hidden">
            <CardHeader className="bg-primary text-white p-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 bg-white/20 flex items-center justify-center rounded-2xl">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">Datos Extraídos</CardTitle>
                    <p className="text-sm opacity-80 font-medium">Resultados del análisis automatizado</p>
                  </div>
                </div>
                <Badge className="bg-white text-primary font-bold px-4 h-8 rounded-full">RIESGO: {analysisResult.analysis.riskStatus}</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow>
                    <TableHead className="px-8 h-12 text-[10px] font-bold uppercase">Descripción del Item</TableHead>
                    <TableHead className="px-8 h-12 text-[10px] font-bold uppercase">Heat / Batch ID</TableHead>
                    <TableHead className="px-8 h-12 text-[10px] font-bold uppercase text-right">Estado Sistema</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analysisResult.extractedData.commodities.map((item: any, idx: number) => (
                    <TableRow key={idx} className="h-16 border-b last:border-none">
                      <TableCell className="px-8 font-bold">{item.description}</TableCell>
                      <TableCell className="px-8 font-mono text-sm text-primary font-bold">{item.heatNumber || 'N/A'}</TableCell>
                      <TableCell className="px-8 text-right">
                        <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-100 font-bold px-3 py-1 rounded-full">VALIDADO</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="p-8 bg-muted/20 border-t border-muted">
                <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2 tracking-widest">Recomendación del Sistema</p>
                <p className="text-lg font-semibold leading-snug">{analysisResult.recommendation}</p>
              </div>
            </CardContent>
          </Card>
          <Button onClick={onReset} variant="outline" className="rounded-full h-12 px-10 font-bold border-border">
            Nuevo Análisis
          </Button>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, badge, description }: any) {
  return (
    <Card className="border-none shadow-md overflow-hidden">
      <CardContent className="p-6 space-y-4">
        <div className="flex justify-between items-start">
          <div className="h-10 w-10 bg-muted/50 flex items-center justify-center rounded-xl">
            <Icon className={cn("h-5 w-5", color)} />
          </div>
          <Badge variant="secondary" className="font-bold rounded-full text-[10px] py-0.5">{badge}</Badge>
        </div>
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">{value}</h2>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{title}</p>
        </div>
      </CardContent>
    </Card>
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
      toast({ variant: "destructive", title: "Error de Acceso", description: err.message }); 
    };
    if (isLogin) initiateEmailSignIn(auth, email, password, onError);
    else initiateEmailSignUp(auth, email, password, onError);
  };

  const handleAnonymousAuth = () => {
    setIsLoading(true);
    initiateAnonymousSignIn(auth, (err) => {
      setIsLoading(false);
      toast({ variant: "destructive", title: "Error de Acceso", description: err.message });
    });
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-950 relative overflow-hidden">
      <div className="absolute inset-0 radar-grid opacity-10 pointer-events-none" />
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/20 blur-[150px] -mr-[250px] -mt-[250px] rounded-full pointer-events-none" />
      
      <Card className="w-full max-w-md bg-white/5 border-white/10 shadow-2xl backdrop-blur-xl rounded-[2rem] p-10 relative z-10 overflow-hidden">
        <div className="text-center space-y-6 mb-10">
           <div className="h-16 w-16 bg-primary/20 flex items-center justify-center mx-auto rounded-[2rem] rotate-12 border border-primary/20">
             <Zap className="h-8 w-8 text-primary -rotate-12" />
           </div>
           <div className="space-y-2">
             <h1 className="text-2xl font-bold text-white tracking-tight">{isLogin ? 'Acceso Operador' : 'Crear Cuenta'}</h1>
             <p className="text-xs font-bold text-white/40 uppercase tracking-[0.3em]">Arkha Global OS</p>
           </div>
        </div>
        
        <form onSubmit={handleAuth} className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase text-white/40 tracking-widest ml-1">Email Corporativo</Label>
              <Input 
                type="email" 
                placeholder="usuario@arkha.com" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required 
                className="bg-white/5 border-white/10 text-white font-bold h-12 rounded-xl focus:ring-primary/50" 
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase text-white/40 tracking-widest ml-1">Clave de Seguridad</Label>
              <Input 
                type="password" 
                placeholder="••••••••" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                required 
                className="bg-white/5 border-white/10 text-white font-bold h-12 rounded-xl focus:ring-primary/50" 
              />
            </div>
          </div>

          <div className="space-y-3 pt-4">
            <Button type="submit" disabled={isLoading} className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-bold text-sm tracking-widest rounded-xl">
              {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : (isLogin ? 'INICIAR SESIÓN' : 'REGISTRAR OPERADOR')}
            </Button>
            
            <Button 
              type="button" 
              variant="outline" 
              onClick={handleAnonymousAuth} 
              disabled={isLoading}
              className="w-full h-12 border-white/10 bg-transparent text-white font-bold text-sm tracking-widest rounded-xl hover:bg-white/5"
            >
              ACCESO DEMO (GUEST)
            </Button>
          </div>

          <div className="text-center">
            <button 
              type="button" 
              onClick={() => setIsLogin(!isLogin)} 
              className="text-[10px] font-bold text-white/30 hover:text-white transition-colors uppercase tracking-widest"
            >
              {isLogin ? '¿No tienes cuenta corporativa?' : '¿Ya tienes acceso?'}
            </button>
          </div>
        </form>
      </Card>
      
      <div className="absolute bottom-10 text-[10px] font-bold text-white/20 uppercase tracking-[0.5em]">
        ARKHA GLOBAL INFRASTRUCTURE • SECURE CHANNEL
      </div>
    </div>
  );
}

function ArkhaSidebar({ activeTab, onTabChange, orgName, onLogout }: { activeTab: TabType, onTabChange: (tab: TabType) => void, orgName: string, onLogout: () => void }) {
  return (
    <Sidebar className="bg-primary border-none shadow-none text-white z-30 h-full" style={{ "--sidebar-width": "18rem" } as any}>
      <SidebarHeader className="h-20 flex items-center px-6 shrink-0">
        <div className="flex items-center gap-3 font-bold text-xl tracking-tight text-white group cursor-pointer" onClick={() => onTabChange('control')}>
          <div className="h-10 w-10 bg-white/20 flex items-center justify-center rounded-xl border border-white/30">
            <Zap className="h-6 w-6 text-white" />
          </div>
          <span className="font-extrabold text-2xl lowercase tracking-tighter">{orgName}</span>
        </div>
      </SidebarHeader>

      <SidebarContent className="flex-1 overflow-hidden px-4">
        <ScrollArea className="h-full w-full">
          <div className="space-y-2 py-4">
            <SidebarMenu className="space-y-1">
              <SidebarMenuItem>
                <SidebarMenuButton 
                  isActive={activeTab === 'control'} 
                  onClick={() => onTabChange('control')}
                  className={cn(
                    "h-12 rounded-xl transition-all gap-4 px-4 flex items-center w-full justify-start",
                    activeTab === 'control' ? "bg-white/20 text-white shadow-lg" : "text-white/70 hover:text-white hover:bg-white/10"
                  )}
                >
                  <Home className="h-5 w-5 shrink-0" />
                  <span className="font-bold text-xs uppercase tracking-widest truncate">Centro de Control</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton 
                  isActive={activeTab === 'deals'} 
                  onClick={() => onTabChange('deals')}
                  className={cn(
                    "h-12 rounded-xl transition-all gap-4 px-4 flex items-center w-full justify-start",
                    activeTab === 'deals' ? "bg-white/20 text-white shadow-lg" : "text-white/70 hover:text-white hover:bg-white/10"
                  )}
                >
                  <Handshake className="h-5 w-5 shrink-0" />
                  <span className="font-bold text-xs uppercase tracking-widest truncate">Operaciones (Deal Rooms)</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton 
                  isActive={activeTab === 'marketplace'} 
                  onClick={() => onTabChange('marketplace')}
                  className={cn(
                    "h-12 rounded-xl transition-all gap-4 px-4 flex items-center w-full justify-start", 
                    activeTab === 'marketplace' ? "bg-white/20 text-white shadow-lg" : "text-white/70 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <ShoppingBag className="h-5 w-5 shrink-0" />
                  <span className="font-bold text-xs uppercase tracking-widest truncate">Marketplace</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton 
                  isActive={activeTab === 'agent'} 
                  onClick={() => onTabChange('agent')}
                  className={cn(
                    "h-12 rounded-xl transition-all gap-4 px-4 flex items-center w-full justify-start", 
                    activeTab === 'agent' ? "bg-white/20 text-white shadow-lg" : "text-white/70 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <FileSearch className="h-5 w-5 shrink-0" />
                  <span className="font-bold text-xs uppercase tracking-widest truncate">Agente de Cumplimiento</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton 
                  isActive={activeTab === 'border'} 
                  onClick={() => onTabChange('border')}
                  className={cn(
                    "h-12 rounded-xl transition-all gap-4 px-4 flex items-center w-full justify-start", 
                    activeTab === 'border' ? "bg-white/20 text-white shadow-lg" : "text-white/70 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <Radar className="h-5 w-5 shrink-0" />
                  <span className="font-bold text-xs uppercase tracking-widest truncate">Logística Fronteriza</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton 
                  isActive={activeTab === 'branding'} 
                  onClick={() => onTabChange('branding')}
                  className={cn(
                    "h-12 rounded-xl transition-all gap-4 px-4 flex items-center w-full justify-start", 
                    activeTab === 'branding' ? "bg-white/20 text-white shadow-lg" : "text-white/70 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <Palette className="h-5 w-5 shrink-0" />
                  <span className="font-bold text-xs uppercase tracking-widest truncate">Personalización</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton 
                  isActive={activeTab === 'payments'} 
                  onClick={() => onTabChange('payments')}
                  className={cn(
                    "h-12 rounded-xl transition-all gap-4 px-4 flex items-center w-full justify-start", 
                    activeTab === 'payments' ? "bg-white/20 text-white shadow-lg" : "text-white/70 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <Banknote className="h-5 w-5 shrink-0" />
                  <span className="font-bold text-xs uppercase tracking-widest truncate">Cuentas y Liquidación</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </div>
        </ScrollArea>
      </SidebarContent>

      <SidebarFooter className="p-6 shrink-0 border-t border-white/10">
        <Button 
          variant="ghost" 
          onClick={onLogout} 
          className="w-full h-12 px-4 hover:bg-white/10 gap-4 text-white hover:text-white transition-colors rounded-xl flex items-center justify-start"
        >
          <div className="h-8 w-8 bg-black/40 rounded-full flex items-center justify-center shrink-0">
             <LogOut className="h-4 w-4" />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-widest truncate">Cerrar Sesión</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
