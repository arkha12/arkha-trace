'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { 
  Zap, 
  Handshake, 
  ShieldCheck, 
  Wallet, 
  Store, 
  Mail,
  Building2,
  Factory,
  Truck,
  Target,
  ChevronDown,
  LayoutDashboard,
  FileSearch,
  Lock
} from "lucide-react";
import Link from 'next/link';
import { useLanguage } from '@/components/language-context';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function LandingPage() {
  const { t } = useLanguage();
  const [isScrolled, setIsScrolled] = useState(false);
  const heroImage = PlaceHolderImages.find(img => img.id === 'landing-hero');

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[hsl(var(--bg-canvas))] text-[hsl(var(--foreground))] selection:bg-primary/30 font-sans overflow-x-hidden">
      {/* Background Hero Image with Overlay */}
      <div className="absolute top-0 left-0 w-full h-[900px] z-0 pointer-events-none overflow-hidden bg-[#060608]">
        {heroImage && (
          <Image 
            src={heroImage.imageUrl} 
            alt={heroImage.description}
            fill
            className="object-cover opacity-15 grayscale contrast-125"
            data-ai-hint={heroImage.imageHint}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#060608]/95 via-[#060608]/80 to-[hsl(var(--bg-canvas))]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-[size:64px_64px]" />
      </div>

      {/* Navigation */}
      <nav className={cn(
        "fixed top-0 w-full z-50 h-16 px-8 md:px-12 flex items-center justify-between transition-all duration-300",
        isScrolled 
          ? "bg-[#060608]/80 backdrop-blur-xl border-b border-white/10" 
          : "bg-transparent"
      )}>
        {/* Logo Section */}
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center shadow-[0_4px_15px_rgba(79,142,247,0.3)]">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-extrabold tracking-tighter uppercase text-white">arkha.</span>
        </div>

        {/* Center Links */}
        <div className="hidden md:flex items-center gap-8">
          <NavDropdown 
            label={t.nav?.solutions || "Soluciones"} 
            items={[
              { icon: Handshake, title: t.landing?.modules?.deals?.title || "Deal Rooms", desc: t.landing?.modules?.deals?.desc || "Gestiona operaciones con trazabilidad completa" },
              { icon: ShieldCheck, title: t.landing?.modules?.compliance?.title || "Compliance AI", desc: t.landing?.modules?.compliance?.desc || "Valida certificados MTC con IA" },
              { icon: Wallet, title: t.landing?.modules?.escrow?.title || "Escrow", desc: t.landing?.modules?.escrow?.desc || "Protege tus pagos hasta la entrega" },
              { icon: Store, title: t.landing?.modules?.market?.title || "Commodity Market", desc: t.landing?.modules?.market?.desc || "Encuentra proveedores verificados" },
            ]}
          />
          <NavDropdown 
            label={t.nav?.platform || "Plataforma"} 
            items={[
              { icon: LayoutDashboard, title: t.sidebar?.control || "Centro de Control", desc: t.dashboard?.liveHistoryDesc || "Dashboard en tiempo real" },
              { icon: FileSearch, title: t.sidebar?.audit || "Auditoría Universal", desc: t.audit?.subtitle || "Historial completo de operaciones" },
              { icon: Zap, title: t.sidebar?.agent || "Agente de Cumplimiento", desc: t.compliance?.subtitle || "Análisis técnico automatizado" },
            ]}
          />
          <NavDropdown 
            label={t.nav?.why || "¿Por qué ARKHA?"} 
            items={[
              { icon: Building2, title: "Nuestra Historia", desc: "Construido en Tijuana para el corredor T-MEC" },
              { icon: Lock, title: "Seguridad", desc: "Infraestructura de grado enterprise" },
              { icon: Mail, title: "Contacto", desc: "hugo.ontiveros@arkha.lat", href: "mailto:hugo.ontiveros@arkha.lat" },
            ]}
          />
        </div>

        {/* Right Buttons */}
        <div className="flex items-center gap-4">
          <Link href="mailto:hugo.ontiveros@arkha.lat" className="hidden sm:block">
            <Button variant="ghost" className="text-[12px] font-bold uppercase tracking-widest text-[#E8EAF0] hover:bg-white/10 border border-white/20 px-6 h-10">
              {t.landing?.hero?.demoBtn?.split(' ')[0] || "Solicitar Demo"}
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button className="bg-primary hover:bg-primary/90 text-white font-bold h-10 px-8 rounded-lg uppercase tracking-wider text-[12px] shadow-lg">
              {t.nav?.login?.split(' ')[0] || "Acceder"}
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-48 pb-20 px-8 z-10">
        <div className="max-w-7xl mx-auto text-center space-y-12">
          <div className="inline-flex items-center gap-2 px-6 py-1.5 rounded-full bg-primary text-white border border-primary/20 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="h-1.5 w-1.5 bg-white rounded-full animate-pulse" />
            <span className="text-[10px] font-bold uppercase tracking-[3px]">{t.landing.hero.badge}</span>
          </div>
          
          <h1 className="text-[52px] md:text-[84px] font-extrabold tracking-tighter leading-[0.95] max-w-5xl mx-auto text-white animate-in fade-in slide-in-from-bottom-6 duration-700">
            {t.landing.hero.tagline}
          </h1>
          
          <p className="text-[18px] md:text-[20px] text-[#9CA3AF] font-medium max-w-3xl mx-auto tracking-wide leading-relaxed animate-in fade-in slide-in-from-bottom-8 duration-1000">
            {t.landing.hero.subtitle}
          </p>

          <div className="flex flex-col sm:flex-row gap-6 justify-center pt-8 animate-in fade-in slide-in-from-bottom-10 duration-1000">
            <Link href="mailto:hugo.ontiveros@arkha.lat">
              <Button className="h-16 px-12 bg-primary hover:bg-primary/90 text-white font-extrabold rounded-2xl uppercase tracking-[3px] text-sm shadow-[0_20px_50px_rgba(79,142,247,0.3)] w-full sm:w-auto transition-all hover:scale-105 active:scale-95">
                {t.landing.hero.demoBtn}
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="outline" className="h-16 px-12 border-white/40 bg-transparent hover:bg-white/10 text-white font-bold rounded-2xl uppercase tracking-[3px] text-sm w-full sm:w-auto transition-all">
                {t.landing.hero.accessBtn}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="relative py-24 px-8 border-y border-[hsl(var(--border-subtle))] bg-white/40 z-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-12 md:gap-0">
          <StatItem value={t.landing.stats.vol} label={t.landing.stats.volLabel} />
          <div className="hidden md:block h-24 w-[1px] bg-[hsl(var(--border-default))]" />
          <StatItem value={t.landing.stats.time} label={t.landing.stats.timeLabel} />
          <div className="hidden md:block h-24 w-[1px] bg-[hsl(var(--border-default))]" />
          <StatItem value={t.landing.stats.acc} label={t.landing.stats.accLabel} />
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-40 px-8 bg-[#F9FAFB] relative">
        <div className="max-w-5xl mx-auto text-center space-y-12">
          <div className="inline-flex items-center gap-3 text-primary uppercase font-bold tracking-[4px] text-xs">
            <Target className="h-4 w-4" /> {t.landing.problem.title}
          </div>
          <h2 className="text-[32px] md:text-[52px] font-extrabold text-[hsl(var(--foreground))] leading-tight tracking-tighter uppercase max-w-4xl mx-auto">
            {t.landing.problem.text}
          </h2>
          <div className="h-1 w-24 bg-primary/40 mx-auto mt-12" />
        </div>
      </section>

      {/* Modules Grid */}
      <section className="py-40 px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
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

      {/* For Whom Section */}
      <section className="py-40 px-8 border-t border-[hsl(var(--border-subtle))] bg-white">
        <div className="max-w-7xl mx-auto space-y-20">
          <div className="text-center">
            <h2 className="text-[32px] font-extrabold uppercase tracking-tighter text-[hsl(var(--foreground))]">{t.landing.forWhom.title}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <PersonaCard icon={Building2} text={t.landing.forWhom.card1} />
            <PersonaCard icon={Factory} text={t.landing.forWhom.card2} />
            <PersonaCard icon={Truck} text={t.landing.forWhom.card3} />
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-40 px-8 bg-primary relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(circle_at_center,_white_1px,_transparent_1px)] bg-[size:24px_24px]" />
        <div className="max-w-4xl mx-auto text-center space-y-12 relative z-10">
          <div className="space-y-6">
            <h2 className="text-4xl md:text-6xl font-extrabold tracking-tighter uppercase text-white">
              {t.landing.cta.title}
            </h2>
            <p className="text-xl md:text-2xl text-white/80 font-bold uppercase tracking-wide">
              {t.landing.cta.subtitle}
            </p>
          </div>
          <Link href="mailto:hugo.ontiveros@arkha.lat">
            <Button className="h-20 px-16 bg-white text-primary hover:bg-white/90 font-extrabold rounded-2xl uppercase tracking-[4px] text-base shadow-2xl transition-all hover:scale-110 active:scale-95">
              {t.landing.cta.btn}
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-24 px-8 border-t border-[hsl(var(--border-subtle))] bg-[#F9FAFB]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-12">
          <div className="space-y-6 text-center md:text-left">
            <div className="flex items-center gap-3 justify-center md:justify-start">
              <Zap className="h-6 w-6 text-primary" />
              <span className="text-2xl font-bold uppercase tracking-tighter">arkha.</span>
            </div>
            <div className="space-y-2">
              <p className="text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-[3px]">
                ARKHA INDUSTRIAL TECHNOLOGIES © 2026
              </p>
              <p className="text-[10px] font-medium text-[hsl(var(--text-muted))] uppercase tracking-[2px]">
                Built in Tijuana, MX — Silicon Valley Level Infra
              </p>
            </div>
          </div>
          <div className="flex flex-col items-center md:items-end gap-6">
            <p className="text-[13px] font-bold text-[hsl(var(--text-secondary))] tracking-widest">arkha.lat</p>
            <Link href="mailto:hugo.ontiveros@arkha.lat" className="text-[12px] font-bold text-[hsl(var(--text-secondary))] hover:text-primary uppercase tracking-[2px] flex items-center gap-3 transition-colors">
              <Mail className="h-4 w-4" /> hugo.ontiveros@arkha.lat
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function NavDropdown({ label, items }: { label: string, items: any[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <div className="flex items-center gap-1.5 cursor-pointer group outline-none">
          <span className="text-[13px] font-bold uppercase tracking-widest text-[#E8EAF0] group-hover:text-primary transition-colors">
            {label}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-white/40 group-hover:text-primary transition-colors" />
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="center" 
        className="w-80 bg-[#111520] border-[#222840] p-2 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200"
      >
        {items.map((item, idx) => (
          <DropdownMenuItem 
            key={idx} 
            asChild={!!item.href}
            className="p-0 focus:bg-transparent focus:text-inherit"
          >
            {item.href ? (
              <a 
                href={item.href}
                className="flex items-start gap-4 p-3 rounded-lg hover:bg-[#161B2E] transition-colors cursor-pointer group/item w-full"
              >
                <div className="h-10 w-10 rounded-lg bg-[#161B2E] border border-[#222840] flex items-center justify-center shrink-0 group-hover/item:border-primary/40 transition-all">
                  <item.icon className="h-5 w-5 text-primary" />
                </div>
                <div className="space-y-1">
                  <p className="text-[13px] font-bold text-white uppercase tracking-tight">{item.title}</p>
                  <p className="text-[11px] text-[#9CA3AF] leading-tight font-medium">{item.desc}</p>
                </div>
              </a>
            ) : (
              <div className="flex items-start gap-4 p-3 rounded-lg hover:bg-[#161B2E] transition-colors cursor-default group/item w-full">
                <div className="h-10 w-10 rounded-lg bg-[#161B2E] border border-[#222840] flex items-center justify-center shrink-0 group-hover/item:border-primary/40 transition-all">
                  <item.icon className="h-5 w-5 text-primary" />
                </div>
                <div className="space-y-1">
                  <p className="text-[13px] font-bold text-white uppercase tracking-tight">{item.title}</p>
                  <p className="text-[11px] text-[#9CA3AF] leading-tight font-medium">{item.desc}</p>
                </div>
              </div>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function StatItem({ value, label }: { value: string, label: string }) {
  return (
    <div className="text-center space-y-4 flex-1">
      <p className="font-data text-[48px] md:text-[64px] font-bold text-primary leading-none tracking-tighter">{value}</p>
      <p className="text-[11px] md:text-[12px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-[4px] px-4">{label}</p>
    </div>
  );
}

function ModuleCard({ icon: Icon, title, desc }: any) {
  return (
    <div className="p-8 md:p-12 rounded-[40px] border border-[hsl(var(--border-default))] bg-white shadow-linear hover:border-primary/30 transition-all group flex flex-col h-full hover:bg-[hsl(var(--bg-input))] hover:shadow-xl">
      <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-10 border border-primary/20 group-hover:bg-primary group-hover:border-primary transition-all duration-500">
        <Icon className="h-8 w-8 text-primary group-hover:text-white transition-colors" />
      </div>
      <h3 className="text-[28px] font-bold uppercase tracking-tight mb-6 group-hover:text-primary transition-colors text-[hsl(var(--foreground))]">
        {title}
      </h3>
      <p className="text-[15px] md:text-[17px] text-[hsl(var(--text-secondary))] leading-relaxed font-medium transition-colors">
        {desc}
      </p>
    </div>
  );
}

function PersonaCard({ icon: Icon, text }: { icon: any, text: string }) {
  return (
    <div className="p-10 rounded-3xl bg-[hsl(var(--bg-input))] border border-[hsl(var(--border-subtle))] flex flex-col items-center text-center gap-6 group hover:bg-white hover:shadow-linear transition-all">
      <Icon className="h-10 w-10 text-primary opacity-60 group-hover:opacity-100 transition-all" />
      <p className="text-[15px] font-bold uppercase tracking-widest text-[hsl(var(--text-secondary))] group-hover:text-[hsl(var(--foreground))]">{text}</p>
    </div>
  );
}
