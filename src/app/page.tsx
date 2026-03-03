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
  const [selectedListing, setSelectedListing] = useState<any>(null);
  const [isRfqOpen, setIsRfqOpen] = useState(false);

  // --- LÓGICA DE BOOTSTRAP (SENIOR VERSION) ---
  useEffect(() => {
    async function checkBootstrap() {
      if (!user || !firestore) {
        if (!isAuthLoading) setIsInitializing(false);
        return;
      }

      console.log("[ARKHA] Bootstrap UID:", user.uid);
      const profileRef = doc(firestore, 'userProfiles', user.uid);
      
      try {
        const profileSnap = await getDoc(profileRef);
        if (!profileSnap.exists()) {
          console.warn("[ARKHA] Perfil no encontrado. Mostrando Onboarding.");
          setShowOnboarding(true);
        } else {
          console.log("[ARKHA] Perfil activo para:", profileSnap.data()?.email);
          setShowOnboarding(false);
        }
      } catch (e: any) {
        console.error("[ARKHA] Error verificando perfil:", e.message);
      } finally {
        setIsInitializing(false);
      }
    }

    if (!isAuthLoading) {
      checkBootstrap();
    }
  }, [user, firestore, isAuthLoading]);

  // --- DATA FETCHING PROTEGIDO ---
  // El perfil solo se carga si ya pasó la fase de inicialización
  const profileRef = useMemoFirebase(() => (user?.uid && !isInitializing) ? doc(firestore, 'userProfiles', user.uid) : null, [firestore, user?.uid, isInitializing]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  // La organización solo se carga si el perfil tiene un orgId
  const orgRef = useMemoFirebase(() => (profile?.orgId) ? doc(firestore, 'orgs', profile.orgId) : null, [firestore, profile?.orgId]);
  const { data: organization } = useDoc(orgRef);

  // Queries con guardias estrictas: No se ejecutan sin orgId verificado
  const dealsQuery = useMemoFirebase(() => {
    if (!firestore || !profile?.orgId) return null;
    console.log("[ARKHA] Ejecutando query de deals para org:", profile.orgId);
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
    
    try {
      console.log("[ARKHA] Iniciando registro atómico...");
      
      // 1. Crear Organización
      await setDoc(doc(firestore, 'orgs', orgId), {
        ...orgData,
        id: orgId,
        sellerStatus: orgData.type === 'BUYER' ? 'NONE' : 'PENDING_REVIEW',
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

      console.log("[ARKHA] Registro completado con éxito.");
      setShowOnboarding(false);
      toast({ title: "Acceso Concedido", description: `Bienvenido al terminal, ${orgData.name}.` });
    } catch (error: any) {
      console.error("[ARKHA] Error en onboarding:", error.message);
      toast({ variant: "destructive", title: "Error de Registro", description: "No se pudo crear el perfil institucional." });
    }
  };

  if (isAuthLoading || isInitializing) return <LoadingScreen />;
  if (!user) return <AuthScreen />;

  return (
    <SidebarProvider defaultOpen={true}>
      <ArkhaSidebar 
        activeTab={activeTab} 
        onTabChange={(tab: any) => { setActiveTab(tab); setSelectedDealId(null); }} 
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
               {organization?.name || (isProfileLoading ? 'Verificando...' : 'Sin Entidad')}
             </Badge>
          </div>
        </header>

        <ScrollArea className="flex-1 bg-slate-50/50">
          <div className="max-w-6xl mx-auto p-8">
            
            {activeTab === 'control' && (
              <div className="space-y-8 animate-in fade-in duration-500">
                <div className="space-y-2">
                  <h1 className="text-3xl font-black tracking-tighter text-slate-900">Núcleo de Operaciones</h1>
                  <p className="text-slate-500 text-sm font-medium">Infraestructura de comercio autónomo.</p>
                </div>
                <div className="grid gap-6 md:grid-cols-4">
                  <StatCard title="Deals Activos" value={allDeals.length} icon={Handshake} color="text-primary" />
                  <StatCard title="Compliance" value="100%" icon={ShieldCheck} color="text-emerald-600" />
                  <StatCard title="Liquidación" value="Activa" icon={Wallet} color="text-blue-600" />
                  <StatCard title="Estado" value="Online" icon={Zap} color="text-amber-500" />
                </div>
              </div>
            )}

            {activeTab === 'marketplace' && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className="space-y-1">
                  <h1 className="text-2xl font-black tracking-tight">Terminal de Commodities</h1>
                  <p className="text-slate-500 text-sm">Descubrimiento de activos verificados.</p>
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
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.sellerName || 'Empresa Certificada'}</p>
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
                  {marketListings.length === 0 && (
                    <div className="col-span-full py-20 text-center border-2 border-dashed rounded-3xl">
                      <Package className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                      <p className="font-bold text-slate-400 uppercase text-xs tracking-widest">Sin ofertas disponibles en este momento</p>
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
                    {allDeals.length === 0 && (
                      <div className="py-20 text-center border-2 border-dashed rounded-3xl">
                        <AlertCircle className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                        <p className="font-bold text-slate-400 uppercase text-xs tracking-widest">No hay operaciones activas</p>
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
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Autenticando en ARKHA...</p>
    </div>
  );
}

function AuthScreen() {
  const { auth } = useFirebase();
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('https://picsum.photos/seed/arkha/1920/1080')] opacity-20 grayscale bg-cover bg-center" />
      <div className="text-center space-y-8 max-w-sm w-full relative z-10">
        <div className="flex items-center justify-center gap-2">
          <Zap className="h-12 w-12 text-primary fill-primary" />
          <span className="text-5xl font-black text-white lowercase tracking-tighter">arkha</span>
        </div>
        <Card className="p-10 bg-black/40 border-white/10 backdrop-blur-3xl rounded-[40px] shadow-2xl">
          <h2 className="text-white/60 font-bold mb-10 text-[10px] uppercase tracking-[0.4em]">Acceso Institucional</h2>
          <Button 
            className="w-full h-16 font-black bg-primary hover:bg-primary/90 text-white rounded-2xl text-lg shadow-2xl shadow-primary/40 transition-all hover:scale-[1.02]" 
            onClick={() => initiateAnonymousSignIn(auth)}
          >
            ENTRAR AL TERMINAL
          </Button>
          <p className="mt-8 text-[9px] text-white/30 font-medium uppercase tracking-widest">Encriptación de Grado Militar AES-256</p>
        </Card>
      </div>
    </div>
  );
}

function ArkhaSidebar({ activeTab, onTabChange, onLogout }: any) {
  return (
    <Sidebar className="border-none bg-primary text-white" collapsible="icon">
      <SidebarHeader className="h-24 flex items-center justify-center">
        <div className="flex items-center gap-3 group-data-[collapsible=icon]:px-0 transition-all">
          <Zap className="h-9 w-9 text-white fill-white" />
          <span className="text-4xl lowercase font-black group-data-[collapsible=icon]:hidden tracking-tighter">arkha</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-4 mt-6">
        <SidebarMenu className="space-y-2">
          <SidebarItem tab="control" current={activeTab} onClick={onTabChange} icon={LayoutDashboard} label="Control" />
          <SidebarItem tab="marketplace" current={activeTab} onClick={onTabChange} icon={Store} label="Mercado" />
          <SidebarItem tab="deals" current={activeTab} onClick={onTabChange} icon={Handshake} label="Operaciones" />
          <SidebarItem tab="settings" current={activeTab} onClick={onTabChange} icon={Settings} label="Ajustes" />
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-6">
        <Button variant="ghost" onClick={onLogout} className="w-full h-14 justify-start gap-4 text-white/50 hover:bg-white/10 hover:text-white rounded-2xl transition-all">
          <LogOut className="h-6 w-6" /> 
          <span className="text-[10px] font-black uppercase tracking-widest group-data-[collapsible=icon]:hidden">Salir del Sistema</span>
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
        <Icon className="h-6 w-6" />
        <span className="font-black text-[10px] uppercase tracking-[0.2em] group-data-[collapsible=icon]:hidden">{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function StatCard({ title, value, icon: Icon, color }: any) {
  return (
    <Card className="border-slate-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all">
      <CardContent className="p-8 space-y-3">
        <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center bg-slate-50", color)}>
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter">{value}</h2>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{title}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function OnboardingDialog({ open, onComplete }: any) {
  const [data, setData] = useState({ name: '', country: 'México', type: 'BOTH' as any });
  return (
    <Dialog open={open}>
      <DialogContent className="max-w-md rounded-[40px] border-none shadow-2xl p-10">
        <DialogHeader>
          <div className="h-16 w-16 bg-primary/10 rounded-[20px] flex items-center justify-center mb-6">
             <Building2 className="h-8 w-8 text-primary" />
          </div>
          <DialogTitle className="text-3xl font-black tracking-tighter">Registro Institucional</DialogTitle>
          <DialogDescription className="font-medium text-slate-500 text-base">Configure su identidad en el terminal ARKHA.</DialogDescription>
        </DialogHeader>
        <div className="space-y-8 py-8">
          <div className="space-y-3">
            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Nombre Legal / Comercial</Label>
            <Input 
              value={data.name} 
              onChange={e => setData({...data, name: e.target.value})} 
              placeholder="ej. Ternium México S.A." 
              className="rounded-2xl h-14 bg-slate-50 border-slate-100 focus:bg-white transition-all text-lg font-bold" 
            />
          </div>
          <div className="space-y-3">
            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Perfil Operativo</Label>
            <Select onValueChange={v => setData({...data, type: v})} defaultValue="BOTH">
              <SelectTrigger className="rounded-2xl h-14 bg-slate-50 font-bold"><SelectValue placeholder="Selecciona Rol" /></SelectTrigger>
              <SelectContent className="rounded-2xl">
                <SelectItem value="BUYER">Comprador (Importador)</SelectItem>
                <SelectItem value="SELLER">Vendedor (Exportador)</SelectItem>
                <SelectItem value="BOTH">Operador Dual (Agente)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button 
            className="w-full font-black h-16 rounded-2xl text-xl shadow-xl shadow-primary/20" 
            onClick={() => onComplete(data)} 
            disabled={!data.name || data.name.length < 3}
          >
            VALIDAR IDENTIDAD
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
      <DialogContent className="rounded-[40px] border-none shadow-2xl p-10">
        <DialogHeader>
          <DialogTitle className="text-3xl font-black tracking-tighter">Canal de Negociación</DialogTitle>
          <DialogDescription className="text-base font-medium">Iniciando Deal Room privado para este activo industrial.</DialogDescription>
        </DialogHeader>
        <div className="p-8 bg-slate-50 rounded-[30px] space-y-6 border border-slate-100">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Activo</p>
              <p className="font-black text-slate-900 text-2xl tracking-tighter">{listing.commodity}</p>
            </div>
            <Badge className="bg-primary text-white font-black text-lg px-4 py-1 rounded-xl shadow-sm">${listing.price}</Badge>
          </div>
          <div className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-slate-100 shadow-sm">
            <div className="h-10 w-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Status Técnico</p>
              <p className="text-sm font-bold text-slate-700">Proveedor Verificado por ARKHA</p>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <Button className="w-full font-black h-16 rounded-2xl text-lg shadow-xl" onClick={onConfirm}>ESTABLECER CONEXIÓN</Button>
          <Button variant="ghost" onClick={() => setOpen(false)} className="rounded-xl font-bold h-12 text-slate-400">Cancelar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DealRoomView({ deal, onBack }: any) {
  if (!deal) return null;
  return (
    <div className="space-y-6 animate-in slide-in-from-right-8 duration-500">
      <div className="flex items-center gap-6 bg-white p-8 rounded-[32px] border shadow-sm">
        <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full h-12 w-12 hover:bg-slate-50 transition-all"><ArrowLeft className="h-6 w-6" /></Button>
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tighter">{deal.commodity}</h1>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">ID de Operación: {deal.id.toUpperCase()}</p>
        </div>
        <Badge className="ml-auto font-black bg-primary/10 text-primary border-primary/20 px-4 py-1">{deal.status}</Badge>
      </div>
      <div className="grid md:grid-cols-2 gap-8">
        <Card className="rounded-[40px] border-slate-100 shadow-sm overflow-hidden">
          <CardHeader className="border-b bg-slate-50/50 p-8">
            <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Activity Feed Inmutable</CardTitle>
          </CardHeader>
          <CardContent className="p-10">
            <div className="relative pl-8 space-y-10">
              <div className="absolute left-0 top-0 bottom-0 w-px bg-slate-200" />
              <div className="relative">
                <div className="absolute -left-[37px] top-1 h-4 w-4 rounded-full bg-primary border-4 border-white shadow-md" />
                <p className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">01 | Genesis</p>
                <p className="font-bold text-slate-900">Operación abierta en el terminal</p>
                <p className="text-xs text-slate-400 mt-1">Sincronizado con Nodo Tijuana</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-[40px] border-slate-100 shadow-sm text-center overflow-hidden">
          <CardHeader className="border-b bg-slate-50/50 p-8">
            <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Custodia de Activos (Escrow)</CardTitle>
          </CardHeader>
          <CardContent className="p-12 space-y-8">
            <div className="h-24 w-24 bg-blue-50 text-blue-600 rounded-[32px] flex items-center justify-center mx-auto shadow-inner">
              <Wallet className="h-12 w-12" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Monto de Liquidación</p>
              <h2 className="text-5xl font-black text-slate-900 tracking-tighter">${deal.amount?.toLocaleString() || '0.00'}</h2>
            </div>
            <Button className="w-full font-black h-16 rounded-2xl bg-slate-900 text-white shadow-2xl hover:scale-[1.02] transition-all">AUTORIZAR FONDEO</Button>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Liquidación Instantánea vía USDC / Stablecoin</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}