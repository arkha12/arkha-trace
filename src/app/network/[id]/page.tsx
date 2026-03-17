
'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Building2, 
  MapPin, 
  Globe, 
  ShieldCheck, 
  ArrowLeft, 
  Zap, 
  Calendar, 
  FileCheck, 
  Package,
  ExternalLink,
  Loader2
} from 'lucide-react';
import { useLanguage } from '@/components/language-context';
import { DealWizard } from '@/components/deal-wizard';

export default function CompanyProfilePage() {
  const { id } = useParams();
  const { user } = useUser();
  const { firestore } = useFirebase();
  const router = useRouter();
  const { t } = useLanguage();
  
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  const companyRef = useMemoFirebase(() => id ? doc(firestore, 'network', id as string) : null, [firestore, id]);
  const { data: company, isLoading } = useDoc(companyRef);

  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [user?.uid, firestore]);
  const { data: userProfile } = useDoc(profileRef);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[hsl(var(--bg-base))] gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="font-data text-[11px] font-bold text-primary uppercase tracking-[3px]">SYNCING_NODE</p>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[hsl(var(--bg-base))] gap-6">
        <h1 className="text-2xl font-extrabold uppercase">PROFILE_NOT_FOUND</h1>
        <Button onClick={() => router.push('/network')} variant="outline">BACK TO NETWORK</Button>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
        <AppSidebar />
        <SidebarInset className="flex-1 overflow-auto">
          <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-12">
            
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
              <div className="flex items-center gap-8">
                <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-lg h-10 w-10 hover:bg-primary/5 text-primary">
                  <ArrowLeft className="h-6 w-6" />
                </Button>
                <div className="space-y-2">
                  <div className="flex items-center gap-4">
                    <h1 className="text-[32px] font-extrabold tracking-tighter text-[hsl(var(--foreground))] uppercase leading-none">{company.nombre}</h1>
                    {company.verificado && (
                      <Badge className="bg-[hsl(var(--green))]/10 text-[hsl(var(--green))] border-none h-6 px-3 font-bold uppercase tracking-widest text-[9px]">
                        <ShieldCheck className="h-3 w-3 mr-1.5" /> VERIFICADO
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-[hsl(var(--text-secondary))] font-bold text-[11px] uppercase tracking-widest">
                    <div className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {company.ciudad}, {company.pais}</div>
                    <span className="opacity-20">•</span>
                    <div className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> {t.network.profile.memberSince}: {new Date(company.createdAt).toLocaleDateString()}</div>
                  </div>
                </div>
              </div>
              <Button 
                onClick={() => setIsWizardOpen(true)}
                className="h-14 px-10 bg-primary hover:bg-primary/90 text-white font-extrabold uppercase tracking-[2px] shadow-2xl rounded-xl"
              >
                {t.network.profile.startDeal} <ArrowRight className="ml-3 h-5 w-5" />
              </Button>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-8 space-y-10">
                <Card className="rounded-2xl border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-elevated))] p-10">
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <h3 className="text-xs font-bold text-[hsl(var(--text-muted))] uppercase tracking-[3px]">ACERCA DE</h3>
                      <p className="text-[16px] text-[hsl(var(--text-secondary))] leading-relaxed font-medium">
                        {company.descripcion || "Sin descripción proporcionada."}
                      </p>
                    </div>
                    
                    <div className="space-y-4">
                      <h3 className="text-xs font-bold text-[hsl(var(--text-muted))] uppercase tracking-[3px]">COMMODITIES OPERADOS</h3>
                      <div className="flex flex-wrap gap-3">
                        {company.commodities.map((comm: string, idx: number) => (
                          <div key={idx} className="px-4 py-2 rounded-xl bg-[hsl(var(--bg-input))] border border-[hsl(var(--border-default))] flex items-center gap-3">
                            <Package className="h-4 w-4 text-primary" />
                            <span className="text-[13px] font-bold uppercase text-[hsl(var(--foreground))]">{comm}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
                      <DetailRow label="RFC / TAX ID" value={company.rfc || '---'} />
                      <DetailRow label="WEBSITE" value={company.website || '---'} isLink={!!company.website} />
                    </div>
                  </div>
                </Card>

                <div className="space-y-6">
                  <h3 className="text-xs font-bold text-[hsl(var(--text-muted))] uppercase tracking-[3px] ml-2">{t.network.profile.history}</h3>
                  <div className="bg-[hsl(var(--bg-elevated))] rounded-2xl border border-[hsl(var(--border-strong))] divide-y divide-[hsl(var(--border-subtle))] overflow-hidden">
                    {[1, 2, 3].map((_, idx) => (
                      <div key={idx} className="p-6 flex items-center justify-between group hover:bg-[hsl(var(--bg-surface))] transition-colors">
                        <div className="flex items-center gap-6">
                          <div className="h-12 w-12 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-center text-primary">
                            <Package className="h-6 w-6" />
                          </div>
                          <div>
                            <p className="text-[14px] font-bold uppercase text-[hsl(var(--foreground))]">Operación Global #{Math.floor(Math.random()*9000)+1000}</p>
                            <p className="text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest mt-1">Acero Estructural • Mar 2026</p>
                          </div>
                        </div>
                        <Badge className="bg-[hsl(var(--green))]/10 text-[hsl(var(--green))] border-none font-bold text-[9px] px-3 h-6">SETTLED</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 space-y-8">
                <Card className="rounded-2xl border-[hsl(var(--border-strong))] shadow-linear bg-[hsl(var(--bg-elevated))] overflow-hidden">
                  <div className="p-10 text-center space-y-8">
                    <h3 className="text-[11px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[4px]">ARKHA REPUTATION</h3>
                    <ScoreCircle score={company.score} />
                    <div className="space-y-6 pt-4 text-left">
                      <StatItem icon={Zap} label="Operaciones" value={company.operacionesCompletadas} />
                      <StatItem icon={FileCheck} label="Cumplimiento IA" value={`${company.docsAprobados}%`} />
                      <StatItem icon={ShieldCheck} label="Verificación" value={company.verificado ? "LEGGER CERTIFIED" : "PENDING"} />
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </SidebarInset>

        <DealWizard 
          isOpen={isWizardOpen} 
          onClose={() => setIsWizardOpen(false)} 
          orgId={userProfile?.orgId || ''} 
          initialData={{
            counterpart: company.nombre,
            commodityName: company.commodities[0]
          }}
        />
      </div>
    </SidebarProvider>
  );
}

function DetailRow({ label, value, isLink }: any) {
  return (
    <div className="space-y-1">
      <p className="text-[9px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">{label}</p>
      {isLink ? (
        <a href={value} target="_blank" rel="noopener noreferrer" className="text-[14px] font-bold text-primary hover:underline flex items-center gap-2">
          {value.replace('https://', '')} <ExternalLink className="h-3 w-3" />
        </a>
      ) : (
        <p className="text-[14px] font-bold text-[hsl(var(--foreground))]">{value}</p>
      )}
    </div>
  );
}

function StatItem({ icon: Icon, label, value }: any) {
  return (
    <div className="flex items-center justify-between group">
      <div className="flex items-center gap-3">
        <div className="h-8 w-8 rounded-lg bg-[hsl(var(--bg-input))] flex items-center justify-center border border-[hsl(var(--border-default))] group-hover:border-primary/20 transition-colors">
          <Icon className="h-4 w-4 text-primary" />
        </div>
        <span className="text-[11px] font-bold uppercase text-[hsl(var(--text-secondary))] tracking-wider">{label}</span>
      </div>
      <span className="font-data text-[14px] font-bold text-[hsl(var(--foreground))]">{value}</span>
    </div>
  );
}

function ScoreCircle({ score }: { score: number }) {
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 80 ? '#34D399' : score >= 50 ? '#4F8EF7' : '#94A3B8';

  return (
    <div className="relative h-32 w-32 flex items-center justify-center mx-auto">
      <svg className="h-32 w-32 transform -rotate-90">
        <circle cx="64" cy="64" r={radius} stroke="currentColor" strokeWidth="8" fill="transparent" className="text-[hsl(var(--bg-input))]" />
        <circle
          cx="64" cy="64" r={radius} stroke={color} strokeWidth="8" fill="transparent"
          strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center text-center">
        <span className="font-data text-3xl font-extrabold leading-none" style={{ color }}>{score}</span>
        <span className="text-[9px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-[2px] mt-1">SCORE</span>
      </div>
    </div>
  );
}
