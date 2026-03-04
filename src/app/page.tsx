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

type TabType = 'dashboard' | 'deals' | 'marketplace' | 'compliance';

export default function ArkhaApp() {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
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
        }
      } catch (e) {
        console.error("Error checking profile:", e);
      } finally {
        setIsInitializing(false);
      }
    }
    checkBootstrap();
  }, [user, firestore, isAuthLoading]);

  const profileRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return doc(firestore, 'userProfiles', user.uid);
  }, [firestore, user?.uid]);
  const { data: profile } = useDoc(profileRef);

  const marketplaceQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collectionGroup(firestore, 'listings'), limit(20));
  }, [firestore, user]);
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
        createdAt: new Date().toISOString()
      }, { merge: true });

      setDocumentNonBlocking(doc(firestore, 'userProfiles', user.uid), {
        id: user.uid,
        email: user.email || 'user@arkha.ai',
        orgId: orgId,
        role: 'ADMIN',
        createdAt: new Date().toISOString()
      }, { merge: true });

      setShowOnboarding(false);
      toast({ title: "Perfil Creado", description: "Configuración completada correctamente." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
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

  if (isAuthLoading || isInitializing) return <LoadingSpinner />;
  if (!user) return <LoginView />;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <nav className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-8 sticky top-0 z-50">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="bg-primary p-1.5 rounded-lg shadow-sm">
              <Zap className="h-5 w-5 text-white fill-white" />
            </div>
            <span className="text-2xl font-black italic tracking-tighter text-slate-900">arkha.</span>
          </div>
          <div className="hidden md:flex gap-6">
            <NavButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={LayoutDashboard} label="Panel" />
            <NavButton active={activeTab === 'marketplace'} onClick={() => setActiveTab('marketplace')} icon={Store} label="Mercado" />
            <NavButton active={activeTab === 'deals'} onClick={() => setActiveTab('deals')} icon={Handshake} label="Tratos" />
            <NavButton active={activeTab === 'compliance'} onClick={() => setActiveTab('compliance')} icon={ShieldCheck} label="Cumplimiento" />
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Avatar className="h-8 w-8 bg-primary/10">
            <AvatarFallback className="text-[10px] font-black text-primary">U</AvatarFallback>
          </Avatar>
          <Button variant="ghost" size="icon" onClick={() => signOut(auth)} className="text-slate-400 hover:text-red-500">
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </nav>

      <main className="flex-1 p-8 max-w-7xl mx-auto w-full">
        {activeTab === 'dashboard' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-end">
              <div>
                <h1 className="text-3xl font-bold text-slate-900">Panel de Control</h1>
                <p className="text-slate-500">Vista general de tus activos y operaciones.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <StatCard title="Operaciones" value={(userDeals?.length || 0).toString()} icon={Handshake} badge="Activo" />
              <StatCard title="Cumplimiento" value="98%" icon={ShieldCheck} badge="Óptimo" />
              <StatCard title="Red" value="Global" icon={Globe} badge="Live" />
              <StatCard title="Saldo" value="$12.4k" icon={Wallet} badge="USD" />
            </div>
          </div>
        )}

        {activeTab === 'marketplace' && (
          <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-1">
              <h1 className="text-3xl font-bold text-slate-900">Mercado de Commodities</h1>
              <p className="text-slate-500">Encuentra y negocia activos industriales verificados.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {(allListings || []).map(item => (
                <Card key={item.id} className="overflow-hidden border-none shadow-md hover:shadow-lg transition-all rounded-3xl bg-white group">
                  <div className="h-48 bg-slate-100 relative">
                    <img src={`https://picsum.photos/seed/${item.id}/600/400`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="" />
                    <Badge className="absolute top-4 right-4 bg-white/90 text-primary border-none shadow-sm">{item.incoterm || 'FOB'}</Badge>
                  </div>
                  <CardContent className="p-6 space-y-4">
                    <div>
                      <h3 className="font-bold text-lg text-slate-900">{item.commodity}</h3>
                      <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{item.origin || 'Internacional'}</p>
                    </div>
                    <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl">
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold">PRECIO</p>
                        <p className="font-black text-primary">${item.price}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-slate-400 font-bold">MOQ</p>
                        <p className="text-sm font-bold">{item.moq} MT</p>
                      </div>
                    </div>
                    <Button className="w-full rounded-xl font-bold" onClick={() => { setSelectedListing(item); setIsRfqOpen(true); }}>
                      Iniciar RFQ
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'deals' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            {!selectedDealId ? (
              <>
                <h1 className="text-3xl font-bold text-slate-900">Mis Operaciones</h1>
                <div className="grid gap-4">
                  {(userDeals || []).map(deal => (
                    <Card key={deal.id} className="hover:border-primary/50 cursor-pointer transition-all rounded-2xl shadow-sm border-slate-100" onClick={() => setSelectedDealId(deal.id)}>
                      <CardContent className="p-6 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="h-12 w-12 bg-primary/5 text-primary flex items-center justify-center rounded-xl">
                            <Handshake className="h-6 w-6" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{deal.commodity}</p>
                            <Badge variant="outline" className="text-[10px] mt-1">{deal.status}</Badge>
                          </div>
                        </div>
                        <div className="flex items-center gap-6">
                          <div className="text-right">
                            <p className="text-[10px] text-slate-400 font-bold uppercase">VALOR</p>
                            <p className="font-bold">${deal.amount?.toLocaleString()}</p>
                          </div>
                          <ChevronRight className="h-5 w-5 text-slate-300" />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {userDeals?.length === 0 && (
                    <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-100">
                      <p className="text-slate-400 font-medium">No tienes operaciones activas.</p>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <DealView deal={userDeals?.find(d => d.id === selectedDealId)} onBack={() => setSelectedDealId(null)} />
            )}
          </div>
        )}

        {activeTab === 'compliance' && (
          <ComplianceReport />
        )}
      </main>

      <OnboardingDialog open={showOnboarding} onComplete={handleOnboardingComplete} isProcessing={isProcessingOnboarding} />
      <RfqDialog open={isRfqOpen} setOpen={setIsRfqOpen} listing={selectedListing} onConfirm={handleCreateDeal} />
    </div>
  );
}

function NavButton({ active, onClick, icon: Icon, label }: any) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-1 py-4 border-b-2 transition-all font-bold text-sm",
        active ? "border-primary text-primary" : "border-transparent text-slate-400 hover:text-slate-600"
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

function StatCard({ title, value, icon: Icon, badge }: any) {
  return (
    <Card className="rounded-3xl border-none shadow-sm p-6 space-y-4 bg-white">
      <div className="flex justify-between items-start">
        <div className="h-10 w-10 bg-primary/5 text-primary rounded-xl flex items-center justify-center">
          <Icon className="h-5 w-5" />
        </div>
        <Badge variant="secondary" className="text-[10px]">{badge}</Badge>
      </div>
      <div>
        <p className="text-3xl font-bold text-slate-900">{value}</p>
        <p className="text-xs text-slate-400 font-bold uppercase">{title}</p>
      </div>
    </Card>
  );
}

function ComplianceReport() {
  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
          <ShieldCheck className="h-8 w-8 text-primary" />
          IA de Cumplimiento
        </h1>
        <Badge className="bg-red-50 text-red-600 border-none font-bold px-4 py-1.5 rounded-full">RIESGO: CRÍTICO</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card className="rounded-3xl border-none shadow-md p-8 bg-white space-y-6">
            <section className="space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Building2 className="h-4 w-4" /> Entidades
              </h3>
              <div className="bg-slate-50 p-4 rounded-2xl flex items-center gap-4">
                <div className="h-10 w-10 bg-white rounded-lg flex items-center justify-center font-bold text-primary shadow-sm border border-slate-100">E</div>
                <div>
                  <p className="font-bold text-slate-900">ERDEMIR STEEL</p>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Proveedor Verificado</p>
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Package className="h-4 w-4" /> Material Auditado
              </h3>
              <div className="rounded-2xl border border-slate-100 overflow-hidden bg-white">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow>
                      <TableHead className="text-[10px] font-bold">DESCRIPCIÓN</TableHead>
                      <TableHead className="text-[10px] font-bold">COLADA (HEAT)</TableHead>
                      <TableHead className="text-[10px] font-bold">ESTADO</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="text-xs font-medium">Placa de Acero ASTM A36</TableCell>
                      <TableCell className="text-xs font-mono text-primary">E-45189</TableCell>
                      <TableCell><Badge className="bg-green-50 text-green-600 text-[9px] border-none">VALIDADO</Badge></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </section>
          </Card>

          <Card className="rounded-3xl bg-blue-50 border-none p-6 flex gap-4">
            <Info className="h-6 w-6 text-primary shrink-0" />
            <div>
              <p className="text-xs font-bold text-primary uppercase mb-1">Recomendación IA</p>
              <p className="text-sm text-slate-700 leading-relaxed">Se detectaron discrepancias menores en los pesos reportados entre la factura y el packing list. Se recomienda auditoría física antes del cruce de frontera.</p>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="rounded-3xl border-none shadow-md p-6 bg-white space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase flex items-center gap-2">
              <TriangleAlert className="h-4 w-4 text-orange-500" /> Discrepancias Detectadas
            </h3>
            <div className="space-y-3">
              <div className="p-4 border border-orange-100 bg-orange-50/30 rounded-2xl">
                <Badge className="bg-orange-500 text-white border-none text-[8px] mb-2">WARNING</Badge>
                <p className="text-xs text-slate-900 font-medium">Peso bruto en MTC difiere por 0.5% del Packing List.</p>
              </div>
              <div className="p-4 border border-red-100 bg-red-50/30 rounded-2xl">
                <Badge className="bg-red-500 text-white border-none text-[8px] mb-2">CRITICAL</Badge>
                <p className="text-xs text-slate-900 font-medium">Certificado de Calidad (MTC) tiene firma digital pendiente de validación.</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function DealView({ deal, onBack }: any) {
  if (!deal) return null;
  return (
    <div className="space-y-8 animate-in slide-in-from-right-8 duration-500">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full"><ArrowLeft className="h-5 w-5" /></Button>
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{deal.commodity}</h1>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">ID: {deal.id}</p>
        </div>
      </div>
      
      <div className="grid md:grid-cols-3 gap-8">
        <Card className="md:col-span-2 rounded-3xl border-none shadow-sm bg-white p-10 text-center space-y-8 flex flex-col justify-center">
           <div className="h-20 w-20 bg-primary/5 text-primary rounded-3xl flex items-center justify-center mx-auto">
              <CircleDollarSign className="h-10 w-10" />
           </div>
           <div>
              <p className="text-5xl font-black text-slate-900 tracking-tighter">${deal.amount?.toLocaleString()}</p>
              <p className="text-slate-400 font-bold uppercase text-xs mt-2">Valor en Custodia Digital</p>
           </div>
           <Button className="w-full max-w-sm mx-auto h-14 rounded-2xl text-lg font-bold">
              AUTORIZAR LIQUIDACIÓN
           </Button>
        </Card>
        
        <Card className="rounded-3xl border-none shadow-sm bg-slate-100 p-8 flex flex-col justify-between">
           <div className="space-y-6">
              <h3 className="font-bold text-slate-400 text-xs uppercase tracking-widest">Línea de Tiempo</h3>
              <div className="space-y-4">
                 <div className="flex gap-3 items-start">
                    <div className="h-2.5 w-2.5 rounded-full bg-primary mt-1" />
                    <div>
                       <p className="text-xs font-bold">Trato Iniciado</p>
                       <p className="text-[10px] text-slate-400">Hace instantes</p>
                    </div>
                 </div>
                 <div className="flex gap-3 items-start opacity-30">
                    <div className="h-2.5 w-2.5 rounded-full bg-slate-300 mt-1" />
                    <div>
                       <p className="text-xs font-bold">Fondos Fondeados</p>
                       <p className="text-[10px] text-slate-400">Pendiente</p>
                    </div>
                 </div>
              </div>
           </div>
           <Button variant="outline" className="rounded-xl border-slate-200 font-bold">REGISTRO DE AUDITORÍA</Button>
        </Card>
      </div>
    </div>
  );
}

function LoadingSpinner() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white gap-4">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
      <p className="text-xs font-black text-slate-300 uppercase tracking-widest">Iniciando Red ARKHA...</p>
    </div>
  );
}

function LoginView() {
  const { auth } = useFirebase();
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleLogin = () => {
    setLoading(true);
    initiateAnonymousSignIn(auth, (err) => {
      setLoading(false);
      if (err) toast({ variant: "destructive", title: "Error", description: "No se pudo conectar con el sistema." });
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-primary p-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-white/5 opacity-20" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      <div className="max-w-md w-full text-center space-y-12 relative z-10">
        <div className="space-y-4">
          <div className="h-20 w-20 bg-white rounded-3xl flex items-center justify-center mx-auto shadow-2xl">
            <Zap className="h-12 w-12 text-primary fill-primary" />
          </div>
          <h1 className="text-6xl font-black text-white italic tracking-tighter">arkha.</h1>
          <p className="text-white/60 font-medium">Comercio Autónomo de Commodities</p>
        </div>
        
        <Card className="bg-white/10 backdrop-blur-3xl border-white/20 rounded-[48px] p-10 shadow-2xl">
          <Button 
            disabled={loading}
            className="w-full h-16 bg-white hover:bg-slate-100 text-primary text-xl font-black rounded-3xl shadow-xl transition-all"
            onClick={handleLogin}
          >
            {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : "ACCEDER A LA RED"}
          </Button>
          <p className="text-white/40 text-[10px] font-bold uppercase mt-6 tracking-widest">Protocolo Seguro de Cifrado AES-256</p>
        </Card>
      </div>
    </div>
  );
}

function OnboardingDialog({ open, onComplete, isProcessing }: any) {
  const [name, setName] = useState('');
  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-md rounded-[40px] p-10 border-none shadow-3xl [&>button]:hidden">
        <DialogHeader className="text-left space-y-4">
          <div className="h-16 w-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center shadow-sm">
             <Building2 className="h-8 w-8" />
          </div>
          <DialogTitle className="text-3xl font-black tracking-tighter">Configura tu Entidad</DialogTitle>
          <DialogDescription className="font-medium text-slate-500">Activa tu perfil corporativo para operar en la red ARKHA.</DialogDescription>
        </DialogHeader>
        
        <div className="py-6 space-y-6">
          <div className="space-y-3">
            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Nombre Legal de la Empresa</Label>
            <Input value={name} onChange={e => setName(e.target.value)} className="h-14 rounded-2xl bg-slate-50 border-none text-lg font-bold" placeholder="Ej: Aceros Industriales S.A." />
          </div>
          <div className="space-y-3">
            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Perfil Operativo</Label>
            <Select defaultValue="BUYER">
              <SelectTrigger className="h-14 rounded-2xl bg-slate-50 border-none text-lg font-bold">
                <SelectValue placeholder="Selecciona Perfil" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="BUYER">Comprador (Fábrica/Construcción)</SelectItem>
                <SelectItem value="LOGISTICS">Operador Logístico</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button 
          className="w-full h-16 rounded-3xl text-lg font-black shadow-xl transition-all" 
          onClick={() => onComplete({ name, industry: 'Steel', type: 'BUYER' })} 
          disabled={!name || name.length < 3 || isProcessing}
        >
          {isProcessing ? <Loader2 className="h-6 w-6 animate-spin" /> : "ACTIVAR CUENTA"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function RfqDialog({ open, setOpen, listing, onConfirm }: any) {
  if (!listing) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md rounded-[40px] p-10 border-none shadow-3xl">
        <DialogHeader className="text-center space-y-4">
          <div className="h-16 w-16 bg-primary/5 text-primary rounded-2xl flex items-center justify-center mx-auto">
             <Handshake className="h-8 w-8" />
          </div>
          <DialogTitle className="text-2xl font-black">Iniciar Solicitud</DialogTitle>
          <DialogDescription className="font-medium">Abriendo canal de negociación para {listing.commodity}.</DialogDescription>
        </DialogHeader>
        <div className="p-6 bg-slate-50 rounded-3xl my-6 text-center">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Valor Inicial del Trato</p>
          <p className="text-4xl font-black text-primary">${(listing.price * (listing.moq || 1)).toLocaleString()}</p>
        </div>
        <Button className="w-full h-16 rounded-2xl font-black text-lg" onClick={onConfirm}>ABRIR CANAL DE TRATO</Button>
      </DialogContent>
    </Dialog>
  );
}
