'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirebase, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { initiateAnonymousSignIn, initiateEmailSignIn, initiateEmailSignUp } from '@/firebase/non-blocking-login';
import { signOut } from 'firebase/auth';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Loader2, 
  ShieldCheck, 
  Handshake, 
  Store, 
  Package, 
  Zap, 
  LogOut, 
  Plus, 
  ChevronRight, 
  Building2, 
  ArrowLeft,
  Wallet,
  LayoutDashboard,
  Mail,
  Lock,
  FileSearch,
  Truck,
  Globe,
  CircleDollarSign,
  Moon,
  ChevronDown,
  Bell,
  AlertCircle,
  Info,
  TriangleAlert,
  Search,
  FileText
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
import { collection, query, limit, doc, where, collectionGroup, getDoc } from 'firebase/firestore';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription, 
  DialogFooter 
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

type TabType = 'control' | 'deals' | 'marketplace' | 'compliance' | 'logistics' | 'network' | 'settlement';

export default function ArkhaTerminal() {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState<TabType>('control');
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [selectedListing, setSelectedListing] = useState<any>(null);
  const [isRfqOpen, setIsRfqOpen] = useState(false);
  const [isProcessingOnboarding, setIsProcessingOnboarding] = useState(false);

  useEffect(() => {
    async function checkBootstrap() {
      if (isAuthLoading) return;
      if (!user || !firestore) {
        setIsInitializing(false);
        return;
      }
      
      try {
        const profileRef = doc(firestore, 'userProfiles', user.uid);
        const profileSnap = await getDoc(profileRef);
        
        if (!profileSnap.exists()) {
          setShowOnboarding(true);
        } else {
          setShowOnboarding(false);
        }
      } catch (e) {
        console.error("[ARKHA] Error de acceso inicial:", e);
        setShowOnboarding(true);
      } finally {
        setIsInitializing(false);
      }
    }
    checkBootstrap();
  }, [user, firestore, isAuthLoading]);

  const profileRef = useMemoFirebase(() => {
    if (isInitializing || !user?.uid) return null;
    return doc(firestore, 'userProfiles', user.uid);
  }, [firestore, user?.uid, isInitializing]);
  const { data: profile } = useDoc(profileRef);

  const orgRef = useMemoFirebase(() => {
    if (!profile?.orgId) return null;
    return doc(firestore, 'orgs', profile.orgId);
  }, [firestore, profile?.orgId]);
  const { data: organization } = useDoc(orgRef);

  const marketplaceQuery = useMemoFirebase(() => {
    if (isInitializing || !user || showOnboarding) return null;
    return query(collectionGroup(firestore, 'listings'), limit(50));
  }, [firestore, isInitializing, user, showOnboarding]);
  const { data: allListings } = useCollection(marketplaceQuery);

  const dealsQuery = useMemoFirebase(() => {
    if (!profile?.orgId) return null;
    return query(collection(firestore, 'deals'), where('buyerOrgId', '==', profile.orgId));
  }, [firestore, profile?.orgId]);
  const { data: userDeals } = useCollection(dealsQuery);

  const handleOnboardingComplete = async (orgData: any) => {
    if (!user || !firestore) return;
    setIsProcessingOnboarding(true);
    const orgId = `org_${Math.random().toString(36).substring(2, 9)}`;
    
    try {
      setDocumentNonBlocking(doc(firestore, 'orgs', orgId), {
        ...orgData,
        id: orgId,
        sellerStatus: 'NONE',
        createdAt: new Date().toISOString()
      }, { merge: true });

      setDocumentNonBlocking(doc(firestore, 'userProfiles', user.uid), {
        id: user.uid,
        email: user.email || 'operator@arkha.ai',
        orgId: orgId,
        role: 'ADMIN',
        createdAt: new Date().toISOString()
      }, { merge: true });

      setShowOnboarding(false);
      toast({ title: "Terminal Activada", description: "Configuración corporativa completa." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error de Registro", description: error.message });
    } finally {
      setIsProcessingOnboarding(false);
    }
  };

  const handleCreateDeal = async () => {
    if (!selectedListing || !profile?.orgId || !firestore) return;
    const dealId = `deal_${Math.random().toString(36).substring(2, 9)}`;
    setDocumentNonBlocking(doc(firestore, 'deals', dealId), {
      id: dealId,
      listingId: selectedListing.id,
      buyerOrgId: profile.orgId,
      sellerOrgId: selectedListing.sellerOrgId,
      commodity: selectedListing.commodity,
      amount: selectedListing.price * (selectedListing.moq || 1),
      status: 'NEGOTIATION',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }, { merge: true });
    setIsRfqOpen(false);
    setActiveTab('deals');
    setSelectedDealId(dealId);
  };

  if (isAuthLoading || isInitializing) return <LoadingScreen />;
  if (!user) return <AuthScreen />;

  return (
    <SidebarProvider defaultOpen={true}>
      <ArkhaSidebar 
        activeTab={activeTab} 
        onTabChange={(tab: any) => { setActiveTab(tab); setSelectedDealId(null); }} 
        onLogout={() => signOut(auth)}
        userInitials={user?.email?.substring(0, 1).toUpperCase() || 'A'}
      />
      <SidebarInset className="overflow-hidden bg-white">
        <header className="flex h-16 shrink-0 items-center justify-between px-8 border-b border-slate-100 sticky top-0 z-30 bg-white/80 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <SidebarTrigger className="text-slate-400 hover:text-primary transition-colors" />
            <Separator orientation="vertical" className="h-4 bg-slate-200" />
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">{activeTab.replace('-', ' ')}</span>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <button className="text-slate-400 hover:text-slate-600 transition-colors"><Moon className="h-5 w-5" /></button>
            <div className="text-[10px] font-bold text-slate-600">ES</div>
            <Avatar className="h-8 w-8 bg-primary/10 border border-primary/20">
              <AvatarFallback className="text-[10px] font-black text-primary">BY</AvatarFallback>
            </Avatar>
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="p-12 max-w-7xl mx-auto">
            {activeTab === 'control' && (
              <div className="space-y-12 animate-in fade-in slide-in-from-top-4 duration-700">
                <div className="space-y-2">
                  <h1 className="text-4xl font-bold tracking-tight text-slate-900">Bienvenido,</h1>
                  <p className="text-slate-500 font-medium text-lg">Resumen operativo de tus canales comerciales.</p>
                </div>
                
                <div className="grid gap-8 md:grid-cols-4">
                  <StatCard 
                    title="INTEGRIDAD DE RED" 
                    value="99.9%" 
                    icon={ShieldCheck} 
                    badge="Nominal"
                  />
                  <StatCard 
                    title="SALDO DISPONIBLE" 
                    value="$124.895,5" 
                    icon={Wallet} 
                    badge="USD"
                  />
                  <StatCard 
                    title="OPERACIONES ACTIVAS" 
                    value={(userDeals?.length || 0).toString()} 
                    icon={Handshake} 
                    badge="Live"
                  />
                  <StatCard 
                    title="SALUD DE CUMPLIMIENTO" 
                    value="98%" 
                    icon={ShieldCheck} 
                    badge="Secure"
                  />
                </div>
              </div>
            )}

            {activeTab === 'marketplace' && (
              <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex justify-between items-end">
                  <div className="space-y-1">
                    <h1 className="text-3xl font-black tracking-tight text-slate-900">Marketplace</h1>
                    <p className="text-slate-500 text-sm font-medium">Descubrimiento de activos industriales verificados.</p>
                  </div>
                </div>
                <div className="grid gap-8 md:grid-cols-3">
                  {(allListings || []).map(item => (
                    <Card key={item.id} className="overflow-hidden border-none shadow-xl hover:shadow-2xl transition-all rounded-[40px] group bg-white">
                      <div className="h-56 bg-slate-50 relative overflow-hidden">
                        <img src={`https://picsum.photos/seed/${item.id}/600/400`} className="w-full h-full object-cover transition-transform group-hover:scale-110 duration-700" alt="" data-ai-hint="industrial steel" />
                        <div className="absolute top-4 left-4">
                           <Badge className="bg-white/90 backdrop-blur-sm text-primary font-bold shadow-sm border-none px-4 py-1 rounded-full">{item.incoterm || 'FOB'}</Badge>
                        </div>
                      </div>
                      <CardContent className="p-8 space-y-6">
                        <div>
                          <h3 className="font-bold text-xl text-slate-900 mb-1">{item.commodity}</h3>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.sellerName || 'Verified Supplier'}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-3xl">
                          <div>
                            <p className="text-[9px] font-bold text-slate-400 uppercase">Unit Price</p>
                            <p className="text-xl font-black text-primary">${item.price}</p>
                          </div>
                          <div>
                            <p className="text-[9px] font-bold text-slate-400 uppercase">Volume (MOQ)</p>
                            <p className="text-sm font-bold text-slate-700">{item.moq} {item.unit || 'MT'}</p>
                          </div>
                        </div>
                        <Button className="w-full rounded-2xl font-black h-14 shadow-xl shadow-primary/20 text-lg transition-transform active:scale-95" onClick={() => { setSelectedListing(item); setIsRfqOpen(true); }}>
                          Initiate RFQ
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'compliance' && (
              <ComplianceView />
            )}

            {activeTab === 'deals' && (
              <div className="space-y-8 animate-in fade-in duration-500">
                {!selectedDealId ? (
                  <>
                    <div className="space-y-1">
                      <h1 className="text-3xl font-black text-slate-900">Open Deal Rooms</h1>
                      <p className="text-slate-500 text-sm font-medium">Gestión de operaciones activas.</p>
                    </div>
                    <div className="grid gap-4">
                      {(userDeals || []).map(deal => (
                        <Card key={deal.id} className="hover:border-primary/40 cursor-pointer transition-all rounded-[32px] shadow-sm bg-white group border-slate-100" onClick={() => setSelectedDealId(deal.id)}>
                          <CardContent className="p-8 flex items-center justify-between">
                            <div className="flex items-center gap-6">
                              <div className="h-16 w-16 bg-primary/5 text-primary flex items-center justify-center rounded-3xl group-hover:bg-primary group-hover:text-white transition-all duration-500">
                                <Handshake className="h-8 w-8" />
                              </div>
                              <div>
                                <p className="font-bold text-slate-900 text-xl">{deal.commodity}</p>
                                <div className="flex gap-4 items-center mt-1">
                                  <Badge className="text-[9px] font-black uppercase tracking-widest px-3 py-1 bg-slate-900 rounded-full">{deal.status}</Badge>
                                  <span className="text-[10px] font-bold text-slate-400">ID: {deal.id.split('_')[1]}</span>
                                </div>
                              </div>
                            </div>
                            <div className="text-right flex items-center gap-8">
                               <div>
                                  <p className="text-[9px] font-black text-slate-400 uppercase">Amount</p>
                                  <p className="font-bold text-slate-900">${deal.amount?.toLocaleString()}</p>
                               </div>
                               <ChevronRight className="h-6 w-6 text-slate-300 group-hover:translate-x-2 transition-transform" />
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </>
                ) : (
                  <DealRoomView deal={userDeals?.find(d => d.id === selectedDealId)} onBack={() => setSelectedDealId(null)} />
                )}
              </div>
            )}
            
            {(activeTab === 'logistics' || activeTab === 'network' || activeTab === 'settlement') && (
              <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6 animate-in zoom-in-95 duration-500">
                <div className="h-24 w-24 rounded-[40px] bg-slate-100 flex items-center justify-center text-slate-300">
                   <Zap className="h-12 w-12" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Terminal Capability</h2>
                  <p className="text-slate-500 font-medium">Este módulo está siendo inicializado por el núcleo ARKHA.</p>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </SidebarInset>

      <OnboardingDialog 
        open={showOnboarding} 
        onComplete={handleOnboardingComplete} 
        isProcessing={isProcessingOnboarding} 
      />
      <RfqDialog open={isRfqOpen} setOpen={setIsRfqOpen} listing={selectedListing} onConfirm={handleCreateDeal} />
    </SidebarProvider>
  );
}

function ComplianceView() {
  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      <div className="flex justify-between items-center mb-10">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-[#1e293b] tracking-tight flex items-center gap-3">
             <FileSearch className="h-8 w-8 text-primary" />
             INTELIGENCIA EXTRAÍDA
          </h1>
        </div>
        <Badge className="bg-[#f1f5f9] text-[#ef4444] border-none font-bold px-6 py-2 rounded-full text-xs uppercase tracking-widest shadow-sm">RIESGO: CRITICAL</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Left Column (Main Intelligence) */}
        <div className="lg:col-span-2 space-y-10">
          <Card className="rounded-[40px] border-none shadow-xl bg-white p-10 space-y-8">
            <section className="space-y-6">
              <div className="flex items-center gap-3">
                 <Building2 className="h-5 w-5 text-slate-400" />
                 <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">ENTIDADES INVOLUCRADAS</h3>
              </div>
              <div className="bg-[#f8fafc] p-6 rounded-3xl border border-slate-100 flex items-center gap-6 max-w-sm">
                <div className="h-12 w-12 bg-white rounded-2xl flex items-center justify-center shadow-sm border border-slate-100 font-black text-primary">E</div>
                <div>
                  <p className="font-bold text-slate-900 text-lg uppercase tracking-tighter leading-none">ERDEMIR STEEL</p>
                  <p className="text-[10px] font-bold text-slate-400 mt-2 uppercase tracking-widest">TAX ID: NOT_DETECTED</p>
                </div>
              </div>
            </section>

            <section className="space-y-6">
               <div className="flex items-center gap-3">
                 <Package className="h-5 w-5 text-slate-400" />
                 <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">STOCK DISPONIBLE</h3>
              </div>
              <div className="rounded-3xl border border-slate-50 overflow-hidden bg-white shadow-sm">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow className="border-none">
                      <TableHead className="text-[9px] font-black text-slate-400 uppercase tracking-widest h-12">DESCRIPTION</TableHead>
                      <TableHead className="text-[9px] font-black text-slate-400 uppercase tracking-widest h-12">HEAT NUMBER</TableHead>
                      <TableHead className="text-[9px] font-black text-slate-400 uppercase tracking-widest h-12">QTY/UNIT</TableHead>
                      <TableHead className="text-[9px] font-black text-slate-400 uppercase tracking-widest h-12">STATUS</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow className="border-slate-50 hover:bg-slate-50/50 transition-colors">
                      <TableCell className="font-bold text-slate-700 text-xs py-6">MATERIAL DE ACERO CERTIFICADO POR MTC</TableCell>
                      <TableCell className="font-bold text-primary text-xs py-6 tracking-widest">E-451<span className="text-primary/20">■</span>89</TableCell>
                      <TableCell className="font-bold text-slate-700 text-xs py-6 italic">1 lote</TableCell>
                      <TableCell className="py-6">
                         <Badge className="bg-[#f0fdf4] text-[#16a34a] border-none font-black text-[9px] px-3 py-1 rounded-full uppercase tracking-tighter">VALIDATED</Badge>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </section>

            <section className="bg-[#eff6ff] p-8 rounded-[32px] border border-blue-100 flex gap-6 items-start">
               <div className="h-10 w-10 bg-white rounded-2xl flex items-center justify-center shrink-0 shadow-sm">
                  <Info className="h-5 w-5 text-primary" />
               </div>
               <div className="space-y-3">
                 <h4 className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">RECOMENDACIÓN ESTRATÉGICA</h4>
                 <p className="text-slate-700 text-sm font-medium leading-relaxed">Solicitar urgentemente una copia legible y certificada del Mill Test Certificate (MTC) donde el Heat Number y el porcentaje de Carbono (C) sean completamente visibles y verificables. Retener la carga hasta obtener la documentación correcta para evitar problemas en frontera.</p>
               </div>
            </section>
          </Card>
        </div>

        {/* Right Column (Discrepancies) */}
        <div className="space-y-10">
          <Card className="rounded-[48px] border-none shadow-xl bg-white p-10 space-y-10 min-h-full">
            <header className="flex items-center gap-4">
               <div className="h-10 w-10 bg-orange-50 rounded-2xl flex items-center justify-center">
                  <TriangleAlert className="h-5 w-5 text-orange-500" />
               </div>
               <h3 className="font-black text-slate-900 text-sm uppercase tracking-tight">MOTOR DE DISCREPANCIAS</h3>
            </header>

            <div className="space-y-6">
               <div className="bg-white border-2 border-[#fee2e2] rounded-[32px] p-6 space-y-4 shadow-sm hover:scale-[1.02] transition-transform cursor-default">
                  <div className="flex justify-between items-center">
                    <Badge className="bg-[#ef4444] text-white font-black text-[8px] uppercase tracking-widest px-3 py-1">ERROR</Badge>
                    <span className="text-[8px] font-bold text-slate-300 uppercase tracking-tighter">CERTIFICADO DE CALIDAD / MILL TEST CERTIFICATE</span>
                  </div>
                  <p className="text-slate-900 font-bold text-xs leading-relaxed">El número de colada (Heat Number) está parcialmente ilegible en el documento, lo que impide una identificación y trazabilidad precisas del material.</p>
               </div>

               <div className="bg-white border-2 border-[#fef3c7] rounded-[32px] p-6 space-y-4 shadow-sm hover:scale-[1.02] transition-transform cursor-default">
                  <div className="flex justify-between items-center">
                    <Badge className="bg-[#f59e0b] text-white font-black text-[8px] uppercase tracking-widest px-3 py-1">WARNING</Badge>
                    <span className="text-[8px] font-bold text-slate-300 uppercase tracking-tighter">CERTIFICADO DE CALIDAD / MILL TEST CERTIFICATE</span>
                  </div>
                  <p className="text-slate-900 font-bold text-xs leading-relaxed">El valor del elemento Carbono (C) está parcialmente ilegible, afectando la precisión del análisis químico.</p>
               </div>
            </div>

            <Separator className="bg-slate-50" />

            <div className="space-y-4">
               <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest">CUMPLIMIENTO REGIONAL</h4>
               <p className="text-slate-600 font-medium italic text-xs leading-relaxed">
                 "La ilegibilidad de datos críticos como el Heat Number y el porcentaje de Carbono (C) en el Certificado de Calidad es una deficiencia significativa para la compliance aduanera. Podría resultar en demoras, inspecciones adicionales o el rechazo de la carga debido a la imposibilidad de verificar la trazabilidad y las especificaciones del material."
               </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 gap-6">
      <div className="h-16 w-16 bg-primary rounded-[24px] flex items-center justify-center animate-bounce shadow-2xl shadow-primary/20">
        <Zap className="h-8 w-8 text-white fill-white" />
      </div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Initializing ARKHA Nucleus...</p>
    </div>
  );
}

function AuthScreen() {
  const { auth } = useFirebase();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const { toast } = useToast();

  const handleQuickLogin = () => {
    setLoading(true);
    initiateAnonymousSignIn(auth, (err) => {
      setLoading(false);
      toast({
        variant: "destructive",
        title: "Connection Failure",
        description: "Could not establish terminal link."
      });
    });
  };

  const handleCredentialAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    
    const authMethod = isRegistering ? initiateEmailSignUp : initiateEmailSignIn;
    
    authMethod(auth, email, password, (err) => {
      setLoading(false);
      toast({
        variant: "destructive",
        title: isRegistering ? "Registration Error" : "Auth Failure",
        description: err.message || "Invalid credentials."
      });
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#4F46E5] p-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-white/5 opacity-20 radar-grid" />
      <div className="text-center space-y-12 max-w-md w-full relative z-10">
        <div className="flex items-center justify-center gap-4 animate-in slide-in-from-top-12 duration-1000">
          <div className="h-16 w-16 bg-white rounded-[24px] flex items-center justify-center shadow-2xl">
            <Zap className="h-10 w-10 text-primary fill-primary" />
          </div>
          <span className="text-6xl font-black text-white lowercase tracking-tighter italic">arkha<span className="text-white/40">.</span></span>
        </div>
        
        <Card className="bg-white/10 border-white/20 backdrop-blur-3xl rounded-[56px] shadow-2xl overflow-hidden border">
          <CardContent className="p-10">
            <Tabs defaultValue="quick" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-black/20 rounded-2xl mb-10 p-1">
                <TabsTrigger value="quick" className="rounded-xl font-bold py-3 data-[state=active]:bg-white data-[state=active]:text-primary">Acceso Rápido</TabsTrigger>
                <TabsTrigger value="institutional" className="rounded-xl font-bold py-3 data-[state=active]:bg-white data-[state=active]:text-primary">Institucional</TabsTrigger>
              </TabsList>
              
              <TabsContent value="quick" className="space-y-8">
                <div className="space-y-2">
                  <h2 className="text-white text-xl font-bold">Terminal de Pruebas</h2>
                  <p className="text-white/60 text-sm font-medium">Accede al modo Sandbox sin registro persistente.</p>
                </div>
                <Button 
                  disabled={loading}
                  className="w-full h-16 font-black bg-white hover:bg-slate-100 text-primary rounded-[28px] text-lg shadow-2xl transition-all" 
                  onClick={handleQuickLogin}
                >
                  {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : "ACCESO TEMPORAL"}
                </Button>
              </TabsContent>
              
              <TabsContent value="institutional">
                <form onSubmit={handleCredentialAuth} className="space-y-6 text-left">
                  <div className="space-y-2">
                    <Label className="text-white/40 text-[10px] font-black uppercase tracking-widest pl-1">Corporate Identity</Label>
                    <div className="relative">
                      <Mail className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-white/30" />
                      <Input 
                        type="email" 
                        placeholder="email@arkha.ai" 
                        className="bg-white/10 border-white/20 text-white h-14 rounded-2xl pl-14 focus:border-white focus:bg-white/20 transition-all placeholder:text-white/20"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-white/40 text-[10px] font-black uppercase tracking-widest pl-1">Security Key</Label>
                    <div className="relative">
                      <Lock className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-white/30" />
                      <Input 
                        type="password" 
                        placeholder="••••••••" 
                        className="bg-white/10 border-white/20 text-white h-14 rounded-2xl pl-14 focus:border-white focus:bg-white/20 transition-all placeholder:text-white/20"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <Button 
                    type="submit"
                    disabled={loading}
                    className="w-full h-16 font-black bg-white hover:bg-slate-100 text-primary rounded-[28px] text-lg shadow-2xl mt-4"
                  >
                    {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : (isRegistering ? "ACTIVATE ACCOUNT" : "SIGN IN")}
                  </Button>
                  
                  <div className="text-center pt-4">
                    <button 
                      type="button"
                      onClick={() => setIsRegistering(!isRegistering)}
                      className="text-white/60 text-xs font-bold hover:text-white transition-colors"
                    >
                      {isRegistering ? "¿Ya eres miembro? Iniciar Sesión" : "¿Nueva Institución? Registrarse"}
                    </button>
                  </div>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ArkhaSidebar({ activeTab, onTabChange, onLogout }: any) {
  return (
    <Sidebar className="border-none bg-[#4F46E5] text-white" collapsible="icon">
      <SidebarHeader className="h-28 flex items-center justify-center">
        <div className="flex items-center gap-4 group-data-[collapsible=icon]:gap-0 px-6">
          <div className="h-10 w-10 bg-white rounded-xl flex items-center justify-center shrink-0 shadow-lg">
            <Zap className="h-6 w-6 text-primary fill-primary" />
          </div>
          <span className="text-3xl lowercase font-black tracking-tighter italic group-data-[collapsible=icon]:hidden">arkha<span className="text-white/40">.</span></span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-4 mt-4">
        <SidebarMenu className="space-y-2">
          <SidebarItem tab="control" current={activeTab} onClick={onTabChange} icon={LayoutDashboard} label="CENTRO DE CONTROL" />
          <SidebarItem tab="deals" current={activeTab} onClick={onTabChange} icon={Handshake} label="OPERACIONES" />
          <SidebarItem tab="marketplace" current={activeTab} onClick={onTabChange} icon={Store} label="MARKETPLACE" />
          <SidebarItem tab="compliance" current={activeTab} onClick={onTabChange} icon={ShieldCheck} label="CUMPLIMIENTO IA" />
          <SidebarItem tab="logistics" current={activeTab} onClick={onTabChange} icon={Truck} label="LOGÍSTICA FRONTERIZA" />
          <SidebarItem tab="network" current={activeTab} onClick={onTabChange} icon={Globe} label="RED PERSONALIZADA" />
          <SidebarItem tab="settlement" current={activeTab} onClick={onTabChange} icon={CircleDollarSign} label="LIQUIDACIÓN DIGITAL" />
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-6">
        <div className="flex items-center gap-4 bg-white/10 p-3 rounded-2xl group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:bg-transparent">
          <Avatar className="h-10 w-10 border border-white/20">
            <AvatarFallback className="bg-black text-white font-black text-xs">A</AvatarFallback>
          </Avatar>
          <button onClick={onLogout} className="text-[10px] font-black text-white/70 hover:text-white tracking-widest group-data-[collapsible=icon]:hidden">
            CERRAR SESIÓN
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function SidebarItem({ tab, current, onClick, icon: Icon, label }: any) {
  const active = current === tab;
  return (
    <SidebarMenuItem>
      <SidebarMenuButton isActive={active} onClick={() => onClick(tab)} className={cn("h-14 rounded-2xl px-5 transition-all duration-300", active ? "bg-white/20 text-white font-bold" : "text-white/60 hover:bg-white/10 hover:text-white")}>
        <Icon className={cn("h-6 w-6 shrink-0", active ? "text-white" : "text-white/60")} />
        <span className="text-[11px] font-black uppercase tracking-wider group-data-[collapsible=icon]:hidden">{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function StatCard({ title, value, icon: Icon, badge }: any) {
  return (
    <Card className="rounded-[32px] border-none shadow-sm bg-white p-8 space-y-8 relative overflow-hidden group">
      <div className="flex justify-between items-start">
        <div className="h-12 w-12 rounded-2xl flex items-center justify-center bg-primary/5 text-primary">
          <Icon className="h-6 w-6" />
        </div>
        <Badge variant="secondary" className="bg-slate-100 text-slate-500 font-bold px-4 py-1 rounded-full border-none text-[10px]">{badge}</Badge>
      </div>
      <div>
        <h2 className="text-4xl font-black text-slate-900 tracking-tight">{value}</h2>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">{title}</p>
      </div>
      <div className="absolute bottom-0 left-0 h-1 bg-primary/20 w-0 group-hover:w-full transition-all duration-700" />
    </Card>
  );
}

function OnboardingDialog({ open, onComplete, isProcessing }: any) {
  const [data, setData] = useState({ name: '', type: 'BUYER' as any, industry: 'Steel' });
  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-md rounded-[48px] p-0 border-none shadow-3xl overflow-hidden [&>button]:hidden">
        <div className="p-10 pb-4 text-left">
          <div className="h-16 w-16 bg-primary rounded-[24px] flex items-center justify-center mb-8 shadow-xl shadow-primary/20">
             <Building2 className="h-8 w-8 text-white" />
          </div>
          <DialogTitle className="text-3xl font-black tracking-tighter text-slate-900">Perímetro Institucional</DialogTitle>
          <DialogDescription className="text-slate-500 font-medium text-sm mt-3">Configura tu identidad comercial para activar la terminal ARKHA.</DialogDescription>
        </div>
        
        <div className="px-10 space-y-8 pb-10">
          <div className="space-y-3">
            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Legal Entity Name</Label>
            <Input value={data.name} onChange={e => setData({...data, name: e.target.value})} className="rounded-2xl h-14 bg-slate-50 border-slate-100 focus:bg-white text-lg font-bold transition-all" placeholder="Nombre Corporativo" />
          </div>
          <div className="space-y-3">
            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Operational Profile</Label>
            <Select onValueChange={v => setData({...data, type: v})} defaultValue="BUYER">
              <SelectTrigger className="h-14 bg-slate-50 rounded-2xl border-slate-100 text-lg font-bold"><SelectValue placeholder="Role" /></SelectTrigger>
              <SelectContent className="rounded-2xl">
                <SelectItem value="BUYER">Comprador (Constructor/Fábrica)</SelectItem>
                <SelectItem value="BOTH">Operador Logístico</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="p-10 pt-6 border-t border-slate-50 bg-slate-50">
          <Button 
            className="w-full font-black h-18 rounded-[28px] text-xl shadow-2xl shadow-primary/20 transition-all hover:scale-105 active:scale-95" 
            onClick={() => onComplete(data)} 
            disabled={!data.name || data.name.length < 3 || isProcessing}
          >
            {isProcessing ? <Loader2 className="h-6 w-6 animate-spin" /> : "ACTIVAR TERMINAL"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function RfqDialog({ open, setOpen, listing, onConfirm }: any) {
  if (!listing) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md rounded-[56px] p-12 border-none shadow-3xl bg-white">
        <DialogHeader className="text-center space-y-4">
          <div className="h-20 w-20 bg-primary/5 text-primary rounded-[32px] flex items-center justify-center mx-auto">
             <Handshake className="h-10 w-10" />
          </div>
          <DialogTitle className="text-3xl font-black tracking-tight text-slate-900">Iniciar Deal Room</DialogTitle>
          <DialogDescription className="font-medium text-slate-500">Abriendo canal de negociación privada para {listing.commodity}.</DialogDescription>
        </DialogHeader>
        <div className="p-8 bg-slate-50 rounded-[40px] my-10 border border-slate-100 text-center space-y-2">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Initial Deal Value</p>
          <p className="text-5xl font-black text-primary tracking-tighter">${(listing.price * (listing.moq || 1)).toLocaleString()}</p>
        </div>
        <Button className="w-full h-20 rounded-[32px] font-black text-xl shadow-2xl shadow-primary/20 transition-all hover:scale-105" onClick={onConfirm}>OPEN TRADE CHANNEL</Button>
      </DialogContent>
    </Dialog>
  );
}

function DealRoomView({ deal, onBack }: any) {
  if (!deal) return null;
  return (
    <div className="space-y-8 animate-in slide-in-from-right-8 duration-700">
      <div className="flex items-center gap-8 bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm">
        <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full h-12 w-12 hover:bg-slate-50"><ArrowLeft className="h-6 w-6" /></Button>
        <div className="flex-1">
          <h1 className="text-3xl font-black text-slate-900">{deal.commodity}</h1>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">SECURE TRANSACTION ID: {deal.id}</p>
        </div>
        <Badge className="bg-primary/10 text-primary font-black px-8 py-3 rounded-full border-none text-xs">{deal.status}</Badge>
      </div>
      
      <div className="grid md:grid-cols-3 gap-8">
        <Card className="md:col-span-2 rounded-[48px] border-slate-100 bg-white p-12 shadow-sm flex flex-col items-center justify-center space-y-10 min-h-[400px]">
           <div className="h-24 w-24 bg-primary/5 text-primary rounded-[40px] flex items-center justify-center">
              <CircleDollarSign className="h-12 w-12" />
           </div>
           <div className="text-center space-y-3">
              <h2 className="text-6xl font-black text-slate-900 tracking-tighter">${deal.amount?.toLocaleString()}</h2>
              <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Protección Escrow ARKHA Activa</p>
           </div>
           <Button className="w-full max-w-sm h-20 rounded-[32px] bg-slate-950 hover:bg-slate-900 font-black text-xl shadow-2xl">
              AUTHORIZE SETTLEMENT
           </Button>
        </Card>
        
        <Card className="rounded-[48px] border-slate-100 bg-slate-50 p-10 flex flex-col justify-between">
           <div className="space-y-8">
              <h3 className="font-black text-slate-400 text-[10px] uppercase tracking-widest">Event Timeline</h3>
              <div className="space-y-6">
                 <div className="flex gap-4 items-start">
                    <div className="h-3 w-3 rounded-full bg-primary mt-1" />
                    <div>
                       <p className="text-sm font-bold">Terminal initialized</p>
                       <p className="text-[10px] text-slate-400">Just now</p>
                    </div>
                 </div>
                 <div className="flex gap-4 items-start opacity-40">
                    <div className="h-3 w-3 rounded-full bg-slate-300 mt-1" />
                    <div>
                       <p className="text-sm font-bold">Funding secured</p>
                       <p className="text-[10px] text-slate-400">Pending</p>
                    </div>
                 </div>
              </div>
           </div>
           <Button variant="outline" className="rounded-2xl h-14 border-slate-200 font-bold hover:bg-white">VIEW AUDIT LOG</Button>
        </Card>
      </div>
    </div>
  );
}
