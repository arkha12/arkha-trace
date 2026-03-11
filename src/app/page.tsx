'use client';

import React from 'react';
import { Button } from "@/components/ui/button";
import { Zap, Handshake, ShieldCheck, Wallet, Store, ArrowRight, Mail } from "lucide-react";
import Link from 'next/link';
import { useLanguage } from '@/components/language-context';

export default function LandingPage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-[#060608] text-white selection:bg-primary/30 font-sans">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-[#060608]/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 bg-primary rounded-md flex items-center justify-center shadow-[0_0_15px_rgba(79,142,247,0.3)]">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-extrabold tracking-tighter uppercase">arkha.</span>
          </div>
          <Link href="/dashboard">
            <Button variant="ghost" className="text-[11px] font-bold uppercase tracking-widest hover:bg-white/5">
              {t.landing.hero.accessBtn}
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-40 pb-20 px-6">
        <div className="max-w-5xl mx-auto text-center space-y-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 animate-in fade-in slide-in-from-bottom-4">
            <div className="h-1.5 w-1.5 bg-primary rounded-full pulse-dot" />
            <span className="text-[10px] font-bold text-primary uppercase tracking-[2px]">ARKHA NUCLEUS v2.5</span>
          </div>
          
          <h1 className="text-[40px] md:text-[72px] font-extrabold tracking-tight leading-[1.1] animate-in fade-in slide-in-from-bottom-6 duration-700">
            {t.landing.hero.tagline}
          </h1>
          
          <p className="text-[16px] md:text-[20px] text-white/60 font-medium max-w-2xl mx-auto uppercase tracking-wide leading-relaxed animate-in fade-in slide-in-from-bottom-8 duration-1000">
            {t.landing.hero.subtitle}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-10 animate-in fade-in slide-in-from-bottom-10 duration-1000">
            <Link href="mailto:hugo.ontiveros@arkha.lat">
              <Button className="h-14 px-10 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl uppercase tracking-widest shadow-2xl shadow-primary/20 w-full sm:w-auto">
                {t.landing.hero.demoBtn} <ArrowRight className="ml-3 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="outline" className="h-14 px-10 border-white/10 bg-white/5 hover:bg-white/10 text-white font-bold rounded-xl uppercase tracking-widest w-full sm:w-auto">
                {t.landing.hero.accessBtn}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-32 px-6 border-y border-white/5 bg-white/[0.01]">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <h2 className="text-2xl md:text-4xl font-extrabold tracking-tight uppercase text-primary">
            {t.landing.problem.title}
          </h2>
          <p className="text-xl md:text-3xl font-medium text-white/80 leading-snug">
            "{t.landing.problem.text}"
          </p>
        </div>
      </section>

      {/* Modules Grid */}
      <section className="py-32 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <ModuleCard 
              icon={Handshake} 
              title={t.landing.modules.deals.title} 
              desc={t.landing.modules.deals.desc} 
            />
            <ModuleCard 
              icon={ShieldCheck} 
              title={t.landing.modules.compliance.title} 
              desc={t.landing.modules.compliance.desc} 
            />
            <ModuleCard 
              icon={Wallet} 
              title={t.landing.modules.escrow.title} 
              desc={t.landing.modules.escrow.desc} 
            />
            <ModuleCard 
              icon={Store} 
              title={t.landing.modules.market.title} 
              desc={t.landing.modules.market.desc} 
            />
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-32 px-6 bg-primary/5 border-t border-white/5">
        <div className="max-w-4xl mx-auto text-center space-y-12">
          <div className="space-y-4">
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight uppercase">
              {t.landing.cta.title}
            </h2>
          </div>
          <Link href="mailto:hugo.ontiveros@arkha.lat">
            <Button className="h-16 px-12 bg-primary hover:bg-primary/90 text-white font-extrabold rounded-2xl uppercase tracking-[3px] text-sm shadow-2xl transition-all hover:scale-105">
              {t.landing.cta.btn}
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 px-6 border-t border-white/5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-10">
          <div className="space-y-4 text-center md:text-left">
            <div className="flex items-center gap-3 justify-center md:justify-start opacity-50 grayscale">
              <Zap className="h-5 w-5" />
              <span className="text-lg font-bold uppercase tracking-tighter">arkha.</span>
            </div>
            <p className="text-[11px] font-bold text-white/30 uppercase tracking-[2px]">
              ARKHA © 2026 | hugo.ontiveros@arkha.lat
            </p>
          </div>
          <div className="text-center md:text-right">
            <p className="text-[11px] font-bold text-white/40 uppercase tracking-[2px] mb-2 flex items-center justify-center md:justify-end gap-2">
              <Mail className="h-3 w-3" /> hugo.ontiveros@arkha.lat
            </p>
            <p className="text-[10px] font-medium text-white/20 uppercase tracking-widest">
              Tijuana, Baja California — México
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function ModuleCard({ icon: Icon, title, desc }: any) {
  return (
    <div className="p-10 rounded-2xl border border-white/5 bg-white/[0.02] hover:border-primary/20 transition-all group">
      <div className="h-12 w-12 rounded-xl bg-white/5 flex items-center justify-center mb-8 border border-white/10 group-hover:bg-primary/10 group-hover:border-primary/20 transition-all">
        <Icon className="h-6 w-6 text-white group-hover:text-primary transition-colors" />
      </div>
      <h3 className="text-xl font-bold uppercase tracking-tight mb-4 group-hover:text-primary transition-colors">
        {title}
      </h3>
      <p className="text-[14px] text-white/40 leading-relaxed font-medium">
        {desc}
      </p>
    </div>
  );
}
