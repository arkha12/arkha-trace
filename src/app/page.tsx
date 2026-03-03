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

  const [orgName, setOrgName] = useState('ARKHA INFRASTRUCTURE');
  const [primaryColor, setPrimaryColor] = useState('222 47% 11%');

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
      name: 'marketplace.steel', 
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
      name: 'marketplace.oil', 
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
        { time: format(new Date(), 'hh:mm a'), user: 'SYSTEM', action: 'PROTOCOL_INITIATED', desc: `Operation ${rfqTransport} opened in institutional channel.` },
        { time: format(new Date(), 'hh:mm a'), user: 'SYSTEM', action: 'MASTER_AGREEMENT_VALIDATED', desc: 'Standard contract terms verified by regional compliance.' }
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
            { time: format(new Date(), 'hh:mm a'), user: user.email?.split('@')[0]?.toUpperCase() || 'ANONYMOUS', action: 'CAPITAL_ESCROWED', desc: `Payment of $${deal.amount.toLocaleString()} secured in operational escrow.` }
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

  const TransportIcon = getTransportIcon(selectedDeal?.transportType);

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background text-foreground">
        <ArkhaSidebar activeTab={activeTab} onTabChange={(tab) => { setActiveTab(tab); setSelectedDealId(null); }} orgName={orgName} onLogout={() => signOut(auth)} />
        <SidebarInset>
          <header className="flex h-12 items-center justify-between px-6 border-b border-border bg-white sticky top-0 z-50">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="hover:text-primary transition-colors h-8 w-8" />
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-bold text-muted-foreground tracking-tighter uppercase">ARKHA INFRASTRUCTURE PROTOCOL v4.0</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggleTheme}>
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
              <Button variant="ghost" className="text-[10px] font-bold uppercase tracking-widest h-8 px-2 border-x rounded-none" onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}>
                {language === 'es' ? 'ENGLISH' : 'ESPAÑOL'}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-8 flex items-center gap-2 px-2 hover:bg-slate-50 rounded-none">
                    <Avatar className="h-6 w-6 rounded-sm">
                      <AvatarFallback className="bg-slate-900 text-white text-[9px] font-bold rounded-sm uppercase">{user.email?.substring(0, 2) || user.uid.substring(0, 2)}</AvatarFallback>
                    </Avatar>
                    <span className="text-[10px] font-bold uppercase tracking-tight hidden md:block">{user.email?.split('@')[0]}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 mt-1 rounded-none border-t-2 border-primary" align="end">
                  <DropdownMenuLabel className="text-[9px] font-black uppercase text-muted-foreground">ACTIVE OPERATOR</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setActiveTab('branding')} className="cursor-pointer text-[10px] font-bold uppercase gap-3"><Settings className="h-3.5 w-3.5" /> SYSTEM CONFIG</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => signOut(auth)} className="cursor-pointer text-[10px] font-bold uppercase gap-3 text-destructive"><LogOut className="h-3.5 w-3.5" /> TERMINATE SESSION</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="p-6 space-y-6 max-w-[1600px] mx-auto animate-in fade-in duration-500">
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
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 border border-border">
                  <div className="space-y-1">
                    <h1 className="text-xl font-bold tracking-tighter uppercase leading-none">{t.dashboard.nucleus} <span className="text-muted-foreground font-medium">/ TERMINAL</span></h1>
                    <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">{orgName} - OPERATIONAL NUCLEUS</p>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={() => setActiveTab('deals')} className="bg-slate-900 text-white gap-2 font-bold px-4 h-9 rounded-none border-b-2 border-primary hover:bg-slate-800 transition-all">
                      <Workflow className="h-3.5 w-3.5" />
                      <span className="text-[10px] uppercase tracking-widest">ACTIVE DEALS</span>
                    </Button>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-4">
                  <StatCard title="SYSTEM INTEGRITY" value="99.9%" icon={ShieldCheck} color="text-slate-800" badge="STABLE" description="Network Integrity Rating" />
                  <StatCard title="CAPITAL IN CUSTODY" value={`$${walletBalance.toLocaleString()}`} icon={Banknote} color="text-slate-800" badge="AUDITED" description="Institutional Settlement Capital" />
                  <StatCard title="ACTIVE TRADE FLOWS" value={deals?.length || 0} icon={Handshake} color="text-slate-800" badge="OPERATIONAL" description="Live Trade Operations" />
                  <StatCard title="EXPOSURE RATING" value="1.0%" icon={ShieldAlert} color="text-slate-500" badge="LOW" description="Global Compliance Exposure" />
                </div>
              </div>
            )}

            {activeTab === 'deals' && (
              <div className="space-y-6">
                {!selectedDealId ? (
                  <>
                    <div className="flex items-center justify-between bg-white border border-border p-6">
                      <div className="space-y-1">
                        <h1 className="text-xl font-bold tracking-tighter uppercase text-slate-900">{t.deals.title}</h1>
                        <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">{t.deals.desc}</p>
                      </div>
                      <Button onClick={() => setActiveTab('marketplace')} className="bg-slate-900 text-white font-bold uppercase text-[10px] tracking-widest h-10 px-6 rounded-none">
                        NEW OPERATION
                      </Button>
                    </div>

                    {isDealsLoading ? (
                      <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-slate-400" /></div>
                    ) : deals && deals.length > 0 ? (
                      <div className="grid gap-2">
                        {deals.map((deal) => {
                          const CurrentIcon = getTransportIcon(deal.transportType);
                          return (
                            <Card key={deal.id} className="bg-white border border-border rounded-none overflow-hidden hover:border-slate-400 transition-all shadow-none">
                              <div className="p-4 grid gap-6 lg:grid-cols-[1fr_300px_250px] items-center">
                                <div className="flex gap-4 items-center">
                                  <div className="h-10 w-10 bg-slate-100 flex items-center justify-center shrink-0">
                                    <CurrentIcon className="h-5 w-5 text-slate-900" />
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-3">
                                      <h3 className="text-sm font-bold uppercase tracking-tight text-slate-900">{deal.commodity}</h3>
                                      <Badge variant="outline" className="text-[8px] font-bold uppercase border-slate-300 h-4">{deal.transportType}</Badge>
                                    </div>
                                    <div className="flex gap-2 text-[9px] font-bold text-muted-foreground uppercase mt-0.5">
                                      <span>ID: {deal.id.substring(0, 8).toUpperCase()}</span>
                                      <span>|</span>
                                      <span>SUPPLIER: {deal.sellerId}</span>
                                    </div>
                                  </div>
                                </div>

                                <div className="space-y-2">
                                  <div className="flex justify-between items-center px-1">
                                    <span className="text-[8px] font-bold text-muted-foreground uppercase">{t.deals.status}</span>
                                    <span className="text-[9px] font-bold uppercase text-slate-900">
                                      {t.deals.timeline[deal.status.toLowerCase() as keyof typeof t.deals.timeline]}
                                    </span>
                                  </div>
                                  <div className="h-1 w-full bg-slate-100 relative">
                                    <div 
                                      className="absolute top-0 left-0 h-full bg-slate-900 transition-all duration-1000" 
                                      style={{ width: `${(['NEGOTIATION', 'FUNDED', 'SHIPPING', 'DELIVERED', 'SETTLED'].indexOf(deal.status) + 1) * 20}%` }} 
                                    />
                                  </div>
                                </div>

                                <div className="flex items-center justify-end gap-6">
                                  <div className="text-right">
                                    <p className="text-[8px] font-bold text-muted-foreground uppercase">AMOUNT</p>
                                    <p className="text-sm font-bold text-slate-900">${deal.amount.toLocaleString()}</p>
                                  </div>
                                  <Button onClick={() => setSelectedDealId(deal.id)} variant="outline" className="h-8 text-[9px] font-bold uppercase tracking-widest rounded-none border-slate-300">
                                    OPEN ROOM
                                  </Button>
                                </div>
                              </div>
                            </Card>
                          );
                        })}
                      </div>
                    ) : (
                      <Card className="bg-white border border-border border-dashed p-20 flex flex-col items-center justify-center text-center space-y-4 rounded-none">
                        <Handshake className="h-10 w-10 text-slate-200" />
                        <h3 className="text-xs font-bold uppercase text-slate-400">NO ACTIVE TRADE OPERATIONS</h3>
                        <Button onClick={() => setActiveTab('marketplace')} className="bg-slate-900 text-white px-6 h-9 font-bold uppercase text-[10px] rounded-none">MARKETPLACE</Button>
                      </Card>
                    )}
                  </>
                ) : (
                  <div className="space-y-6 animate-in slide-in-from-right duration-300">
                    <div className="flex items-center justify-between bg-white p-4 border border-border">
                      <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" onClick={() => setSelectedDealId(null)} className="h-8 w-8 hover:bg-slate-50 rounded-none border">
                          <ArrowLeft className="h-4 w-4" />
                        </Button>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-3">
                            <h1 className="text-lg font-bold tracking-tight uppercase text-slate-900">{selectedDeal?.commodity}</h1>
                            <Badge className="bg-slate-900 text-[9px] font-bold uppercase px-2 h-4 rounded-none">#{selectedDeal?.id.substring(0, 8).toUpperCase()}</Badge>
                          </div>
                          <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">DEAL ROOM OPERATIONAL CHANNEL</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                         <div className="text-right">
                           <p className="text-[8px] font-bold text-muted-foreground uppercase">SETTLEMENT VALUE</p>
                           <p className="text-base font-bold text-slate-900">${selectedDeal?.amount.toLocaleString()} USD</p>
                         </div>
                         <div className="h-8 w-px bg-slate-100" />
                         <div className="text-right">
                           <p className="text-[8px] font-bold text-muted-foreground uppercase">INTEGRITY SCORE</p>
                           <div className="flex items-center gap-2 justify-end">
                             <span className={cn("text-base font-bold", (selectedDeal?.complianceScore || 0) > 90 ? "text-slate-900" : "text-orange-600")}>
                               {selectedDeal?.complianceScore || 0}%
                             </span>
                             <ShieldCheck className={cn("h-3.5 w-3.5", (selectedDeal?.complianceScore || 0) > 90 ? "text-slate-900" : "text-orange-600")} />
                           </div>
                         </div>
                      </div>
                    </div>

                    {selectedDeal?.status === 'NEGOTIATION' && (
                      <div className="bg-slate-900 p-5 text-white flex items-center justify-between border-b-4 border-primary shadow-xl">
                        <div className="flex items-center gap-4">
                          <div className="h-10 w-10 bg-white/10 flex items-center justify-center border border-white/20">
                            <ShieldAlert className="h-5 w-5 text-white" />
                          </div>
                          <div className="space-y-0.5">
                            <h3 className="text-sm font-bold uppercase tracking-tight">CRITICAL ACTION REQUIRED: CAPITAL DEPOSIT</h3>
                            <p className="text-[9px] font-bold opacity-60 uppercase tracking-widest">TRANSFER FUNDS TO OPERATIONAL ESCROW TO INITIATE LOGISTICS PROTOCOL</p>
                          </div>
                        </div>
                        <Button onClick={() => handlePurchase(selectedDeal)} className="bg-white text-slate-900 hover:bg-slate-100 font-bold uppercase text-[10px] h-10 px-8 rounded-none">
                          DEPOSIT $ {selectedDeal.amount.toLocaleString()}
                        </Button>
                      </div>
                    )}

                    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
                      <div className="space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                          <Card className="bg-white border border-border rounded-none shadow-none overflow-hidden">
                            <CardHeader className="bg-slate-50 py-3 px-4 border-b flex flex-row items-center justify-between">
                              <div className="flex items-center gap-2">
                                <SearchCode className="h-3.5 w-3.5 text-slate-500" />
                                <CardTitle className="text-[9px] font-bold uppercase tracking-widest">PREDICTIVE RISK RATING</CardTitle>
                              </div>
                            </CardHeader>
                            <CardContent className="p-4 space-y-4">
                              <div className="grid gap-4">
                                <div className="space-y-1">
                                  <div className="flex justify-between items-end">
                                    <span className="text-[8px] font-bold text-muted-foreground uppercase">DISPUTE PROBABILITY</span>
                                    <span className="text-[10px] font-bold">{selectedDeal?.disputeProbability}%</span>
                                  </div>
                                  <Progress value={selectedDeal?.disputeProbability} className="h-1 bg-slate-100 rounded-none" />
                                </div>
                                <div className="space-y-1">
                                  <div className="flex justify-between items-end">
                                    <span className="text-[8px] font-bold text-muted-foreground uppercase">DELAY PROBABILITY</span>
                                    <span className="text-[10px] font-bold">{selectedDeal?.delayProbability}%</span>
                                  </div>
                                  <Progress value={selectedDeal?.delayProbability} className="h-1 bg-slate-100 rounded-none" />
                                </div>
                              </div>
                            </CardContent>
                          </Card>

                          <Card className="bg-white border border-border rounded-none shadow-none overflow-hidden">
                            <CardHeader className="bg-slate-50 py-3 px-4 border-b flex flex-row items-center justify-between">
                              <div className="flex items-center gap-2">
                                <MapPin className="h-3.5 w-3.5 text-slate-500" />
                                <CardTitle className="text-[9px] font-bold uppercase tracking-widest">LOGISTICS MILESTONES</CardTitle>
                              </div>
                            </CardHeader>
                            <CardContent className="p-4">
                               <div className="space-y-3">
                                 {(selectedDeal?.logisticsMilestones || getMilestones(selectedDeal?.transportType || 'TERRESTRIAL')).map((m: any, idx: number) => (
                                   <div key={idx} className="flex items-center justify-between">
                                      <div className="flex items-center gap-2">
                                        <div className={cn(
                                          "h-4 w-4 rounded-none flex items-center justify-center border",
                                          m.status === 'COMPLETE' ? "bg-slate-900 text-white border-slate-900" : 
                                          m.status === 'ACTIVE' ? "bg-slate-100 border-slate-300 text-slate-600 animate-pulse" : "bg-white border-slate-200 text-slate-200"
                                        )}>
                                          {m.status === 'COMPLETE' ? <Check className="h-2.5 w-2.5" /> : <div className="h-1 w-1 bg-current" />}
                                        </div>
                                        <span className={cn("text-[9px] font-bold uppercase tracking-tight", m.status === 'PENDING' ? "text-slate-400" : "text-slate-900")}>{m.label}</span>
                                      </div>
                                      <span className="text-[8px] font-bold text-muted-foreground uppercase">{m.timestamp}</span>
                                   </div>
                                 ))}
                               </div>
                            </CardContent>
                          </Card>
                        </div>

                        <Card className="bg-white border border-border rounded-none shadow-none overflow-hidden">
                          <CardHeader className="bg-slate-50 py-3 px-4 border-b flex flex-row items-center justify-between">
                            <div className="flex items-center gap-2">
                              <FileCheck className="h-3.5 w-3.5 text-slate-500" />
                              <CardTitle className="text-[9px] font-bold uppercase tracking-widest">DOCUMENT REPOSITORY</CardTitle>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()} className="text-[9px] font-bold uppercase text-slate-900 rounded-none h-6 gap-2">
                              <Plus className="h-3 w-3" /> UPLOAD
                            </Button>
                          </CardHeader>
                          <CardContent className="p-0">
                            <Table>
                              <TableHeader className="bg-slate-50/50">
                                <TableRow className="border-b h-10">
                                  <TableHead className="text-[8px] font-bold uppercase tracking-widest px-4">DOCUMENT TYPE</TableHead>
                                  <TableHead className="text-[8px] font-bold uppercase tracking-widest px-4">VERIFICATION STATUS</TableHead>
                                  <TableHead className="text-right px-4"></TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedDeal?.documents?.map((doc: any, i: number) => (
                                  <TableRow key={i} className="hover:bg-slate-50/30 border-b last:border-0 h-12">
                                    <TableCell className="px-4">
                                      <div className="flex items-center gap-3">
                                        <FileText className="h-4 w-4 text-slate-400" />
                                        <span className="text-[10px] font-bold text-slate-900 uppercase">{doc.type}</span>
                                      </div>
                                    </TableCell>
                                    <TableCell className="px-4">
                                      <Badge variant="outline" className={cn(
                                        "text-[8px] font-bold uppercase border-none px-2 py-0.5 rounded-none",
                                        doc.status === 'VERIFIED' || doc.status === 'READY' ? "bg-slate-100 text-slate-900" : 
                                        doc.status === 'RISK_DETECTED' ? "bg-red-50 text-red-600" : "bg-slate-50 text-slate-400"
                                      )}>
                                        {doc.status}
                                      </Badge>
                                    </TableCell>
                                    <TableCell className="text-right px-4">
                                      <Button variant="ghost" size="icon" className="h-6 w-6"><MoreVertical className="h-3.5 w-3.5" /></Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </CardContent>
                        </Card>

                        <Card className="bg-white border border-border rounded-none shadow-none overflow-hidden">
                          <CardHeader className="bg-slate-50 py-3 px-4 border-b">
                            <div className="flex items-center gap-2">
                              <Banknote className="h-3.5 w-3.5 text-slate-500" />
                              <CardTitle className="text-[9px] font-bold uppercase tracking-widest">ESCROW PROTOCOL STATUS</CardTitle>
                            </div>
                          </CardHeader>
                          <CardContent className="p-6">
                            <div className="grid grid-cols-4 gap-4 relative">
                              {[
                                { label: 'CHANNEL OPEN', status: 'COMPLETE', icon: Plus },
                                { label: 'CAPITAL SECURED', status: selectedDeal?.status !== 'NEGOTIATION' ? 'COMPLETE' : 'PENDING', icon: Wallet },
                                { label: 'INSPECTION OK', status: 'PENDING', icon: ShieldCheck },
                                { label: 'FINAL RELEASE', status: 'PENDING', icon: Zap }
                              ].map((step, i) => (
                                <div key={i} className="flex flex-col items-center gap-2 relative z-10">
                                  <div className={cn(
                                    "h-10 w-10 flex items-center justify-center border-2 transition-all duration-500 rounded-none",
                                    step.status === 'COMPLETE' ? "bg-slate-900 border-slate-900 text-white" : "bg-white border-slate-200 text-slate-200"
                                  )}>
                                    <step.icon className="h-5 w-5" />
                                  </div>
                                  <span className="text-[8px] font-bold uppercase tracking-widest text-center leading-tight">{step.label}</span>
                                </div>
                              ))}
                              <div className="absolute top-5 left-0 w-full h-px bg-slate-100 -z-0" />
                            </div>
                          </CardContent>
                        </Card>
                      </div>

                      <Card className="bg-white border border-border rounded-none shadow-none flex flex-col h-[700px]">
                        <CardHeader className="bg-slate-50 border-b py-3 px-4 flex flex-row items-center justify-between">
                          <div className="flex items-center gap-2">
                            <History className="h-3.5 w-3.5 text-slate-500" />
                            <CardTitle className="text-[9px] font-bold uppercase tracking-widest">OPERATIONAL LOG</CardTitle>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="h-1.5 w-1.5 bg-slate-900 animate-pulse" />
                            <span className="text-[8px] font-bold uppercase tracking-widest text-slate-900">VERIFYING LIVE</span>
                          </div>
                        </CardHeader>
                        <ScrollArea className="flex-1 p-4">
                          <div className="space-y-6 relative">
                            {selectedDeal?.activity?.map((act: any, i: number) => (
                              <div key={i} className="flex gap-3 border-l-2 border-slate-100 pl-4 relative">
                                <div className="absolute -left-[5px] top-1 h-2 w-2 bg-slate-900" />
                                <div className="space-y-1 w-full">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[8px] font-bold text-slate-900 uppercase tracking-widest">{act.user}</span>
                                    <span className="text-[8px] font-medium text-muted-foreground">{act.time}</span>
                                  </div>
                                  <p className="text-[10px] font-bold uppercase text-slate-900 tracking-tight leading-none">{act.action}</p>
                                  <p className="text-[10px] font-medium text-slate-600 leading-tight">{act.desc}</p>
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
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-6 border">
                  <div className="space-y-1">
                    <h1 className="text-xl font-bold tracking-tighter uppercase">{t.marketplace.title}</h1>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{t.marketplace.desc}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={syncMarketData} disabled={isSyncingMarket} className="border-slate-300 h-9 font-bold text-[9px] rounded-none">
                    <RefreshCcw className={cn("h-3 w-3 mr-2", isSyncingMarket && "animate-spin")} />
                    RE-SYNC ARKHA INDEX
                  </Button>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {commodities.map((item) => (
                    <Card key={item.id} className="bg-white border border-border rounded-none overflow-hidden hover:border-slate-400 transition-all shadow-none flex flex-col">
                      <div className="h-40 bg-slate-100 relative overflow-hidden">
                        <img src={`https://picsum.photos/seed/${item.ticker}/600/300`} alt={item.ticker} className="w-full h-full object-cover grayscale opacity-80" />
                        <div className="absolute top-3 left-3 flex gap-1.5">
                           <Badge className="bg-slate-900 text-white text-[8px] font-bold uppercase px-2 h-4 rounded-none">{item.grade}</Badge>
                           {item.verified && <Badge className="bg-white text-slate-900 border border-slate-900 text-[8px] font-bold uppercase px-2 h-4 rounded-none flex gap-1">VERIFIED</Badge>}
                        </div>
                      </div>

                      <CardContent className="p-5 space-y-4 flex-1 flex flex-col">
                        <div className="flex justify-between items-start">
                           <div className="space-y-0.5">
                             <p className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">{item.source}</p>
                             <div className="flex items-end gap-1.5">
                               <span className="text-xl font-bold tracking-tighter leading-none">${item.price}</span>
                               <span className="text-[10px] font-bold text-muted-foreground uppercase">{item.unit}</span>
                             </div>
                           </div>
                           <Badge variant="outline" className={cn("text-[9px] font-bold px-1.5 h-4 border-none rounded-none", item.trend === 'up' ? "bg-slate-50 text-slate-900" : "bg-red-50 text-red-600")}>
                             {item.trend === 'up' ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />} {item.change}
                           </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 py-3 border-y border-slate-50">
                           <div className="space-y-0.5">
                             <p className="text-[7px] font-bold text-muted-foreground uppercase">MIN ORDER VOLUME</p>
                             <p className="text-[10px] font-bold text-slate-900 uppercase">{item.moq}</p>
                           </div>
                           <div className="space-y-0.5">
                             <p className="text-[7px] font-bold text-muted-foreground uppercase">INCOTERM / PORT</p>
                             <p className="text-[10px] font-bold text-slate-900 uppercase">{item.incoterm} / {item.location.split(',')[0]}</p>
                           </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-2 mt-auto">
                           <Button variant="outline" onClick={() => { setSelectedCommodity(item); setIsRfqOpen(true); }} className="text-[9px] font-bold uppercase h-9 border-slate-300 rounded-none">
                             {t.marketplace.requestQuote}
                           </Button>
                           <Button onClick={() => { setSelectedCommodity(item); setIsRfqOpen(true); }} className="text-[9px] font-bold uppercase h-9 bg-slate-900 text-white rounded-none hover:bg-slate-800">
                             INITIATE DEAL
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
                  <div className="bg-white border-2 border-dashed border-slate-200 min-h-[400px] flex flex-col items-center justify-center text-center p-12 relative">
                    <div className="absolute inset-0 scan-line-container pointer-events-none overflow-hidden">
                       <div className="w-full h-1 bg-slate-900/5 absolute animate-scan-line" />
                    </div>
                    <div className="space-y-6 relative z-10">
                      <div className="h-20 w-20 bg-slate-100 flex items-center justify-center mx-auto border border-slate-200">
                        <Scan className="h-10 w-10 text-slate-400" />
                      </div>
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tighter uppercase">{t.camera.title} / SCANNER</h2>
                        <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest">{t.camera.desc}</p>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2 justify-center pt-4">
                        <Button onClick={() => setIsCameraOpen(true)} className="h-12 px-8 bg-slate-900 text-white font-bold uppercase text-[10px] tracking-widest rounded-none">
                          <Camera className="h-4 w-4 mr-3" /> {t.camera.capture}
                        </Button>
                        <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="h-12 px-8 border-slate-300 font-bold uppercase text-[10px] tracking-widest rounded-none">
                          <Upload className="h-4 w-4 mr-3" /> {t.branding.upload}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
                {isAnalyzing && (
                  <div className="bg-white border p-16 flex flex-col items-center justify-center text-center min-h-[450px]">
                    <div className="space-y-10 w-full max-w-sm">
                      <div className="relative h-40 w-40 mx-auto">
                        <div className="absolute inset-0 border-4 border-slate-100" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <RefreshCcw className="h-12 w-12 text-slate-900 animate-spin" />
                        </div>
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-900">SYNCHRONIZING SYSTEM PROTOCOL...</h3>
                        <Progress value={analysisProgress} className="h-1 bg-slate-100 rounded-none" />
                      </div>
                    </div>
                  </div>
                )}
                {analysisResult && (
                  <div className="space-y-6">
                    <Card className="bg-white border border-border rounded-none shadow-none overflow-hidden">
                      <CardHeader className="bg-slate-900 text-white py-4 px-6 flex flex-row items-center justify-between">
                        <div className="flex items-center gap-3">
                          <ShieldCheck className="h-5 w-5 text-white" />
                          <CardTitle className="text-sm font-bold tracking-tight uppercase">SYSTEM VERIFICATION DATA</CardTitle>
                        </div>
                        <Badge className="px-3 h-5 text-[9px] font-bold uppercase bg-white text-slate-900 rounded-none">PROTOCOL: {analysisResult.analysis.riskStatus}</Badge>
                      </CardHeader>
                      <CardContent className="p-0">
                        <Table>
                          <TableHeader className="bg-slate-50">
                            <TableRow className="h-10 border-b">
                              <TableHead className="text-[9px] font-bold uppercase px-6">ITEM DESCRIPTION</TableHead>
                              <TableHead className="text-[9px] font-bold uppercase px-6">HEAT / BATCH ID</TableHead>
                              <TableHead className="text-[9px] font-bold uppercase px-6 text-right">STATUS</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {analysisResult.extractedData.commodities.map((item, idx) => (
                              <TableRow key={idx} className="h-12 border-b last:border-0 hover:bg-slate-50/30">
                                <TableCell className="px-6 text-[10px] font-bold uppercase">{item.description}</TableCell>
                                <TableCell className="px-6 font-mono text-[10px] font-bold text-slate-900">{item.heatNumber || 'N/A'}</TableCell>
                                <TableCell className="px-6 text-right">
                                  <Badge variant="outline" className="text-[8px] font-bold uppercase border-slate-200 text-slate-900 rounded-none">SYSTEM VALIDATED</Badge>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                        <div className="p-6 bg-slate-50 border-t border-slate-100">
                          <p className="text-[9px] font-bold uppercase text-muted-foreground mb-1">OPERATIONAL RECOMMENDATION</p>
                          <p className="text-xs font-bold text-slate-900 uppercase leading-relaxed tracking-tight">{analysisResult.recommendation}</p>
                        </div>
                      </CardContent>
                    </Card>
                    <Button onClick={() => { setAnalysisResult(null); }} variant="outline" className="rounded-none font-bold uppercase text-[10px] h-10 px-8">NEW SCAN</Button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'border' && (
              <div className="space-y-6">
                <div className="bg-white border p-6">
                  <h1 className="text-xl font-bold tracking-tighter uppercase leading-none text-slate-900">{t.logistics.title} / MONITOR</h1>
                </div>
                <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
                  <Card className="bg-white border border-border rounded-none shadow-none overflow-hidden">
                    <CardHeader className="py-3 px-4 border-b flex flex-row items-center justify-between bg-slate-50">
                      <div className="flex items-center gap-2"><Radar className="h-3.5 w-3.5 text-slate-500" /><CardTitle className="text-[9px] font-bold uppercase text-slate-700 tracking-widest">{t.logistics.vesselTracker}</CardTitle></div>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                      <div className="p-5 border bg-slate-50/50">
                        <div className="flex items-start justify-between mb-8">
                          <div className="flex gap-4">
                            <Ship className="h-10 w-10 text-slate-900" />
                            <div className="space-y-0.5">
                              <h3 className="text-lg font-bold uppercase tracking-tight text-slate-900">ARKHA EXPLORER (AIS: 2841)</h3>
                              <Badge className="text-[9px] font-bold uppercase bg-slate-900 text-white rounded-none">IN TRANSIT</Badge>
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-white p-4 border"><p className="text-[8px] font-bold text-muted-foreground uppercase">CARGO TYPE</p><p className="text-[10px] font-bold uppercase">INDUSTRIAL COILS</p></div>
                          <div className="bg-white p-4 border"><p className="text-[8px] font-bold text-muted-foreground uppercase">SYSTEM HEALTH</p><p className="text-[10px] font-bold text-slate-900">99.4% NOMINAL</p></div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === 'audit' && (
              <div className="space-y-6">
                <div className="bg-white border p-6">
                  <h1 className="text-xl font-bold tracking-tighter uppercase leading-none text-slate-900">{t.sidebar.audit} / LOG</h1>
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                  <StatCard title="TOTAL AUDITED VOLUME" value="$1.2M" icon={Scale} color="text-slate-800" badge="Q1 2026" description="Cumulative settlement volume" />
                  <StatCard title="MEAN COMPLIANCE" value="94.2%" icon={ShieldCheck} color="text-slate-800" badge="NOMINAL" description="Organizational integrity index" />
                  <StatCard title="SYSTEM ANOMALIES" value="14" icon={AlertTriangle} color="text-red-600" badge="RESOLVED" description="Detected discrepancies" />
                </div>
                <Card className="bg-white border border-border rounded-none shadow-none overflow-hidden">
                   <CardHeader className="bg-slate-50 border-b py-3 px-4 flex flex-row items-center justify-between">
                      <div className="flex items-center gap-2"><History className="h-3.5 w-3.5 text-slate-500" /><CardTitle className="text-[9px] font-bold uppercase tracking-widest text-slate-700">GLOBAL AUDIT REPOSITORY</CardTitle></div>
                      <Button variant="outline" size="sm" className="text-[9px] font-bold uppercase rounded-none h-7 border-slate-300">EXPORT REPORT</Button>
                   </CardHeader>
                   <CardContent className="p-0">
                      <Table>
                        <TableHeader>
                          <TableRow className="h-10 border-b">
                            <TableHead className="text-[9px] font-bold uppercase px-6">DEAL ID</TableHead>
                            <TableHead className="text-[9px] font-bold uppercase px-6">COMMODITY</TableHead>
                            <TableHead className="text-[9px] font-bold uppercase px-6">DATE</TableHead>
                            <TableHead className="text-[9px] font-bold uppercase px-6">INTEGRITY SCORE</TableHead>
                            <TableHead className="text-[9px] font-bold uppercase px-6 text-right">PROTOCOL</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {deals?.map((deal) => (
                            <TableRow key={deal.id} className="h-12 border-b last:border-0 hover:bg-slate-50/30">
                              <TableCell className="px-6 text-[10px] font-bold">#{deal.id.substring(0, 8).toUpperCase()}</TableCell>
                              <TableCell className="px-6 text-[10px] font-bold uppercase">{deal.commodity}</TableCell>
                              <TableCell className="px-6 text-[10px] font-medium">{format(new Date(deal.createdAt), 'dd/MM/yyyy')}</TableCell>
                              <TableCell className="px-6">
                                <Badge variant="outline" className="bg-slate-50 text-slate-900 border-none font-bold text-[9px] rounded-none">{deal.complianceScore}% VALID</Badge>
                              </TableCell>
                              <TableCell className="px-6 text-right text-[10px] font-bold text-slate-900 uppercase">SYSTEM VERIFIED</TableCell>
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
                <div className="bg-white border p-6">
                  <h1 className="text-xl font-bold tracking-tighter uppercase leading-none">{t.branding.title}</h1>
                </div>
                <Card className="bg-white border border-border rounded-none shadow-none p-8 space-y-6 max-w-md">
                    <div className="space-y-2">
                      <Label className="text-[9px] font-bold uppercase text-muted-foreground tracking-widest">NETWORK ORGANIZATION NAME</Label>
                      <Input value={orgName} onChange={(e) => setOrgName(e.target.value)} className="font-bold h-11 rounded-none border-slate-300" />
                    </div>
                    <div className="space-y-4">
                       <Label className="text-[9px] font-bold uppercase text-muted-foreground tracking-widest">BRAND ACCENT COLOR</Label>
                       <div className="grid grid-cols-5 gap-3">
                         {['222 47% 11%', '215 20% 40%', '142 30% 25%', '0 0% 0%', '217 30% 20%'].map((c) => (
                           <button key={c} onClick={() => setPrimaryColor(c)} className={cn("aspect-square rounded-none border-2 transition-all", primaryColor === c ? "border-slate-900" : "border-transparent")} style={{ backgroundColor: `hsl(${c})` }} />
                         ))}
                       </div>
                    </div>
                    <Button className="w-full h-11 bg-slate-900 text-white font-bold uppercase tracking-widest text-[10px] rounded-none">SAVE CONFIGURATION</Button>
                </Card>
              </div>
            )}

            {activeTab === 'payments' && (
              <div className="space-y-6">
                <div className="bg-white border p-6">
                  <h1 className="text-xl font-bold tracking-tighter uppercase leading-none text-slate-900">{t.payments.title}</h1>
                </div>
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="bg-slate-900 border-l-4 border-primary p-8 text-white space-y-6">
                    <p className="text-[9px] font-bold uppercase opacity-60 tracking-widest">AVAILABLE OPERATIONAL CAPITAL</p>
                    <h2 className="text-4xl font-bold tracking-tighter">${walletBalance.toLocaleString()} USD</h2>
                    <div className="flex gap-4">
                      <div className="px-3 h-6 bg-white/10 flex items-center text-[9px] font-bold uppercase tracking-widest border border-white/20">SETTLEMENT ACCOUNT: ACTIVE</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </main>
        </SidebarInset>
      </div>

      <Dialog open={isCameraOpen} onOpenChange={setIsCameraOpen}>
        <DialogContent className="max-w-4xl bg-black p-0 overflow-hidden rounded-none border-none">
          <div className="relative aspect-video bg-black">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
          </div>
          <div className="p-6 bg-slate-900 flex justify-between items-center border-t border-white/10">
            <Button onClick={captureImage} disabled={isCapturing} className="h-12 px-10 bg-white text-slate-900 font-bold uppercase text-[10px] tracking-widest rounded-none gap-3">
              {isCapturing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scan className="h-4 w-4" />} CAPTURE PROTOCOL
            </Button>
            <Button variant="ghost" onClick={() => setIsCameraOpen(false)} className="text-white font-bold uppercase text-[10px]">CANCEL</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isProcessingPayment} onOpenChange={(open) => !open && !paymentSuccess && setIsProcessingPayment(false)}>
        <DialogContent className="max-w-md bg-slate-950 border-none p-8 rounded-none text-center">
          {!paymentSuccess ? (
            <div className="space-y-8 py-4">
              <RefreshCcw className="h-10 w-10 text-white animate-spin mx-auto" />
              <h3 className="text-lg font-bold uppercase text-white tracking-tight">EXECUTING SETTLEMENT PROTOCOL</h3>
              <p className="text-[10px] font-bold text-white/60 animate-pulse tracking-widest">
                 {["VALIDATING DIGITAL AGREEMENT...", "CALCULATING SETTLEMENT FEES...", "PREPARING ESCROW TRANSFER...", "REGISTERING TRANSACTION...", "SETTLEMENT COMPLETE."][paymentStep]}
              </p>
            </div>
          ) : (
            <div className="space-y-8 py-4">
               <CheckCircle2 className="h-10 w-10 text-white mx-auto" />
               <h3 className="text-xl font-bold uppercase text-white tracking-tight">SETTLEMENT VERIFIED</h3>
               <div className="p-4 bg-white/5 border border-white/10 text-left space-y-2">
                 <p className="text-[8px] font-bold text-white/40 uppercase">SETTLEMENT ID</p>
                 <p className="text-[10px] font-mono text-white break-all">ARKH_TX_{Math.random().toString(36).substring(2, 15).toUpperCase()}</p>
               </div>
               <Button onClick={() => setIsProcessingPayment(false)} className="w-full h-11 bg-white text-slate-900 font-bold uppercase tracking-widest text-[10px] rounded-none">CLOSE RECEIPT</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isRfqOpen} onOpenChange={setIsRfqOpen}>
        <DialogContent className="max-w-xl bg-white p-8 rounded-none border-t-4 border-slate-900">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold uppercase tracking-tight">INITIATE REQUEST FOR QUOTE (RFQ)</DialogTitle>
            <DialogDescription className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">SPECIFY OPERATIONAL TERMS FOR PROTOCOL ACTIVATION</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            <div className="space-y-2">
              <Label className="text-[9px] font-bold uppercase text-muted-foreground tracking-widest">TRANSPORT LOGISTICS MODE</Label>
              <Select defaultValue={rfqTransport} onValueChange={(v) => setRfqTransport(v as TransportType)}>
                <SelectTrigger className="h-11 font-bold rounded-none border-slate-300">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-none">
                  <SelectItem value="MARITIME" className="font-bold text-[10px] uppercase">🚢 MARITIME (SEA FREIGHT)</SelectItem>
                  <SelectItem value="AIR" className="font-bold text-[10px] uppercase">✈️ AIR (AIR FREIGHT)</SelectItem>
                  <SelectItem value="TERRESTRIAL" className="font-bold text-[10px] uppercase">🚛 TERRESTRIAL (LAND TRANSPORT)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                 <Label className="text-[9px] font-bold uppercase text-muted-foreground tracking-widest">QUANTITY ({selectedCommodity?.unit})</Label>
                 <Input defaultValue={selectedCommodity?.moq} className="font-bold h-11 rounded-none border-slate-300" />
               </div>
               <div className="space-y-2">
                 <Label className="text-[9px] font-bold uppercase text-muted-foreground tracking-widest">INCOTERM</Label>
                 <Input defaultValue={selectedCommodity?.incoterm} className="font-bold h-11 rounded-none border-slate-300" />
               </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsRfqOpen(false)} className="font-bold uppercase text-[9px] h-11 rounded-none px-6">CANCEL</Button>
            <Button onClick={() => createDeal(selectedCommodity)} className="bg-slate-900 text-white font-bold uppercase text-[9px] h-11 px-8 rounded-none">INITIALIZE DEAL ROOM</Button>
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
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-950 relative font-headline">
      <div className="absolute inset-0 radar-grid opacity-10 pointer-events-none" />
      <div className="bg-white/5 border border-white/10 shadow-2xl backdrop-blur-2xl rounded-none w-full max-w-md p-10 relative z-10">
        <div className="text-center space-y-6 mb-10">
           <Zap className="h-10 w-10 text-white mx-auto" />
           <div className="space-y-1">
             <h1 className="text-2xl font-bold text-white uppercase tracking-tight">{isLogin ? 'OPERATOR ACCESS' : 'NETWORK REGISTRATION'}</h1>
             <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest">ARKHA INFRASTRUCTURE PROTOCOL v4.0</p>
           </div>
        </div>
        
        <form onSubmit={handleAuth} className="space-y-5">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-[9px] font-bold uppercase text-white/40 tracking-widest ml-0.5">CORPORATE EMAIL</Label>
              <Input 
                type="email" 
                placeholder="name@organization.com" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required 
                className="bg-white/5 border-white/10 text-white font-bold h-11 rounded-none focus:ring-white/20 focus:border-white/20" 
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[9px] font-bold uppercase text-white/40 tracking-widest ml-0.5">SECURITY CREDENTIAL</Label>
              <Input 
                type="password" 
                placeholder="••••••••" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                required 
                className="bg-white/5 border-white/10 text-white font-bold h-11 rounded-none focus:ring-white/20 focus:border-white/20" 
              />
            </div>
          </div>

          <div className="space-y-3 pt-4">
            <Button type="submit" disabled={isLoading} className="w-full h-11 bg-white text-slate-950 hover:bg-slate-200 font-bold uppercase text-[10px] tracking-widest rounded-none">
              {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : (isLogin ? 'INITIALIZE SESSION' : 'REGISTER TO NETWORK')}
            </Button>
            
            <Button 
              type="button" 
              variant="outline" 
              onClick={handleAnonymousAuth} 
              disabled={isLoading}
              className="w-full h-11 border-white/10 bg-transparent text-white font-bold uppercase text-[10px] tracking-widest rounded-none hover:bg-white/5"
            >
              GUEST ACCESS (SANDBOX)
            </Button>
          </div>

          <div className="text-center pt-4">
            <button 
              type="button" 
              onClick={() => setIsLogin(!isLogin)} 
              className="text-[9px] font-bold text-white/30 hover:text-white transition-colors uppercase tracking-widest"
            >
              {isLogin ? 'REQUEST CORPORATE ACCOUNT' : 'BACK TO LOGIN'}
            </button>
          </div>
        </form>
      </div>
      
      <div className="absolute bottom-10 text-[8px] font-bold text-white/10 uppercase tracking-[0.5em]">
        ARKHA GLOBAL INFRASTRUCTURE • SECURE OPERATIONAL CHANNEL
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, badge, description }: any) {
  return (
    <Card className="bg-white border border-border rounded-none shadow-none p-5 space-y-4">
      <div className="flex justify-between items-start">
        <p className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">{title}</p>
        <Icon className={cn("h-4 w-4", color)} />
      </div>
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tighter leading-none">{value}</h2>
        <div className="flex items-center gap-2 pt-1">
          <Badge variant="outline" className={cn("text-[8px] font-bold uppercase h-4 px-1 rounded-none", color)}>{badge}</Badge>
          <span className="text-[8px] text-muted-foreground font-bold uppercase">{description}</span>
        </div>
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
    <Sidebar className="bg-slate-950 border-r border-white/5" style={{ "--sidebar-width": "15rem" } as any}>
      <SidebarHeader className="h-12 flex items-center px-6 border-b border-white/5">
        <div className="flex items-center gap-3 font-bold text-base uppercase tracking-tight text-white">
          <Zap className="h-4 w-4 text-white" />
          <span className="truncate">{orgName}</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-3 py-6 space-y-1">
        {menuItems.map((item, idx) => (
          <button 
            key={idx} 
            onClick={() => onTabChange(item.tab)} 
            className={cn(
              "w-full flex items-center gap-4 px-4 h-11 rounded-none transition-all", 
              activeTab === item.tab ? "bg-white text-slate-950 font-bold" : "text-white/50 hover:text-white hover:bg-white/5"
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span className="text-[9px] font-bold uppercase tracking-widest">{item.label}</span>
          </button>
        ))}
      </SidebarContent>
      <SidebarFooter className="p-4 border-t border-white/5">
        <Button variant="ghost" onClick={onLogout} className="w-full justify-start text-[9px] font-bold uppercase gap-4 text-white/40 hover:text-white hover:bg-transparent">
          <LogOut className="h-4 w-4" /> {t.sidebar.logout}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}