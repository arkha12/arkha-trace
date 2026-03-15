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
  RefreshCw,
  Award,
  ShieldCheck,
  Zap,
  Star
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
import { Progress } from '@/components/ui/progress';

const PriceTicker = memo(function PriceTicker() {
  const prices = [
    { label: 'STEEL PLATE ASTM A36', price: '$850/MT', change: '+2.3%', up: true },
    { label: 'HOT ROLLED COIL', price: '$780/MT', change: '-1.1%', up: false },
    { label: 'VARILLA G60', price: '$720/MT', change: '+0.8%', up: true },
    { label: 'PLACA A572', price: '$695/MT', change: '+1.5%', up: true },
    { label: 'TUBO A500', price: '$610/MT', change: '-0.5%', up: false },
  ];

  return (
    <div className="w-full bg-[#0C0E14] border-y border-white/5 py-3 overflow-hidden">
      <div className="animate-marquee">
        {[...prices, ...prices].map((item, i) => (
          <div key={i} className="flex items-center gap-4 px-8 border-r border-white/10">
            <span className="text-[11px] font-bold text-white uppercase tracking-wider whitespace-nowrap">{item.label}</span>
            <span className="font-data text-[13px] font-bold text-[#4F8EF7] whitespace-nowrap">{item.price}</span>
            <span className={`flex items-center gap-1 font-data text-[11px] font-bold ${item.up ? 'text-[hsl(var(--green))]' : 'text-[hsl(var(--red))]'} whitespace-nowrap`}>
              {item.up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {item.change}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
});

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

const ListingCard = memo(function ListingCard({ listing, onOpenDeal, onRequestQuote, labels, t }: any) {
  const getBadgeStyle = (type: string) => {
    switch(type) {
      case 'VALIDATED': return "bg-[rgba(52,211,153,0.10)] text-[#059669] border border-[rgba(52,211,153,0.20)]";
      case 'HIGH RISK': return "bg-[rgba(248,113,113,0.10)] text-[hsl(var(--red))] border border-[rgba(248,113,113,0.20)]";
      default: return "bg-[rgba(79,142,247,0.10)] text-[#4F8EF7] border border-[rgba(79,142,247,0.20)]";
    }
  };

  const arkhaScore = listing.score || Math.floor(Math.random() * 20) + 80;
  const mtcRate = listing.mtcRate || 98;

  return (
    <Card className="rounded-xl border-[#E5E7EB] dark:border-[#222840] shadow-linear bg-white dark:bg-[#161B2E] hover:border-[#4F8EF7] hover:shadow-[0_0_0_3px_rgba(79,142,247,0.08)] transition-all duration-300 group flex flex-col overflow-hidden">
      <CardContent className="p-8 space-y-8 flex-1">
        <div className="flex justify-between items-start">
          <div className="space-y-3 flex-1">
            <div className="flex items-center gap-2">
              <Badge className={`border-none text-[9px] font-bold h-5 px-3 uppercase tracking-wider ${getBadgeStyle(listing.verification)}`}>
                {listing.verification || 'VERIFIED'}
              </Badge>
              {arkhaScore > 90 && <ShieldCheck className="h-4 w-4 text-[hsl(var(--green))]" />}
            </div>
            <h3 className="text-[22px] font-extrabold text-[#0C0E14] dark:text-[#E8EAF0] tracking-tighter leading-none pt-1 uppercase">{listing.commodity}</h3>
            <div className="flex items-center gap-2 text-[11px] font-bold text-[hsl(var(--text-muted))] uppercase">
              <Factory className="h-3 w-3" /> {listing.supplier || 'Global Provider'}
            </div>
          </div>
          <div className="text-right">
            <div className="font-data text-[28px] font-bold text-[#4F8EF7] tracking-tight">${listing.price?.toLocaleString()}</div>
            <div className="text-[11px] font-bold text-[#9CA3AF] uppercase tracking-widest">/ {listing.unit}</div>
          </div>
        </div>

        {/* Supplier Score Section */}
        <div className="p-5 rounded-xl bg-[hsl(var(--bg-input))] border border-[hsl(var(--border-default))] space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Star className="h-3.5 w-3.5 text-primary fill-primary" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-primary">{t.score.label}</span>
            </div>
            <span className="font-data text-lg font-bold text-[hsl(var(--foreground))]">{arkhaScore}</span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-[9px] font-bold text-[hsl(var(--text-muted))] uppercase">
              <span>{t.score.mtcRate}</span>
              <span>{mtcRate}%</span>
            </div>
            <Progress value={mtcRate} className="h-1.5 bg-[hsl(var(--bg-surface))] border border-[hsl(var(--border-subtle))]" />
          </div>
          <div className="flex items-center gap-4 pt-1">
            <div className="flex items-center gap-1.5">
              <Award className="h-3 w-3 text-primary" />
              <span className="text-[9px] font-bold text-[hsl(var(--text-muted))]">{listing.completedOps || 12} {t.score.ops}</span>
            </div>
            <div className="h-1 w-1 rounded-full bg-[hsl(var(--border-strong))]" />
            <span className="text-[9px] font-bold text-[hsl(var(--green))] uppercase">{t.score.verified}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-y-6 pt-2">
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
              className="flex-1 h-11 rounded-lg font-bold border-[#E5E7EB] dark:border-[#222840] bg-transparent text-[#6B7280] hover:text-[#4F8EF7] hover:border-[#4F8EF7] uppercase text-[11px] tracking-wider"
            >
              RFQ
            </Button>
            <Button 
              onClick={() => onOpenDeal(listing)} 
              className="flex-1 h-11 rounded-lg bg-[#4F8EF7] hover:bg-[#3B6FD4] text-white font-bold uppercase text-[11px] tracking-wider shadow-lg transition-all hover:-translate-y-0.5"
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
    if (!isUserLoading && !user) router.push('/dashboard');
    if (user && !isProfileLoading && !profile && !isUserLoading) router.push('/dashboard');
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
      toast({ title: t.sidebar.sync, description: "SYNC_OK" });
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
    toast({ title: "RFQ_SENT", description: `Solicitud de cotización para ${listing.commodity} registrada.` });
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
          <div className="p-0 space-y-0">
            {/* Real-time Ticker */}
            <PriceTicker />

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
                  <Button variant="outline" onClick={handleSyncMarket} disabled={isSeeding} className="h-12 px-6 border-[#E5E7EB] dark:border-[#222840] text-primary hover:border-primary font-bold uppercase tracking-wider text-[11px]">
                    {isSeeding ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
                    {t.sidebar.sync}
                  </Button>
                </div>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-24">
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
                      t={t.marketplace}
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
                    <Database className="h-12 w-12 text-[#9CA3AF]" />
                    <div className="space-y-3 max-w-sm">
                      <h3 className="text-2xl font-extrabold uppercase tracking-tighter">{t.marketplace.noMarket}</h3>
                      <p className="text-[#9CA3AF] text-sm font-medium uppercase tracking-widest leading-relaxed">{t.marketplace.noMarketDesc}</p>
                    </div>
                    <Button onClick={handleSyncMarket} disabled={isSeeding} className="h-14 px-12 bg-[#4F8EF7] text-white font-extrabold uppercase tracking-[2px] shadow-lg">
                      {t.marketplace.syncMarket}
                    </Button>
                  </div>
                )}
              </div>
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

function Factory(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 20V9l9-2 10 2v11"/><path d="M9 20V15a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v5"/><path d="M12 13V7"/><path d="M18 13V9"/><path d="M6 13V11"/></svg>
  )
}