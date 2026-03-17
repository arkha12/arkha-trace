
'use client';

import React, { useState, useMemo, memo } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger, SidebarProvider } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Globe, 
  Search, 
  Filter, 
  Plus, 
  Loader2, 
  CheckCircle2, 
  Building2, 
  MapPin, 
  Package, 
  Star,
  ChevronRight,
  ShieldCheck,
  Zap,
  ArrowRight
} from 'lucide-react';
import { useLanguage } from '@/components/language-context';
import { NetworkRegistrationModal } from '@/components/network-registration-modal';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

export default function NetworkPage() {
  const { user } = useUser();
  const { firestore } = useFirebase();
  const { t } = useLanguage();
  const router = useRouter();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [filters, setFilters] = useState({ country: '', category: '', minScore: 0 });

  const networkRef = useMemoFirebase(() => collection(firestore, 'network'), [firestore]);
  const { data: network, isLoading } = useCollection(networkRef);

  const filteredNetwork = useMemo(() => {
    if (!network) return [];
    return network.filter(comp => {
      const matchesSearch = 
        comp.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
        comp.pais.toLowerCase().includes(searchQuery.toLowerCase()) ||
        comp.commodities.some((c: string) => c.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesCountry = !filters.country || comp.pais === filters.country;
      const matchesScore = comp.score >= filters.minScore;

      return matchesSearch && matchesCountry && matchesScore;
    });
  }, [network, searchQuery, filters]);

  if (!user) return null;

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
        <AppSidebar />
        <SidebarInset className="flex-1 overflow-auto">
          <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-12">
            
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8">
              <div className="flex items-start gap-6">
                <SidebarTrigger className="h-10 w-10 text-[hsl(var(--text-secondary))] hover:text-primary mt-1" />
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <h1 className="text-[32px] font-extrabold tracking-tighter text-[hsl(var(--foreground))] uppercase leading-none">{t.network.title}</h1>
                    <Badge className="bg-primary text-white font-bold text-[10px] h-6 px-3 tracking-widest">BETA</Badge>
                  </div>
                  <p className="text-[hsl(var(--text-secondary))] font-bold text-sm italic opacity-60 uppercase tracking-[2px]">{t.network.subtitle}</p>
                </div>
              </div>
              
              <Button 
                onClick={() => setIsRegisterOpen(true)}
                className="h-12 px-8 bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wider text-xs shadow-lg shadow-primary/20"
              >
                <Plus className="h-4 w-4 mr-2" /> {t.network.registerBtn}
              </Button>
            </header>

            <div className="flex flex-wrap gap-4 relative">
              <div className="flex-1 min-w-[300px] relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[hsl(var(--text-muted))]" />
                <Input 
                  className="h-12 pl-12 rounded-xl bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] font-medium uppercase text-[11px] tracking-wider" 
                  placeholder={t.network.search}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <FilterButton label={t.network.filters.country} icon={Globe} />
                <FilterButton label={t.network.filters.category} icon={Package} />
                <FilterButton label={t.network.filters.minScore} icon={Star} />
              </div>
            </div>

            {isLoading ? (
              <div className="py-32 flex flex-col items-center gap-4 opacity-40">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="font-data text-[11px] font-bold uppercase tracking-[3px]">{t.common.syncing}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-24">
                {filteredNetwork.map((comp) => (
                  <CompanyCard key={comp.id} comp={comp} t={t.network.card} />
                ))}
              </div>
            )}
          </div>
        </SidebarInset>
      </div>

      <NetworkRegistrationModal 
        isOpen={isRegisterOpen} 
        onClose={() => setIsRegisterOpen(false)} 
        userId={user.uid}
      />
    </SidebarProvider>
  );
}

const FilterButton = memo(function FilterButton({ label, icon: Icon }: any) {
  return (
    <Button variant="outline" className="h-12 px-6 border-[hsl(var(--border-default))] bg-[hsl(var(--bg-surface))] text-[hsl(var(--text-secondary))] font-bold text-[10px] uppercase tracking-widest rounded-xl hover:border-primary transition-all">
      <Icon className="h-4 w-4 mr-2" /> {label}
    </Button>
  );
});

const CompanyCard = memo(function CompanyCard({ comp, t }: any) {
  const router = useRouter();
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-[hsl(var(--green))] border-[hsl(var(--green))]/20 bg-[hsl(var(--green))]/5';
    if (score >= 50) return 'text-primary border-primary/20 bg-primary/5';
    return 'text-[hsl(var(--text-muted))] border-[hsl(var(--border-default))] bg-[hsl(var(--bg-input))]';
  };

  return (
    <Card className="rounded-xl border border-[hsl(var(--border-default))] shadow-linear hover:border-primary/40 transition-all duration-300 bg-[hsl(var(--bg-elevated))] group overflow-hidden flex flex-col">
      <CardContent className="p-8 space-y-8 flex-1">
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            <h3 className="text-xl font-extrabold text-[hsl(var(--foreground))] uppercase tracking-tight group-hover:text-primary transition-colors leading-tight">{comp.nombre}</h3>
            <div className="flex items-center gap-2 text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-wider">
              <MapPin className="h-3 w-3" /> {comp.ciudad}, {comp.pais}
            </div>
          </div>
          <div className={cn("px-3 py-1.5 rounded-lg border font-data text-sm font-bold flex flex-col items-center", getScoreColor(comp.score))}>
            <span>{comp.score}</span>
            <span className="text-[7px] uppercase tracking-widest mt-0.5 opacity-60">SCORE</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {comp.commodities.slice(0, 3).map((comm: string, idx: number) => (
            <Badge key={idx} variant="outline" className="bg-[hsl(var(--bg-surface))] border-[hsl(var(--border-subtle))] text-[9px] font-bold uppercase px-2 h-5">
              {comm}
            </Badge>
          ))}
          {comp.commodities.length > 3 && (
            <Badge variant="outline" className="text-[9px] font-bold h-5">+{comp.commodities.length - 3}</Badge>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 py-4 border-y border-[hsl(var(--border-subtle))]">
          <div className="space-y-1">
            <p className="text-[9px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">{t.completedOps}</p>
            <p className="font-data text-lg font-bold text-[hsl(var(--foreground))]">{comp.operacionesCompletadas}</p>
          </div>
          <div className="space-y-1">
            <p className="text-[9px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">{t.docsRate}</p>
            <p className="font-data text-lg font-bold text-primary">{comp.docsAprobados}%</p>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <Badge className={cn(
            "text-[9px] font-bold uppercase tracking-widest px-3 h-6",
            comp.verificado ? "bg-[hsl(var(--green))]/10 text-[hsl(var(--green))] border-none" : "bg-slate-500/10 text-slate-500 border-none"
          )}>
            {comp.verificado ? <ShieldCheck className="h-3 w-3 mr-1.5" /> : null}
            {comp.verificado ? t.verified : t.pending}
          </Badge>
          <div className="flex gap-2">
            <Button 
              variant="ghost" 
              onClick={() => router.push(`/network/${comp.id}`)}
              className="h-9 px-4 text-primary font-bold text-[10px] uppercase hover:bg-primary/5 rounded-lg"
            >
              {t.viewProfile}
            </Button>
          </div>
        </div>
      </CardContent>
      <div className="p-4 bg-[hsl(var(--bg-surface))] border-t border-[hsl(var(--border-subtle))]">
        <Button className="w-full h-10 bg-[hsl(var(--bg-input))] text-[hsl(var(--text-secondary))] border border-[hsl(var(--border-default))] hover:bg-primary hover:text-white hover:border-primary font-bold text-[10px] uppercase tracking-widest transition-all">
          {t.contact} <Zap className="h-3 w-3 ml-2" />
        </Button>
      </div>
    </Card>
  );
});
