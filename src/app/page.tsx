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
  FileCheck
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
import { collection, query, orderBy, limit, doc, where, collectionGroup } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

type TabType = 'control' | 'deals' | 'marketplace' | 'my-listings' | 'settings';

export default function ArkhaFaseUno() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState<TabType>('control');
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isNewListingOpen, setIsNewListingOpen] = useState(false);
  const [isRfqOpen, setIsRfqOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState<any>(null);

  // -- Data Fetching with Guards --
  const profileRef = useMemoFirebase(() => (user?.uid) ? doc(firestore, 'userProfiles', user.uid) : null, [firestore, user?.uid]);
  const { data: profile } = useDoc(profileRef);

  const orgRef = useMemoFirebase(() => (profile?.orgId) ? doc(firestore, 'orgs', profile.orgId) : null, [firestore, profile?.orgId]);
  const { data: organization } = useDoc(orgRef);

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

  const myListingsQuery = useMemoFirebase(() => {
    if (!firestore || !profile?.orgId) return null;
    return query(collection(firestore, 'orgs', profile.orgId, 'listings'), orderBy('createdAt', 'desc'));
  }, [firestore, profile?.orgId]);
  const { data: myListings } = useCollection(myListingsQuery);

  const marketplaceQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return query(collectionGroup(firestore, 'listings'), where('status', '==', 'ACTIVE'), limit(20));
  }, [firestore, user?.uid]);
  const { data: allListings } = useCollection(marketplaceQuery);

  const marketListings = allListings?.filter(l => l.sellerOrgId !== profile?.orgId) || [];
  const allDeals = [...(buyerDeals || []), ...(sellerDeals || [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const selectedDeal = allDeals?.find(d => d.id === selectedDealId);

  useEffect(() => {
    if (user && !isUserLoading && !profile && !showOnboarding) {
      setShowOnboarding(true);
    }
  }, [user, isUserLoading, profile, showOnboarding]);

  const handleOnboardingComplete = (orgData: any) => {
    if (!user || !firestore) return;
    const orgId = `org_${Math.random().toString(36).substring(2, 9)}`;
    
    setDocumentNonBlocking(doc(firestore, 'orgs', orgId), {
      ...orgData,
      id: orgId,
      sellerStatus: orgData.wantsToSell ? 'VERIFIED' : 'NONE', // En demo verificamos inmediato
      rolesEnabled: { 
        buyer: orgData.type === 'BUYER' || orgData.type === 'BOTH',
        seller: orgData.type === 'SELLER' || orgData.type === 'BOTH'
      },
      createdAt: new Date().toISOString()
    }, { merge: true });

    setDocumentNonBlocking(doc(firestore, 'userProfiles', user.uid), {
      id: user.uid,
      email: user.email || 'anon@arkha.ai',
      orgId: orgId,
      role: 'ADMIN',
      createdAt: new Date().toISOString()
    }, { merge: true });

    setShowOnboarding(false);
    toast({ title: "Institución Registrada", description: `Bienvenido a ARKHA, ${orgData.name}.` });
  };

  const handleCreateListing = (listingData: any) => {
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
    toast({ title: "Oferta Publicada", description: "El activo ya está visible en el terminal." });
  };

  const handleStartDeal = () => {
    if (!profile?.orgId || !selectedListing || !firestore) return;
    const dealId = `deal_${Math.random().toString(36).substring(2, 9)}`;
    setDocumentNonBlocking(doc(firestore, 'deals', dealId), {
      id: dealId,
      listingId: selectedListing.id,
      buyerOrgId: profile.orgId,
      sellerOrgId: selectedListing.sellerOrgId,
      commodity: selectedListing.commodity,
      status: 'NEGOTIATION',
      amount: selectedListing.price * selectedListing.moq,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      history: [
        { date: new Date().toISOString(), action: 'OPENED', desc: 'Negociación iniciada por el comprador.' }
      ]
    }, { merge: true });
    setIsRfqOpen(false);
    setActiveTab('deals');
    setSelectedDealId(dealId);
    toast({ title: "Deal Room Abierto", description: "Operación iniciada correctamente." });
  };

  if (isUserLoading) return <LoadingScreen />;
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
        <header className="flex h-16 items-center justify-between px-6 border-b bg-white sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <SidebarTrigger />
            <Separator orientation="vertical" className="h-6" />
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{activeTab}</span>
          </div>
          <div className="flex items-center gap-3">
             <Badge variant="outline" className="h-8 font-bold border-primary/20 text-primary bg-primary/5">
               {organization?.name || 'Iniciando...'}
             </Badge>
          </div>
        </header>

        <main className="flex-1 p-8 bg-slate-50/30">
          <div className="max-w-6xl mx-auto">
            
            {activeTab === 'control' && (
              <div className="space-y-8">
                <div className="space-y-2">
                  <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Núcleo de Operaciones</h1>
                  <p className="text-slate-500 text-sm font-medium">Panel de control central para {organization?.name}.</p>
                </div>
                <div className="grid gap-6 md:grid-cols-4">
                  <StatCard title="Deals Activos" value={allDeals.length} icon={Handshake} color="text-primary" />
                  <StatCard title="Mis Ofertas" value={myListings?.length || 0} icon={Package} color="text-indigo-600" />
                  <StatCard title="Compliance Score" value="98%" icon={ShieldCheck} color="text-emerald-600" />
                  <StatCard title="Liquidación" value="Active" icon={Wallet} color="text-blue-600" />
                </div>
              </div>
            )}

            {activeTab === 'marketplace' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-bold">Terminal de Commodities</h1>
                    <p className="text-slate-500 text-sm">Descubrimiento de activos industriales verificados.</p>
                  </div>
                </div>
                {marketListings.length === 0 ? (
                  <Card className="p-12 text-center border-dashed">
                    <Store className="h-12 w-12 mx-auto text-slate-300 mb-4" />
                    <p className="text-slate-500 font-medium">No hay ofertas de terceros disponibles en este momento.</p>
                  </Card>
                ) : (
                  <div className="grid gap-6 md:grid-cols-3">
                    {marketListings.map(item => (
                      <Card key={item.id} className="overflow-hidden border-slate-200 shadow-sm hover:shadow-md transition-all">
                        <div className="h-40 bg-slate-100 relative">
                          <img src={`https://picsum.photos/seed/${item.id}/600/400`} className="w-full h-full object-cover opacity-80" alt="" />
                          <Badge className="absolute top-3 left-3 bg-white/95 text-primary font-bold shadow-sm">{item.incoterm}</Badge>
                        </div>
                        <CardContent className="p-5 space-y-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h3 className="font-bold text-lg text-slate-900">{item.commodity}</h3>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{item.sellerName}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-xl font-bold text-primary">${item.price}</p>
                              <p className="text-[10px] font-bold text-slate-400 uppercase">{item.unit}</p>
                            </div>
                          </div>
                          <Button className="w-full rounded-lg font-bold" onClick={() => { setSelectedListing(item); setIsRfqOpen(true); }}>
                            Abrir Deal Room
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'deals' && (
              <div className="space-y-6">
                {!selectedDealId ? (
                  <div className="grid gap-4">
                    <h1 className="text-2xl font-bold">Trade Deal Rooms</h1>
                    {allDeals.length === 0 ? (
                      <Card className="p-12 text-center border-dashed">
                        <Handshake className="h-12 w-12 mx-auto text-slate-300 mb-4" />
                        <p className="text-slate-500 font-medium">No tienes operaciones activas.</p>
                      </Card>
                    ) : (
                      allDeals.map(deal => (
                        <Card key={deal.id} className="hover:border-primary/40 cursor-pointer transition-colors" onClick={() => setSelectedDealId(deal.id)}>
                          <CardContent className="p-5 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="h-10 w-10 bg-primary/10 text-primary flex items-center justify-center rounded-lg">
                                <Handshake className="h-5 w-5" />
                              </div>
                              <div>
                                <p className="font-bold text-slate-900">{deal.commodity}</p>
                                <Badge variant="secondary" className="text-[9px] font-bold uppercase tracking-widest">{deal.status}</Badge>
                              </div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-slate-400" />
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>
                ) : (
                  <DealRoomView deal={selectedDeal} onBack={() => setSelectedDealId(null)} />
                )}
              </div>
            )}

            {activeTab === 'my-listings' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h1 className="text-2xl font-bold">Mis Ofertas Industriales</h1>
                  <Button onClick={() => setIsNewListingOpen(true)} className="gap-2 rounded-lg font-bold">
                    <Plus className="h-4 w-4" /> Publicar Activo
                  </Button>
                </div>
                <div className="grid gap-4">
                  {myListings?.length === 0 ? (
                    <Card className="p-12 text-center border-dashed">
                      <Package className="h-12 w-12 mx-auto text-slate-300 mb-4" />
                      <p className="text-slate-500 font-medium">Aún no has publicado ninguna oferta.</p>
                    </Card>
                  ) : (
                    myListings?.map(l => (
                      <Card key={l.id}>
                        <CardContent className="p-4 flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <Package className="h-5 w-5 text-slate-400" />
                            <span className="font-bold text-slate-900">{l.commodity}</span>
                          </div>
                          <Badge className="bg-emerald-50 text-emerald-700 font-bold border-none uppercase text-[10px]">{l.status}</Badge>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            )}

          </div>
        </main>
      </SidebarInset>

      <OnboardingDialog open={showOnboarding} onComplete={handleOnboardingComplete} />
      <NewListingDialog open={isNewListingOpen} setOpen={setIsNewListingOpen} onSave={handleCreateListing} />
      <RfqDialog open={isRfqOpen} setOpen={setIsRfqOpen} listing={selectedListing} onConfirm={handleStartDeal} />
    </SidebarProvider>
  );
}

// --- Components ---

function LoadingScreen() {
  return <div className="flex items-center justify-center min-h-screen bg-slate-50"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>;
}

function AuthScreen() {
  const { auth } = useFirebase();
  const handleDemo = () => initiateAnonymousSignIn(auth);
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
      <div className="text-center space-y-8 animate-in fade-in zoom-in duration-500">
        <div className="flex items-center justify-center gap-3">
          <Zap className="h-12 w-12 text-primary" />
          <span className="text-5xl font-extrabold text-white lowercase tracking-tighter">arkha</span>
        </div>
        <Card className="w-full max-w-sm p-8 bg-white/5 border-white/10 shadow-2xl backdrop-blur-lg">
          <h2 className="text-white/80 font-medium mb-6">Terminal Global de Comercio</h2>
          <Button className="w-full h-12 font-bold bg-primary hover:bg-primary/90 text-white rounded-xl text-lg" onClick={handleDemo}>
            ACCESO INSTITUCIONAL
          </Button>
          <p className="mt-4 text-[10px] text-white/40 uppercase tracking-widest font-bold">Autonomous Trade Infrastructure</p>
        </Card>
      </div>
    </div>
  );
}

function ArkhaSidebar({ activeTab, onTabChange, isSeller, onLogout }: any) {
  return (
    <Sidebar className="bg-primary border-none text-white overflow-hidden" collapsible="icon">
      <SidebarHeader className="h-20 flex items-center px-6">
        <div className="flex items-center gap-2 font-bold group-data-[collapsible=icon]:px-0">
          <Zap className="h-7 w-7 shrink-0" />
          <span className="text-2xl lowercase font-extrabold group-data-[collapsible=icon]:hidden">arkha</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-3">
        <SidebarMenu className="py-6 space-y-1">
          <SidebarItem tab="control" current={activeTab} onClick={onTabChange} icon={LayoutDashboard} label="Centro de Control" />
          <SidebarItem tab="marketplace" current={activeTab} onClick={onTabChange} icon={Store} label="Marketplace" />
          <SidebarItem tab="deals" current={activeTab} onClick={onTabChange} icon={Handshake} label="Deal Rooms" />
          {isSeller && <SidebarItem tab="my-listings" current={activeTab} onClick={onTabChange} icon={Package} label="Mis Ofertas" />}
          <SidebarItem tab="settings" current={activeTab} onClick={onTabChange} icon={Settings} label="Configuración" />
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-4 border-t border-white/10">
        <Button variant="ghost" onClick={onLogout} className="w-full h-12 justify-start gap-4 text-white/70 hover:bg-white/10 hover:text-white rounded-xl transition-all">
          <LogOut className="h-5 w-5 shrink-0" /> <span className="text-xs font-bold uppercase tracking-widest group-data-[collapsible=icon]:hidden">Cerrar Sesión</span>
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
        className={cn("h-12 rounded-xl gap-4 px-4 transition-all", active ? "bg-white/20 text-white shadow-inner" : "text-white/60 hover:bg-white/10 hover:text-white")}
      >
        <Icon className="h-5 w-5 shrink-0" />
        <span className="font-bold text-[10px] uppercase tracking-widest group-data-[collapsible=icon]:hidden">{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function StatCard({ title, value, icon: Icon, color }: any) {
  return (
    <Card className="border-slate-200 shadow-sm hover:border-primary/20 transition-colors">
      <CardContent className="p-6 space-y-2 text-center">
        <div className={cn("h-10 w-10 rounded-full flex items-center justify-center mx-auto mb-2 bg-slate-50", color)}>
          <Icon className="h-5 w-5" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">{value}</h2>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{title}</p>
      </CardContent>
    </Card>
  );
}

function OnboardingDialog({ open, onComplete }: any) {
  const [data, setData] = useState({ name: '', country: 'México', city: '', industry: 'Acero', type: 'BOTH' as any, wantsToSell: false });
  return (
    <Dialog open={open}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <Building2 className="h-10 w-10 text-primary mb-2" />
          <DialogTitle>Identidad Corporativa</DialogTitle>
          <DialogDescription>Registra tu entidad legal en la red ARKHA.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Nombre Legal de la Empresa</Label>
            <Input value={data.name} onChange={e => setData({...data, name: e.target.value})} placeholder="ej. Aceros de la Frontera S.A." />
          </div>
          <div className="space-y-2">
            <Label>Perfil de Operación</Label>
            <Select onValueChange={v => setData({...data, type: v})}>
              <SelectTrigger><SelectValue placeholder="Selecciona un rol" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="BUYER">Comprador</SelectItem>
                <SelectItem value="SELLER">Vendedor</SelectItem>
                <SelectItem value="BOTH">Ambos</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between p-4 border rounded-xl bg-slate-50/50">
            <div className="space-y-0.5">
              <Label className="font-bold text-xs uppercase tracking-tight">Activar Modo Proveedor</Label>
              <p className="text-[10px] text-slate-500">Permite publicar activos en el terminal.</p>
            </div>
            <Switch checked={data.wantsToSell} onCheckedChange={v => setData({...data, wantsToSell: v})} />
          </div>
        </div>
        <DialogFooter>
          <Button className="w-full font-bold h-12 rounded-xl" onClick={() => onComplete(data)} disabled={!data.name}>Confirmar Registro</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NewListingDialog({ open, setOpen, onSave }: any) {
  const [data, setData] = useState({ commodity: '', price: 0, moq: 0, unit: 'MT', incoterm: 'FOB', origin: '', leadTimeDays: 15 });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Publicar Nuevo Activo</DialogTitle></DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label>Nombre del Commodity</Label>
            <Input value={data.commodity} onChange={e => setData({...data, commodity: e.target.value})} placeholder="ej. ASTM A36 Steel Beam" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Precio (USD)</Label>
              <Input type="number" value={data.price} onChange={e => setData({...data, price: Number(e.target.value)})} />
            </div>
            <div className="space-y-2">
              <Label>Mínimo (MOQ)</Label>
              <Input type="number" value={data.moq} onChange={e => setData({...data, moq: Number(e.target.value)})} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Incoterm</Label>
              <Input value={data.incoterm} onChange={e => setData({...data, incoterm: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Puerto de Origen</Label>
              <Input value={data.origin} onChange={e => setData({...data, origin: e.target.value})} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button className="w-full font-bold h-12 rounded-xl" onClick={() => onSave(data)}>Publicar en Terminal</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RfqDialog({ open, setOpen, listing, onConfirm }: any) {
  if (!listing) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Abrir Deal Room</DialogTitle>
          <DialogDescription>Iniciando canal de negociación privada para este activo.</DialogDescription>
        </DialogHeader>
        <div className="p-4 bg-slate-50 rounded-xl space-y-3 border">
          <p className="text-[10px] font-bold uppercase text-slate-400 tracking-widest">Resumen del Activo</p>
          <div className="flex justify-between items-center">
            <p className="font-bold text-slate-900">{listing.commodity}</p>
            <Badge variant="outline" className="text-primary font-bold">${listing.price} / {listing.unit}</Badge>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Building2 className="h-3 w-3" />
            <span>Proveedor: {listing.sellerName}</span>
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={() => setOpen(false)} className="rounded-xl font-bold">Cancelar</Button>
          <Button className="font-bold rounded-xl flex-1" onClick={onConfirm}>Iniciar Negociación</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DealRoomView({ deal, onBack }: any) {
  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
      <div className="flex items-center gap-4 bg-white p-6 rounded-2xl border shadow-sm">
        <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full hover:bg-slate-100"><ArrowLeft className="h-5 w-5" /></Button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">{deal.commodity}</h1>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ID Operación: #{deal.id.split('_')[1].toUpperCase()}</p>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="rounded-2xl">
          <CardHeader className="border-b bg-slate-50/50"><CardTitle className="text-xs font-bold uppercase tracking-widest text-slate-500">Historial Vivo</CardTitle></CardHeader>
          <CardContent className="p-6 space-y-5">
            {deal.history?.map((h: any, i: number) => (
              <div key={i} className="flex gap-4 items-start relative pb-4 last:pb-0">
                {i < (deal.history.length - 1) && <div className="absolute left-[5px] top-4 w-[1px] h-full bg-slate-200" />}
                <div className="h-2.5 w-2.5 rounded-full bg-primary mt-1 shrink-0 shadow-[0_0_0_4px_rgba(var(--primary),0.1)]" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-slate-900">{h.action}</p>
                    <span className="text-[10px] text-slate-400">{new Date(h.date).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{h.desc}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardHeader className="border-b bg-slate-50/50"><CardTitle className="text-xs font-bold uppercase tracking-widest text-slate-500">Custodia de Liquidación</CardTitle></CardHeader>
          <CardContent className="text-center py-12 space-y-6">
            <div className="h-16 w-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
              <Wallet className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h2 className="text-4xl font-extrabold text-slate-900">${deal.amount?.toLocaleString()}</h2>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Depósito en Custodia (USDC)</p>
            </div>
            <Button className="w-full font-bold h-12 rounded-xl bg-slate-900 hover:bg-slate-800 text-white shadow-lg">Autorizar Liquidación</Button>
            <div className="flex items-center justify-center gap-2 text-[10px] font-bold text-emerald-600 uppercase">
              <FileCheck className="h-3 w-3" />
              <span>Verificado por ARKHA Compliance</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}