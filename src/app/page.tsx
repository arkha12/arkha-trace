'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirebase, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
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
  Settings,
  LayoutDashboard,
  CheckCircle2,
  AlertCircle,
  BarChart3,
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
import { collection, query, orderBy, limit, doc, where, collectionGroup, setDoc, getDoc, addDoc } from 'firebase/firestore';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription, 
  DialogFooter 
} from '@/components/ui/dialog';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

type TabType = 'control' | 'deals' | 'marketplace' | 'my-listings' | 'settings';

export default function ArkhaFaseUno() {
  const { user, isUserLoading } = useUser();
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

  // --- BOOTSTRAP LOGIC ---
  useEffect(() => {
    async function checkBootstrap() {
      if (isUserLoading) return;

      if (!user || !firestore) {
        setIsInitializing(false);
        return;
      }

      const profileRef = doc(firestore, 'userProfiles', user.uid);
      try {
        const profileSnap = await getDoc(profileRef);
        if (!profileSnap.exists()) {
          setShowOnboarding(true);
        } else {
          setShowOnboarding(false);
        }
      } catch (e) {
        console.error("Bootstrap profile error:", e);
        setShowOnboarding(true);
      } finally {
        setIsInitializing(false);
      }
    }

    checkBootstrap();
  }, [user, firestore, isUserLoading]);

  // --- DATA FETCHING ---
  // Blindar queries para que no se disparen si estamos en onboarding
  const profileRef = useMemoFirebase(() => (user?.uid && !isInitializing && !showOnboarding) ? doc(firestore, 'userProfiles', user.uid) : null, [firestore, user?.uid, isInitializing, showOnboarding]);
  const { data: profile } = useDoc(profileRef);

  const orgRef = useMemoFirebase(() => (profile?.orgId && !showOnboarding) ? doc(firestore, 'orgs', profile.orgId) : null, [firestore, profile?.orgId, showOnboarding]);
  const { data: organization } = useDoc(orgRef);

  // Deals Query: Solo se ejecuta si hay orgId y no estamos en onboarding
  const dealsQuery = useMemoFirebase(() => {
    if (!firestore || !profile?.orgId || isInitializing || showOnboarding) return null;
    return query(collection(firestore, 'deals'), where('buyerOrgId', '==', profile.orgId));
  }, [firestore, profile?.orgId, isInitializing, showOnboarding]);
  const { data: buyerDeals } = useCollection(dealsQuery);

  const sellerDealsQuery = useMemoFirebase(() => {
    if (!firestore || !profile?.orgId || isInitializing || showOnboarding) return null;
    return query(collection(firestore, 'deals'), where('sellerOrgId', '==', profile.orgId));
  }, [firestore, profile?.orgId, isInitializing, showOnboarding]);
  const { data: sellerDeals } = useCollection(sellerDealsQuery);

  // Marketplace: Consulta de grupo protegida
  const marketplaceQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid || isInitializing || showOnboarding) return null;
    return query(collectionGroup(firestore, 'listings'), where('status', '==', 'ACTIVE'), limit(30));
  }, [firestore, user?.uid, isInitializing, showOnboarding]);
  const { data: allListings } = useCollection(marketplaceQuery);

  // My Listings
  const myListingsQuery = useMemoFirebase(() => {
    if (!firestore || !profile?.orgId || isInitializing || showOnboarding) return null;
    return query(collection(firestore, 'orgs', profile.orgId, 'listings'));
  }, [firestore, profile?.orgId, isInitializing, showOnboarding]);
  const { data: myListings } = useCollection(myListingsQuery);

  const marketListings = allListings?.filter(l => l.sellerOrgId !== profile?.orgId) || [];
  const allDeals = [...(buyerDeals || []), ...(sellerDeals || [])].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const selectedDeal = allDeals?.find(d => d.id === selectedDealId);

  // --- ACTIONS ---
  const handleOnboardingComplete = async (orgData: any) => {
    if (!user || !firestore) return;
    setIsProcessingOnboarding(true);
    const orgId = `org_${Math.random().toString(36).substring(2, 9)}`;
    
    try {
      // 1. Crear Organización
      await setDoc(doc(firestore, 'orgs', orgId), {
        ...orgData,
        id: orgId,
        sellerStatus: (orgData.type === 'BUYER') ? 'NONE' : 'PENDING_REVIEW',
        createdAt: new Date().toISOString()
      });

      // 2. Crear Perfil de Usuario vinculado
      await setDoc(doc(firestore, 'userProfiles', user.uid), {
        id: user.uid,
        email: user.email || 'operator@arkha.ai',
        orgId: orgId,
        role: 'ADMIN',
        createdAt: new Date().toISOString()
      });

      setShowOnboarding(false);
      toast({ title: "Identidad Validada", description: `Bienvenido al terminal, ${orgData.name}.` });
    } catch (error: any) {
      console.error("Onboarding error:", error);
      toast({ variant: "destructive", title: "Error de Registro", description: error.message || "No se pudo registrar la identidad institucional." });
    } finally {
      setIsProcessingOnboarding(false);
    }
  };

  const handleCreateListing = async (listingData: any) => {
    if (!profile?.orgId || !firestore) return;
    try {
      const listingId = `list_${Math.random().toString(36).substring(2, 9)}`;
      const listingRef = doc(firestore, 'orgs', profile.orgId, 'listings', listingId);
      await setDoc(listingRef, {
        ...listingData,
        id: listingId,
        sellerOrgId: profile.orgId,
        sellerName: organization?.name,
        status: 'ACTIVE',
        createdAt: new Date().toISOString()
      });
      setIsNewListingOpen(false);
      toast({ title: "Oferta Publicada", description: "El activo ahora es visible en el marketplace global." });
    } catch (e) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo publicar la oferta." });
    }
  };

  const handleCreateDeal = async () => {
    if (!selectedListing || !profile?.orgId || !firestore) return;
    try {
      const dealId = `deal_${Math.random().toString(36).substring(2, 9)}`;
      await setDoc(doc(firestore, 'deals', dealId), {
        id: dealId,
        listingId: selectedListing.id,
        buyerOrgId: profile.orgId,
        sellerOrgId: selectedListing.sellerOrgId,
        commodity: selectedListing.commodity,
        amount: selectedListing.price * selectedListing.moq,
        status: 'NEGOTIATION',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setIsRfqOpen(false);
      setActiveTab('deals');
      setSelectedDealId(dealId);
      toast({ title: "Operación Iniciada", description: "Se ha abierto un Deal Room privado." });
    } catch (e) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo establecer la conexión comercial." });
    }
  };

  if (isUserLoading || isInitializing) return <LoadingScreen />;
  if (!user) return <AuthScreen />;

  return (
    <SidebarProvider defaultOpen={true}>
      <ArkhaSidebar 
        activeTab={activeTab} 
        onTabChange={(tab: any) => { setActiveTab(tab); setSelectedDealId(null); }} 
        onLogout={() => signOut(auth)}
        isSeller={organization?.type !== 'BUYER'}
      />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center justify-between px-6 border-b bg-white sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <SidebarTrigger />
            <Separator orientation="vertical" className="h-6" />
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{activeTab.replace('-', ' ')}</h2>
          </div>
          <div className="flex items-center gap-3">
             <Badge variant="outline" className="h-8 font-bold border-primary/20 text-primary bg-primary/5 px-4 rounded-full">
               {organization?.name || 'Identidad Pendiente'}
             </Badge>
          </div>
        </header>

        <ScrollArea className="flex-1 bg-slate-50/50">
          <div className="max-w-6xl mx-auto p-8">
            
            {activeTab === 'control' && (
              <div className="space-y-8 animate-in fade-in duration-500">
                <div className="space-y-2">
                  <h1 className="text-3xl font-black tracking-tighter text-slate-900">Núcleo de Operaciones</h1>
                  <p className="text-slate-500 text-sm font-medium">Panel de control de comercio autónomo.</p>
                </div>
                <div className="grid gap-6 md:grid-cols-4">
                  <StatCard title="Deals Activos" value={allDeals.length} icon={Handshake} color="text-primary" />
                  <StatCard title="Mis Ofertas" value={myListings?.length || 0} icon={Package} color="text-indigo-600" />
                  <StatCard title="Compliance" value="100%" icon={ShieldCheck} color="text-emerald-600" />
                  <StatCard title="Sistema" value="Online" icon={Zap} color="text-amber-500" />
                </div>
              </div>
            )}

            {activeTab === 'marketplace' && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className="space-y-1">
                  <h1 className="text-2xl font-black tracking-tight">Terminal de Commodities</h1>
                  <p className="text-slate-500 text-sm">Descubrimiento de activos industriales verificados.</p>
                </div>
                <div className="grid gap-6 md:grid-cols-3">
                  {marketListings.map(item => (
                    <Card key={item.id} className="overflow-hidden border-slate-200 shadow-sm hover:shadow-xl transition-all rounded-3xl group">
                      <div className="h-44 bg-slate-100 relative">
                        <img src={`https://picsum.photos/seed/${item.id}/600/400`} className="w-full h-full object-cover transition-transform group-hover:scale-105" alt="" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <Badge className="absolute top-3 left-3 bg-white text-primary font-black">{item.incoterm || 'FOB'}</Badge>
                      </div>
                      <CardContent className="p-6 space-y-4">
                        <div>
                          <h3 className="font-bold text-lg text-slate-900">{item.commodity}</h3>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.sellerName || 'Proveedor ARKHA'}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-[9px] font-bold text-slate-400 uppercase">Precio MT</p>
                            <p className="text-xl font-black text-primary">${item.price}</p>
                          </div>
                          <div>
                            <p className="text-[9px] font-bold text-slate-400 uppercase">MOQ</p>
                            <p className="text-sm font-bold">{item.moq} {item.unit || 'MT'}</p>
                          </div>
                        </div>
                        <Button className="w-full rounded-2xl font-black h-12 shadow-lg shadow-primary/20" onClick={() => { setSelectedListing(item); setIsRfqOpen(true); }}>
                          Establecer Deal Room
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                  {marketListings.length === 0 && (
                    <div className="col-span-full py-24 text-center border-2 border-dashed border-slate-200 rounded-[40px] bg-white">
                      <Store className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                      <p className="font-black text-slate-300 uppercase text-xs tracking-[0.3em]">Mercado en espera de nuevas ofertas</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'my-listings' && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex justify-between items-end">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-black tracking-tight">Gestión de Ofertas</h1>
                    <p className="text-slate-500 text-sm">Control de activos publicados en el Marketplace.</p>
                  </div>
                  <Button className="rounded-2xl font-black h-12 px-8 gap-2 shadow-xl shadow-primary/20" onClick={() => setIsNewListingOpen(true)}>
                    <Plus className="h-5 w-5" /> PUBLICAR ACTIVO
                  </Button>
                </div>
                <div className="grid gap-4">
                  {myListings?.map(item => (
                    <Card key={item.id} className="rounded-3xl border-slate-200 hover:border-primary/30 transition-all">
                      <CardContent className="p-6 flex items-center justify-between">
                        <div className="flex items-center gap-6">
                          <div className="h-16 w-16 rounded-2xl bg-slate-100 overflow-hidden">
                            <img src={`https://picsum.photos/seed/${item.id}/100/100`} className="w-full h-full object-cover" alt="" />
                          </div>
                          <div>
                            <h3 className="font-bold text-lg text-slate-900">{item.commodity}</h3>
                            <div className="flex gap-4 mt-1">
                              <Badge variant="secondary" className="text-[9px] font-black">{item.incoterm}</Badge>
                              <p className="text-xs font-medium text-slate-500">Precio: ${item.price} | Stock: {item.moq} {item.unit}</p>
                            </div>
                          </div>
                        </div>
                        <Badge className={cn("rounded-lg font-black", item.status === 'ACTIVE' ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-slate-100 text-slate-400")}>
                          {item.status}
                        </Badge>
                      </CardContent>
                    </Card>
                  ))}
                  {(!myListings || myListings.length === 0) && (
                    <div className="py-24 text-center border-2 border-dashed border-slate-200 rounded-[40px] bg-white">
                      <Package className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                      <p className="font-black text-slate-300 uppercase text-xs tracking-[0.3em]">No has publicado ofertas aún</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'deals' && (
              <div className="space-y-6">
                {!selectedDealId ? (
                  <div className="grid gap-4">
                    <h1 className="text-2xl font-black">Trade Deal Rooms</h1>
                    <p className="text-slate-500 text-sm -mt-4">Seguimiento inmutable de operaciones en curso.</p>
                    {allDeals.map(deal => (
                      <Card key={deal.id} className="hover:border-primary/40 cursor-pointer transition-all rounded-3xl shadow-sm" onClick={() => setSelectedDealId(deal.id)}>
                        <CardContent className="p-6 flex items-center justify-between">
                          <div className="flex items-center gap-5">
                            <div className="h-14 w-14 bg-primary/10 text-primary flex items-center justify-center rounded-2xl">
                              <Handshake className="h-7 w-7" />
                            </div>
                            <div>
                              <p className="font-black text-slate-900 text-lg">{deal.commodity}</p>
                              <div className="flex gap-3 items-center mt-1">
                                <Badge className="text-[9px] font-black uppercase tracking-widest px-2 bg-slate-900">{deal.status}</Badge>
                                <span className="text-[10px] font-bold text-slate-400">ID: {deal.id.split('_')[1]}</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right flex flex-col items-end gap-2">
                             <p className="text-sm font-black text-primary">${deal.amount?.toLocaleString()}</p>
                             <ChevronRight className="h-5 w-5 text-slate-300" />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {allDeals.length === 0 && (
                      <div className="py-24 text-center border-2 border-dashed border-slate-200 rounded-[40px] bg-white">
                        <AlertCircle className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                        <p className="font-black text-slate-300 uppercase text-xs tracking-[0.3em]">No hay operaciones activas en este momento</p>
                      </div>
                    )}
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

// --- SUB-COMPONENTS ---

function LoadingScreen() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 gap-6">
      <div className="relative">
        <Zap className="h-12 w-12 text-primary fill-primary animate-pulse" />
        <div className="absolute inset-0 h-12 w-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Autenticando Conexión ARKHA...</p>
    </div>
  );
}

function AuthScreen() {
  const { auth } = useFirebase();
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('https://picsum.photos/seed/arkha-steel/1920/1080')] opacity-30 grayscale bg-cover bg-center" />
      <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent" />
      
      <div className="text-center space-y-12 max-w-sm w-full relative z-10">
        <div className="flex items-center justify-center gap-3">
          <Zap className="h-14 w-14 text-white fill-white" />
          <span className="text-6xl font-black text-white lowercase tracking-tighter">arkha</span>
        </div>
        
        <Card className="p-10 bg-black/40 border-white/10 backdrop-blur-3xl rounded-[48px] shadow-2xl">
          <div className="space-y-4 mb-10">
            <h2 className="text-white/80 font-black text-[10px] uppercase tracking-[0.5em]">Institutional Access</h2>
            <p className="text-white/40 text-xs font-medium">Terminal de comercio autónomo para la industria global.</p>
          </div>
          
          <Button 
            className="w-full h-20 font-black bg-primary hover:bg-primary/90 text-white rounded-[24px] text-xl shadow-2xl shadow-primary/50 transition-all hover:scale-[1.03] active:scale-[0.98]" 
            onClick={() => initiateAnonymousSignIn(auth)}
          >
            ENTRAR AL TERMINAL
          </Button>
          
          <div className="mt-10 pt-8 border-t border-white/5 flex flex-col gap-4">
            <div className="flex items-center justify-center gap-2 text-white/30">
               <ShieldCheck className="h-4 w-4" />
               <span className="text-[9px] font-bold uppercase tracking-widest">Encriptación AES-256</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function ArkhaSidebar({ activeTab, onTabChange, onLogout, isSeller }: any) {
  return (
    <Sidebar className="border-none bg-primary text-white" collapsible="icon">
      <SidebarHeader className="h-24 flex items-center justify-center">
        <div className="flex items-center gap-3 transition-all group-data-[collapsible=icon]:gap-0">
          <Zap className="h-9 w-9 text-white fill-white shrink-0" />
          <span className="text-4xl lowercase font-black tracking-tighter group-data-[collapsible=icon]:hidden">arkha</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-4 mt-6">
        <SidebarMenu className="space-y-3">
          <SidebarItem tab="control" current={activeTab} onClick={onTabChange} icon={LayoutDashboard} label="Control" />
          <SidebarItem tab="marketplace" current={activeTab} onClick={onTabChange} icon={Store} label="Mercado" />
          {isSeller && (
            <SidebarItem tab="my-listings" current={activeTab} onClick={onTabChange} icon={Package} label="Mis Ofertas" />
          )}
          <SidebarItem tab="deals" current={activeTab} onClick={onTabChange} icon={Handshake} label="Operaciones" />
          <SidebarItem tab="settings" current={activeTab} onClick={onTabChange} icon={Settings} label="Configuración" />
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-6">
        <Button variant="ghost" onClick={onLogout} className="w-full h-14 justify-start gap-4 text-white/50 hover:bg-white/10 hover:text-white rounded-2xl transition-all">
          <LogOut className="h-6 w-6 shrink-0" /> 
          <span className="text-[10px] font-black uppercase tracking-widest group-data-[collapsible=icon]:hidden">Cerrar Sesión</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}

function SidebarItem({ tab, current, onClick, icon: Icon, label }: any) {
  const active = current === tab;
  return (
    <SidebarMenuItem>
      <SidebarMenuButton 
        isActive={active} 
        onClick={() => onClick(tab)} 
        className={cn(
          "h-14 rounded-2xl gap-5 px-5 transition-all", 
          active ? "bg-white/20 text-white shadow-lg backdrop-blur-md" : "text-white/40 hover:bg-white/10 hover:text-white"
        )}
      >
        <Icon className="h-6 w-6 shrink-0" />
        <span className="font-black text-[10px] uppercase tracking-[0.2em] group-data-[collapsible=icon]:hidden">{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function StatCard({ title, value, icon: Icon, color }: any) {
  return (
    <Card className="border-slate-200 rounded-[32px] overflow-hidden shadow-sm hover:shadow-md transition-all bg-white">
      <CardContent className="p-8 space-y-4">
        <div className={cn("h-14 w-14 rounded-2xl flex items-center justify-center bg-slate-50", color)}>
          <Icon className="h-7 w-7" />
        </div>
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter">{value}</h2>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">{title}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function OnboardingDialog({ open, onComplete, isProcessing }: any) {
  const [data, setData] = useState({ name: '', country: 'México', type: 'BOTH' as any, industry: 'Steel' });
  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-md rounded-[48px] border-none shadow-2xl p-12 [&>button]:hidden">
        <DialogHeader>
          <div className="h-20 w-20 bg-primary/10 rounded-[24px] flex items-center justify-center mb-8">
             <Building2 className="h-10 w-10 text-primary" />
          </div>
          <DialogTitle className="text-4xl font-black tracking-tighter">Perfil Corporativo</DialogTitle>
          <DialogDescription className="font-medium text-slate-500 text-lg">Establece tu identidad en el terminal ARKHA.</DialogDescription>
        </DialogHeader>
        <div className="space-y-8 py-10">
          <div className="space-y-3">
            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Nombre de la Organización</Label>
            <Input 
              value={data.name} 
              onChange={e => setData({...data, name: e.target.value})} 
              placeholder="ej. Steel Corp S.A." 
              className="rounded-2xl h-16 bg-slate-50 border-slate-100 focus:bg-white transition-all text-xl font-black" 
            />
          </div>
          <div className="space-y-3">
            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Perfil de Operación</Label>
            <Select onValueChange={v => setData({...data, type: v})} defaultValue="BOTH">
              <SelectTrigger className="rounded-2xl h-16 bg-slate-50 font-black text-lg"><SelectValue placeholder="Selecciona Rol" /></SelectTrigger>
              <SelectContent className="rounded-2xl">
                <SelectItem value="BUYER">Comprador (Importador)</SelectItem>
                <SelectItem value="SELLER">Vendedor (Exportador)</SelectItem>
                <SelectItem value="BOTH">Operador Dual (Agente)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-3">
            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Industria Principal</Label>
            <Select onValueChange={v => setData({...data, industry: v})} defaultValue="Steel">
              <SelectTrigger className="rounded-2xl h-16 bg-slate-50 font-black text-lg"><SelectValue placeholder="Industria" /></SelectTrigger>
              <SelectContent className="rounded-2xl">
                <SelectItem value="Steel">Acero y Metales</SelectItem>
                <SelectItem value="Oil">Hidrocarburos (WTI/Brent)</SelectItem>
                <SelectItem value="Construction">Construcción (Cemento/Asfalto)</SelectItem>
                <SelectItem value="Agro">Agroindustria</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button 
            className="w-full font-black h-20 rounded-[28px] text-2xl shadow-2xl shadow-primary/30 active:scale-95 transition-all" 
            onClick={() => onComplete(data)} 
            disabled={!data.name || data.name.length < 3 || isProcessing}
          >
            {isProcessing ? <Loader2 className="h-8 w-8 animate-spin" /> : "VALIDAR IDENTIDAD"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NewListingDialog({ open, setOpen, onConfirm }: any) {
  const [data, setData] = useState({ 
    commodity: '', 
    price: 0, 
    moq: 1, 
    unit: 'MT', 
    incoterm: 'FOB', 
    origin: '', 
    leadTimeDays: 15 
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl rounded-[40px] border-none shadow-2xl p-12">
        <DialogHeader>
          <DialogTitle className="text-3xl font-black tracking-tighter">Nueva Oferta Industrial</DialogTitle>
          <DialogDescription className="text-lg">Configura los parámetros del activo para el marketplace.</DialogDescription>
        </DialogHeader>
        <div className="grid md:grid-cols-2 gap-8 py-8">
          <div className="space-y-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Commodity / Activo</Label>
              <Input 
                value={data.commodity} 
                onChange={e => setData({...data, commodity: e.target.value})} 
                placeholder="ej. Acero ASTM A36" 
                className="h-14 rounded-2xl font-bold bg-slate-50 border-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Precio Unitario</Label>
                <Input 
                  type="number"
                  value={data.price} 
                  onChange={e => setData({...data, price: parseFloat(e.target.value)})} 
                  className="h-14 rounded-2xl font-bold bg-slate-50 border-none"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Moneda</Label>
                <div className="h-14 rounded-2xl bg-slate-100 flex items-center justify-center font-black text-slate-400">USD</div>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Volumen Mínimo (MOQ)</Label>
              <Input 
                type="number"
                value={data.moq} 
                onChange={e => setData({...data, moq: parseFloat(e.target.value)})} 
                className="h-14 rounded-2xl font-bold bg-slate-50 border-none"
              />
            </div>
          </div>
          <div className="space-y-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Incoterm</Label>
              <Select onValueChange={v => setData({...data, incoterm: v})} defaultValue="FOB">
                <SelectTrigger className="h-14 rounded-2xl font-bold bg-slate-50 border-none"><SelectValue placeholder="Incoterm" /></SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="FOB">FOB - Free On Board</SelectItem>
                  <SelectItem value="CIF">CIF - Cost, Insurance, Freight</SelectItem>
                  <SelectItem value="EXW">EXW - Ex Works</SelectItem>
                  <SelectItem value="DDP">DDP - Delivered Duty Paid</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Origen / Puerto</Label>
              <Input 
                value={data.origin} 
                onChange={e => setData({...data, origin: e.target.value})} 
                placeholder="ej. Puerto Lázaro Cárdenas" 
                className="h-14 rounded-2xl font-bold bg-slate-50 border-none"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Lead Time (Días)</Label>
              <Input 
                type="number"
                value={data.leadTimeDays} 
                onChange={e => setData({...data, leadTimeDays: parseFloat(e.target.value)})} 
                className="h-14 rounded-2xl font-bold bg-slate-50 border-none"
              />
            </div>
          </div>
        </div>
        <DialogFooter className="pt-4">
          <Button 
            className="w-full h-16 rounded-2xl font-black text-xl shadow-xl shadow-primary/20" 
            onClick={() => onConfirm(data)}
            disabled={!data.commodity || !data.origin}
          >
            CONFIRMAR PUBLICACIÓN
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RfqDialog({ open, setOpen, listing, onConfirm }: any) {
  if (!listing) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="rounded-[48px] border-none shadow-2xl p-12">
        <DialogHeader>
          <div className="h-20 w-20 bg-emerald-50 text-emerald-600 rounded-[24px] flex items-center justify-center mb-8">
             <Handshake className="h-10 w-10" />
          </div>
          <DialogTitle className="text-4xl font-black tracking-tighter">Establecer Deal Room</DialogTitle>
          <DialogDescription className="text-lg">Iniciando canal privado de negociación para este activo.</DialogDescription>
        </DialogHeader>
        <div className="p-8 bg-slate-50 rounded-[32px] space-y-6 border border-slate-100 my-8">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Producto</p>
              <p className="font-black text-slate-900 text-3xl tracking-tighter">{listing.commodity}</p>
            </div>
            <Badge className="bg-primary text-white font-black text-xl px-5 py-2 rounded-2xl shadow-lg">${listing.price}</Badge>
          </div>
          <div className="grid grid-cols-2 gap-6 pt-4 border-t border-slate-200">
             <div>
               <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Incoterm</p>
               <p className="font-bold text-slate-700">{listing.incoterm}</p>
             </div>
             <div>
               <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Origen</p>
               <p className="font-bold text-slate-700">{listing.origin}</p>
             </div>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <Button className="w-full font-black h-20 rounded-[28px] text-2xl shadow-2xl shadow-primary/30 active:scale-95 transition-all" onClick={onConfirm}>ABRIR CANAL DE TRADE</Button>
          <Button variant="ghost" onClick={() => setOpen(false)} className="rounded-2xl font-bold h-14 text-slate-400">Cancelar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DealRoomView({ deal, onBack }: any) {
  if (!deal) return null;
  return (
    <div className="space-y-8 animate-in slide-in-from-right-8 duration-500">
      <div className="flex items-center gap-8 bg-white p-10 rounded-[40px] border shadow-sm">
        <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full h-14 w-14 hover:bg-slate-50 transition-all"><ArrowLeft className="h-7 w-7" /></Button>
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter">{deal.commodity}</h1>
          <div className="flex items-center gap-3 mt-1">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">OPERACIÓN ID: {deal.id.toUpperCase()}</p>
            <Separator orientation="vertical" className="h-3" />
            <Badge className="font-black bg-primary/10 text-primary border-primary/20 px-4 py-1 rounded-lg">{deal.status}</Badge>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-6">
           <div className="text-right">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Valor Liquidación</p>
             <p className="text-3xl font-black text-slate-900 tracking-tighter">${deal.amount?.toLocaleString()}</p>
           </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-10">
        <Card className="rounded-[48px] border-slate-100 shadow-sm overflow-hidden bg-white">
          <CardHeader className="border-b bg-slate-50/50 p-10">
            <CardTitle className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-400">Activity Feed Inmutable</CardTitle>
          </CardHeader>
          <CardContent className="p-12">
            <div className="relative pl-10 space-y-12">
              <div className="absolute left-0 top-0 bottom-0 w-px bg-slate-200" />
              <div className="relative">
                <div className="absolute -left-[45px] top-1 h-5 w-5 rounded-full bg-primary border-4 border-white shadow-xl" />
                <div className="space-y-2">
                  <p className="text-[11px] font-black text-primary uppercase tracking-widest">01 | GENESIS</p>
                  <p className="font-black text-slate-900 text-lg">Canal establecido en Nodo Tijuana</p>
                  <p className="text-xs text-slate-400 font-medium">Sincronización de activos completada vía Blockchain.</p>
                </div>
              </div>
              <div className="relative opacity-30">
                <div className="absolute -left-[45px] top-1 h-5 w-5 rounded-full bg-slate-200 border-4 border-white" />
                <div className="space-y-2">
                  <p className="text-[11px] font-black text-slate-300 uppercase tracking-widest">02 | COMPLIANCE</p>
                  <p className="font-black text-slate-300 text-lg">Verificación de Documentos (IA)</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[48px] border-slate-100 shadow-sm text-center overflow-hidden bg-white">
          <CardHeader className="border-b bg-slate-50/50 p-10">
            <CardTitle className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-400">Custodia ARKHA (Escrow)</CardTitle>
          </CardHeader>
          <CardContent className="p-14 space-y-10">
            <div className="h-28 w-28 bg-blue-50 text-blue-600 rounded-[36px] flex items-center justify-center mx-auto shadow-inner border border-blue-100/50">
              <Wallet className="h-14 w-14" />
            </div>
            <div>
              <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-3">Monto de Liquidación Protegido</p>
              <h2 className="text-6xl font-black text-slate-900 tracking-tighter">${deal.amount?.toLocaleString()}</h2>
              <p className="text-slate-400 text-xs mt-2 font-medium">Equivalente en USDC vía Red Polygon</p>
            </div>
            <div className="space-y-4">
              <Button className="w-full font-black h-20 rounded-[28px] bg-slate-950 text-white shadow-2xl hover:scale-[1.03] active:scale-95 transition-all text-xl">AUTORIZAR FONDEO</Button>
              <div className="flex items-center justify-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <ShieldCheck className="h-4 w-4" /> SEGURO POR LLOYD'S OF LONDON
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

