
'use client';

import { useUser, useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Handshake, ArrowLeft, Plus, Filter, Search, ChevronRight, Circle } from "lucide-react";
import Link from 'next/link';

export default function OperationsPage() {
  const { user } = useUser();
  const { firestore } = useFirebase();
  const { data: profile } = useDoc(useMemoFirebase(() => user ? doc(firestore, 'userProfiles', user.uid) : null, [user, firestore]));

  const dealsRef = useMemoFirebase(() => {
    if (!profile?.orgId) return null;
    return collection(firestore, 'organizations', profile.orgId, 'deals');
  }, [firestore, profile?.orgId]);

  const { data: deals, isLoading } = useCollection(dealsRef);

  return (
    <div className="min-h-screen bg-slate-50 p-10">
      <div className="max-w-6xl mx-auto space-y-10">
        <header className="flex justify-between items-center">
          <div className="space-y-1">
            <Link href="/" className="flex items-center text-slate-400 hover:text-primary font-bold text-sm gap-2 transition-colors mb-4">
              <ArrowLeft className="h-4 w-4" /> Dashboard
            </Link>
            <h1 className="text-4xl font-black tracking-tighter text-slate-900">Trade Deal Rooms</h1>
            <p className="text-slate-500 font-medium">Gestión centralizada de operaciones comerciales.</p>
          </div>
          <Button className="rounded-2xl h-14 px-8 font-black shadow-lg flex gap-3">
            <Plus className="h-5 w-5" /> Iniciar Trato
          </Button>
        </header>

        <div className="flex gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input className="w-full h-14 pl-12 pr-4 bg-white border-none rounded-2xl shadow-sm text-sm font-medium focus:ring-2 focus:ring-primary outline-none transition-all" placeholder="Buscar por ID de trato, empresa o commodity..." />
          </div>
          <Button variant="outline" className="h-14 w-14 rounded-2xl border-none shadow-sm">
            <Filter className="h-5 w-5" />
          </Button>
        </div>

        <div className="space-y-4">
          {isLoading ? (
            <div className="flex flex-col items-center py-20 gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Sincronizando operaciones...</p>
            </div>
          ) : deals && deals.length > 0 ? (
            deals.map((deal) => (
              <DealRow key={deal.id} deal={deal} />
            ))
          ) : (
            <Card className="rounded-[40px] border-dashed border-2 border-slate-200 bg-transparent p-20 text-center">
              <Handshake className="h-12 w-12 text-slate-300 mx-auto mb-6" />
              <p className="text-slate-400 font-bold italic">No hay operaciones activas en este momento.</p>
              <Button variant="link" className="mt-4 font-black text-primary uppercase text-xs tracking-widest">Crear mi primera orden</Button>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function DealRow({ deal }: any) {
  const statusColors: any = {
    NEGOTIATION: 'bg-amber-100 text-amber-600',
    FUNDED: 'bg-emerald-100 text-emerald-600',
    SHIPPING: 'bg-blue-100 text-blue-600',
    SETTLED: 'bg-slate-100 text-slate-600',
  };

  return (
    <Link href={`/operations/${deal.id}`}>
      <Card className="rounded-3xl border-none shadow-sm hover:shadow-xl transition-all duration-300 bg-white group cursor-pointer overflow-hidden">
        <div className="flex items-center p-6 gap-6">
          <div className="h-16 w-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-primary group-hover:text-white transition-all">
            <Handshake className="h-8 w-8" />
          </div>
          
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <span className="text-sm font-black text-slate-900 tracking-tight">#{deal.id.substring(0, 8).toUpperCase()}</span>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${statusColors[deal.status] || 'bg-slate-100 text-slate-500'}`}>
                {deal.status}
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 group-hover:text-primary transition-colors">Operación de Commodity Verificada</h3>
            <p className="text-xs text-slate-500 font-medium">Actualizado hace 2 horas</p>
          </div>

          <div className="text-right">
            <p className="text-xl font-black text-slate-900">${deal.amount?.toLocaleString()}</p>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Valor de Trato</p>
          </div>

          <ChevronRight className="h-6 w-6 text-slate-200 group-hover:text-primary transition-colors" />
        </div>
      </Card>
    </Link>
  );
}
