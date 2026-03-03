'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirebase, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { initiateAnonymousSignIn, initiateEmailSignIn, initiateEmailSignUp } from '@/firebase/non-blocking-login';
import { signOut } from 'firebase/auth';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  UserPlus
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

type TabType = 'control' | 'deals' | 'marketplace' | 'my-listings';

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
  const [isNewListingOpen, setIsNewListingOpen] = useState(false);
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

  const buyerDealsQuery = useMemoFirebase(() => {
    if (!profile?.orgId) return null;
    return query(collection(firestore, 'deals'), where('buyerOrgId', '==', profile.orgId));
  }, [firestore, profile?.orgId]);
  const { data: buyerDeals } = useCollection(buyerDealsQuery);

  const sellerDealsQuery = useMemoFirebase(() => {
    if (!profile?.orgId) return null;
    return query(collection(firestore, 'deals'), where('sellerOrgId', '==', profile.orgId));
  }, [firestore, profile?.orgId]);
  const { data: sellerDeals } = useCollection(sellerDealsQuery);

  const myListingsQuery = useMemoFirebase(() => {
    if (!profile?.orgId) return null;
    return query(collection(firestore, 'orgs', profile.orgId, 'listings'));
  }, [firestore, profile?.orgId]);
  const { data: myListings } = useCollection(myListingsQuery);

  const marketListings = allListings?.filter(l => 
    l.status === 'ACTIVE' && 
    l.sellerOrgId !== profile?.orgId
  ) || [];

  const allDeals = [...(buyerDeals || []), ...(sellerDeals || [])].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const selectedDeal = allDeals?.find(d => d.id === selectedDealId);

  const handleOnboardingComplete = async (orgData: any) => {
    if (!user || !firestore) return;
    setIsProcessingOnboarding(true);
    const orgId = `org_${Math.random().toString(36).substring(2, 9)}`;
    
    try {
      setDocumentNonBlocking(doc(firestore, 'orgs', orgId), {
        ...orgData,
        id: orgId,
        sellerStatus: (orgData.type === 'BUYER') ? 'NONE' : 'VERIFIED',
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

  const handleCreateListing = async (listingData: any) => {
    if (!profile?.orgId || !firestore) return;
    const listingId = `list_${Math.random().toString(36).substring(2, 9)}`;
    setDocumentNonBlocking(doc(firestore, 'orgs', profile.orgId, 'listings', listingId), {
      ...listingData,
      id: listingId,
      sellerOrgId: profile.orgId,
      sellerName: organization?.name,
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    }, { merge: true });
    setIsNewListingOpen(false);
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
        isSeller={organization?.type !== 'BUYER'}
      />
      <SidebarInset className="overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between px-6 border-b bg-white sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <SidebarTrigger />
            <Separator orientation="vertical" className="h-6" />
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-primary fill-primary" />
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{activeTab}</span>
            </div>
          </div>
          <Badge variant="outline" className="font-bold border-primary/20 text-primary bg-primary/5 px-4 rounded-full">
            {organization?.name || 'Iniciando Terminal...'}
          </Badge>
        </header>

        <ScrollArea className="flex-1 bg-slate-50/50">
          <div className="max-w-6xl mx-auto p-8">
            {activeTab === 'control' && (
              <div className="space-y-8 animate-in fade-in duration-500">
                <div className="space-y-2">
                  <h1 className="text-4xl font-black tracking-tighter text-slate-900 lowercase italic">arkha<span className="text-primary">.</span></h1>
                  <p className="text-slate-500 text-sm font-medium">Terminal de comercio autónomo.</p>
                </div>
                <div className="grid gap-6 md:grid-cols-4">
                  <StatCard title="Deals" value={allDeals.length} icon={Handshake} color="text-primary" />
                  <StatCard title="Listings" value={myListings?.length || 0} icon={Package} color="text-indigo-600" />
                  <StatCard title="Audit Score" value="A+" icon={ShieldCheck} color="text-emerald-600" />
                  <StatCard title="System" value="Active" icon={Zap} color="text-amber-500" />
                </div>
              </div>
            )}

            {activeTab === 'marketplace' && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className="space-y-1">
                  <h1 className="text-2xl font-black tracking-tight">Marketplace</h1>
                  <p className="text-slate-500 text-sm">Descubrimiento de activos industriales verificados.</p>
                </div>
                <div className="grid gap-6 md:grid-cols-3">
                  {marketListings.map(item => (
                    <Card key={item.id} className="overflow-hidden border-slate-200 shadow-sm hover:shadow-xl transition-all rounded-[32px] group bg-white">
                      <div className="h-44 bg-slate-100 relative">
                        <img src={`https://picsum.photos/seed/${item.id}/600/400`} className="w-full h-full object-cover transition-transform group-hover:scale-105" alt="" data-ai-hint="industrial material" />
                        <Badge className="absolute top-3 left-3 bg-white text-primary font-black shadow-sm">{item.incoterm || 'FOB'}</Badge>
                      </div>
                      <CardContent className="p-6 pt-6 space-y-4">
                        <div>
                          <h3 className="font-bold text-lg text-slate-900">{item.commodity}</h3>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.sellerName || 'Verified Supplier'}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-[9px] font-bold text-slate-400 uppercase">Price</p>
                            <p className="text-xl font-black text-primary">${item.price}</p>
                          </div>
                          <div>
                            <p className="text-[9px] font-bold text-slate-400 uppercase">Volume</p>
                            <p className="text-sm font-bold">{item.moq} {item.unit || 'MT'}</p>
                          </div>
                        </div>
                        <Button className="w-full rounded-2xl font-black h-12 shadow-lg shadow-primary/20" onClick={() => { setSelectedListing(item); setIsRfqOpen(true); }}>
                          Initiate RFQ
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'my-listings' && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex justify-between items-end">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-black tracking-tight">Active Inventory</h1>
                    <p className="text-slate-500 text-sm">Control de activos publicados por tu organización.</p>
                  </div>
                  <Button className="rounded-2xl font-black h-12 px-8 gap-2 shadow-xl shadow-primary/20" onClick={() => setIsNewListingOpen(true)}>
                    <Plus className="h-5 w-5" /> PUBLISH ASSET
                  </Button>
                </div>
                <div className="grid gap-4">
                  {myListings?.map(item => (
                    <Card key={item.id} className="rounded-[32px] border-slate-200 bg-white">
                      <CardContent className="p-6 pt-6 flex items-center justify-between">
                        <div className="flex items-center gap-6">
                          <div className="h-16 w-16 rounded-2xl bg-slate-100 overflow-hidden">
                            <img src={`https://picsum.photos/seed/${item.id}/100/100`} className="w-full h-full object-cover" alt="" data-ai-hint="steel plate" />
                          </div>
                          <div>
                            <h3 className="font-bold text-lg text-slate-900">{item.commodity}</h3>
                            <div className="flex gap-4 mt-1">
                              <Badge variant="secondary" className="text-[9px] font-black">{item.incoterm}</Badge>
                              <p className="text-xs font-medium text-slate-500">Price: ${item.price} | Volume: {item.moq} {item.unit}</p>
                            </div>
                          </div>
                        </div>
                        <Badge className="bg-emerald-50 text-emerald-600 border-emerald-100 rounded-lg font-black">
                          {item.status}
                        </Badge>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'deals' && (
              <div className="space-y-6">
                {!selectedDealId ? (
                  <div className="grid gap-4">
                    <h1 className="text-2xl font-black">Open Deal Rooms</h1>
                    {allDeals.map(deal => (
                      <Card key={deal.id} className="hover:border-primary/40 cursor-pointer transition-all rounded-[32px] shadow-sm bg-white" onClick={() => setSelectedDealId(deal.id)}>
                        <CardContent className="p-6 pt-6 flex items-center justify-between">
                          <div className="flex items-center gap-5">
                            <div className="h-14 w-14 bg-primary/10 text-primary flex items-center justify-center rounded-2xl">
                              <Handshake className="h-7 w-7" />
                            </div>
                            <div>
                              <p className="font-black text-slate-900 text-lg">{deal.commodity}</p>
                              <div className="flex gap-3 items-center mt-1">
                                <Badge className="text-[9px] font-black uppercase tracking-widest px-2 bg-slate-900">{deal.status}</Badge>
                                <span className="text-[10px] font-bold text-slate-400"># {deal.id.split('_')[1]}</span>
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="h-5 w-5 text-slate-300" />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <DealRoomView deal={selectedDeal} onBack={() => setSelectedDealId(null)} />
                )}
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
      <NewListingDialog open={isNewListingOpen} setOpen={setIsNewListingOpen} onConfirm={handleCreateListing} />
      <RfqDialog open={isRfqOpen} setOpen={setIsRfqOpen} listing={selectedListing} onConfirm={handleCreateDeal} />
    </SidebarProvider>
  );
}

function LoadingScreen() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 gap-6">
      <Zap className="h-12 w-12 text-primary fill-primary animate-pulse" />
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Iniciando Terminal...</p>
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
        title: "Error de Conexión",
        description: "No se pudo inicializar la terminal."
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
        title: isRegistering ? "Error de Registro" : "Error de Acceso",
        description: err.message || "Verifica tus credenciales."
      });
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--primary)_0%,_transparent_70%)] opacity-10" />
      <div className="text-center space-y-10 max-w-md w-full relative z-10">
        <div className="flex items-center justify-center gap-3">
          <Zap className="h-14 w-14 text-white fill-white" />
          <span className="text-6xl font-black text-white lowercase tracking-tighter italic">arkha<span className="text-primary">.</span></span>
        </div>
        
        <Card className="bg-white/5 border-white/10 backdrop-blur-3xl rounded-[48px] shadow-2xl overflow-hidden">
          <CardContent className="p-8">
            <Tabs defaultValue="quick" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-white/5 rounded-2xl mb-8">
                <TabsTrigger value="quick" className="rounded-xl font-bold data-[state=active]:bg-primary">Acceso Rápido</TabsTrigger>
                <TabsTrigger value="institutional" className="rounded-xl font-bold data-[state=active]:bg-primary">Institucional</TabsTrigger>
              </TabsList>
              
              <TabsContent value="quick" className="space-y-6">
                <div className="space-y-2">
                  <p className="text-white/60 text-sm font-medium">Prueba la terminal sin registro persistente.</p>
                </div>
                <Button 
                  disabled={loading}
                  className="w-full h-16 font-black bg-primary hover:bg-primary/90 text-white rounded-[24px] text-lg shadow-2xl shadow-primary/40" 
                  onClick={handleQuickLogin}
                >
                  {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : "ACCESO TEMPORAL"}
                </Button>
              </TabsContent>
              
              <TabsContent value="institutional">
                <form onSubmit={handleCredentialAuth} className="space-y-5 text-left">
                  <div className="space-y-2">
                    <Label className="text-white/40 text-[10px] font-black uppercase tracking-widest pl-1">Corporative Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-white/20" />
                      <Input 
                        type="email" 
                        placeholder="ejemplo@empresa.com" 
                        className="bg-white/5 border-white/10 text-white h-12 rounded-xl pl-12 focus:border-primary"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-white/40 text-[10px] font-black uppercase tracking-widest pl-1">Security Token (Pass)</Label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-white/20" />
                      <Input 
                        type="password" 
                        placeholder="••••••••" 
                        className="bg-white/5 border-white/10 text-white h-12 rounded-xl pl-12 focus:border-primary"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <Button 
                    type="submit"
                    disabled={loading}
                    className="w-full h-16 font-black bg-primary hover:bg-primary/90 text-white rounded-[24px] text-lg shadow-2xl shadow-primary/40 mt-4"
                  >
                    {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : (isRegistering ? "CREATE ACCOUNT" : "SIGN IN")}
                  </Button>
                  
                  <div className="text-center pt-4">
                    <button 
                      type="button"
                      onClick={() => setIsRegistering(!isRegistering)}
                      className="text-white/40 text-xs font-bold hover:text-white transition-colors"
                    >
                      {isRegistering ? "¿Ya tienes cuenta? Accede aquí" : "¿Eres nuevo? Regístrate aquí"}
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

function ArkhaSidebar({ activeTab, onTabChange, onLogout, isSeller }: any) {
  return (
    <Sidebar className="border-none bg-primary text-white" collapsible="icon">
      <SidebarHeader className="h-24 flex items-center justify-center">
        <div className="flex items-center gap-3 group-data-[collapsible=icon]:gap-0">
          <Zap className="h-9 w-9 text-white fill-white shrink-0" />
          <span className="text-4xl lowercase font-black tracking-tighter italic group-data-[collapsible=icon]:hidden">arkha<span className="text-white/40">.</span></span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-4 mt-6">
        <SidebarMenu className="space-y-3">
          <SidebarItem tab="control" current={activeTab} onClick={onTabChange} icon={LayoutDashboard} label="Control" />
          <SidebarItem tab="marketplace" current={activeTab} onClick={onTabChange} icon={Store} label="Market" />
          {isSeller && (
            <SidebarItem tab="my-listings" current={activeTab} onClick={onTabChange} icon={Package} label="Inventory" />
          )}
          <SidebarItem tab="deals" current={activeTab} onClick={onTabChange} icon={Handshake} label="Deals" />
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-6">
        <Button variant="ghost" onClick={onLogout} className="w-full text-white/50 hover:text-white rounded-2xl group-data-[collapsible=icon]:p-0">
          <LogOut className="h-6 w-6" /> 
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}

function SidebarItem({ tab, current, onClick, icon: Icon, label }: any) {
  const active = current === tab;
  return (
    <SidebarMenuItem>
      <SidebarMenuButton isActive={active} onClick={() => onClick(tab)} className={cn("h-14 rounded-2xl gap-5 transition-all", active ? "bg-white/20 text-white" : "text-white/40 hover:bg-white/10 hover:text-white")}>
        <Icon className="h-6 w-6" />
        <span className="font-black text-[10px] uppercase tracking-widest group-data-[collapsible=icon]:hidden">{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function StatCard({ title, value, icon: Icon, color }: any) {
  return (
    <Card className="rounded-[24px] shadow-sm bg-white">
      <CardContent className="p-6 pt-6 space-y-4">
        <div className={cn("h-12 w-12 rounded-xl flex items-center justify-center bg-slate-50", color)}><Icon className="h-6 w-6" /></div>
        <div className="pt-2">
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter">{value}</h2>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{title}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function OnboardingDialog({ open, onComplete, isProcessing }: any) {
  const [data, setData] = useState({ name: '', type: 'BOTH' as any, industry: 'Steel' });
  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-md rounded-[40px] p-0 border-none shadow-2xl overflow-hidden [&>button]:hidden">
        <DialogHeader className="p-8 pb-4 text-left">
          <div className="h-16 w-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-6">
             <Building2 className="h-8 w-8 text-primary" />
          </div>
          <DialogTitle className="text-3xl font-black tracking-tighter lowercase italic">perfil institucional<span className="text-primary">.</span></DialogTitle>
          <DialogDescription className="text-slate-500 text-sm mt-2">Configura tu identidad corporativa para operar en la red ARKHA.</DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="max-h-[50vh] px-8">
          <div className="space-y-6 pb-8">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-slate-400">Legal Entity Name</Label>
              <Input value={data.name} onChange={e => setData({...data, name: e.target.value})} className="rounded-xl h-12 bg-slate-50" placeholder="Nombre de tu empresa" />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-slate-400">Trade Profile</Label>
              <Select onValueChange={v => setData({...data, type: v})} defaultValue="BOTH">
                <SelectTrigger className="h-12 bg-slate-50 rounded-xl"><SelectValue placeholder="Role" /></SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="BUYER">Comprador (Importador)</SelectItem>
                  <SelectItem value="SELLER">Vendedor (Exportador)</SelectItem>
                  <SelectItem value="BOTH">Operador Dual</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-slate-400">Industry</Label>
              <Select onValueChange={v => setData({...data, industry: v})} defaultValue="Steel">
                <SelectTrigger className="h-12 bg-slate-50 rounded-xl"><SelectValue placeholder="Vertical" /></SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="Steel">Acero y Metales</SelectItem>
                  <SelectItem value="Energy">Energía / Oil & Gas</SelectItem>
                  <SelectItem value="Agro">Agro-commodities</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </ScrollArea>

        <div className="p-8 pt-4 border-t bg-slate-50">
          <Button 
            className="w-full font-black h-16 rounded-2xl text-lg shadow-xl shadow-primary/20" 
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

function NewListingDialog({ open, setOpen, onConfirm }: any) {
  const [data, setData] = useState({ commodity: '', price: 0, moq: 1, unit: 'MT', incoterm: 'FOB', origin: '', leadTimeDays: 15 });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-xl rounded-[40px] p-10 border-none shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-black lowercase italic">nueva oferta de activo<span className="text-primary">.</span></DialogTitle>
          <DialogDescription>Publica un nuevo activo industrial con verificación técnica ARKHA.</DialogDescription>
        </DialogHeader>
        <div className="grid md:grid-cols-2 gap-6 py-6">
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase text-slate-400">Commodity Name</Label>
            <Input value={data.commodity} onChange={e => setData({...data, commodity: e.target.value})} className="h-12 bg-slate-50 rounded-xl" placeholder="Ej. ASTM A36 Plate" />
          </div>
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase text-slate-400">Unit Price (USD)</Label>
            <Input type="number" value={data.price} onChange={e => setData({...data, price: parseFloat(e.target.value)})} className="h-12 bg-slate-50 rounded-xl" />
          </div>
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase text-slate-400">Incoterm</Label>
            <Select onValueChange={v => setData({...data, incoterm: v})} defaultValue="FOB">
              <SelectTrigger className="h-12 bg-slate-50 rounded-xl"><SelectValue placeholder="Incoterm" /></SelectTrigger>
              <SelectContent className="rounded-xl"><SelectItem value="FOB">FOB</SelectItem><SelectItem value="CIF">CIF</SelectItem><SelectItem value="EXW">EXW</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase text-slate-400">Origin Port</Label>
            <Input value={data.origin} onChange={e => setData({...data, origin: e.target.value})} className="h-12 bg-slate-50 rounded-xl" placeholder="e.g. Veracruz / Manzanillo" />
          </div>
        </div>
        <DialogFooter>
          <Button className="w-full h-14 rounded-2xl font-black shadow-xl shadow-primary/20" onClick={() => onConfirm(data)}>PUBLISH TO MARKET</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RfqDialog({ open, setOpen, listing, onConfirm }: any) {
  if (!listing) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="rounded-[40px] p-10 border-none shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-3xl font-black lowercase italic">iniciar deal room<span className="text-primary">.</span></DialogTitle>
          <DialogDescription>Abriendo canal de negociación privada para {listing.commodity}.</DialogDescription>
        </DialogHeader>
        <div className="p-8 bg-slate-50 rounded-[24px] my-6 border border-slate-100">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Estimated Deal Value</p>
          <p className="text-5xl font-black text-primary tracking-tighter">${(listing.price * (listing.moq || 1)).toLocaleString()}</p>
        </div>
        <Button className="w-full h-20 rounded-2xl font-black text-xl shadow-2xl shadow-primary/30" onClick={onConfirm}>OPEN TRADE CHANNEL</Button>
      </DialogContent>
    </Dialog>
  );
}

function DealRoomView({ deal, onBack }: any) {
  if (!deal) return null;
  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
      <div className="flex items-center gap-6 bg-white p-8 rounded-[32px] border shadow-sm">
        <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full hover:bg-slate-50"><ArrowLeft className="h-6 w-6" /></Button>
        <div>
          <h1 className="text-2xl font-black text-slate-900">{deal.commodity}</h1>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">DEAL ID: {deal.id}</p>
        </div>
        <Badge className="ml-auto bg-primary/10 text-primary font-black px-6 py-2 rounded-full border-primary/20">{deal.status}</Badge>
      </div>
      <Card className="rounded-[32px] border-slate-100 bg-white p-12 shadow-sm">
        <CardContent className="p-0 pt-0">
          <div className="text-center space-y-6 max-w-sm mx-auto">
            <div className="h-20 w-20 bg-blue-50 text-blue-500 rounded-[24px] flex items-center justify-center mx-auto shadow-sm">
               <Wallet className="h-10 w-10" />
            </div>
            <div className="pt-2">
              <h2 className="text-5xl font-black text-slate-900 tracking-tighter">${deal.amount?.toLocaleString()}</h2>
              <p className="text-slate-400 text-sm font-medium mt-2">Protección Escrow Digital Activa</p>
            </div>
            <Button className="w-full h-16 rounded-2xl bg-slate-950 hover:bg-slate-900 font-black text-lg shadow-xl">AUTHORIZE SETTLEMENT</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
