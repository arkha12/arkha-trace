'use client';

import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Store, Zap, ShieldCheck, Globe, Clock, Scale } from "lucide-react";
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';

export default function MarketplacePage() {
  const mockListings = [
    { id: '1', commodity: 'ASTM A36 Steel Plate', price: 850, unit: 'MT', moq: 25, origin: 'Lazaro Cardenas', leadTime: '15d', trust: 98 },
    { id: '2', commodity: 'Hot Rolled Coil (HRC)', price: 780, unit: 'MT', moq: 50, origin: 'Altamira', leadTime: '12d', trust: 95 },
    { id: '3', commodity: 'Galvanized Steel Sheet', price: 920, unit: 'MT', moq: 10, origin: 'Manzanillo', leadTime: '20d', trust: 99 },
  ];

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <div className="p-6 md:p-10 max-w-7xl mx-auto w-full space-y-10">
          <header className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="h-10 w-10 text-slate-400" />
              <div className="space-y-1">
                <h1 className="text-4xl font-black tracking-tighter text-slate-900">Commodity Terminal</h1>
                <p className="text-slate-500 font-medium">Mercado global de activos industriales verificados.</p>
              </div>
            </div>
            <Button className="rounded-2xl h-14 px-8 font-black shadow-lg">PUBLICAR LISTADO</Button>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mockListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </div>
      </SidebarInset>
    </div>
  );
}

function ListingCard({ listing }: any) {
  return (
    <Card className="rounded-[40px] border-none shadow-sm hover:shadow-2xl transition-all duration-500 bg-white group overflow-hidden">
      <div className="h-32 bg-slate-100 flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent" />
        <Zap className="h-12 w-12 text-primary/20" />
        <div className="absolute top-4 right-4 bg-white/80 backdrop-blur-md px-3 py-1 rounded-full flex items-center gap-1">
          <ShieldCheck className="h-3 w-3 text-emerald-500" />
          <span className="text-[10px] font-black text-slate-900 uppercase">Verificado</span>
        </div>
      </div>
      <CardContent className="p-8 space-y-6">
        <div>
          <h3 className="text-xl font-bold text-slate-900 tracking-tight leading-tight mb-2">{listing.commodity}</h3>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-primary">${listing.price}</span>
            <span className="text-slate-400 font-bold text-xs uppercase">/ {listing.unit}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border-y border-slate-50 py-6">
          <DetailItem icon={Globe} label="Origen" value={listing.origin} />
          <DetailItem icon={Clock} label="Lead Time" value={listing.leadTime} />
          <DetailItem icon={Scale} label="MOQ" value={`${listing.moq} ${listing.unit}`} />
          <DetailItem icon={ShieldCheck} label="Trust Score" value={`${listing.trust}%`} />
        </div>

        <Button className="w-full h-14 rounded-2xl font-black text-sm uppercase tracking-widest group-hover:bg-primary transition-all">
          Iniciar Negociación
        </Button>
      </CardContent>
    </Card>
  );
}

function DetailItem({ icon: Icon, label, value }: any) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 text-slate-400">
        <Icon className="h-3 w-3" />
        <span className="text-[9px] font-black uppercase tracking-widest">{label}</span>
      </div>
      <p className="text-xs font-bold text-slate-900">{value}</p>
    </div>
  );
}
