
'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { 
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
  Lock,
  Menu,
  X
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export default function LandingPage() {
  const { t } = useLanguage();
  const [isScrolled, setIsScrolled] = useState(false);
  const heroImage = PlaceHolderImages.find(img => img.id === 'landing-hero');
  const arkhaLogo = PlaceHolderImages.find(img => img.id === 'arkha-logo');

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const solutionItems = [
    { icon: Handshake, title: t.landing?.modules?.deals?.title || "Deal Rooms", desc: t.landing?.modules?.deals?.desc || "Gestiona operaciones con trazabilidad completa" },
    { icon: ShieldCheck, title: t.landing?.modules?.compliance?.title || "Compliance AI", desc: t.landing?.modules?.compliance?.desc || "Valida certificados MTC con IA" },
    { icon: Wallet, title: t.landing?.modules?.escrow?.title || "Escrow", desc: t.landing?.modules?.escrow?.desc || "Protege tus pagos hasta la entrega" },
    { icon: Store, title: t.landing?.modules?.market?.title || "Commodity Market", desc: t.landing?.modules?.market?.desc || "Encuentra proveedores verificados" },
  ];

  const platformItems = [
    { icon: LayoutDashboard, title: t.sidebar?.control || "Centro de Control", desc: t.dashboard?.liveHistoryDesc || "Dashboard en tiempo real" },
    { icon: FileSearch, title: t.sidebar?.audit || "Auditoría Universal", desc: t.audit?.subtitle || "Historial completo de operaciones" },
    { icon: ShieldCheck, title: t.sidebar?.agent || "Agente de Cumplimiento", desc: t.compliance?.subtitle || "Análisis técnico automatizado" },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] selection:bg-[#4F8EF7]/30 font-sans overflow-x-hidden">
      
      {/* Navigation */}
      <nav className={cn(
        "fixed top-0 w-full z-50 h-16 px-6 md:px-12 flex items-center justify-between transition-all duration-300",
        isScrolled 
          ? "bg-white/90 backdrop-blur-xl border-b border-slate-200 shadow-sm" 
          : "bg-transparent"
      )}>
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 relative">
            {arkhaLogo && (
              <Image 
                src={arkhaLogo.imageUrl} 
                alt="ARKHA Logo" 
                width={36} 
                height={36} 
                className="object-contain"
                data-ai-hint={arkhaLogo.imageHint}
              />
            )}
          </div>
          <span className="text-xl font-extrabold tracking-tighter uppercase text-[#0F172A]">arkha.</span>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-8">
          <NavDropdown label={t.nav?.solutions || "Soluciones"} items={solutionItems} />
          <NavDropdown label={t.nav?.platform || "Plataforma"} items={platformItems} />
          <NavDropdown 
            label={t.nav?.why || "¿Por qué ARKHA?"} 
            items={[
              { icon: Building2, title: "Nuestra Historia", desc: "Construido en Tijuana para el corredor T-MEC" },
              { icon: Lock, title: "Seguridad", desc: "Infraestructura de grado enterprise" },
              { icon: Mail, title: "Contacto", desc: "hugo.ontiveros@arkha.lat", href: "mailto:hugo.ontiveros@arkha.lat" },
            ]}
          />
        </div>

        <div className="flex items-center gap-2 md:gap-4">
          <Link href="/dashboard" className="hidden xs:block">
            <Button className="bg-[#4F8EF7] hover:bg-[#3B6FD4] text-white font-bold h-10 px-6 md:px-8 rounded-lg uppercase tracking-wider text-[11px] md:text-[12px] shadow-lg">
              {t.nav?.login?.split(' ')[0] || "Acceder"}
            </Button>
          </Link>
          
          {/* Mobile Menu Trigger */}
          <div className="md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="text-[#0F172A]">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] bg-white p-0">
                <SheetHeader className="p-6 border-b border-slate-100">
                  <SheetTitle className="flex items-center gap-3">
                    <div className="h-8 w-8 relative">
                      {arkhaLogo && (
                        <Image 
                          src={arkhaLogo.imageUrl} 
                          alt="ARKHA Logo" 
                          width={32} 
                          height={32} 
                          className="object-contain"
                          data-ai-hint={arkhaLogo.imageHint}
                        />
                      )}
                    </div>
                    <span className="text-xl font-extrabold tracking-tighter uppercase">arkha.</span>
                  </SheetTitle>
                </SheetHeader>
                <div className="p-6 space-y-8 overflow-y-auto max-h-[calc(100vh-80px)]">
                  <MobileMenuSection title="Soluciones" items={solutionItems} />
                  <MobileMenuSection title="Plataforma" items={platformItems} />
                  <div className="space-y-4 pt-4">
                    <Link href="/dashboard" className="block">
                      <Button className="w-full bg-[#4F8EF7] text-white font-bold h-12 uppercase tracking-widest text-xs">Acceder</Button>
                    </Link>
                    <Link href="mailto:hugo.ontiveros@arkha.lat" className="block">
                      <Button variant="outline" className="w-full border-slate-200 text-slate-600 font-bold h-12 uppercase tracking-widest text-xs">Solicitar Demo</Button>
                    </Link>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex flex-col items-center justify-center pt-24 px-6 md:px-8 overflow-hidden bg-[#0C0E14]">
        <div className="absolute inset-0 z-0 pointer-events-none">
          {heroImage && (
            <Image 
              src={heroImage.imageUrl} 
              alt={heroImage.description}
              fill
              priority
              className="object-cover opacity-[0.12]"
              data-ai-hint={heroImage.imageHint}
            />
          )}
          <div className="absolute inset-0 bg-grid-industrial opacity-20" />
        </div>

        <div className="max-w-7xl mx-auto text-center space-y-8 md:space-y-12 relative z-10">
          <div className="inline-flex items-center gap-2 px-4 md:px-6 py-1.5 rounded-full bg-[#4F8EF7] text-white shadow-lg animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="h-1.5 w-1.5 bg-white rounded-full animate-pulse" />
            <span className="text-[9px] md:text-[10px] font-bold uppercase tracking-[2px] md:tracking-[3px]">{t.landing.hero.badge}</span>
          </div>
          
          <h1 className="text-[40px] md:text-[84px] font-extrabold tracking-tighter leading-[1.1] md:leading-[0.95] max-w-5xl mx-auto text-white animate-in fade-in slide-in-from-bottom-6 duration-700 uppercase">
            {t.landing.hero.tagline}
          </h1>
          
          <p className="text-[16px] md:text-[20px] text-[#9CA3AF] font-medium max-w-3xl mx-auto tracking-wide leading-relaxed animate-in fade-in slide-in-from-bottom-8 duration-1000 px-4 md:px-0">
            {t.landing.hero.subtitle}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 md:gap-6 justify-center pt-4 md:pt-8 animate-in fade-in slide-in-from-bottom-10 duration-1000 px-4 md:px-0">
            <Link href="mailto:hugo.ontiveros@arkha.lat" className="w-full sm:w-auto">
              <Button className="h-14 md:h-16 px-8 md:px-12 bg-[#4F8EF7] hover:bg-[#3B6FD4] text-white font-extrabold rounded-xl md:rounded-2xl uppercase tracking-[2px] md:tracking-[3px] text-xs md:text-sm shadow-[0_20px_50px_rgba(79,142,247,0.25)] w-full transition-all hover:scale-105 active:scale-95">
                {t.landing.hero.demoBtn}
              </Button>
            </Link>
            <Link href="/dashboard" className="w-full sm:w-auto">
              <Button variant="outline" className="h-14 md:h-16 px-8 md:px-12 border-[#4F8EF7] bg-transparent hover:bg-[#4F8EF7]/5 text-[#4F8EF7] font-bold rounded-xl md:rounded-2xl uppercase tracking-[2px] md:tracking-[3px] text-xs md:text-sm w-full transition-all">
                {t.landing.hero.accessBtn}
              </Button>
            </Link>
          </div>

          {/* Stats Sub-section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 pt-16 md:pt-24 max-w-5xl mx-auto divide-y md:divide-y-0 md:divide-x divide-[#222840]">
            <StatItem value={t.landing.stats.vol} label={t.landing.stats.volLabel} />
            <StatItem value={t.landing.stats.time} label={t.landing.stats.timeLabel} />
            <StatItem value={t.landing.stats.acc} label={t.landing.stats.accLabel} />
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-24 md:py-40 px-6 md:px-8 bg-white relative border-y border-slate-100">
        <div className="max-w-5xl mx-auto text-center space-y-8 md:space-y-12">
          <div className="inline-flex items-center gap-3 text-[#4F8EF7] uppercase font-bold tracking-[4px] text-[10px] md:text-xs">
            <Target className="h-4 w-4" /> {t.landing.problem.title}
          </div>
          <h2 className="text-[24px] md:text-[52px] font-extrabold text-[#0F172A] leading-tight tracking-tighter uppercase max-w-4xl mx-auto px-4 md:px-0">
            {t.landing.problem.text}
          </h2>
          <div className="h-1 w-16 md:w-24 bg-[#4F8EF7]/20 mx-auto mt-8 md:mt-12" />
        </div>
      </section>

      {/* Modules Grid */}
      <section className="py-24 md:py-40 px-6 md:px-8 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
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
      <section className="py-24 md:py-40 px-6 md:px-8 border-t border-slate-100 bg-white">
        <div className="max-w-7xl mx-auto space-y-12 md:space-y-20">
          <div className="text-center">
            <h2 className="text-[24px] md:text-[32px] font-extrabold uppercase tracking-tighter text-[#0F172A]">{t.landing.forWhom.title}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 md:gap-10">
            <PersonaCard icon={Building2} text={t.landing.forWhom.card1} />
            <PersonaCard icon={Factory} text={t.landing.forWhom.card2} />
            <div className="sm:col-span-2 md:col-span-1">
              <PersonaCard icon={Truck} text={t.landing.forWhom.card3} />
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 md:py-40 px-6 md:px-8 bg-[#4F8EF7] relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(circle_at_center,_white_1px,_transparent_1px)] bg-[size:24px_24px]" />
        <div className="max-w-4xl mx-auto text-center space-y-8 md:space-y-12 relative z-10">
          <div className="space-y-4 md:space-y-6">
            <h2 className="text-3xl md:text-6xl font-extrabold tracking-tighter uppercase text-white">
              {t.landing.cta.title}
            </h2>
            <p className="text-lg md:text-2xl text-white/80 font-bold uppercase tracking-wide px-4 md:px-0">
              {t.landing.cta.subtitle}
            </p>
          </div>
          <Link href="mailto:hugo.ontiveros@arkha.lat" className="block">
            <Button className="h-16 md:h-20 px-10 md:px-16 bg-white text-[#4F8EF7] hover:bg-white/90 font-extrabold rounded-xl md:rounded-2xl uppercase tracking-[3px] md:tracking-[4px] text-sm md:text-base shadow-2xl transition-all hover:scale-110 active:scale-95 w-full sm:w-auto">
              {t.landing.cta.btn}
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-16 md:py-24 px-6 md:px-8 bg-[#0F172A] text-white">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-12">
          <div className="space-y-6 text-center md:text-left">
            <div className="flex items-center gap-3 justify-center md:justify-start">
              <div className="h-10 w-10 relative">
                {arkhaLogo && (
                  <Image 
                    src={arkhaLogo.imageUrl} 
                    alt="ARKHA Logo" 
                    width={40} 
                    height={40} 
                    className="object-contain"
                    data-ai-hint={arkhaLogo.imageHint}
                  />
                )}
              </div>
              <span className="text-2xl font-bold uppercase tracking-tighter">arkha.</span>
            </div>
            <div className="space-y-2">
              <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase tracking-[2px] md:tracking-[3px]">
                ARKHA INDUSTRIAL TECHNOLOGIES © 2026
              </p>
              <p className="text-[9px] md:text-[10px] font-medium text-slate-500 uppercase tracking-[1.5px] md:tracking-[2px]">
                Built in Tijuana, MX — Silicon Valley Level Infra
              </p>
            </div>
          </div>
          <div className="flex flex-col items-center md:items-end gap-6 w-full md:w-auto">
            <p className="text-[13px] font-bold text-slate-300 tracking-widest">arkha.lat</p>
            <Link href="mailto:hugo.ontiveros@arkha.lat" className="text-[11px] md:text-[12px] font-bold text-slate-400 hover:text-[#4F8EF7] uppercase tracking-[2px] flex items-center gap-3 transition-colors break-all text-center">
              <Mail className="h-4 w-4 shrink-0" /> hugo.ontiveros@arkha.lat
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
          <span className="text-[13px] font-bold uppercase tracking-widest text-[#0F172A] group-hover:text-[#4F8EF7] transition-colors">
            {label}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#4F8EF7] transition-colors" />
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="center" 
        className="w-80 bg-white border-slate-200 p-2 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200"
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
                className="flex items-start gap-4 p-3 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer group/item w-full"
              >
                <div className="h-10 w-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 group-hover/item:border-[#4F8EF7]/40 transition-all">
                  <item.icon className="h-5 w-5 text-[#4F8EF7]" />
                </div>
                <div className="space-y-1">
                  <p className="text-[13px] font-bold text-[#0F172A] uppercase tracking-tight">{item.title}</p>
                  <p className="text-[11px] text-[#64748B] leading-tight font-medium">{item.desc}</p>
                </div>
              </a>
            ) : (
              <div className="flex items-start gap-4 p-3 rounded-lg hover:bg-slate-50 transition-colors cursor-default group/item w-full">
                <div className="h-10 w-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 group-hover/item:border-[#4F8EF7]/40 transition-all">
                  <item.icon className="h-5 w-5 text-[#4F8EF7]" />
                </div>
                <div className="space-y-1">
                  <p className="text-[13px] font-bold text-[#0F172A] uppercase tracking-tight">{item.title}</p>
                  <p className="text-[11px] text-[#64748B] leading-tight font-medium">{item.desc}</p>
                </div>
              </div>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileMenuSection({ title, items }: { title: string, items: any[] }) {
  return (
    <div className="space-y-4">
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[3px] border-b border-slate-100 pb-2">{title}</p>
      <div className="grid grid-cols-1 gap-4">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-center gap-4">
            <div className="h-9 w-9 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
              <item.icon className="h-4 w-4 text-[#4F8EF7]" />
            </div>
            <div>
              <p className="text-[12px] font-bold text-[#0F172A] uppercase tracking-tight">{item.title}</p>
              <p className="text-[10px] text-slate-500 font-medium line-clamp-1">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatItem({ value, label }: { value: string, label: string }) {
  return (
    <div className="text-center py-8 md:py-0 md:px-8 space-y-3 md:space-y-4 flex-1">
      <p className="font-data text-[40px] md:text-[64px] font-bold text-[#4F8EF7] leading-none tracking-tighter">{value}</p>
      <p className="text-[10px] md:text-[12px] font-bold text-[#9CA3AF] uppercase tracking-[3px] md:tracking-[4px] px-4 md:px-0">{label}</p>
    </div>
  );
}

function ModuleCard({ icon: Icon, title, desc }: any) {
  return (
    <div className="p-8 md:p-10 rounded-2xl md:rounded-3xl border border-[#E2E8F0] bg-white shadow-sm hover:shadow-xl transition-all duration-500 group flex flex-col h-full">
      <div className="h-12 w-12 md:h-16 md:w-16 rounded-xl md:rounded-2xl bg-[#4F8EF7]/10 flex items-center justify-center mb-6 md:mb-10 border border-[#4F8EF7]/20 group-hover:bg-[#4F8EF7] group-hover:border-[#4F8EF7] transition-all duration-500">
        <Icon className="h-6 w-6 md:h-8 md:w-8 text-[#4F8EF7] group-hover:text-white transition-colors" />
      </div>
      <h3 className="text-[22px] md:text-[28px] font-bold uppercase tracking-tight mb-4 md:mb-6 group-hover:text-[#4F8EF7] transition-colors text-[#0F172A]">
        {title}
      </h3>
      <p className="text-[14px] md:text-[17px] text-[#64748B] leading-relaxed font-medium transition-colors">
        {desc}
      </p>
    </div>
  );
}

function PersonaCard({ icon: Icon, text }: { icon: any, text: string }) {
  return (
    <div className="p-8 md:p-10 rounded-2xl md:rounded-3xl bg-white border border-[#E2E8F0] flex flex-col items-center text-center gap-4 md:gap-6 group hover:border-[#4F8EF7]/40 transition-all shadow-sm h-full justify-center">
      <Icon className="h-8 w-8 md:h-10 md:w-10 text-[#4F8EF7] opacity-60 group-hover:opacity-100 transition-all" />
      <p className="text-[13px] md:text-[15px] font-bold uppercase tracking-widest text-[#64748B] group-hover:text-[#0F172A]">{text}</p>
    </div>
  );
}
