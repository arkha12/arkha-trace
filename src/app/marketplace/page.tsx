'use client';

import React, { useState, useMemo } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collectionGroup, doc } from 'firebase/firestore';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Store, 
  Zap, 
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
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Info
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
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

// Mock indices for the Market Snapshot
const MARKET_INDICES = [
  { name: 'Steel Index', value: '$812.50', change: '+1.2%', up: true, unit: 'MT' },
  { name: 'HRC Index', value: '$768.20', change: '-0.5%', up: false, unit: 'MT' },
  { name: 'Crude Oil WTI', value: '$83.40', change: '+2.4%', up: true, unit: 'bbl' },
  { name: 'Copper LME', value: '$8,920.00', change: '+0.8%', up: true, unit: 'ton' },
];

export default function MarketplacePage() {
  const { user } = useUser();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const router = useRouter();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [commodityFilter, setCommodityFilter] = useState('ALL');

  // Using collectionGroup to get listings from all organizations
  // Note: This requires a composite index if filtered in query, 
  // but for MVP we fetch and filter client-side.
  const listingsRef = useMemoFirebase(() => collectionGroup(firestore, 'listings'), [firestore]);
  const { data: listings, isLoading } = useCollection(listingsRef);

  // Fallback mock data if DB is empty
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
      },
      { 
        id: '3', 
        commodity: 'Crude Oil', 
        grade: 'Maya Heavy', 
        price: 74, 
        unit: 'BBL', 
        moq: 5000, 
        originPort: 'Dos Bocas', 
        supplierCountry: 'Mexico',
        incoterm: 'FOB',
        leadTime: '30d', 
        trustScore: 99,
        verification: 'Full Audit',
        signal: 'LIMITED STOCK'
      },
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

  const handleOpenDealRoom = (listing: any) => {
    if (!user) {
      toast({ title: "Acceso Requerido", description: "Inicia sesión para abrir una Deal Room." });
      return;
    }
    
    // In a real app, we'd fetch the buyer's orgId from their profile
    const dealId = `deal_${Math.random().toString(36).substring(2, 9)}`;
    const buyerOrgId = 'YOUR_ORG_ID'; // This should come from profile
    
    toast({
      title: "Abriendo Deal Room...",
      description: `Iniciando negociación para ${listing.commodity}.`,
    });
    
    // Redirect logic would go here
    // router.push(`/operations/${dealId}`);
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-8">
          
          {/* Header & Global Search */}
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="h-10 w-10 text-slate-400" />
              <div className="space-y-1">
                <h1 className="text-4xl font-black tracking-tighter text-slate-900 leading-none">Commodity Terminal</h1>
                <p className="text-slate-500 font-medium">Global B2B Trading Hub</p>
              </div>
            </div>
            
            <div className="flex-1 max-w-xl w-full flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <Input 
                  className="h-12 pl-12 rounded-2xl bg-white border-none shadow-sm font-medium" 
                  placeholder="Search by commodity, grade or supplier..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Button className="h-12 px-6 rounded-2xl font-black shadow-lg">POST LISTING</Button>
            </div>
          </header>

          {/* Market Snapshot */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {MARKET_INDICES.map((index) => (
              <Card key={index.name} className="rounded-3xl border-none shadow-sm bg-white p-5 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{index.name}</span>
                  {index.up ? <TrendingUp className="h-4 w-4 text-emerald-500" /> : <TrendingDown className="h-4 w-4 text-rose-500" />}
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-black text-slate-900">{index.value}</span>
                  <span className="text-[9px] font-bold text-slate-400 uppercase">/ {index.unit}</span>
                </div>
                <div className={`text-xs font-bold ${index.up ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {index.change} <span className="text-slate-300 font-normal">24h</span>
                </div>
              </Card>
            ))}
          </section>

          {/* Advanced Filters */}
          <section className="bg-white p-4 rounded-[32px] shadow-sm flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2 text-slate-400 px-2">
              <Filter className="h-4 w-4" />
              <span className="text-xs font-black uppercase">Filters</span>
            </div>
            
            <Select value={commodityFilter} onValueChange={setCommodityFilter}>
              <SelectTrigger className="w-[180px] h-10 rounded-xl border-slate-100 bg-slate-50 text-xs font-bold">
                <SelectValue placeholder="Commodity Type" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="ALL">All Commodities</SelectItem>
                <SelectItem value="STEEL">Steel & Metals</SelectItem>
                <SelectItem value="OIL">Oil & Gas</SelectItem>
                <SelectItem value="ALUMINUM">Aluminum</SelectItem>
              </SelectContent>
            </Select>

            <Select defaultValue="ALL">
              <SelectTrigger className="w-[160px] h-10 rounded-xl border-slate-100 bg-slate-50 text-xs font-bold">
                <SelectValue placeholder="Origin Port" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="ALL">Any Port</SelectItem>
                <SelectItem value="MX">Manzanillo, MX</SelectItem>
                <SelectItem value="US">Houston, US</SelectItem>
                <SelectItem value="CN">Shanghai, CN</SelectItem>
              </SelectContent>
            </Select>

            <div className="h-8 w-px bg-slate-100 mx-2 hidden md:block" />
            
            <div className="flex gap-2">
              <Badge variant="secondary" className="bg-slate-100 text-slate-600 hover:bg-primary hover:text-white cursor-pointer transition-colors rounded-lg px-3 py-1">Incoterms</Badge>
              <Badge variant="secondary" className="bg-slate-100 text-slate-600 hover:bg-primary hover:text-white cursor-pointer transition-colors rounded-lg px-3 py-1">Verified Only</Badge>
            </div>
          </section>

          {/* Listings Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} onOpenDeal={() => handleOpenDealRoom(listing)} />
            ))}
          </div>
          
          {isLoading && (
            <div className="text-center py-20 animate-pulse">
              <TrendingUp className="h-8 w-8 text-primary mx-auto mb-4 animate-bounce" />
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Sincronizando Terminal de Mercado...</p>
            </div>
          )}
        </div>
      </SidebarInset>
    </div>
  );
}

function ListingCard({ listing, onOpenDeal }: any) {
  return (
    <Card className="rounded-[40px] border-none shadow-sm hover:shadow-2xl transition-all duration-500 bg-white group overflow-hidden flex flex-col">
      {/* Top Banner / Signal */}
      <div className="h-3 bg-primary/20 group-hover:bg-primary transition-colors" />
      
      <CardContent className="p-7 space-y-6 flex-1">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge className="bg-emerald-50 text-emerald-600 border-none text-[8px] font-black h-5 px-2">
                {listing.verification || 'VERIFIED'}
              </Badge>
              {listing.signal && (
                <span className="text-[9px] font-black text-primary animate-pulse">{listing.signal}</span>
              )}
            </div>
            <h3 className="text-xl font-black text-slate-900 tracking-tighter leading-none pt-2">
              {listing.commodity}
            </h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{listing.grade || 'Industrial Grade'}</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-black text-primary">${listing.price?.toLocaleString()}</div>
            <div className="text-[10px] font-bold text-slate-400 uppercase">/ {listing.unit}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-4 pt-4 border-t border-slate-50">
          <DetailItem icon={Anchor} label="Port of Origin" value={listing.originPort} />
          <DetailItem icon={Globe} label="Country" value={listing.supplierCountry || 'Mexico'} />
          <DetailItem icon={Briefcase} label="Incoterm" value={listing.incoterm || 'FOB'} />
          <DetailItem icon={Scale} label="Min. Order (MOQ)" value={`${listing.moq} ${listing.unit}`} />
          <DetailItem icon={Clock} label="Est. Lead Time" value={listing.leadTime} />
          <DetailItem icon={ShieldCheck} label="Trust Score" value={`${listing.trustScore}%`} highlight />
        </div>

        <div className="space-y-3 pt-4">
          <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl">
            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
            <span className="text-[10px] font-bold text-slate-600">Compliance Documents Checked</span>
          </div>
          
          <Button 
            onClick={onOpenDeal}
            className="w-full h-12 rounded-2xl font-black text-xs uppercase tracking-widest group-hover:bg-primary transition-all flex items-center justify-center gap-2"
          >
            Open Deal Room <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function DetailItem({ icon: Icon, label, value, highlight }: any) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5 text-slate-400">
        <Icon className="h-3 w-3" />
        <span className="text-[8px] font-black uppercase tracking-widest">{label}</span>
      </div>
      <p className={`text-xs font-bold ${highlight ? 'text-primary' : 'text-slate-800'}`}>{value}</p>
    </div>
  );
}
