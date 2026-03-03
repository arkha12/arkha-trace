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
  AlertCircle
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
import { collection, query, orderBy, limit, doc, where, collectionGroup, setDoc, getDoc } from 'firebase/firestore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

type TabType = 'control' | 'deals' | 'marketplace' | 'my-listings' | 'settings';

export default function ArkhaFaseUno() {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState<TabType>('control');
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isNewListingOpen, setIsNewListingOpen] = useState(false);
  const [isRfqOpen, setIsRfqOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState<any>(null);

  // --- LOGICA DE BOOTSTRAP ---
  useEffect(() => {
    async function checkBootstrap() {
      if (!user || !firestore) {
        setIsInitializing(false);
        return;
      }

      console.log("[ARKHA] Verificando perfil para UID:", user.uid);
      const profileRef = doc(firestore, 'userProfiles', user.uid);
      
      try {
        const profileSnap = await getDoc(profileRef);
        if (!profileSnap.exists()) {
          console.log("[ARKHA] Perfil no encontrado, activando Onboarding.");
          setShowOnboarding(true);
        } else {
          console.log("[ARKHA] Perfil activo:", profileSnap.data());
          setShowOnboarding(false);
        }
      } catch (e) {
        console.error("[ARKHA] Error de bootstrap:", e);
      } finally {
        setIsInitializing(false);
      }
    }

    if (!isAuthLoading) {
      checkBootstrap();
    }
  }, [user, firestore, isAuthLoading]);

  // --- DATA FETCHING (Solo si hay perfil e initialized) ---
  const profileRef = useMemoFirebase(() => (user?.uid && !isInitializing) ? doc(firestore, 'userProfiles', user.uid) : null, [firestore, user?.uid, isInitializing]);
  const { data: profile } = useDoc(profileRef);

  const orgRef = useMemoFirebase(() => (profile?.orgId) ? doc(firestore, 'orgs', profile.orgId) : null, [firestore, profile?.orgId]);
  const { data: organization } = useDoc(orgRef);

  // Queries seguras
  const dealsQuery = useMemoFirebase(() => {
    if (!firestore || !profile?.orgId) return null;
    return query(collection(firestore, 'deals'), where('buyerOrgId', '==', profile.orgId));
  }, [firestore, profile?.orgId]);
  const { data: buyerDeals } = useCollection(dealsQuery);

  const sellerDealsQuery = useMemoFirebase(() => {
    if (!firestore || !profile?.orgId) return null;
    return query(collection(firestore, 'deals'), where('sellerOrgId', '==', profile.orgId));
  }, [firestore, profile?.orgId]);
  const { data: sellerDeals } = useCollection(sellerDealsQuery);

  const marketplaceQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid || isInitializing) return null;
    return query(collectionGroup(firestore, 'listings'), limit(20));
  }, [firestore, user?.uid, isInitializing]);
  const { data: allListings } = useCollection(marketplaceQuery);

  const marketListings = allListings?.filter(l => l.sellerOrgId !== profile?.orgId) || [];
  const allDeals = [...(buyerDeals || []), ...(sellerDeals || [])].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const selectedDeal = allDeals?.find(d => d.id === selectedDealId);

  // --- ACCIONES ---
  const handleOnboardingComplete = async (orgData: any) => {
    if (!user || !firestore) return;
    const orgId = `org_${Math.random().toString(36).substring(2, 9)}`;
    
    console.log("[ARKHA] Creando Organización:", orgId);
    await setDoc(doc(firestore, 'orgs', orgId), {
      ...orgData,
      id: orgId,
      sellerStatus: orgData.wantsToSell ? 'VERIFIED' : 'NONE',
      rolesEnabled: { 
        buyer: orgData.type === 'BUYER' || orgData.type === 'BOTH',
        seller: orgData.type === 'SELLER' || orgData.type === 'BOTH'
      },
      createdAt: new Date().toISOString()
    });

    console.log("[ARKHA] Vinculando Perfil:", user.uid);
    await setDoc(doc(firestore, 'userProfiles', user.uid), {
      id: user.uid,
      email: user.email || 'anon@arkha.ai',
      orgId: orgId,
      role: 'ADMIN',
      createdAt: new Date().toISOString()
    });

    setShowOnboarding(false);
    toast({ title: "Institución Registrada", description: `Bienvenido a ARKHA, ${orgData.name}.` });
  };

  if (isAuthLoading || isInitializing) return <LoadingScreen />;
  if (!user) return <AuthScreen />;

  return (
    <SidebarProvider defaultOpen={true}>
      <ArkhaSidebar 
        activeTab={activeTab} 
        onTabChange={(tab: any) => { setActiveTab(tab); setSelectedDealId(null); }} 
        isSeller={organization?.rolesEnabled?.seller}
        onLogout={() => signOut(auth)}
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
               {organization?.name || 'Iniciando...'}
             </Badge>
          </div>
        </header>

        <ScrollArea className="flex-1 bg-slate-50/50">
          <div className="max-w-6xl mx-auto p-8">
            
            {activeTab === 'control' && (
              <div className="space-y-8 animate-in fade-in duration-500">
                <div className="space-y-2">
                  <h1 className="text-3xl font-black tracking-tighter text-slate-900">Núcleo de Operaciones</h1>
                  <p className="text-slate-500 text-sm font-medium">Terminal centralizada de infraestructura de comercio.</p>
                </div>
                <div className="grid gap-6 md:grid-cols-4">
                  <StatCard title="Deals Activos" value={allDeals.length} icon={Handshake} color="text-primary" />
                  <StatCard title="Compliance Score" value="100%" icon={ShieldCheck} color="text-emerald-600" />
                  <StatCard title="Escrow Liquidez" value="Activo" icon={Wallet} color="text-blue-600" />
                  <StatCard title="Estado Sistema" value="Online" icon={Zap} color="text-amber-500" />
                </div>
              </div>
            )}

            {activeTab === 'marketplace' && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className="space-y-1">
                  <h1 className="text-2xl font-black tracking-tight">Terminal de Commodities</h1>
                  <p className="text-slate-500 text-sm">Descubrimiento de activos industriales verificados por ARKHA.</p>
                </div>
                <div className="grid gap-6 md:grid-cols-3">
                  {marketListings.map(item => (
                    <Card key={item.id} className="overflow-hidden border-slate-200 shadow-sm hover:shadow-xl transition-all rounded-2xl group">
                      <div className="h-40 bg-slate-100 relative overflow-hidden">
                        <img src={`https://picsum.photos/seed/${item.id}/600/400`} className="w-full h-full object-cover transition-transform group-hover:scale-105" alt="" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <Badge className="absolute top-3 left-3 bg-white text-primary font-black shadow-sm">{item.incoterm}</Badge>
                      </div>
                      <CardContent className="p-5 space-y-4">
                        <div>
                          <h3 className="font-bold text-lg text-slate-900">{item.commodity}</h3>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.sellerName}</p>
                        </div>
                        <div className="flex justify-between items-end">
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Precio Unitario</p>
                            <p className="text-xl font-black text-primary">${item.price}</p>
                          </div>
                          <Badge variant="secondary" className="font-bold">{item.unit || 'MT'}</Badge>
                        </div>
                        <Button className="w-full rounded-xl font-bold h-11" onClick={() => { setSelectedListing(item); setIsRfqOpen(true); }}>
                          Abrir Deal Room
                        </Button>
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
                    <h1 className="text-2xl font-black">Trade Deal Rooms</h1>
                    {allDeals.map(deal => (
                      <Card key={deal.id} className="hover:border-primary/40 cursor-pointer transition-all rounded-2xl" onClick={() => setSelectedDealId(deal.id)}>
                        <CardContent className="p-5 flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="h-12 w-12 bg-primary/10 text-primary flex items-center justify-center rounded-xl">
                              <Handshake className="h-6 w-6" />
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">{deal.commodity}</p>
                              <Badge variant="secondary" className="text-[9px] font-black uppercase tracking-widest px-2">{deal.status}</Badge>
                            </div>
                          </div>
                          <ChevronRight className="h-5 w-5 text-slate-400" />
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

      <OnboardingDialog open={showOnboarding} onComplete={handleOnboardingComplete} />
      <RfqDialog open={isRfqOpen} setOpen={setIsRfqOpen} listing={selectedListing} onConfirm={() => setActiveTab('deals')} />
    </SidebarProvider>
  );
}

// --- SUB-COMPONENTES ---

function LoadingScreen() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 gap-4">
      <Zap className="h-10 w-10 text-primary animate-pulse" />
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Iniciando ARKHA...</p>
    </div>
  );
}

function AuthScreen() {
  const { auth } = useFirebase();
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
      <div className="text-center space-y-8 max-w-sm w-full">
        <div className="flex items-center justify-center gap-2">
          <Zap className="h-10 w-10 text-primary" />
          <span className="text-4xl font-black text-white lowercase tracking-tighter">arkha</span>
        </div>
        <Card className="p-8 bg-white/5 border-white/10 backdrop-blur-xl rounded-3xl">
          <h2 className="text-white/80 font-medium mb-8 text-sm uppercase tracking-widest">Acceso Institucional</h2>
          <Button className="w-full h-14 font-black bg-primary hover:bg-primary/90 text-white rounded-2xl text-lg shadow-2xl shadow-primary/20" onClick={() => initiateAnonymousSignIn(auth)}>
            ENTRAR AL TERMINAL
          </Button>
        </Card>
      </div>
    </div>
  );
}

function ArkhaSidebar({ activeTab, onTabChange, isSeller, onLogout }: any) {
  return (
    <Sidebar className="border-none bg-primary text-white" collapsible="icon">
      <SidebarHeader className="h-20 flex items-center justify-center">
        <div className="flex items-center gap-2 group-data-[collapsible=icon]:px-0">
          <Zap className="h-8 w-8 text-white" />
          <span className="text-3xl lowercase font-black group-data-[collapsible=icon]:hidden">arkha</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-3">
        <SidebarMenu className="space-y-1">
          <SidebarItem tab="control" current={activeTab} onClick={onTabChange} icon={LayoutDashboard} label="Control" />
          <SidebarItem tab="marketplace" current={activeTab} onClick={onTabChange} icon={Store} label="Mercado" />
          <SidebarItem tab="deals" current={activeTab} onClick={onTabChange} icon={Handshake} label="Operaciones" />
          <SidebarItem tab="settings" current={activeTab} onClick={onTabChange} icon={Settings} label="Ajustes" />
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-4">
        <Button variant="ghost" onClick={onLogout} className="w-full h-12 justify-start gap-4 text-white/50 hover:bg-white/10 hover:text-white rounded-xl">
          <LogOut className="h-5 w-5" /> 
          <span className="text-[10px] font-black uppercase tracking-widest group-data-[collapsible=icon]:hidden">Salir</span>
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
          "h-12 rounded-xl gap-4 px-4", 
          active ? "bg-white/20 text-white shadow-inner" : "text-white/50 hover:bg-white/10 hover:text-white"
        )}
      >
        <Icon className="h-5 w-5" />
        <span className="font-black text-[10px] uppercase tracking-widest group-data-[collapsible=icon]:hidden">{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function StatCard({ title, value, icon: Icon, color }: any) {
  return (
    <Card className="border-slate-200 rounded-2xl overflow-hidden">
      <CardContent className="p-6 space-y-2">
        <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center bg-slate-50", color)}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-900">{value}</h2>
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{title}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function OnboardingDialog({ open, onComplete }: any) {
  const [data, setData] = useState({ name: '', country: 'México', type: 'BOTH' as any, wantsToSell: false });
  return (
    <Dialog open={open}>
      <DialogContent className="max-w-md rounded-3xl border-none shadow-2xl">
        <DialogHeader>
          <div className="h-12 w-12 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
             <Building2 className="h-6 w-6 text-primary" />
          </div>
          <DialogTitle className="text-2xl font-black tracking-tight">Registro de Entidad</DialogTitle>
          <DialogDescription className="font-medium text-slate-500">Configura tu perfil institucional en ARKHA.</DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase text-slate-400">Nombre de la Organización</Label>
            <Input value={data.name} onChange={e => setData({...data, name: e.target.value})} placeholder="ej. Ternium México S.A." className="rounded-xl h-12" />
          </div>
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase text-slate-400">Perfil Operativo</Label>
            <Select onValueChange={v => setData({...data, type: v})} defaultValue="BOTH">
              <SelectTrigger className="rounded-xl h-12"><SelectValue placeholder="Selecciona Rol" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="BUYER">Comprador</SelectItem>
                <SelectItem value="SELLER">Vendedor</SelectItem>
                <SelectItem value="BOTH">Operador Dual</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button className="w-full font-black h-12 rounded-2xl text-lg" onClick={() => onComplete(data)} disabled={!data.name}>
            CONFIRMAR IDENTIDAD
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
      <DialogContent className="rounded-3xl border-none shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-black">Abrir Canal de Negociación</DialogTitle>
          <DialogDescription className="font-medium">Iniciando Deal Room privado para este activo.</DialogDescription>
        </DialogHeader>
        <div className="p-6 bg-slate-50 rounded-2xl space-y-4 border border-slate-100">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Activo Industrial</p>
              <p className="font-black text-slate-900 text-lg">{listing.commodity}</p>
            </div>
            <Badge className="bg-primary text-white font-black">${listing.price}</Badge>
          </div>
          <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100">
            <div className="h-8 w-8 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase">Proveedor Verificado</p>
              <p className="text-xs font-bold text-slate-700">{listing.sellerName}</p>
            </div>
          </div>
        </div>
        <DialogFooter className="flex-col gap-2">
          <Button className="w-full font-black h-12 rounded-2xl" onClick={onConfirm}>ESTABLECER CONEXIÓN</Button>
          <Button variant="ghost" onClick={() => setOpen(false)} className="rounded-xl font-bold">Cancelar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DealRoomView({ deal, onBack }: any) {
  return (
    <div className="space-y-6 animate-in slide-in-from-right-4">
      <div className="flex items-center gap-4 bg-white p-6 rounded-3xl border shadow-sm">
        <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full"><ArrowLeft className="h-5 w-5" /></Button>
        <div>
          <h1 className="text-xl font-black text-slate-900">{deal.commodity}</h1>
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Deal ID: {deal.id.toUpperCase()}</p>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="rounded-3xl border-slate-100 shadow-sm">
          <CardHeader className="border-b bg-slate-50/30">
            <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Historial de Operación</CardTitle>
          </CardHeader>
          <CardContent className="p-8">
            <div className="relative pl-6 space-y-8">
              <div className="absolute left-0 top-0 bottom-0 w-px bg-slate-200" />
              <div className="relative">
                <div className="absolute -left-[25px] top-1 h-3 w-3 rounded-full bg-primary border-4 border-white shadow-sm" />
                <p className="text-[10px] font-black text-primary uppercase">Iniciado</p>
                <p className="text-xs text-slate-500 font-medium">Operación abierta en el terminal ARKHA.</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-3xl border-slate-100 shadow-sm">
          <CardHeader className="border-b bg-slate-50/30">
            <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Escrow de Liquidación</CardTitle>
          </CardHeader>
          <CardContent className="p-12 text-center space-y-6">
            <div className="h-16 w-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
              <Wallet className="h-8 w-8" />
            </div>
            <h2 className="text-4xl font-black text-slate-900">${deal.amount?.toLocaleString()}</h2>
            <Button className="w-full font-black h-12 rounded-2xl bg-slate-900 text-white shadow-xl">AUTORIZAR PAGO</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}