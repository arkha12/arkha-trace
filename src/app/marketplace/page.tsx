'use client';

import React, { useState, useMemo, useEffect, memo } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collectionGroup, doc } from 'firebase/firestore';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Store, 
  ShieldCheck, 
  Globe, 
  Clock, 
  Scale, 
  Search, 
  Filter, 
  TrendingUp, 
  TrendingDown, 
  Anchor, 
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Loader2,
  FileText,
  Plus
} from "lucide-react";
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

const MARKET_INDICES = [
  { name: 'Steel Index', value: '$812.50', change: '+1.2%', up: true, unit: 'MT' },
  { name: 'HRC Index', value: '$768.20', change: '-0.5%', up: false, unit: 'MT' },
  { name: 'Crude Oil WTI', value: '$83.40', change: '+2.4%', up: true, unit: 'bbl' },
  { name: 'Copper LME', value: '$8,920.00', change: '+0.8%', up: true, unit: 'ton' },
];

const DetailItem = memo(function DetailItem({ icon: Icon, label, value, highlight }: any) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5 text-slate-400">
        <Icon className="h-3 w-3" />
        <span className="text-[8px] font-black uppercase tracking-widest">{label}</span>
      </div>
      <p className={`text-xs font-bold truncate ${highlight ? 'text-primary' : 'text-slate-800'}`}>{value}</p>
    </div>
  );
});

const ListingCard = memo(function ListingCard({ listing, onOpenDeal, onRequestQuote }: any) {
  return (
    <Card className="rounded-[40px] border-none shadow-sm hover:shadow-2xl transition-all duration-500 bg-white group overflow-hidden flex flex-col">
      <div className="h-3 bg-primary/10 group-hover:bg-primary transition-colors duration-500" />
      <CardContent className="p-7 space-y-6 flex-1">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge className="bg-emerald-50 text-emerald-600 border-none text-[8px] font-black h-5 px-2">
                {listing.verification || 'VERIFIED'}
              </Badge>
              {listing.signal && (
                <span className="text-[9px] font-black text-primary animate-pulse tracking-tight">{listing.signal}</span>
              )}
            </div>
            <h3 className="text-xl font-black text-slate-900 tracking-tighter leading-none pt-2 group-hover:text-primary transition-colors">
              {listing.commodity}
            </h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{listing.grade || 'Industrial Grade'}</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-black text-primary tracking-tighter">${listing.price?.toLocaleString()}</div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">/ {listing.unit}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-4 pt-4 border-t border-slate-50">
          <DetailItem icon={Anchor} label="Puerto Origen" value={listing.originPort} />
          <DetailItem icon={Globe} label="País" value={listing.supplierCountry || 'Mexico'} />
          <DetailItem icon={Briefcase} label="Incoterm" value={listing.incoterm || 'FOB'} />
          <DetailItem icon={Scale} label="Pedido Mín." value={`${listing.moq} ${listing.unit}`} />
          <DetailItem icon={Clock} label="Lead Time" value={listing.leadTime} />
          <DetailItem icon={ShieldCheck} label="Trust Score" value={`${listing.trustScore}%`} highlight />
        </div>

        <div className="space-y-3 pt-4">
          <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl border border-slate-100">
            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tight">Documentación validada por IA</span>
          </div>
          
          <div className="flex gap-2">
            <Button 
              variant="outline"
              onClick={onRequestQuote}
              className="flex-1 h-12 rounded-2xl font-black text-[10px] uppercase tracking-widest border-slate-200 hover:bg-slate-50 hover:border-primary/20 transition-all"
            >
              Solicitar Cotización
            </Button>
            <Button 
              onClick={onOpenDeal}
              className="flex-1 h-12 rounded-2xl font-black text-[10px] uppercase tracking-widest group-hover:bg-primary transition-all flex items-center justify-center gap-2 shadow-lg group-hover:shadow-primary/20"
            >
              Abrir Deal Room <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
});

export default function MarketplacePage() {
  const { user } = useUser();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const router = useRouter();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [commodityFilter, setCommodityFilter] = useState('ALL');

  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [firestore, user?.uid]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  useEffect(() => {
    if (user && !isProfileLoading && !profile) {
      router.push('/');
    }
  }, [user, isProfileLoading, profile, router]);

  const listingsRef = useMemoFirebase(() => {
    if (!user || isProfileLoading || !profile) return null;
    return collectionGroup(firestore, 'listings');
  }, [firestore, user, isProfileLoading, profile]);

  const { data: listings, isLoading: isListingsLoading } = useCollection(listingsRef);

  const displayListings = useMemo(() => {
    if (listings && listings.length > 0) return listings;
    return [
      { 
        id: '1', 
        commodity: 'Steel Plate', 
        grade: 'ASTM A36', 
        price: 850, 
        unit: 'MT', 
        moq: 25, 
        originPort: 'Manzanillo', 
        supplierCountry: 'Mexico',
        incoterm: 'FOB',
        leadTime: '15d', 
        trustScore: 98,
        verification: 'Validated',
        signal: 'HOT LISTING 🔥'
      },
      { 
        id: '2', 
        commodity: 'Hot Rolled Coil', 
        grade: 'HRC SAE1006', 
        price: 780, 
        unit: 'MT', 
        moq: 50, 
        originPort: 'Altamira', 
        supplierCountry: 'Mexico',
        incoterm: 'CIF',
        leadTime: '12d', 
        trustScore: 95,
        verification: 'Compliance Checked',
        signal: 'PRICE DROP'
      }
    ];
  }, [listings]);

  const filteredListings = useMemo(() => {
    return displayListings.filter(l => {
      const matchesSearch = l.commodity.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           (l.grade?.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCommodity = commodityFilter === 'ALL' || l.commodity.toUpperCase().includes(commodityFilter);
      return matchesSearch && matchesCommodity;
    });
  }, [displayListings, searchQuery, commodityFilter]);

  const handleRequestQuote = (listing: any) => {
    toast({
      title: "Solicitud Enviada",
      description: `Se ha enviado una solicitud de cotización para ${listing.commodity} (${listing.grade}).`,
    });
  };

  const handleOpenDeal = (listing: any) => {
    toast({
      title: "Iniciando Deal",
      description: `Conectando con el proveedor de ${listing.commodity}...`,
    });
    router.push('/operations');
  };

  if (!user || isProfileLoading || (user && !profile)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-50 gap-6">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] animate-pulse">Sincronizando Terminal...</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-8">
          
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="h-10 w-10 text-slate-400" />
              <div className="space-y-1">
                <h1 className="text-4xl font-black tracking-tighter text-slate-900 leading-none">Commodity Terminal</h1>
                <p className="text-slate-500 font-medium">Global B2B Trading Hub</p>
              </div>
            </div>
            
            <div className="flex-1 max-w-2xl w-full flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <Input 
                  className="h-12 pl-12 rounded-2xl bg-white border-none shadow-sm font-medium focus:ring-2 focus:ring-primary/10 transition-all" 
                  placeholder="Buscar por commodity, grado o proveedor..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="h-12 px-6 rounded-2xl font-black border-none bg-white shadow-sm flex gap-2 text-xs uppercase tracking-widest">
                  <FileText className="h-4 w-4" /> SOLICITAR RFQ
                </Button>
                <Button className="h-12 px-6 rounded-2xl font-black shadow-lg bg-primary hover:bg-primary/90 text-xs uppercase tracking-widest">
                  <Plus className="h-4 w-4" /> POST LISTING
                </Button>
              </div>
            </div>
          </header>

          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {MARKET_INDICES.map((index) => (
              <Card key={index.name} className="rounded-3xl border-none shadow-sm bg-white p-5 space-y-2 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{index.name}</span>
                  {index.up ? <TrendingUp className="h-4 w-4 text-emerald-500" /> : <TrendingDown className="h-4 w-4 text-rose-500" />}
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-black text-slate-900 tracking-tighter">{index.value}</span>
                  <span className="text-[9px] font-bold text-slate-400 uppercase">/ {index.unit}</span>
                </div>
              </Card>
            ))}
          </section>

          <section className="bg-white p-4 rounded-[32px] shadow-sm flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2 text-slate-400 px-2 border-r border-slate-100 pr-6 mr-2">
              <Filter className="h-4 w-4" />
              <span className="text-xs font-black uppercase tracking-widest">Filtros</span>
            </div>
            
            <Select value={commodityFilter} onValueChange={setCommodityFilter}>
              <SelectTrigger className="w-[200px] h-11 rounded-xl border-none bg-slate-50 text-xs font-bold shadow-none">
                <SelectValue placeholder="Commodity Type" />
              </SelectTrigger>
              <SelectContent className="rounded-2xl border-none shadow-2xl">
                <SelectItem value="ALL" className="font-bold">Todos los Commodities</SelectItem>
                <SelectItem value="STEEL" className="font-bold">Acero y Metales</SelectItem>
                <SelectItem value="OIL" className="font-bold">Petróleo y Gas</SelectItem>
                <SelectItem value="ALUMINUM" className="font-bold">Aluminio</SelectItem>
              </SelectContent>
            </Select>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-24">
            {isListingsLoading ? (
              <div className="col-span-full py-24 flex flex-col items-center gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Sincronizando Mercado...</p>
              </div>
            ) : (
              filteredListings.map((listing) => (
                <ListingCard 
                  key={listing.id} 
                  listing={listing} 
                  onOpenDeal={() => handleOpenDeal(listing)} 
                  onRequestQuote={() => handleRequestQuote(listing)}
                />
              ))
            )}
          </div>
        </div>
      </SidebarInset>
    </div>
  );
}
