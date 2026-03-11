'use client';

import React, { useState, useMemo, useEffect, memo } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collectionGroup, doc } from 'firebase/firestore';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Clock, 
  Scale, 
  Search, 
  TrendingUp, 
  TrendingDown, 
  Anchor, 
  Briefcase,
  ChevronRight,
  Loader2,
  Plus,
  Database,
  RefreshCw
} from "lucide-react";
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger, SidebarProvider } from '@/components/ui/sidebar';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { DealWizard } from '@/components/deal-wizard';
import { seedMarketplace } from '@/lib/seed-market';
import { useLanguage } from '@/components/language-context';

const MARKET_INDICES = [
  { name: 'Steel Index', value: '$812.50', change: '+1.2%', up: true, unit: 'MT' },
  { name: 'HRC Index', value: '$768.20', change: '-0.5%', up: false, unit: 'MT' },
  { name: 'Crude Oil WTI', value: '$83.40', change: '+2.4%', up: true, unit: 'bbl' },
  { name: 'Copper LME', value: '$8,920.00', change: '+0.8%', up: true, unit: 'ton' },
];

const DetailItem = memo(function DetailItem({ icon: Icon, label, value }: any) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2 text-[#9CA3AF]">
        <Icon className="h-3.5 w-3.5" />
        <span className="text-[10px] font-bold uppercase tracking-[1px]">{label}</span>
      </div>
      <p className="text-[14px] font-semibold text-[#374151] dark:text-[#E8EAF0] truncate">{value}</p>
    </div>
  );
});

const ListingCard = memo(function ListingCard({ listing, onOpenDeal, onRequestQuote, labels }: any) {
  const getBadgeStyle = (type: string) => {
    switch(type) {
      case 'VALIDATED':
        return "bg-[rgba(52,211,153,0.10)] text-[#059669] border border-[rgba(52,211,153,0.20)]";
      case 'COMPLIANCE CHECKED':
        return "bg-[rgba(79,142,247,0.10)] text-[#4F8EF7] border border-[rgba(79,142,247,0.20)]";
      case 'HOT':
        return "bg-[rgba(245,158,11,0.10)] text-[#D97706] border border-[rgba(245,158,11,0.20)]";
      default:
        return "bg-[rgba(79,142,247,0.10)] text-[#4F8EF7] border border-[rgba(79,142,247,0.20)]";
    }
  };

  return (
    <Card className="rounded-xl border-[#E5E7EB] dark:border-[#222840] shadow-[0_1px_3px_rgba(0,0,0,0.06)] bg-white dark:bg-[#161B2E] hover:border-[#4F8EF7] hover:shadow-[0_0_0_3px_rgba(79,142,247,0.08)] hover:-translate-y-0.5 transition-all duration-300 group overflow-hidden flex flex-col">
      <CardContent className="p-8 space-y-8 flex-1">
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Badge className={`border-none text-[11px] font-bold h-5 px-3 uppercase tracking-wider ${getBadgeStyle(listing.verification)}`}>
                {listing.verification || 'VERIFIED'}
              </Badge>
              {listing.signal && <span className="text-[11px] font-bold text-[#D97706] uppercase tracking-tight animate-pulse">{listing.signal}</span>}
            </div>
            <h3 className="text-[22px] font-extrabold text-[#0C0E14] dark:text-[#E8EAF0] tracking-tighter leading-none pt-2 uppercase">{listing.commodity}</h3>
            <p className="text-[13px] font-semibold text-[#9CA3AF] uppercase tracking-wider">{listing.grade || 'Industrial Grade'}</p>
          </div>
          <div className="text-right">
            <div className="font-data text-[28px] font-bold text-[#4F8EF7] tracking-tight">${listing.price?.toLocaleString()}</div>
            <div className="text-[11px] font-bold text-[#9CA3AF] uppercase tracking-widest">/ {listing.unit}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-y-6 pt-6 border-t border-[#F3F4F6] dark:border-[#1A1F35]">
          <DetailItem icon={Anchor} label={labels.port} value={listing.originPort} />
          <DetailItem icon={Briefcase} label={labels.incoterm} value={listing.incoterm || 'FOB'} />
          <DetailItem icon={Scale} label={labels.moq} value={`${listing.moq} ${listing.unit}`} />
          <DetailItem icon={Clock} label={labels.leadTime} value={listing.leadTime} />
        </div>

        <div className="space-y-4 pt-4 border-t border-[#F3F4F6] dark:border-[#1A1F35]">
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              onClick={() => onRequestQuote(listing)} 
              className="flex-1 h-11 rounded-lg font-bold border-[#E5E7EB] dark:border-[#222840] bg-transparent text-[#6B7280] hover:text-[#4F8EF7] hover:border-[#4F8EF7] uppercase text-[13px] tracking-wider"
            >
              RFQ
            </Button>
            <Button 
              onClick={() => onOpenDeal(listing)} 
              className="flex-1 h-11 rounded-lg bg-[#4F8EF7] hover:bg-[#3B6FD4] text-white font-bold uppercase text-[13px] tracking-wider shadow-lg transition-all hover:-translate-y-0.5"
            >
              {labels.openDeal} <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
});

export default function MarketplacePage() {
  const { user, isUserLoading } = useUser();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const router = useRouter();
  const { t } = useLanguage();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [prefilledData, setPrefilledData] = useState<any>(null);
  const [isSeeding, setIsSeeding] = useState(false);

  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [firestore, user?.uid]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/dashboard');
    }
    if (user && !isProfileLoading && !profile && !isUserLoading) {
      router.push('/dashboard');
    }
  }, [user, isUserLoading, profile, isProfileLoading, router]);

  const listingsRef = useMemoFirebase(() => {
    if (!user || isProfileLoading || !profile) return null;
    return collectionGroup(firestore, 'listings');
  }, [firestore, user, isProfileLoading, profile]);

  const { data: listings, isLoading: isListingsLoading } = useCollection(listingsRef);

  const handleSyncMarket = async () => {
    setIsSeeding(true);
    try {
      await seedMarketplace(firestore);
      toast({ title: t.sidebar.sync, description: "Inyectando commodities reales en la red ARKHA." });
    } catch (e: any) {
      toast({ variant: 'destructive', title: "Error", description: e.message });
    } finally {
      setTimeout(() => setIsSeeding(false), 2000);
    }
  };

  const filteredListings = useMemo(() => {
    if (!listings) return [];
    return listings.filter(l => {
      const matchesSearch = l.commodity.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           (l.grade?.toLowerCase().includes(searchQuery.toLowerCase())) ||
                           (l.supplier?.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesSearch;
    });
  }, [listings, searchQuery]);

  const handleOpenDeal = (listing: any) => {
    setPrefilledData({
      title: `${listing.commodity} — ${listing.supplier || "Global Provider"}`,
      commodityName: `${listing.commodity} ${listing.grade || ""}`,
      amount: (listing.price || 0) * (listing.moq || 0),
      transport: listing.incoterm === "FOB" ? "MARITIME" : "MARITIME",
      counterpart: listing.supplier || "External Supplier",
      sourceMarketplace: true,
      commodityId: listing.id
    });
    setIsWizardOpen(true);
  };

  const handleRequestQuote = (listing: any) => {
    toast({ title: "RFQ Sent", description: `Solicitud de cotización para ${listing.commodity} registrada.` });
  };

  if (isUserLoading || (user && isProfileLoading)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[hsl(var(--bg-canvas))]">
        <Loader2 className="h-10 w-10 animate-spin text-[hsl(var(--primary))]" />
        <p className="font-data text-[11px] font-bold text-[hsl(var(--primary))] uppercase tracking-[3px] mt-6">{t.common.syncing}</p>
      </div>
    );
  }

  if (!user || !profile) return null;

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-[#F4F6FA] dark:bg-[#0C0E14] overflow-hidden transition-colors duration-300">
        <AppSidebar />
        <SidebarInset className="flex-1 overflow-auto bg-transparent">
          <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-12">
            
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-10">
              <div className="flex items-start gap-6">
                <SidebarTrigger className="h-12 w-12 text-[#6B7280] hover:text-[#4F8EF7] mt-1" />
                <div className="space-y-4">
                  <h1 className="text-[32px] font-extrabold tracking-tighter text-[#0C0E14] dark:text-[#E8EAF0] uppercase">{t.marketplace.title}</h1>
                  <p className="text-[#9CA3AF] font-medium text-sm italic opacity-80 uppercase tracking-[2px]">{t.marketplace.subtitle}</p>
                </div>
              </div>
              
              <div className="flex-1 max-w-2xl w-full flex gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#9CA3AF]" />
                  <Input 
                    className="h-12 pl-12 bg-white dark:bg-[#0E1119] border-[#E5E7EB] dark:border-[#222840] text-[#0C0E14] dark:text-[#E8EAF0] focus:ring-[#4F8EF7] font-medium" 
                    placeholder={t.marketplace.search} 
                    value={searchQuery} 
                    onChange={(e) => setSearchQuery(e.target.value)} 
                  />
                </div>
                <Button onClick={() => toast({ title: "Terminal RFQ", description: "Inicia una solicitud personalizada." })} className="h-12 px-8 bg-transparent border-[#E5E7EB] dark:border-[#222840] text-[#374151] dark:text-[#E8EAF0] hover:border-[#4F8EF7] font-bold uppercase tracking-wider text-[11px]">
                  <Plus className="h-4 w-4 mr-2" /> {t.marketplace.rfq}
                </Button>
              </div>
            </header>

            <section className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {MARKET_INDICES.map((index) => (
                <Card key={index.name} className="rounded-xl border-[#E5E7EB] dark:border-[#222840] bg-white dark:bg-[#161B2E] p-6 space-y-3 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold text-[#6B7280] uppercase tracking-1.5px">{index.name}</span>
                    {index.up ? <TrendingUp className="h-4 w-4 text-[#34D399]" /> : <TrendingDown className="h-4 w-4 text-[#F87171]" />}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-data text-[22px] font-bold text-[#0C0E14] dark:text-[#E8EAF0] tracking-tight">{index.value}</span>
                    <span className="text-[10px] font-bold text-[#9CA3AF] uppercase">/ {index.unit}</span>
                  </div>
                </Card>
              ))}
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-24">
              {isListingsLoading ? (
                <div className="col-span-full py-24 flex flex-col items-center gap-4">
                  <Loader2 className="h-10 w-10 animate-spin text-[#4F8EF7]" />
                  <p className="font-data text-[11px] font-bold text-[#6B7280] uppercase tracking-[3px]">{t.common.syncing}</p>
                </div>
              ) : filteredListings.length > 0 ? (
                filteredListings.map((listing) => (
                  <ListingCard 
                    key={listing.id} 
                    listing={listing} 
                    onOpenDeal={handleOpenDeal} 
                    onRequestQuote={handleRequestQuote} 
                    labels={{
                      port: t.marketplace.details.port,
                      incoterm: t.marketplace.details.incoterm,
                      moq: t.marketplace.details.moq,
                      leadTime: t.marketplace.details.leadTime,
                      openDeal: t.marketplace.openDeal
                    }}
                  />
                ))
              ) : (
                <div className="col-span-full py-32 flex flex-col items-center justify-center text-center space-y-8 animate-in fade-in">
                  <div className="h-24 w-24 bg-white dark:bg-[#161B2E] border border-[#E5E7EB] dark:border-[#222840] rounded-3xl flex items-center justify-center shadow-2xl">
                    <Database className="h-12 w-12 text-[#9CA3AF]" />
                  </div>
                  <div className="space-y-3 max-w-sm">
                    <h3 className="text-2xl font-extrabold text-[#0C0E14] dark:text-[#E8EAF0] uppercase tracking-tighter">{t.marketplace.noMarket}</h3>
                    <p className="text-[#9CA3AF] text-sm font-medium uppercase tracking-widest leading-relaxed">{t.marketplace.noMarketDesc}</p>
                  </div>
                  <Button 
                    onClick={handleSyncMarket} 
                    disabled={isSeeding}
                    className="h-14 px-12 bg-[#4F8EF7] hover:bg-[#3B6FD4] text-white font-extrabold uppercase tracking-[2px] shadow-[0_8px_32px_rgba(79,142,247,0.3)] group transition-all hover:-translate-y-1"
                  >
                    {isSeeding ? (
                      <RefreshCw className="h-5 w-5 animate-spin mr-3" />
                    ) : (
                      <RefreshCw className="h-5 w-5 mr-3 group-hover:rotate-180 transition-transform duration-500" />
                    )}
                    {t.marketplace.syncMarket}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </SidebarInset>

        <DealWizard 
          isOpen={isWizardOpen} 
          onClose={() => setIsWizardOpen(false)} 
          orgId={profile?.orgId || ''} 
          initialData={prefilledData}
        />
      </div>
    </SidebarProvider>
  );
}
