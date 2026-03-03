
'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirebase, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { initiateAnonymousSignIn, initiateEmailSignIn, initiateEmailSignUp } from '@/firebase/non-blocking-login';
import { signOut } from 'firebase/auth';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { 
  Loader2, 
  ShieldCheck, 
  FileSearch, 
  Zap,
  CheckCircle2, 
  Plus,
  ChevronRight,
  Home,
  Building2,
  Package,
  Store,
  Wallet,
  Handshake,
  LogOut,
  ArrowLeft,
  Check,
  ArrowRight,
  ShieldAlert,
  Search,
  Settings,
  Globe,
  FileText,
  BadgeAlert,
  Truck,
  Ship,
  Plane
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
import { collection, query, orderBy, limit, doc, where, collectionGroup, serverTimestamp } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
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
import { Switch } from '@/components/ui/switch';

type TabType = 'control' | 'deals' | 'marketplace' | 'my-listings' | 'compliance' | 'settings';
type OrgType = 'BUYER' | 'SELLER' | 'BOTH';

export default function ArkhaGlobalApp() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  const { language } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  
  const [activeTab, setActiveTab] = useState<TabType>('control');
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  
  // -- Onboarding State --
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [orgData, setOrgData] = useState({
    name: '',
    country: 'México',
    city: '',
    industry: 'Acero',
    type: 'BOTH' as OrgType,
    taxId: '',
    contactName: '',
    contactPhone: '',
    wantsToSell: false
  });

  // -- New Listing State --
  const [isNewListingOpen, setIsNewListingOpen] = useState(false);
  const [newListing, setNewListing] = useState({
    commodity: '',
    specs: '',
    price: 0,
    moq: 0,
    unit: 'MT',
    incoterm: 'FOB',
    origin: '',
    leadTimeDays: 15,
    docsAvailable: { mtc: true, coa: false, sgs: false }
  });

  const [isRfqOpen, setIsRfqOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState<any>(null);

  // -- Firestore Hooks (Dependent on USER existence to avoid permission errors) --
  const profileRef = useMemoFirebase(() => user ? doc(firestore, 'userProfiles', user.uid) : null, [firestore, user]);
  const { data: profile } = useDoc(profileRef);

  const orgRef = useMemoFirebase(() => profile?.orgId ? doc(firestore, 'orgs', profile.orgId) : null, [firestore, profile?.orgId]);
  const { data: organization } = useDoc(orgRef);

  const dealsQuery = useMemoFirebase(() => {
    if (!firestore || !profile?.orgId) return null;
    return query(
      collection(firestore, 'deals'), 
      where('buyerOrgId', '==', profile.orgId),
      orderBy('createdAt', 'desc'), 
      limit(20)
    );
  }, [firestore, profile?.orgId]);
  const { data: deals } = useCollection(dealsQuery);

  const sellerDealsQuery = useMemoFirebase(() => {
    if (!firestore || !profile?.orgId) return null;
    return query(
      collection(firestore, 'deals'), 
      where('sellerOrgId', '==', profile.orgId),
      orderBy('createdAt', 'desc'), 
      limit(20)
    );
  }, [firestore, profile?.orgId]);
  const { data: sellerDeals } = useCollection(sellerDealsQuery);

  const myListingsQuery = useMemoFirebase(() => {
    if (!firestore || !profile?.orgId) return null;
    return query(collection(firestore, 'orgs', profile.orgId, 'listings'), orderBy('createdAt', 'desc'));
  }, [firestore, profile?.orgId]);
  const { data: myListings } = useCollection(myListingsQuery);

  const globalListingsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null; // Previene error de permisos inicial
    return query(collectionGroup(firestore, 'listings'), where('status', '==', 'ACTIVE'), limit(50));
  }, [firestore, user]);
  const { data: allListings } = useCollection(globalListingsQuery);

  const marketListings = allListings?.filter(l => l.sellerOrgId !== profile?.orgId);
  const allDeals = [...(deals || []), ...(sellerDeals || [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const selectedDeal = allDeals?.find(d => d.id === selectedDealId);

  useEffect(() => {
    if (user && !isUserLoading && !profile && !showOnboarding) {
      setShowOnboarding(true);
    }
  }, [user, isUserLoading, profile, showOnboarding]);

  const handleOnboarding = () => {
    if (!user || !firestore) return;
    const orgId = `org_${Math.random().toString(36).substring(2, 9)}`;
    const newOrg = {
      id: orgId,
      name: orgData.name,
      country: orgData.country,
      city: orgData.city,
      industry: orgData.industry,
      type: orgData.type,
      taxId: orgData.taxId,
      sellerStatus: orgData.wantsToSell ? 'PENDING_REVIEW' : 'NONE',
      rolesEnabled: { 
        buyer: orgData.type === 'BUYER' || orgData.type === 'BOTH',
        seller: orgData.wantsToSell || orgData.type === 'SELLER' || orgData.type === 'BOTH'
      },
      createdAt: new Date().toISOString(),
      contact: {
        name: orgData.contactName,
        email: user.email,
        phone: orgData.contactPhone
      }
    };
    
    setDocumentNonBlocking(doc(firestore, 'orgs', orgId), newOrg, { merge: true });
    setDocumentNonBlocking(doc(firestore, 'userProfiles', user.uid), {
      id: user.uid,
      email: user.email,
      orgId: orgId,
      role: 'ADMIN',
      createdAt: new Date().toISOString()
    }, { merge: true });

    setShowOnboarding(false);
    toast({ title: "Empresa Registrada", description: `Bienvenido a la red ARKHA, ${orgData.name}.` });
  };

  const handleCreateListing = () => {
    if (!profile?.orgId || !firestore) return;
    const listingId = `list_${Math.random().toString(36).substring(2, 9)}`;
    const listingData = {
      id: listingId,
      sellerOrgId: profile.orgId,
      sellerName: organization?.name,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      ...newListing
    };
    setDocumentNonBlocking(doc(firestore, 'orgs', profile.orgId, 'listings', listingId), listingData, { merge: true });
    setIsNewListingOpen(false);
    toast({ title: "Oferta Publicada", description: "Tu activo ya está disponible para cotización global." });
  };

  const handleStartDeal = () => {
    if (!profile?.orgId || !selectedListing || !firestore) return;
    const dealId = `deal_${Math.random().toString(36).substring(2, 9)}`;
    const newDeal = {
      id: dealId,
      listingId: selectedListing.id,
      buyerOrgId: profile.orgId,
      sellerOrgId: selectedListing.sellerOrgId,
      commodity: selectedListing.commodity,
      status: 'NEGOTIATION',
      amount: selectedListing.price * selectedListing.moq,
      quantity: selectedListing.moq,
      unit: selectedListing.unit,
      transportType: 'TERRESTRIAL',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      activity: [
        { time: format(new Date(), 'hh:mm a'), user: 'SYSTEM', action: 'CANAL_ABIERTO', desc: `Iniciada solicitud de cotización para ${selectedListing.commodity}.` }
      ],
      documents: [
        { type: 'MILL TEST CERTIFICATE (MTC)', status: selectedListing.docsAvailable.mtc ? 'READY' : 'PENDING', url: '#' },
        { type: 'COMMERCIAL INVOICE', status: 'PENDING', url: '#' },
        { type: 'PACKING LIST', status: 'PENDING', url: '#' }
      ]
    };

    setDocumentNonBlocking(doc(firestore, 'deals', dealId), newDeal, { merge: true });
    setIsRfqOpen(false);
    setActiveTab('deals');
    setSelectedDealId(dealId);
    toast({ title: "Deal Room Creado", description: "Canal de negociación institucional habilitado." });
  };

  if (isUserLoading) return <div className="flex items-center justify-center min-h-screen bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!user) return <AuthScreen />;

  return (
    <SidebarProvider defaultOpen={true}>
      <ArkhaSidebar 
        activeTab={activeTab} 
        onTabChange={(tab) => { setActiveTab(tab); setSelectedDealId(null); }} 
        orgName={organization?.name || 'arkha'} 
        onLogout={() => signOut(auth)} 
        isSeller={organization?.rolesEnabled?.seller}
      />
      <SidebarInset className="relative flex flex-col min-h-screen overflow-hidden">
        <header className="flex h-16 items-center justify-between px-6 border-b bg-white/80 backdrop-blur-md sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-4">
            <SidebarTrigger className="hover:text-primary transition-colors h-9 w-9" />
            <Separator orientation="vertical" className="h-6" />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em]">Infrastructure</span>
              <span className="text-sm font-bold text-slate-900 capitalize">{activeTab.replace('-', ' ')}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full" onClick={toggleTheme}>
              {theme === 'dark' ? <Zap className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="h-10 flex items-center gap-2 px-3 hover:bg-slate-50 rounded-full border-slate-200">
                  <Avatar className="h-7 w-7 border">
                    <AvatarFallback className="bg-primary text-white text-[10px] font-bold uppercase">{organization?.name?.substring(0, 2) || 'AK'}</AvatarFallback>
                  </Avatar>
                  <span className="text-xs font-bold hidden md:block">{organization?.name || 'Loading...'}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56 mt-2" align="end">
                <DropdownMenuLabel className="text-[10px] font-bold uppercase text-muted-foreground">ID: {profile?.orgId}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setActiveTab('settings')} className="cursor-pointer text-sm gap-2"><Settings className="h-4 w-4" /> Configuración</DropdownMenuItem>
                <DropdownMenuItem onClick={() => signOut(auth)} className="cursor-pointer text-sm gap-2 text-destructive font-bold"><LogOut className="h-4 w-4" /> Cerrar Sesión</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-8 animate-in fade-in duration-500 pb-20 w-full bg-slate-50/50">
          <div className="max-w-7xl mx-auto space-y-8">
            
            {activeTab === 'control' && (
              <div className="space-y-8">
                <div className="space-y-2">
                  <h1 className="text-3xl font-bold tracking-tight text-slate-900">Infrastructure Dashboard</h1>
                  <p className="text-muted-foreground text-sm font-medium">Control operativo para {organization?.name}.</p>
                </div>
                <div className="grid gap-6 md:grid-cols-4">
                  <StatCard title="Compliance Health" value="98.4%" icon={ShieldCheck} color="text-green-600" badge="Optimal" />
                  <StatCard title="Active Deal Rooms" value={allDeals?.length || 0} icon={Handshake} color="text-primary" badge="Live" />
                  <StatCard title="Escrow Liquidity" value="$4.8M" icon={Wallet} color="text-primary" badge="USDC" />
                  <StatCard title="Trust Rating" value="A+" icon={CheckCircle2} color="text-green-600" badge="Verified" />
                </div>
              </div>
            )}

            {activeTab === 'marketplace' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-bold tracking-tight">Commodity Terminal</h1>
                    <p className="text-muted-foreground text-sm font-medium">Descubrimiento de activos con verificación técnica ARKHA.</p>
                  </div>
                  <div className="flex gap-2">
                    <Input className="w-64 h-10 bg-white border-slate-200" placeholder="Buscar commodity..." />
                  </div>
                </div>
                <div className="grid gap-6 md:grid-cols-3">
                  {marketListings?.length === 0 ? (
                    <div className="col-span-3 py-20 text-center space-y-4">
                      <Search className="h-12 w-12 text-slate-300 mx-auto" />
                      <p className="text-muted-foreground font-medium">No hay activos disponibles de otros proveedores actualmente.</p>
                    </div>
                  ) : marketListings?.map(item => (
                    <Card key={item.id} className="overflow-hidden border-slate-200 shadow-sm hover:shadow-md transition-all group">
                      <div className="h-44 bg-slate-100 relative overflow-hidden">
                        <img src={`https://picsum.photos/seed/${item.id}/600/400`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="" />
                        <Badge className="absolute top-3 left-3 bg-white/90 text-primary hover:bg-white font-bold border-none shadow-sm">{item.incoterm}</Badge>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                      </div>
                      <CardContent className="p-6 space-y-5">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold text-lg text-slate-900">{item.commodity}</h3>
                            <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">{item.sellerName}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xl font-bold text-primary">${item.price}</p>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase">USD/{item.unit}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-y-3 gap-x-4 py-4 border-y border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                          <div className="flex items-center gap-2"><Package className="h-3.5 w-3.5" /> MOQ: {item.moq}</div>
                          <div className="flex items-center gap-2"><Globe className="h-3.5 w-3.5" /> {item.origin}</div>
                          <div className="flex items-center gap-2"><Truck className="h-3.5 w-3.5" /> {item.leadTimeDays}d lead</div>
                        </div>
                        <Button className="w-full rounded-full font-bold h-11 shadow-lg shadow-primary/20" onClick={() => { setSelectedListing(item); setIsRfqOpen(true); }}>
                          Iniciar Operación RFQ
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
                  <>
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h1 className="text-2xl font-bold tracking-tight">Active Trade Deals</h1>
                        <p className="text-muted-foreground text-sm font-medium">Gestión y ejecución de contratos institucionales.</p>
                      </div>
                    </div>
                    <div className="grid gap-4">
                      {allDeals.length === 0 ? (
                        <Card className="border-dashed py-12 text-center bg-transparent">
                          <Handshake className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                          <p className="text-muted-foreground font-bold text-sm">No hay negociaciones activas en este momento.</p>
                        </Card>
                      ) : allDeals.map(deal => (
                        <Card key={deal.id} className="hover:border-primary/40 transition-all cursor-pointer border-slate-200" onClick={() => setSelectedDealId(deal.id)}>
                          <CardContent className="p-5 flex items-center justify-between">
                            <div className="flex items-center gap-5">
                              <div className="h-12 w-12 bg-primary/5 text-primary flex items-center justify-center rounded-2xl border border-primary/10">
                                <Package className="h-6 w-6" />
                              </div>
                              <div>
                                <h3 className="font-bold text-slate-900">{deal.commodity}</h3>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge variant="outline" className="text-[9px] font-bold uppercase tracking-widest">{deal.status}</Badge>
                                  <span className="text-[10px] text-muted-foreground font-bold">#{deal.id.split('_')[1].toUpperCase()}</span>
                                </div>
                              </div>
                            </div>
                            <div className="text-right flex items-center gap-6">
                              <div className="hidden md:block">
                                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Operation Value</p>
                                <p className="text-lg font-bold text-slate-900">${deal.amount?.toLocaleString()} USD</p>
                              </div>
                              <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full hover:bg-primary/10 hover:text-primary transition-colors">
                                <ChevronRight className="h-5 w-5" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </>
                ) : (
                  <DealRoomView deal={selectedDeal} onBack={() => setSelectedDealId(null)} />
                )}
              </div>
            )}

            {activeTab === 'my-listings' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-bold tracking-tight">Mis Ofertas Industriales</h1>
                    <p className="text-muted-foreground text-sm font-medium">Control de inventario publicado en la red global.</p>
                  </div>
                  <Button onClick={() => setIsNewListingOpen(true)} className="gap-2 font-bold rounded-full h-11 px-6 shadow-lg shadow-primary/20">
                    <Plus className="h-4 w-4" /> Publicar Activo
                  </Button>
                </div>
                <Card className="border-slate-200 overflow-hidden shadow-sm">
                  <Table>
                    <TableHeader className="bg-slate-50/50">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Activo</TableHead>
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Precio</TableHead>
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Volumen Mín</TableHead>
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest text-slate-500 text-right">Estatus</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {myListings?.length === 0 ? (
                        <TableRow><TableCell colSpan={4} className="h-32 text-center text-muted-foreground font-medium">No has publicado ofertas todavía.</TableCell></TableRow>
                      ) : myListings?.map(l => (
                        <TableRow key={l.id} className="hover:bg-slate-50/50 cursor-pointer">
                          <TableCell className="font-bold text-slate-900">{l.commodity}</TableCell>
                          <TableCell className="font-bold text-primary">${l.price} / {l.unit}</TableCell>
                          <TableCell className="font-medium text-slate-600">{l.moq} {l.unit}</TableCell>
                          <TableCell className="text-right">
                            <Badge className="bg-green-50 text-green-700 border-none font-bold text-[10px]">{l.status}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Card>
              </div>
            )}

          </div>
        </main>
      </SidebarInset>

      {/* -- Dialogs -- */}
      <OnboardingDialog 
        open={showOnboarding} 
        onOpenChange={setShowOnboarding} 
        step={onboardingStep} 
        setStep={setOnboardingStep}
        orgData={orgData}
        setOrgData={setOrgData}
        onComplete={handleOnboarding}
      />

      <Dialog open={isNewListingOpen} onOpenChange={setIsNewListingOpen}>
        <DialogContent className="max-w-xl p-8">
          <DialogHeader className="mb-6">
            <DialogTitle className="text-2xl font-bold tracking-tight">Publicar Activo Industrial</DialogTitle>
            <DialogDescription className="font-medium">Define las especificaciones técnicas y comerciales para el marketplace.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-slate-400">Commodity / Grado</Label>
                <Input placeholder="Ej: Steel Billets ASTM A615" value={newListing.commodity} onChange={e => setNewListing({...newListing, commodity: e.target.value})} className="h-11 border-slate-200" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-slate-400">Origen / Puerto</Label>
                <Input placeholder="Ej: Altamira, Tamaulipas" value={newListing.origin} onChange={e => setNewListing({...newListing, origin: e.target.value})} className="h-11 border-slate-200" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase text-slate-400">Especificaciones Técnicas</Label>
              <Input placeholder="Pureza, dimensiones, certificaciones adicionales..." value={newListing.specs} onChange={e => setNewListing({...newListing, specs: e.target.value})} className="h-11 border-slate-200" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-slate-400">Precio (USD)</Label>
                <Input type="number" value={newListing.price} onChange={e => setNewListing({...newListing, price: parseFloat(e.target.value)})} className="h-11 border-slate-200" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-slate-400">Unidad</Label>
                <Select value={newListing.unit} onValueChange={v => setNewListing({...newListing, unit: v})}>
                  <SelectTrigger className="h-11 border-slate-200"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MT">Tonelada (MT)</SelectItem>
                    <SelectItem value="BBL">Barril (BBL)</SelectItem>
                    <SelectItem value="KG">Kilogramo (KG)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-slate-400">Volumen Mín (MOQ)</Label>
                <Input type="number" value={newListing.moq} onChange={e => setNewListing({...newListing, moq: parseFloat(e.target.value)})} className="h-11 border-slate-200" />
              </div>
            </div>
            <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Documentos para Validación</Label>
                <div className="flex gap-6">
                  <div className="flex items-center gap-2">
                    <Switch checked={newListing.docsAvailable.mtc} onCheckedChange={c => setNewListing({...newListing, docsAvailable: {...newListing.docsAvailable, mtc: c}})} />
                    <span className="text-xs font-bold text-slate-600">Mill Certificate (MTC)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch checked={newListing.docsAvailable.coa} onCheckedChange={c => setNewListing({...newListing, docsAvailable: {...newListing.docsAvailable, coa: c}})} />
                    <span className="text-xs font-bold text-slate-600">COA</span>
                  </div>
                </div>
            </div>
          </div>
          <DialogFooter className="mt-8">
            <Button variant="ghost" onClick={() => setIsNewListingOpen(false)} className="font-bold">Cancelar</Button>
            <Button onClick={handleCreateListing} className="font-bold h-11 px-8 rounded-full shadow-lg shadow-primary/20">Publicar en Terminal</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isRfqOpen} onOpenChange={setIsRfqOpen}>
        <DialogContent className="p-8">
          <DialogHeader className="mb-6">
            <DialogTitle className="text-2xl font-bold tracking-tight">Apertura de Operación</DialogTitle>
            <DialogDescription className="font-medium">Se iniciará una negociación formal con {selectedListing?.sellerName}.</DialogDescription>
          </DialogHeader>
          <div className="p-6 bg-primary/5 rounded-2xl border border-primary/10 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm font-bold text-slate-900">{selectedListing?.commodity}</span>
              <span className="text-lg font-bold text-primary">${selectedListing?.price} / {selectedListing?.unit}</span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              <span>Puerto: {selectedListing?.origin}</span>
              <span>MOQ: {selectedListing?.moq} {selectedListing?.unit}</span>
            </div>
          </div>
          <div className="py-4 space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Al confirmar, se reservará el canal de comunicación y se solicitarán los documentos de cumplimiento actualizados al vendedor. ARKHA actuará como custodio de la documentación técnica.
            </p>
          </div>
          <DialogFooter className="mt-6">
            <Button variant="ghost" onClick={() => setIsRfqOpen(false)} className="font-bold">Cancelar</Button>
            <Button onClick={handleStartDeal} className="font-bold h-11 px-8 rounded-full shadow-lg shadow-primary/20">Confirmar Apertura</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </SidebarProvider>
  );
}

function OnboardingDialog({ open, onOpenChange, step, setStep, orgData, setOrgData, onComplete }: any) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-10">
        <DialogHeader className="space-y-4 text-center">
          <div className="h-16 w-16 bg-primary/10 flex items-center justify-center rounded-[2rem] mx-auto border border-primary/20 rotate-12">
            <Building2 className="h-8 w-8 text-primary" />
          </div>
          <DialogTitle className="text-3xl font-bold tracking-tight">Onboarding Corporativo</DialogTitle>
          <DialogDescription className="font-medium text-slate-500">Configura el perfil institucional de tu empresa en ARKHA Global.</DialogDescription>
        </DialogHeader>

        <div className="py-8 space-y-6">
          {step === 1 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest ml-1">Nombre Legal de la Empresa</Label>
                <Input placeholder="Ej: Aceros Panamericanos S.A." value={orgData.name} onChange={e => setOrgData({...orgData, name: e.target.value})} className="h-12 border-slate-200" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest ml-1">País</Label>
                  <Input value={orgData.country} onChange={e => setOrgData({...orgData, country: e.target.value})} className="h-12 border-slate-200" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest ml-1">ID Fiscal (RFC/Tax ID)</Label>
                  <Input placeholder="Ej: APR010203H45" value={orgData.taxId} onChange={e => setOrgData({...orgData, taxId: e.target.value})} className="h-12 border-slate-200" />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest ml-1">Industria Principal</Label>
                <Select value={orgData.industry} onValueChange={v => setOrgData({...orgData, industry: v})}>
                  <SelectTrigger className="h-12 border-slate-200"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Acero">Acero e Infraestructura</SelectItem>
                    <SelectItem value="Energía">Energía y Petróleo</SelectItem>
                    <SelectItem value="Minería">Minería y Minerales</SelectItem>
                    <SelectItem value="Asfalto">Asfalto y Pavimentos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full h-12 font-bold rounded-full mt-4" onClick={() => setStep(2)}>Siguiente Paso <ChevronRight className="h-4 w-4 ml-2" /></Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest ml-1">Rol Operativo en ARKHA</Label>
                <div className="grid grid-cols-1 gap-4">
                  <button 
                    onClick={() => setOrgData({...orgData, type: 'BUYER'})}
                    className={cn("p-5 border rounded-[1.5rem] text-left transition-all", orgData.type === 'BUYER' ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:border-primary/50 bg-white shadow-sm")}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <p className="font-bold text-sm">Comprador (Buyer)</p>
                      {orgData.type === 'BUYER' && <CheckCircle2 className="h-4 w-4 text-primary" />}
                    </div>
                    <p className="text-[11px] text-muted-foreground font-medium leading-relaxed">Adquisición de commodities industriales y gestión logística de importación.</p>
                  </button>
                  <button 
                    onClick={() => setOrgData({...orgData, type: 'SELLER'})}
                    className={cn("p-5 border rounded-[1.5rem] text-left transition-all", orgData.type === 'SELLER' ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:border-primary/50 bg-white shadow-sm")}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <p className="font-bold text-sm">Vendedor (Seller)</p>
                      {orgData.type === 'SELLER' && <CheckCircle2 className="h-4 w-4 text-primary" />}
                    </div>
                    <p className="text-[11px] text-muted-foreground font-medium leading-relaxed">Publicación de inventario industrial verificado y exportación transfronteriza.</p>
                  </button>
                  <button 
                    onClick={() => setOrgData({...orgData, type: 'BOTH'})}
                    className={cn("p-5 border rounded-[1.5rem] text-left transition-all", orgData.type === 'BOTH' ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:border-primary/50 bg-white shadow-sm")}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <p className="font-bold text-sm">Operador Mixto (Trading Partner)</p>
                      {orgData.type === 'BOTH' && <CheckCircle2 className="h-4 w-4 text-primary" />}
                    </div>
                    <p className="text-[11px] text-muted-foreground font-medium leading-relaxed">Capacidad dual para comprar, vender y comercializar en la red global.</p>
                  </button>
                </div>
              </div>
              <div className="flex gap-4 pt-4">
                <Button variant="ghost" className="flex-1 h-12 font-bold" onClick={() => setStep(1)}>Atrás</Button>
                <Button className="flex-1 h-12 font-bold rounded-full shadow-lg shadow-primary/20" onClick={() => setStep(3)}>Siguiente Paso</Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="p-6 bg-slate-50 rounded-[1.5rem] border border-slate-100 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold text-slate-900">Activar Modo Proveedor</p>
                    <p className="text-[10px] text-muted-foreground font-medium">Habilita la publicación de ofertas en el Marketplace.</p>
                  </div>
                  <Switch checked={orgData.wantsToSell} onCheckedChange={c => setOrgData({...orgData, wantsToSell: c})} />
                </div>
                {orgData.wantsToSell && (
                  <div className="pt-4 space-y-4 animate-in fade-in duration-300">
                    <div className="space-y-2">
                       <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest ml-1">Wallet / Cuenta de Liquidación</Label>
                       <Input placeholder="Dirección de pago (USDC / Bank)" className="h-10 border-slate-200" />
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-2">
                       <Button variant="outline" className="h-10 text-[10px] font-bold uppercase tracking-widest gap-2 bg-white"><ShieldAlert className="h-3.5 w-3.5" /> Subir RFC</Button>
                       <Button variant="outline" className="h-10 text-[10px] font-bold uppercase tracking-widest gap-2 bg-white"><ShieldAlert className="h-3.5 w-3.5" /> Contrato</Button>
                    </div>
                  </div>
                )}
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest ml-1">Contacto Institucional</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <Input placeholder="Nombre" value={orgData.contactName} onChange={e => setOrgData({...orgData, contactName: e.target.value})} className="h-12 border-slate-200" />
                    <Input placeholder="Teléfono" value={orgData.contactPhone} onChange={e => setOrgData({...orgData, contactPhone: e.target.value})} className="h-12 border-slate-200" />
                  </div>
                </div>
              </div>
              <div className="flex gap-4 pt-4">
                <Button variant="ghost" className="flex-1 h-12 font-bold" onClick={() => setStep(2)}>Atrás</Button>
                <Button className="flex-1 h-12 font-bold rounded-full shadow-lg shadow-primary/20" onClick={onComplete}>Finalizar Onboarding</Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DealRoomView({ deal, onBack }: any) {
  return (
    <div className="space-y-8 animate-in slide-in-from-right duration-300">
      <div className="flex items-center justify-between bg-white p-6 rounded-[1.5rem] border border-slate-200 shadow-sm">
        <div className="flex items-center gap-5">
          <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full hover:bg-slate-100"><ArrowLeft className="h-5 w-5" /></Button>
          <div className="h-12 w-px bg-slate-100 hidden md:block" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{deal.commodity}</h1>
            <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest mt-1">Institutional Negotiation Channel</p>
          </div>
        </div>
        <div className="flex items-center gap-8">
          <div className="text-right hidden sm:block">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Compliance Health</p>
            <div className="flex items-center gap-2 justify-end mt-1">
              <span className="text-xl font-bold text-green-600">92%</span>
              <ShieldCheck className="h-5 w-5 text-green-600" />
            </div>
          </div>
          <div className="h-10 w-px bg-slate-100" />
          <div className="text-right">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Deal Value</p>
            <p className="text-xl font-bold text-slate-900 mt-1">${deal.amount?.toLocaleString()} USD</p>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card className="border-slate-200 shadow-sm">
             <CardHeader className="bg-primary text-white p-6 rounded-t-[0.5rem] border-none">
               <div className="flex justify-between items-center">
                 <div className="space-y-1">
                   <CardTitle className="text-lg tracking-tight font-bold">Liquidación Digital (Escrow)</CardTitle>
                   <CardDescription className="text-white/70 text-xs font-medium">Fondos bloqueados en la red de liquidación institucional.</CardDescription>
                 </div>
                 <Badge className="bg-white/20 text-white border-none font-bold uppercase tracking-widest text-[9px] px-3 py-1">#{deal.id.split('_')[1].toUpperCase()}</Badge>
               </div>
             </CardHeader>
             <CardContent className="p-10 flex flex-col md:flex-row items-center justify-between gap-8">
                <div className="text-center md:text-left">
                   <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Capital en Custodia</p>
                   <p className="text-4xl font-bold text-slate-900">${deal.amount?.toLocaleString()} USDC</p>
                </div>
                {deal.status === 'NEGOTIATION' && (
                  <Button className="h-14 px-10 font-bold bg-primary hover:bg-primary/90 rounded-full shadow-xl shadow-primary/20 text-sm tracking-widest">
                    FONDEAR OPERACIÓN
                  </Button>
                )}
             </CardContent>
             <CardFooter className="bg-slate-50 border-t py-4 px-10">
                <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Operación protegida por el motor de liquidación ARKHA
                </div>
             </CardFooter>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="py-5 border-b border-slate-50"><CardTitle className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Activity Ledger</CardTitle></CardHeader>
              <CardContent className="p-6 space-y-6">
                {deal.activity?.map((a: any, i: number) => (
                  <div key={i} className="flex gap-4 text-xs group">
                    <div className="relative">
                       <div className="h-2.5 w-2.5 bg-primary rounded-full mt-1.5 shrink-0 z-10 relative" />
                       {i < deal.activity.length - 1 && <div className="absolute top-4 left-[4.5px] w-px h-full bg-slate-100 group-last:hidden" />}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{a.action}</p>
                      <p className="text-muted-foreground mt-0.5 leading-relaxed">{a.desc}</p>
                      <p className="text-[10px] text-slate-400 font-bold mt-1.5">{a.time}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="py-5 border-b border-slate-50"><CardTitle className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Documentation Vault</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableBody>
                    {deal.documents?.map((d: any, i: number) => (
                      <TableRow key={i} className="hover:bg-slate-50/50">
                        <TableCell className="text-xs font-bold py-4 pl-6 flex items-center gap-3">
                          <FileText className="h-3.5 w-3.5 text-slate-400" />
                          {d.type}
                        </TableCell>
                        <TableCell className="py-4 pr-6 text-right">
                          <Badge variant="outline" className={cn("text-[9px] font-bold uppercase tracking-widest border-none px-2", d.status === 'READY' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500')}>{d.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="space-y-6">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="py-5 border-b border-slate-50"><CardTitle className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Risk Engine (Real-Time)</CardTitle></CardHeader>
            <CardContent className="p-6 space-y-6">
               <div className="space-y-2">
                  <div className="flex justify-between text-[11px] font-bold uppercase text-slate-600"><span>Dispute Probability</span><span className="text-primary">8%</span></div>
                  <Progress value={8} className="h-1.5 bg-slate-100" />
               </div>
               <div className="space-y-2">
                  <div className="flex justify-between text-[11px] font-bold uppercase text-slate-600"><span>Logistics Delay</span><span className="text-amber-600">14%</span></div>
                  <Progress value={14} className="h-1.5 bg-slate-100" />
               </div>
               <div className="p-4 bg-green-50 rounded-xl border border-green-100">
                  <p className="text-[10px] font-bold text-green-700 uppercase tracking-widest mb-1">Status</p>
                  <p className="text-xs font-medium text-green-800 leading-relaxed">Operación clasificada como Riesgo Bajo. Todos los protocolos de cumplimiento están activos.</p>
               </div>
            </CardContent>
          </Card>
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="py-5 border-b border-slate-50"><CardTitle className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Transport Protocols</CardTitle></CardHeader>
            <CardContent className="p-6">
               <div className="flex items-center gap-4 mb-6">
                  <div className="h-10 w-10 bg-slate-100 flex items-center justify-center rounded-xl text-slate-500">
                     <Ship className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Active Mode</p>
                    <p className="text-sm font-bold text-slate-900">Maritime / FOB</p>
                  </div>
               </div>
               <div className="space-y-4">
                  {['Container Loading', 'Vessel Departure', 'Customs Entry', 'Final Mile'].map((m, i) => (
                    <div key={i} className="flex items-center justify-between group">
                       <div className="flex items-center gap-3">
                         <div className={cn("h-4 w-4 rounded-full border border-slate-200 flex items-center justify-center", i === 0 ? "bg-green-100 border-green-200 text-green-600" : "bg-white")}>
                           {i === 0 && <Check className="h-2.5 w-2.5" />}
                         </div>
                         <span className="text-xs font-bold text-slate-600">{m}</span>
                       </div>
                       <span className="text-[10px] font-bold text-slate-400">{i === 0 ? 'COMPLETE' : 'PENDING'}</span>
                    </div>
                  ))}
               </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, badge }: any) {
  return (
    <Card className="border-slate-200 shadow-sm overflow-hidden bg-white">
      <CardContent className="p-6 space-y-4">
        <div className="flex justify-between items-start">
          <div className="h-10 w-10 bg-slate-50 flex items-center justify-center rounded-xl border border-slate-100">
            <Icon className={cn("h-5 w-5", color)} />
          </div>
          <Badge variant="secondary" className="font-bold rounded-full text-[10px] py-0.5 border-none bg-slate-100">{badge}</Badge>
        </div>
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">{value}</h2>
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{title}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function AuthScreen() {
  const { auth } = useFirebase();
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
      toast({ variant: "destructive", title: "Auth Error", description: err.message }); 
    };
    if (isLogin) initiateEmailSignIn(auth, email, password, onError);
    else initiateEmailSignUp(auth, email, password, onError);
  };

  const handleAnonymousAuth = () => {
    setIsLoading(true);
    initiateAnonymousSignIn(auth, (err) => {
      setIsLoading(false);
      toast({ variant: "destructive", title: "Auth Error", description: err.message });
    });
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-950 relative overflow-hidden">
      <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at center, #526AE0 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-primary/20 blur-[180px] -mr-[300px] -mt-[300px] rounded-full pointer-events-none animate-pulse" />
      
      <Card className="w-full max-w-md bg-white/5 border-white/10 shadow-2xl backdrop-blur-xl rounded-[2.5rem] p-10 relative z-10 overflow-hidden">
        <div className="text-center space-y-6 mb-10">
           <div className="h-20 w-20 bg-primary/20 flex items-center justify-center mx-auto rounded-[2.5rem] rotate-12 border border-primary/20 shadow-xl shadow-primary/20">
             <Zap className="h-10 w-10 text-white" />
           </div>
           <div className="space-y-2">
             <h1 className="text-3xl font-bold text-white tracking-tight">{isLogin ? 'Operator Login' : 'Corporate Signup'}</h1>
             <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.4em]">Arkha Global OS</p>
           </div>
        </div>
        
        <form onSubmit={handleAuth} className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase text-white/40 tracking-widest ml-1">Work Email</Label>
              <Input type="email" placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="bg-white/5 border-white/10 text-white font-bold h-12 rounded-xl focus:ring-primary/50" />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase text-white/40 tracking-widest ml-1">Access Key</Label>
              <Input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required className="bg-white/5 border-white/10 text-white font-bold h-12 rounded-xl focus:ring-primary/50" />
            </div>
          </div>

          <div className="space-y-4 pt-4">
            <Button type="submit" disabled={isLoading} className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-bold text-xs tracking-[0.2em] rounded-xl shadow-lg shadow-primary/30">
              {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : (isLogin ? 'ENTER TERMINAL' : 'REGISTER ENTITY')}
            </Button>
            
            <div className="relative">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-white/10"></span></div>
              <div className="relative flex justify-center text-[10px] uppercase font-bold"><span className="bg-slate-950 px-2 text-white/20">or</span></div>
            </div>

            <Button type="button" variant="outline" onClick={handleAnonymousAuth} disabled={isLoading} className="w-full h-12 border-white/10 bg-transparent text-white font-bold text-xs tracking-[0.2em] rounded-xl hover:bg-white/5">
              EXPLORE DEMO
            </Button>
          </div>

          <div className="text-center pt-2">
            <button type="button" onClick={() => setIsLogin(!isLogin)} className="text-[10px] font-bold text-white/30 hover:text-white transition-colors uppercase tracking-[0.2em]">
              {isLogin ? 'Need corporate access?' : 'Already have an account?'}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}

function ArkhaSidebar({ activeTab, onTabChange, orgName, onLogout, isSeller }: any) {
  return (
    <Sidebar className="bg-primary border-none text-white z-40" collapsible="icon">
      <SidebarHeader className="h-24 flex items-center px-6 shrink-0 overflow-hidden">
        <div className="flex items-center gap-4 font-bold tracking-tighter text-white group cursor-pointer" onClick={() => onTabChange('control')}>
          <div className="h-10 w-10 bg-white/20 flex items-center justify-center rounded-xl border border-white/30 shrink-0">
            <Zap className="h-6 w-6 text-white" />
          </div>
          <span className="font-extrabold text-3xl lowercase group-data-[collapsible=icon]:hidden">arkha</span>
        </div>
      </SidebarHeader>

      <SidebarContent className="flex-1 px-3">
        <ScrollArea className="h-full w-full">
          <div className="space-y-2 py-6">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive={activeTab === 'control'} onClick={() => onTabChange('control')} className={cn("h-12 rounded-xl gap-4 px-4 transition-all", activeTab === 'control' ? "bg-white/20 text-white shadow-lg" : "text-white/70 hover:bg-white/10 hover:text-white")} tooltip="Overview">
                  <Home className="h-5 w-5 shrink-0" />
                  <span className="font-bold text-[11px] uppercase tracking-widest truncate group-data-[collapsible=icon]:hidden">Control Center</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton isActive={activeTab === 'deals'} onClick={() => onTabChange('deals')} className={cn("h-12 rounded-xl gap-4 px-4 transition-all", activeTab === 'deals' ? "bg-white/20 text-white shadow-lg" : "text-white/70 hover:bg-white/10 hover:text-white")} tooltip="Deal Rooms">
                  <Handshake className="h-5 w-5 shrink-0" />
                  <span className="font-bold text-[11px] uppercase tracking-widest truncate group-data-[collapsible=icon]:hidden">Deal Rooms</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton isActive={activeTab === 'marketplace'} onClick={() => onTabChange('marketplace')} className={cn("h-12 rounded-xl gap-4 px-4 transition-all", activeTab === 'marketplace' ? "bg-white/20 text-white shadow-lg" : "text-white/70 hover:bg-white/10 hover:text-white")} tooltip="Marketplace">
                  <Store className="h-5 w-5 shrink-0" />
                  <span className="font-bold text-[11px] uppercase tracking-widest truncate group-data-[collapsible=icon]:hidden">Marketplace</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {isSeller && (
                <SidebarMenuItem>
                  <SidebarMenuButton isActive={activeTab === 'my-listings'} onClick={() => onTabChange('my-listings')} className={cn("h-12 rounded-xl gap-4 px-4 transition-all", activeTab === 'my-listings' ? "bg-white/20 text-white shadow-lg" : "text-white/70 hover:bg-white/10 hover:text-white")} tooltip="My Listings">
                    <Package className="h-5 w-5 shrink-0" />
                    <span className="font-bold text-[11px] uppercase tracking-widest truncate group-data-[collapsible=icon]:hidden">My Listings</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}

              <SidebarMenuItem>
                <SidebarMenuButton isActive={activeTab === 'compliance'} onClick={() => onTabChange('compliance')} className={cn("h-12 rounded-xl gap-4 px-4 transition-all", activeTab === 'compliance' ? "bg-white/20 text-white shadow-lg" : "text-white/70 hover:bg-white/10 hover:text-white")} tooltip="AI Compliance">
                  <FileSearch className="h-5 w-5 shrink-0" />
                  <span className="font-bold text-[11px] uppercase tracking-widest truncate group-data-[collapsible=icon]:hidden">Compliance AI</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </div>
        </ScrollArea>
      </SidebarContent>

      <SidebarFooter className="p-4 shrink-0 border-t border-white/10">
        <Button variant="ghost" onClick={onLogout} className="w-full h-12 px-4 hover:bg-white/10 gap-4 text-white hover:text-white transition-colors rounded-xl justify-start overflow-hidden">
          <div className="h-8 w-8 bg-black/30 rounded-full flex items-center justify-center shrink-0">
             <LogOut className="h-4 w-4" />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] truncate group-data-[collapsible=icon]:hidden">Sign Out</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
