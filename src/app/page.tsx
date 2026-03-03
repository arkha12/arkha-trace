'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirebase, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { initiateAnonymousSignIn, initiateEmailSignIn } from '@/firebase/non-blocking-login';
import { signOut } from 'firebase/auth';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Loader2, 
  ShieldCheck, 
  Handshake, 
  Store, 
  Package, 
  Zap, 
  LogOut, 
  Plus, 
  Search, 
  ChevronRight, 
  Globe, 
  FileText, 
  Building2, 
  ArrowLeft,
  CheckCircle2,
  Wallet,
  Settings,
  LayoutDashboard,
  Menu,
  X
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
import { collection, query, orderBy, limit, doc, where, collectionGroup } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

type TabType = 'control' | 'deals' | 'marketplace' | 'my-listings' | 'seller-onboarding' | 'settings';

export default function ArkhaFaseUno() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState<TabType>('control');
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  
  // -- State for Onboarding & UI --
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isNewListingOpen, setIsNewListingOpen] = useState(false);
  const [isRfqOpen, setIsRfqOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState<any>(null);

  // -- Data Fetching --
  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [firestore, user?.uid]);
  const { data: profile } = useDoc(profileRef);

  const orgRef = useMemoFirebase(() => profile?.orgId ? doc(firestore, 'orgs', profile.orgId) : null, [firestore, profile?.orgId]);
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
    return query(collectionGroup(firestore, 'listings'), where('status', '==', 'ACTIVE'), limit(50));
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

  // -- Handlers --
  const handleOnboardingComplete = (orgData: any) => {
    if (!user || !firestore) return;
    const orgId = `org_${Math.random().toString(36).substring(2, 9)}`;
    
    setDocumentNonBlocking(doc(firestore, 'orgs', orgId), {
      ...orgData,
      id: orgId,
      sellerStatus: orgData.wantsToSell ? 'PENDING_REVIEW' : 'NONE',
      rolesEnabled: { 
        buyer: orgData.type === 'BUYER' || orgData.type === 'BOTH',
        seller: orgData.type === 'SELLER' || orgData.type === 'BOTH'
      },
      createdAt: new Date().toISOString()
    }, { merge: true });

    setDocumentNonBlocking(doc(firestore, 'userProfiles', user.uid), {
      id: user.uid,
      email: user.email,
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
    toast({ title: "Activo Publicado", description: "Tu oferta ya es visible en el Terminal." });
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
        onTabChange={(tab) => { setActiveTab(tab); setSelectedDealId(null); }} 
        isSeller={organization?.rolesEnabled?.seller}
        onLogout={() => signOut(auth)}
      />
      <SidebarInset>
        <header className="flex h-16 items-center justify-between px-6 border-b bg-white sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <SidebarTrigger />
            <Separator orientation="vertical" className="h-6" />
            <span className="text-sm font-bold text-slate-900 uppercase tracking-widest">{activeTab}</span>
          </div>
          <div className="flex items-center gap-3">
             <Badge variant="outline" className="h-8 font-bold border-primary/20 text-primary">
               {organization?.name || 'Iniciando...'}
             </Badge>
          </div>
        </header>

        <main className="flex-1 p-8 bg-slate-50/50">
          <div className="max-w-7xl mx-auto space-y-8">
            
            {activeTab === 'control' && (
              <div className="space-y-8">
                <div className="space-y-2">
                  <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Operational Nucleus</h1>
                  <p className="text-muted-foreground text-sm font-medium">Control center for {organization?.name}.</p>
                </div>
                <div className="grid gap-6 md:grid-cols-4">
                  <StatCard title="Active Deals" value={allDeals.length} icon={Handshake} color="text-primary" />
                  <StatCard title="Total Listings" value={myListings?.length || 0} icon={Package} color="text-primary" />
                  <StatCard title="Compliance Score" value="98%" icon={ShieldCheck} color="text-green-600" />
                  <StatCard title="Settlement Acct" value="Active" icon={Wallet} color="text-primary" />
                </div>
              </div>
            )}

            {activeTab === 'marketplace' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h1 className="text-2xl font-bold">Commodity Terminal</h1>
                    <p className="text-muted-foreground text-sm">Industrial assets discovery platform.</p>
                  </div>
                </div>
                <div className="grid gap-6 md:grid-cols-3">
                  {marketListings.map(item => (
                    <Card key={item.id} className="overflow-hidden border-slate-200 shadow-sm hover:shadow-md transition-all">
                      <div className="h-40 bg-slate-100 relative">
                        <img src={`https://picsum.photos/seed/${item.id}/600/400`} className="w-full h-full object-cover" alt="" />
                        <Badge className="absolute top-3 left-3 bg-white/90 text-primary font-bold">{item.incoterm}</Badge>
                      </div>
                      <CardContent className="p-6 space-y-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold text-lg">{item.commodity}</h3>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase">{item.sellerName}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xl font-bold text-primary">${item.price}</p>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase">{item.unit}</p>
                          </div>
                        </div>
                        <Button className="w-full rounded-full font-bold" onClick={() => { setSelectedListing(item); setIsRfqOpen(true); }}>
                          Initiate RFQ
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
                    <h1 className="text-2xl font-bold">Trade Deal Rooms</h1>
                    {allDeals.map(deal => (
                      <Card key={deal.id} className="hover:border-primary/40 cursor-pointer" onClick={() => setSelectedDealId(deal.id)}>
                        <CardContent className="p-5 flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="h-10 w-10 bg-primary/10 text-primary flex items-center justify-center rounded-lg">
                              <Handshake className="h-5 w-5" />
                            </div>
                            <div>
                              <p className="font-bold">{deal.commodity}</p>
                              <Badge variant="outline" className="text-[9px] font-bold">{deal.status}</Badge>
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

            {activeTab === 'my-listings' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h1 className="text-2xl font-bold">My Industrial Listings</h1>
                  <Button onClick={() => setIsNewListingOpen(true)} className="gap-2 rounded-full font-bold">
                    <Plus className="h-4 w-4" /> Publish Asset
                  </Button>
                </div>
                <div className="grid gap-4">
                  {myListings?.map(l => (
                    <Card key={l.id}>
                      <CardContent className="p-4 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <Package className="h-5 w-5 text-slate-400" />
                          <span className="font-bold">{l.commodity}</span>
                        </div>
                        <Badge className="bg-green-50 text-green-700 font-bold border-none uppercase text-[10px]">{l.status}</Badge>
                      </CardContent>
                    </Card>
                  ))}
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
  return <div className="flex items-center justify-center min-h-screen bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
}

function AuthScreen() {
  const { auth } = useFirebase();
  const handleDemo = () => initiateAnonymousSignIn(auth);
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
      <Card className="w-full max-w-md p-10 bg-white/5 border-white/10 text-white text-center">
        <Zap className="h-12 w-12 text-primary mx-auto mb-6" />
        <h1 className="text-2xl font-bold mb-8">ARKHA Global Terminal</h1>
        <Button className="w-full h-12 font-bold" onClick={handleDemo}>EXPLORE AS ANONYMOUS</Button>
      </Card>
    </div>
  );
}

function ArkhaSidebar({ activeTab, onTabChange, isSeller, onLogout }: any) {
  return (
    <Sidebar className="bg-primary border-none text-white">
      <SidebarHeader className="h-20 flex items-center px-6">
        <div className="flex items-center gap-2 font-bold">
          <Zap className="h-7 w-7" />
          <span className="text-2xl lowercase font-extrabold group-data-[collapsible=icon]:hidden">arkha</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-3">
        <SidebarMenu className="py-6 space-y-1">
          <SidebarItem tab="control" current={activeTab} onClick={onTabChange} icon={LayoutDashboard} label="Control Center" />
          <SidebarItem tab="marketplace" current={activeTab} onClick={onTabChange} icon={Store} label="Marketplace" />
          <SidebarItem tab="deals" current={activeTab} onClick={onTabChange} icon={Handshake} label="Deal Rooms" />
          {isSeller && <SidebarItem tab="my-listings" current={activeTab} onClick={onTabChange} icon={Package} label="My Listings" />}
          <SidebarItem tab="settings" current={activeTab} onClick={onTabChange} icon={Settings} label="Settings" />
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-4 border-t border-white/10">
        <Button variant="ghost" onClick={onLogout} className="w-full h-12 justify-start gap-3 text-white hover:bg-white/10 rounded-xl">
          <LogOut className="h-5 w-5" /> <span className="text-xs font-bold uppercase group-data-[collapsible=icon]:hidden">Sign Out</span>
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
        className={cn("h-12 rounded-xl gap-4 px-4", active ? "bg-white/20 text-white" : "text-white/60 hover:bg-white/10 hover:text-white")}
      >
        <Icon className="h-5 w-5 shrink-0" />
        <span className="font-bold text-[10px] uppercase tracking-widest group-data-[collapsible=icon]:hidden">{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function StatCard({ title, value, icon: Icon, color }: any) {
  return (
    <Card className="border-slate-200 shadow-sm">
      <CardContent className="p-6 space-y-2 text-center">
        <Icon className={cn("h-8 w-8 mx-auto mb-2", color)} />
        <h2 className="text-2xl font-bold">{value}</h2>
        <p className="text-[10px] font-bold text-muted-foreground uppercase">{title}</p>
      </CardContent>
    </Card>
  );
}

function OnboardingDialog({ open, onComplete }: any) {
  const [data, setData] = useState({ name: '', country: 'USA', city: '', industry: 'Steel', type: 'BOTH' as any, wantsToSell: false });
  return (
    <Dialog open={open}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <Building2 className="h-10 w-10 text-primary mb-2" />
          <DialogTitle>Corporate Identity</DialogTitle>
          <DialogDescription>Register your legal entity in the ARKHA network.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Legal Company Name</Label>
            <Input value={data.name} onChange={e => setData({...data, name: e.target.value})} placeholder="e.g. Global Steel Ltd" />
          </div>
          <div className="space-y-2">
            <Label>Primary Role</Label>
            <Select onValueChange={v => setData({...data, type: v})}>
              <SelectTrigger><SelectValue placeholder="Select role" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="BUYER">Buyer</SelectItem>
                <SelectItem value="SELLER">Seller</SelectItem>
                <SelectItem value="BOTH">Both</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between p-3 border rounded-lg bg-slate-50">
            <div className="space-y-0.5">
              <Label className="font-bold text-xs uppercase">Activate Seller Mode</Label>
              <p className="text-[10px] text-muted-foreground">Allows publishing offers in the terminal.</p>
            </div>
            <Switch checked={data.wantsToSell} onCheckedChange={v => setData({...data, wantsToSell: v})} />
          </div>
        </div>
        <DialogFooter>
          <Button className="w-full font-bold h-12" onClick={() => onComplete(data)} disabled={!data.name}>Register Institution</Button>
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
        <DialogHeader><DialogTitle>Publish New Asset</DialogTitle></DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label>Commodity Name</Label>
            <Input value={data.commodity} onChange={e => setData({...data, commodity: e.target.value})} placeholder="e.g. ASTM A36 Steel" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Price (USD)</Label>
              <Input type="number" value={data.price} onChange={e => setData({...data, price: Number(e.target.value)})} />
            </div>
            <div className="space-y-2">
              <Label>MOQ</Label>
              <Input type="number" value={data.moq} onChange={e => setData({...data, moq: Number(e.target.value)})} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Incoterm</Label>
              <Input value={data.incoterm} onChange={e => setData({...data, incoterm: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Origin Port</Label>
              <Input value={data.origin} onChange={e => setData({...data, origin: e.target.value})} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button className="w-full font-bold" onClick={() => onSave(data)}>Publish to Terminal</Button>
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
          <DialogTitle>Open Deal Room</DialogTitle>
          <DialogDescription>Initiate a private negotiation channel for this asset.</DialogDescription>
        </DialogHeader>
        <div className="p-4 bg-slate-50 rounded-lg space-y-2">
          <p className="text-xs font-bold uppercase text-muted-foreground">Asset Details</p>
          <p className="font-bold">{listing.commodity}</p>
          <p className="text-sm">Price: <span className="text-primary font-bold">${listing.price} / {listing.unit}</span></p>
          <p className="text-sm">Vendor: <span className="font-bold">{listing.sellerName}</span></p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button className="font-bold" onClick={onConfirm}>Start Negotiation</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DealRoomView({ deal, onBack }: any) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 bg-white p-6 rounded-xl border shadow-sm">
        <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full"><ArrowLeft className="h-5 w-5" /></Button>
        <div>
          <h1 className="text-xl font-bold">{deal.commodity}</h1>
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">#{deal.id.split('_')[1].toUpperCase()}</p>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-sm font-bold uppercase">Activity Feed</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {deal.history?.map((h: any, i: number) => (
              <div key={i} className="flex gap-4 items-start">
                <div className="h-2 w-2 rounded-full bg-primary mt-1.5" />
                <div>
                  <p className="text-xs font-bold text-slate-900">{h.action}</p>
                  <p className="text-[10px] text-muted-foreground">{h.desc}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm font-bold uppercase">Liquidity Custody</CardTitle></CardHeader>
          <CardContent className="text-center py-10 space-y-4">
            <Wallet className="h-10 w-10 text-primary mx-auto" />
            <h2 className="text-3xl font-bold">${deal.amount?.toLocaleString()} <span className="text-sm text-muted-foreground">USDC</span></h2>
            <Button className="w-full font-bold rounded-full">Authorize Fund Release</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
