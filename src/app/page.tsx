'use client';

import React from 'react';
import { Button } from "@/components/ui/button";
import { Zap, Handshake, ShieldCheck, Wallet, Store, ArrowRight, Mail } from "lucide-react";
import Link from 'next/link';
import { useLanguage } from '@/components/language-context';

export default function LandingPage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-[#060608] text-white selection:bg-primary/30 font-sans overflow-x-hidden">
      {/* Background Decor */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
      </div>

      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-[#060608]/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 bg-primary rounded-md flex items-center justify-center shadow-[0_0_20px_rgba(79,142,247,0.4)]">
              <Zap className="h-6 w-6 text-white" />
            </div>
            <span className="text-2xl font-extrabold tracking-tighter uppercase">arkha.</span>
          </div>
          <Link href="/dashboard">
            <Button variant="ghost" className="text-[12px] font-bold uppercase tracking-widest hover:bg-white/5 px-6">
              {t.landing.hero.accessBtn}
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-48 pb-32 px-6 overflow-hidden">
        <div className="max-w-6xl mx-auto text-center space-y-12 relative z-10">
          <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-primary/10 border border-primary/20 animate-in fade-in slide-in-from-bottom-4">
            <div className="h-2 w-2 bg-primary rounded-full pulse-dot" />
            <span className="text-[11px] font-bold text-primary uppercase tracking-[3px]">ARKHA NUCLEUS v2.5 — ENTERPRISE GRADE</span>
          </div>
          
          <h1 className="text-[52px] md:text-[88px] font-extrabold tracking-tight leading-[1.05] animate-in fade-in slide-in-from-bottom-6 duration-700">
            {t.landing.hero.tagline}
          </h1>
          
          <p className="text-[18px] md:text-[24px] text-white/50 font-medium max-w-3xl mx-auto uppercase tracking-wide leading-relaxed animate-in fade-in slide-in-from-bottom-8 duration-1000">
            {t.landing.hero.subtitle}
          </p>

          <div className="flex flex-col sm:flex-row gap-6 justify-center pt-12 animate-in fade-in slide-in-from-bottom-10 duration-1000">
            <Link href="mailto:hugo.ontiveros@arkha.lat">
              <Button className="h-16 px-12 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl uppercase tracking-[3px] text-sm shadow-[0_20px_50px_rgba(79,142,247,0.3)] w-full sm:w-auto transition-all hover:scale-105">
                {t.landing.hero.demoBtn} <ArrowRight className="ml-3 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="outline" className="h-16 px-12 border-white/10 bg-white/5 hover:bg-white/10 text-white font-bold rounded-xl uppercase tracking-[3px] text-sm w-full sm:w-auto transition-all hover:border-primary/40">
                {t.landing.hero.accessBtn}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-40 px-6 border-y border-white/5 bg-white/[0.01] relative">
        <div className="max-w-5xl mx-auto text-center space-y-10">
          <div className="w-16 h-1 bg-primary/40 mx-auto mb-8" />
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight uppercase text-primary mb-6">
            {t.landing.problem.title}
          </h2>
          <p className="text-2xl md:text-5xl font-extrabold text-white/90 leading-tight tracking-tight uppercase">
            {t.landing.problem.text}
          </p>
          <div className="w-16 h-1 bg-primary/40 mx-auto mt-8" />
        </div>
      </section>

      {/* Modules Grid */}
      <section className="py-40 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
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
      <section className="py-40 px-6 bg-primary/5 border-t border-white/5 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
        <div className="max-w-4xl mx-auto text-center space-y-12">
          <div className="space-y-6">
            <h2 className="text-4xl md:text-6xl font-extrabold tracking-tight uppercase">
              {t.landing.cta.title}
            </h2>
          </div>
          <Link href="mailto:hugo.ontiveros@arkha.lat">
            <Button className="h-20 px-16 bg-primary hover:bg-primary/90 text-white font-extrabold rounded-2xl uppercase tracking-[4px] text-base shadow-[0_25px_60px_rgba(79,142,247,0.3)] transition-all hover:scale-110 active:scale-95">
              {t.landing.cta.btn}
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-24 px-6 border-t border-white/5 bg-[#030305]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-12">
          <div className="space-y-6 text-center md:text-left">
            <div className="flex items-center gap-3 justify-center md:justify-start">
              <Zap className="h-6 w-6 text-primary" />
              <span className="text-2xl font-bold uppercase tracking-tighter">arkha.</span>
            </div>
            <div className="space-y-2">
              <p className="text-[12px] font-bold text-white/40 uppercase tracking-[3px]">
                ARKHA INDUSTRIAL TECHNOLOGIES © 2026
              </p>
              <p className="text-[11px] font-medium text-white/20 uppercase tracking-widest">
                Global Infrastructure for Commodities
              </p>
            </div>
          </div>
          <div className="text-center md:text-right space-y-4">
            <Link href="mailto:hugo.ontiveros@arkha.lat" className="text-[12px] font-bold text-white/40 hover:text-primary uppercase tracking-[2px] flex items-center justify-center md:justify-end gap-3 transition-colors">
              <Mail className="h-4 w-4" /> hugo.ontiveros@arkha.lat
            </Link>
            <p className="text-[11px] font-medium text-white/20 uppercase tracking-widest">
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
    <div className="p-12 rounded-3xl border border-white/5 bg-white/[0.02] hover:border-primary/30 transition-all group flex flex-col h-full hover:bg-white/[0.04] shadow-xl hover:shadow-primary/5">
      <div className="h-16 w-16 rounded-2xl bg-white/5 flex items-center justify-center mb-10 border border-white/10 group-hover:bg-primary group-hover:border-primary group-hover:shadow-[0_0_30px_rgba(79,142,247,0.6)] transition-all duration-500">
        <Icon className="h-8 w-8 text-white group-hover:text-white transition-colors" />
      </div>
      <h3 className="text-2xl font-bold uppercase tracking-tight mb-6 group-hover:text-primary transition-colors">
        {title}
      </h3>
      <p className="text-[16px] text-white/40 leading-relaxed font-medium group-hover:text-white/60 transition-colors">
        {desc}
      </p>
    </div>
  );
}
