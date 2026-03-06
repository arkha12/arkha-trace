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
    <div className="space-y-1.5">
      <div className="flex items-center gap-2 text-[hsl(var(--text-secondary))]">
        <Icon className="h-3.5 w-3.5" />
        <span className="text-[10px] font-bold uppercase tracking-[1.5px]">{label}</span>
      </div>
      <p className={`text-[13px] font-bold truncate ${highlight ? 'text-primary' : 'text-[hsl(var(--foreground))]'}`}>{value}</p>
    </div>
  );
});

const ListingCard = memo(function ListingCard({ listing, onOpenDeal, onRequestQuote }: any) {
  return (
    <Card className="rounded-xl border-[hsl(var(--border-default))] shadow-linear bg-[hsl(var(--bg-elevated))] hover:border-primary/40 transition-all duration-300 group overflow-hidden flex flex-col">
      <div className="h-1 bg-primary/10 group-hover:bg-primary transition-colors" />
      <CardContent className="p-8 space-y-8 flex-1">
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Badge className="bg-[rgba(52,211,153,0.1)] text-[hsl(var(--green))] border-none text-[10px] font-bold h-5 px-3 uppercase tracking-wider">
                {listing.verification || 'VERIFIED'}
              </Badge>
              {listing.signal && <span className="text-[11px] font-bold text-primary uppercase tracking-tight animate-pulse">{listing.signal}</span>}
            </div>
            <h3 className="text-[24px] font-extrabold text-[hsl(var(--foreground))] tracking-tighter leading-none pt-2 uppercase font-display">{listing.commodity}</h3>
            <p className="text-[11px] font-semibold text-[hsl(var(--text-secondary))] uppercase tracking-[2px]">{listing.grade || 'Industrial Grade'}</p>
          </div>
          <div className="text-right">
            <div className="font-data text-[24px] font-bold text-primary tracking-tight">${listing.price?.toLocaleString()}</div>
            <div className="text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-widest">/ {listing.unit}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-y-6 pt-6 border-t border-[hsl(var(--border-subtle))]">
          <DetailItem icon={Anchor} label="PUERTO" value={listing.originPort} />
          <DetailItem icon={Briefcase} label="INCOTERM" value={listing.incoterm || 'FOB'} />
          <DetailItem icon={Scale} label="MIN. ORDER" value={`${listing.moq} ${listing.unit}`} />
          <DetailItem icon={Clock} label="LEAD TIME" value={listing.leadTime} />
        </div>

        <div className="space-y-4 pt-4">
          <div className="flex gap-3">
            <Button variant="outline" onClick={onRequestQuote} className="flex-1 h-11 rounded-lg font-bold border-[hsl(var(--border-default))] bg-[hsl(var(--bg-surface))] text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--foreground))] uppercase text-[10px] tracking-wider">
              RFQ
            </Button>
            <Button onClick={onOpenDeal} className="flex-1 h-11 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-bold uppercase text-[10px] tracking-wider shadow-lg">
              OPEN DEAL <ChevronRight className="h-4 w-4 ml-2" />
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
      { id: '1', commodity: 'Steel Plate', grade: 'ASTM A36', price: 850, unit: 'MT', moq: 25, originPort: 'Manzanillo', incoterm: 'FOB', leadTime: '15d', trustScore: 98, verification: 'Validated', signal: 'HOT' },
      { id: '2', commodity: 'Hot Rolled Coil', grade: 'HRC SAE1006', price: 780, unit: 'MT', moq: 50, originPort: 'Altamira', incoterm: 'CIF', leadTime: '12d', trustScore: 95, verification: 'Compliance Checked' }
    ];
  }, [listings]);

  const filteredListings = useMemo(() => {
    return displayListings.filter(l => {
      const matchesSearch = l.commodity.toLowerCase().includes(searchQuery.toLowerCase()) || (l.grade?.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCommodity = commodityFilter === 'ALL' || l.commodity.toUpperCase().includes(commodityFilter);
      return matchesSearch && matchesCommodity;
    });
  }, [displayListings, searchQuery, commodityFilter]);

  if (!user || isProfileLoading || (user && !profile)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[hsl(var(--bg-base))]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="font-data text-[11px] font-bold text-primary uppercase tracking-[3px] mt-6">SYNCING TERMINAL</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden transition-colors duration-300">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto bg-[hsl(var(--bg-base))]">
        <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-12">
          
          <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-10">
            <div className="flex items-start gap-6">
              <SidebarTrigger className="h-12 w-12 text-[hsl(var(--text-secondary))] hover:text-primary mt-1" />
              <div className="space-y-4">
                <h1 className="text-[32px] font-extrabold tracking-tighter text-[hsl(var(--foreground))] uppercase font-display">Commodity Terminal</h1>
                <p className="text-[hsl(var(--text-secondary))] font-medium text-sm italic opacity-60 uppercase tracking-[2px]">Global B2B Trading Hub</p>
              </div>
            </div>
            
            <div className="flex-1 max-w-2xl w-full flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[hsl(var(--text-muted))]" />
                <Input className="h-12 pl-12 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--foreground))] focus:ring-primary font-medium" placeholder="SEARCH COMMODITIES..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              </div>
              <Button className="h-12 px-8 bg-primary hover:bg-primary/90 text-primary-foreground font-bold uppercase tracking-wider text-[11px] shadow-lg">
                <Plus className="h-4 w-4 mr-2" /> POST
              </Button>
            </div>
          </header>

          <section className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {MARKET_INDICES.map((index) => (
              <Card key={index.name} className="rounded-xl border-[hsl(var(--border-default))] bg-[hsl(var(--bg-elevated))] p-6 space-y-3 shadow-linear">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-[2px]">{index.name}</span>
                  {index.up ? <TrendingUp className="h-4 w-4 text-[hsl(var(--green))]" /> : <TrendingDown className="h-4 w-4 text-[hsl(var(--red))]" />}
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-data text-[20px] font-bold text-[hsl(var(--foreground))] tracking-tight">{index.value}</span>
                  <span className="text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase">/ {index.unit}</span>
                </div>
              </Card>
            ))}
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-24">
            {isListingsLoading ? (
              <div className="col-span-full py-24 flex flex-col items-center gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="font-data text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-[3px]">SYNCING MARKET</p>
              </div>
            ) : (
              filteredListings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} onOpenDeal={() => router.push('/operations')} onRequestQuote={() => toast({ title: "RFQ Sent", description: "Inquiry registered." })} />
              ))
            )}
          </div>
        </div>
      </SidebarInset>
    </div>
  );
}
