
'use client';

import { useState, useRef, useEffect } from 'react';
import { useUser, useFirebase, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { initiateAnonymousSignIn, initiateEmailSignIn, initiateEmailSignUp } from '@/firebase/non-blocking-login';
import { signOut } from 'firebase/auth';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { 
  Loader2, 
  ShieldCheck, 
  Activity, 
  FileSearch, 
  Zap,
  Globe,
  Navigation, 
  CheckCircle2, 
  Camera,
  Upload,
  Scan,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Verified,
  FileText,
  Sun,
  Moon,
  AlertTriangle,
  History,
  ArrowRight,
  Ship,
  Plane,
  Truck,
  Radar,
  RefreshCcw,
  Palette,
  LogOut,
  ShieldAlert,
  Handshake,
  FileCheck,
  ArrowLeft,
  Plus,
  MoreVertical,
  Settings,
  MapPin,
  Check,
  ChevronRight,
  Home,
  Building2,
  Package,
  Store,
  Wallet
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
import { collection, query, orderBy, limit, doc, where, collectionGroup } from 'firebase/firestore';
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
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

type TabType = 'control' | 'deals' | 'marketplace' | 'my-listings' | 'agent' | 'border' | 'branding' | 'payments';
type TransportType = 'MARITIME' | 'AIR' | 'TERRESTRIAL';
type OrgType = 'BUYER' | 'SELLER' | 'BOTH';

export default function ArkhaGlobalApp() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  const { language, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  
  const [activeTab, setActiveTab] = useState<TabType>('control');
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ComplianceOutput | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  
  // -- Onboarding State --
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [orgData, setOrgData] = useState({
    name: '',
    country: 'México',
    city: '',
    industry: 'Acero',
    type: 'BOTH' as OrgType,
    contactName: '',
    contactPhone: ''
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

  // -- Firestore Hooks --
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
  const { data: deals, isLoading: isDealsLoading } = useCollection(dealsQuery);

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

  // Mezclar deals donde soy comprador o vendedor para la vista general
  const allDeals = [...(deals || []), ...(sellerDeals || [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const myListingsQuery = useMemoFirebase(() => {
    if (!firestore || !profile?.orgId) return null;
    return query(collection(firestore, 'orgs', profile.orgId, 'listings'), orderBy('createdAt', 'desc'));
  }, [firestore, profile?.orgId]);
  const { data: myListings } = useCollection(myListingsQuery);

  const globalListingsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    // En una app real usaríamos collectionGroup o una colección raíz para buscar ofertas de otros
    return query(collectionGroup(firestore, 'listings'), where('status', '==', 'ACTIVE'), limit(50));
  }, [firestore]);
  const { data: allListings } = useCollection(globalListingsQuery);

  // Filtrar mis propias ofertas del marketplace global
  const marketListings = allListings?.filter(l => l.sellerOrgId !== profile?.orgId);

  const selectedDeal = allDeals?.find(d => d.id === selectedDealId);

  useEffect(() => {
    if (user && !isUserLoading && !profile && !showOnboarding) {
      setShowOnboarding(true);
    }
  }, [user, isUserLoading, profile]);

  const handleOnboarding = () => {
    if (!user || !firestore) return;
    const orgId = `org_${Math.random().toString(36).substring(2, 9)}`;
    const newOrg = {
      id: orgId,
      ...orgData,
      sellerStatus: orgData.type === 'BUYER' ? 'NONE' : 'PENDING_REVIEW',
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
    toast({ title: "Organización Creada", description: `Bienvenido a ARKHA, ${orgData.name}.` });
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
    toast({ title: "Oferta Publicada", description: "Tu commodity ya es visible en el marketplace." });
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
      complianceScore: 85,
      riskScore: 5,
      disputeProbability: 10,
      delayProbability: 15,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      documents: [
        { type: 'MASTER CONTRACT', status: 'READY', url: '#' },
        { type: 'COMMERCIAL INVOICE', status: 'PENDING', url: '#' },
        { type: 'MTC (MILL TEST)', status: 'PENDING', url: '#' }
      ],
      activity: [
        { time: format(new Date(), 'hh:mm a'), user: 'SYSTEM', action: 'OPERACIÓN_INICIADA', desc: `Canal de negociación abierto para ${selectedListing.commodity}.` }
      ],
      logisticsMilestones: [
        { label: 'SALIDA PLANTA', status: 'PENDING', timestamp: '-' },
        { label: 'CRUCE FRONTERA', status: 'PENDING', timestamp: '-' },
        { label: 'ENTREGA FINAL', status: 'PENDING', timestamp: '-' }
      ]
    };

    setDocumentNonBlocking(doc(firestore, 'deals', dealId), newDeal, { merge: true });
    setIsRfqOpen(false);
    setActiveTab('deals');
    setSelectedDealId(dealId);
    toast({ title: "Deal Room Abierto", description: "Se ha iniciado la negociación institucional." });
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
        isSeller={organization?.type !== 'BUYER'}
      />
      <SidebarInset className="relative flex flex-col min-h-screen overflow-hidden">
        <header className="flex h-14 items-center justify-between px-6 border-b border-border bg-white sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-4">
            <SidebarTrigger className="-ml-1 hover:text-primary transition-colors h-8 w-8" />
            <Separator orientation="vertical" className="h-4" />
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                {activeTab === 'control' ? 'Operaciones' : activeTab.toUpperCase()}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-9 flex items-center gap-2 px-2 hover:bg-slate-50 rounded-md">
                  <Avatar className="h-7 w-7 rounded-full border border-border">
                    <AvatarFallback className="bg-primary text-white text-[9px] font-bold uppercase">{organization?.name?.substring(0, 2) || 'AK'}</AvatarFallback>
                  </Avatar>
                  <span className="text-xs font-semibold hidden md:block">{organization?.name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56 mt-2 rounded-lg shadow-xl border" align="end">
                <DropdownMenuLabel className="text-[10px] font-bold uppercase text-muted-foreground px-3 py-2">Configuración</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setActiveTab('branding')} className="cursor-pointer text-sm gap-3 px-3 py-2"><Building2 className="h-4 w-4" /> Perfil Empresa</DropdownMenuItem>
                <DropdownMenuItem onClick={() => signOut(auth)} className="cursor-pointer text-sm gap-3 px-3 py-2 text-destructive"><LogOut className="h-4 w-4" /> Cerrar Sesión</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-8 animate-in fade-in duration-500 pb-20 w-full">
          <div className="max-w-7xl mx-auto space-y-8">
            
            {activeTab === 'control' && (
              <div className="space-y-8">
                <div className="space-y-1">
                  <h1 className="text-2xl font-bold tracking-tight">Bienvenido, {user.email?.split('@')[0]}</h1>
                  <p className="text-muted-foreground text-sm">Resumen de infraestructura para {organization?.name}.</p>
                </div>
                <div className="grid gap-6 md:grid-cols-4">
                  <StatCard title="Salud de Cumplimiento" value="98%" icon={ShieldCheck} color="text-green-600" badge="Óptimo" />
                  <StatCard title="Deal Rooms Activos" value={allDeals?.length || 0} icon={Handshake} color="text-primary" badge="Live" />
                  <StatCard title="Balance en Escrow" value="$1.2M" icon={Wallet} color="text-primary" badge="USDC" />
                  <StatCard title="Riesgo Global" value="Bajo" icon={ShieldAlert} color="text-green-600" badge="Protegido" />
                </div>
              </div>
            )}

            {activeTab === 'deals' && (
              <div className="space-y-6">
                {!selectedDealId ? (
                  <>
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h1 className="text-2xl font-bold tracking-tight">Deal Rooms Activos</h1>
                        <p className="text-muted-foreground text-sm">Canales de negociación y ejecución logística.</p>
                      </div>
                    </div>
                    <div className="grid gap-4">
                      {allDeals.map(deal => (
                        <Card key={deal.id} className="hover:border-primary/50 transition-all cursor-pointer" onClick={() => setSelectedDealId(deal.id)}>
                          <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className="h-10 w-10 bg-secondary flex items-center justify-center rounded-lg">
                                  <Package className="h-5 w-5 text-primary" />
                                </div>
                                <div>
                                  <h3 className="font-bold">{deal.commodity}</h3>
                                  <p className="text-xs text-muted-foreground uppercase font-semibold">#{deal.id.split('_')[1].toUpperCase()} • {deal.status}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-lg font-bold">${deal.amount?.toLocaleString()}</p>
                                <Button variant="ghost" size="sm" className="h-8 gap-2">Ver Canal <ChevronRight className="h-4 w-4" /></Button>
                              </div>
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

            {activeTab === 'marketplace' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-bold tracking-tight">Global Marketplace</h1>
                    <p className="text-muted-foreground text-sm">Descubrimiento de activos industriales verificados.</p>
                  </div>
                </div>
                <div className="grid gap-6 md:grid-cols-3">
                  {marketListings?.map(item => (
                    <Card key={item.id} className="overflow-hidden border-none shadow-md hover:shadow-xl transition-shadow group">
                      <div className="h-40 bg-muted relative">
                        <img src={`https://picsum.photos/seed/${item.id}/600/300`} className="w-full h-full object-cover group-hover:scale-105 transition-transform" alt="" />
                        <Badge className="absolute top-3 left-3 bg-white/90 text-black font-bold">{item.incoterm}</Badge>
                      </div>
                      <CardContent className="p-5 space-y-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold text-lg">{item.commodity}</h3>
                            <p className="text-xs text-muted-foreground font-semibold uppercase">{item.sellerName}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xl font-bold">${item.price}</p>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase">per {item.unit}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 py-3 border-y border-muted text-[11px] font-bold uppercase text-muted-foreground">
                          <div>MOQ: {item.moq} {item.unit}</div>
                          <div>Origen: {item.origin}</div>
                        </div>
                        <Button className="w-full rounded-full font-bold" onClick={() => { setSelectedListing(item); setIsRfqOpen(true); }}>
                          Iniciar Operación
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'my-listings' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-bold tracking-tight">Mis Ofertas</h1>
                    <p className="text-muted-foreground text-sm">Gestión de inventario para el mercado global.</p>
                  </div>
                  <Button onClick={() => setIsNewListingOpen(true)} className="gap-2 font-bold rounded-full">
                    <Plus className="h-4 w-4" /> Nueva Oferta
                  </Button>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-[10px] font-bold uppercase">Commodity</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase">Precio</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase">MOQ</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase text-right">Estado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {myListings?.map(l => (
                      <TableRow key={l.id}>
                        <TableCell className="font-bold">{l.commodity}</TableCell>
                        <TableCell className="font-bold">${l.price} / {l.unit}</TableCell>
                        <TableCell className="font-medium">{l.moq} {l.unit}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-none font-bold">{l.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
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
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold uppercase tracking-tight">Publicar Commodity</DialogTitle>
            <DialogDescription>Completa las especificaciones de tu oferta industrial.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Commodity / Grado</Label>
                <Input placeholder="Ej: ASTM A36 Steel" value={newListing.commodity} onChange={e => setNewListing({...newListing, commodity: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Origen / Puerto</Label>
                <Input placeholder="Ej: Monterrey, MX" value={newListing.origin} onChange={e => setNewListing({...newListing, origin: e.target.value})} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Precio (USD)</Label>
                <Input type="number" value={newListing.price} onChange={e => setNewListing({...newListing, price: parseFloat(e.target.value)})} />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Unidad</Label>
                <Select defaultValue="MT" onValueChange={v => setNewListing({...newListing, unit: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MT">Tonelada (MT)</SelectItem>
                    <SelectItem value="BBL">Barril (BBL)</SelectItem>
                    <SelectItem value="KG">Kilogramo (KG)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">MOQ</Label>
                <Input type="number" value={newListing.moq} onChange={e => setNewListing({...newListing, moq: parseFloat(e.target.value)})} />
              </div>
            </div>
            <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Documentos Disponibles</Label>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <Switch checked={newListing.docsAvailable.mtc} onCheckedChange={c => setNewListing({...newListing, docsAvailable: {...newListing.docsAvailable, mtc: c}})} />
                    <span className="text-xs font-bold">MTC</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch checked={newListing.docsAvailable.coa} onCheckedChange={c => setNewListing({...newListing, docsAvailable: {...newListing.docsAvailable, coa: c}})} />
                    <span className="text-xs font-bold">COA</span>
                  </div>
                </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsNewListingOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreateListing} className="font-bold">Publicar Ahora</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isRfqOpen} onOpenChange={setIsRfqOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Solicitud de Operación</DialogTitle>
            <DialogDescription>Se abrirá un Deal Room privado con {selectedListing?.sellerName}.</DialogDescription>
          </DialogHeader>
          <div className="p-4 bg-muted/50 rounded-lg space-y-2">
            <div className="flex justify-between font-bold text-sm">
              <span>{selectedListing?.commodity}</span>
              <span>${selectedListing?.price} / {selectedListing?.unit}</span>
            </div>
            <div className="text-[10px] font-bold text-muted-foreground uppercase">Origen: {selectedListing?.origin} • MOQ: {selectedListing?.moq}</div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRfqOpen(false)}>Cancelar</Button>
            <Button onClick={handleStartDeal} className="font-bold">Confirmar Solicitud</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </SidebarProvider>
  );
}

function OnboardingDialog({ open, onOpenChange, step, setStep, orgData, setOrgData, onComplete }: any) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-8">
        <DialogHeader className="space-y-3">
          <div className="h-12 w-12 bg-primary/10 flex items-center justify-center rounded-2xl mb-2">
            <Building2 className="h-6 w-6 text-primary" />
          </div>
          <DialogTitle className="text-2xl font-bold tracking-tight">Onboarding Corporativo</DialogTitle>
          <DialogDescription>Configura el perfil institucional de tu empresa en la red ARKHA.</DialogDescription>
        </DialogHeader>

        <div className="py-6 space-y-6">
          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Nombre de la Empresa</Label>
                <Input placeholder="Ej: Aceros del Norte S.A." value={orgData.name} onChange={e => setOrgData({...orgData, name: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-muted-foreground">País</Label>
                  <Input value={orgData.country} onChange={e => setOrgData({...orgData, country: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-muted-foreground">Ciudad</Label>
                  <Input placeholder="Ej: Monterrey" value={orgData.city} onChange={e => setOrgData({...orgData, city: e.target.value})} />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Industria</Label>
                <Select value={orgData.industry} onValueChange={v => setOrgData({...orgData, industry: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Acero">Acero e Infraestructura</SelectItem>
                    <SelectItem value="Energía">Energía y Petróleo</SelectItem>
                    <SelectItem value="Minería">Minería y Minerales</SelectItem>
                    <SelectItem value="Logística">Logística Global</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full h-11 font-bold" onClick={() => setStep(2)}>Siguiente</Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Rol en la Plataforma</Label>
                <div className="grid grid-cols-1 gap-3">
                  <button 
                    onClick={() => setOrgData({...orgData, type: 'BUYER'})}
                    className={cn("p-4 border rounded-xl text-left transition-all", orgData.type === 'BUYER' ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:border-primary/50")}
                  >
                    <p className="font-bold text-sm">Comprador (Buyer)</p>
                    <p className="text-[10px] text-muted-foreground">Busco commodities y logística fronteriza.</p>
                  </button>
                  <button 
                    onClick={() => setOrgData({...orgData, type: 'SELLER'})}
                    className={cn("p-4 border rounded-xl text-left transition-all", orgData.type === 'SELLER' ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:border-primary/50")}
                  >
                    <p className="font-bold text-sm">Vendedor (Seller)</p>
                    <p className="text-[10px] text-muted-foreground">Publico oferta industrial verificada.</p>
                  </button>
                  <button 
                    onClick={() => setOrgData({...orgData, type: 'BOTH'})}
                    className={cn("p-4 border rounded-xl text-left transition-all", orgData.type === 'BOTH' ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:border-primary/50")}
                  >
                    <p className="font-bold text-sm">Ambos (Trade Partner)</p>
                    <p className="text-[10px] text-muted-foreground">Opero como comercializadora integral.</p>
                  </button>
                </div>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1 h-11 font-bold" onClick={() => setStep(1)}>Atrás</Button>
                <Button className="flex-1 h-11 font-bold" onClick={() => setStep(3)}>Siguiente</Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Nombre de Contacto</Label>
                <Input value={orgData.contactName} onChange={e => setOrgData({...orgData, contactName: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Teléfono</Label>
                <Input placeholder="+52 ..." value={orgData.contactPhone} onChange={e => setOrgData({...orgData, contactPhone: e.target.value})} />
              </div>
              <div className="p-4 bg-muted rounded-xl space-y-1">
                <p className="text-[10px] font-bold text-muted-foreground uppercase">Verificación</p>
                <p className="text-xs">Al completar el registro, tu cuenta entrará en un proceso de validación institucional.</p>
              </div>
              <div className="flex gap-3 pt-2">
                <Button variant="outline" className="flex-1 h-11 font-bold" onClick={() => setStep(2)}>Atrás</Button>
                <Button className="flex-1 h-11 font-bold" onClick={onComplete}>Finalizar</Button>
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
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={onBack} className="rounded-full"><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <h1 className="text-2xl font-bold">{deal.commodity}</h1>
            <p className="text-sm text-muted-foreground">Operación de Comercio Institucional</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-[10px] font-bold text-muted-foreground uppercase">Compliance Health</p>
            <div className="flex items-center gap-2 justify-end">
              <span className="text-xl font-bold text-green-600">{deal.complianceScore}%</span>
              <ShieldCheck className="h-5 w-5 text-green-600" />
            </div>
          </div>
          <div className="h-10 w-px bg-border" />
          <div className="text-right">
            <p className="text-[10px] font-bold text-muted-foreground uppercase">Valor Operación</p>
            <p className="text-xl font-bold">${deal.amount?.toLocaleString()} USD</p>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_350px]">
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardHeader className="py-4"><CardTitle className="text-sm font-bold uppercase tracking-wider">Historial Operativo</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {deal.activity?.map((a: any, i: number) => (
                  <div key={i} className="flex gap-3 text-xs">
                    <div className="h-2 w-2 bg-primary rounded-full mt-1 shrink-0" />
                    <div>
                      <p className="font-bold">{a.action}</p>
                      <p className="text-muted-foreground">{a.desc}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{a.time}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="py-4"><CardTitle className="text-sm font-bold uppercase tracking-wider">Documentación</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableBody>
                    {deal.documents?.map((d: any, i: number) => (
                      <TableRow key={i} className="h-12">
                        <TableCell className="text-xs font-bold py-2">{d.type}</TableCell>
                        <TableCell className="py-2"><Badge variant="outline" className="text-[9px] font-bold">{d.status}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
          <Card className="border-none shadow-lg">
             <CardHeader className="bg-primary text-white p-6 rounded-t-xl">
               <div className="flex justify-between items-center">
                 <div className="space-y-1">
                   <CardTitle className="text-lg">Custodia de Fondos (Escrow)</CardTitle>
                   <CardDescription className="text-white/70 text-xs">Fondos bloqueados en la red de liquidación.</CardDescription>
                 </div>
                 <Badge className="bg-white/20 text-white border-none">STATUS: {deal.status}</Badge>
               </div>
             </CardHeader>
             <CardContent className="p-8 flex items-center justify-between">
                <div>
                   <p className="text-[10px] font-bold text-muted-foreground uppercase">Capital Bloqueado</p>
                   <p className="text-3xl font-bold">${deal.amount?.toLocaleString()} USDC</p>
                </div>
                {deal.status === 'NEGOTIATION' && (
                  <Button className="h-12 px-8 font-bold bg-primary hover:bg-primary/90 rounded-full shadow-lg shadow-primary/20">
                    Fondear Operación
                  </Button>
                )}
             </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-sm font-bold uppercase tracking-wider">Motor de Riesgo</CardTitle></CardHeader>
            <CardContent className="space-y-4">
               <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-bold uppercase"><span>Prob. Disputa</span><span>{deal.disputeProbability}%</span></div>
                  <Progress value={deal.disputeProbability} className="h-1.5" />
               </div>
               <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-bold uppercase"><span>Prob. Retraso</span><span>{deal.delayProbability}%</span></div>
                  <Progress value={deal.delayProbability} className="h-1.5" />
               </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm font-bold uppercase tracking-wider">Hitos Logísticos</CardTitle></CardHeader>
            <CardContent className="space-y-4">
               {deal.logisticsMilestones?.map((m: any, i: number) => (
                 <div key={i} className="flex items-center justify-between group">
                    <div className="flex items-center gap-3">
                      <div className={cn("h-4 w-4 rounded-full border flex items-center justify-center", m.status === 'COMPLETE' ? "bg-green-100 border-green-200 text-green-600" : "bg-muted border-transparent")}>
                        {m.status === 'COMPLETE' && <Check className="h-2.5 w-2.5" />}
                      </div>
                      <span className="text-xs font-bold">{m.label}</span>
                    </div>
                    <span className="text-[10px] font-bold text-muted-foreground">{m.timestamp}</span>
                 </div>
               ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, badge }: any) {
  return (
    <Card className="border-none shadow-md overflow-hidden bg-white">
      <CardContent className="p-6 space-y-4">
        <div className="flex justify-between items-start">
          <div className="h-10 w-10 bg-muted/50 flex items-center justify-center rounded-xl">
            <Icon className={cn("h-5 w-5", color)} />
          </div>
          <Badge variant="secondary" className="font-bold rounded-full text-[10px] py-0.5">{badge}</Badge>
        </div>
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">{value}</h2>
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{title}</p>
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
             <Zap className="h-8 w-8 text-white" />
           </div>
           <div className="space-y-2">
             <h1 className="text-2xl font-bold text-white tracking-tight">{isLogin ? 'Acceso Operador' : 'Registro Corporativo'}</h1>
             <p className="text-xs font-bold text-white/40 uppercase tracking-[0.3em]">Arkha Global Infrastructure</p>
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

function ArkhaSidebar({ activeTab, onTabChange, orgName, onLogout, isSeller }: any) {
  return (
    <Sidebar className="bg-primary border-none shadow-none text-white z-40" collapsible="icon">
      <SidebarHeader className="h-24 flex items-center px-4 shrink-0 overflow-hidden">
        <div className="flex items-center gap-3 font-bold text-xl tracking-tight text-white group cursor-pointer" onClick={() => onTabChange('control')}>
          <div className="h-10 w-10 bg-white/20 flex items-center justify-center rounded-xl border border-white/30 shrink-0">
            <Zap className="h-6 w-6 text-white" />
          </div>
          <span className="font-extrabold text-2xl lowercase tracking-tighter truncate group-data-[collapsible=icon]:hidden">{orgName}</span>
        </div>
      </SidebarHeader>

      <SidebarContent className="flex-1 px-2">
        <ScrollArea className="h-full w-full">
          <div className="space-y-1 py-4">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive={activeTab === 'control'} onClick={() => onTabChange('control')} className={cn("h-12 rounded-xl gap-4 px-3", activeTab === 'control' ? "bg-white/20" : "hover:bg-white/10")} tooltip="Inicio">
                  <Home className="h-5 w-5 shrink-0" />
                  <span className="font-bold text-[11px] uppercase tracking-widest truncate group-data-[collapsible=icon]:hidden">Operaciones</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton isActive={activeTab === 'deals'} onClick={() => onTabChange('deals')} className={cn("h-12 rounded-xl gap-4 px-3", activeTab === 'deals' ? "bg-white/20" : "hover:bg-white/10")} tooltip="Deal Rooms">
                  <Handshake className="h-5 w-5 shrink-0" />
                  <span className="font-bold text-[11px] uppercase tracking-widest truncate group-data-[collapsible=icon]:hidden">Deal Rooms</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton isActive={activeTab === 'marketplace'} onClick={() => onTabChange('marketplace')} className={cn("h-12 rounded-xl gap-4 px-3", activeTab === 'marketplace' ? "bg-white/20" : "hover:bg-white/10")} tooltip="Marketplace">
                  <ShoppingBag className="h-5 w-5 shrink-0" />
                  <span className="font-bold text-[11px] uppercase tracking-widest truncate group-data-[collapsible=icon]:hidden">Marketplace</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {isSeller && (
                <SidebarMenuItem>
                  <SidebarMenuButton isActive={activeTab === 'my-listings'} onClick={() => onTabChange('my-listings')} className={cn("h-12 rounded-xl gap-4 px-3", activeTab === 'my-listings' ? "bg-white/20" : "hover:bg-white/10")} tooltip="Mis Ofertas">
                    <Store className="h-5 w-5 shrink-0" />
                    <span className="font-bold text-[11px] uppercase tracking-widest truncate group-data-[collapsible=icon]:hidden">Mis Ofertas</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}

              <SidebarMenuItem>
                <SidebarMenuButton isActive={activeTab === 'agent'} onClick={() => onTabChange('agent')} className={cn("h-12 rounded-xl gap-4 px-3", activeTab === 'agent' ? "bg-white/20" : "hover:bg-white/10")} tooltip="Cumplimiento">
                  <FileSearch className="h-5 w-5 shrink-0" />
                  <span className="font-bold text-[11px] uppercase tracking-widest truncate group-data-[collapsible=icon]:hidden">Cumplimiento IA</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </div>
        </ScrollArea>
      </SidebarContent>

      <SidebarFooter className="p-4 shrink-0 border-t border-white/10">
        <Button variant="ghost" onClick={onLogout} className="w-full h-11 px-3 hover:bg-white/10 gap-4 text-white hover:text-white transition-colors rounded-xl justify-start overflow-hidden">
          <div className="h-8 w-8 bg-black/40 rounded-full flex items-center justify-center shrink-0">
             <LogOut className="h-4 w-4" />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-widest truncate group-data-[collapsible=icon]:hidden">Cerrar Sesión</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}

