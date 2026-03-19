'use client';

import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { 
  Handshake, 
  ShieldCheck, 
  Wallet, 
  Store, 
  Mail,
  Building2,
  Target,
  ChevronDown,
  LayoutDashboard,
  FileSearch,
  Lock,
  Menu,
  Zap,
  Globe,
  Tag,
  Check,
  ArrowRight,
  Calculator,
  Activity,
  FileText
} from "lucide-react";
import Link from 'next/link';
import { cn } from '@/lib/utils';

export default function LandingPage() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [typedLines, setTypedLines] = useState<string[]>([]);

  const fullLines = [
    "> SISTEMA ACTIVO ●",
    "> Operaciones activas: 10",
    "> Documentos validados: 47",
    "> Integridad de red: 94%",
    "> Último MTR analizado: APROBADO ✓"
  ];

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    
    let currentLine = 0;
    const timer = setInterval(() => {
      if (currentLine < fullLines.length) {
        setTypedLines(prev => [...prev, fullLines[currentLine]]);
        currentLine++;
      } else {
        clearInterval(timer);
      }
    }, 600);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="min-h-screen bg-white font-['Inter'] overflow-x-hidden">
      
      {/* NAVBAR */}
      <nav className={cn(
        "fixed top-0 w-full z-[100] h-16 px-6 md:px-12 flex items-center justify-between transition-all duration-300",
        isScrolled 
          ? "bg-white/90 backdrop-blur-xl border-b border-[#E2E8F0] shadow-sm" 
          : "bg-white border-b border-[#E2E8F0]"
      )}>
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-1">
            <span className="text-xl font-black tracking-tighter text-[#0F172A] uppercase italic">ARKHA<span className="text-[#4F8EF7]">.</span></span>
          </Link>
        </div>

        <div className="hidden md:flex items-center gap-8">
          <NavLink label="Soluciones" />
          <NavLink label="Plataforma" />
          <NavLink label="Precios" />
          <NavLink label="Empresa" />
        </div>

        <div className="flex items-center gap-4">
          <Link href="/auth">
            <Button variant="ghost" className="text-[#0F172A] hover:bg-[#F8FAFC] font-semibold text-[14px] px-6 border border-[#E2E8F0] rounded-md transition-colors">
              Iniciar sesión
            </Button>
          </Link>
          <Link href="/auth">
            <Button className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold h-10 px-6 rounded-md text-[14px] shadow-[0_4px_14px_rgba(37,99,235,0.4)]">
              Comenzar gratis
            </Button>
          </Link>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative min-h-screen pt-32 pb-20 px-6 bg-white flex flex-col items-center justify-center text-center overflow-hidden">
        {/* GRID PATTERN */}
        <div className="absolute inset-0 z-0 opacity-10 pointer-events-none" 
             style={{ 
               backgroundImage: 'linear-gradient(rgba(79,142,247,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(79,142,247,0.06) 1px, transparent 1px)',
               backgroundSize: '40px 40px' 
             }} 
        />
        
        <div className="relative z-10 max-w-6xl mx-auto space-y-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] shadow-sm animate-in fade-in slide-in-from-top-4 duration-1000">
            <div className="h-2 w-2 rounded-full bg-[#34D399] animate-pulse" />
            <span className="text-[11px] font-bold text-[#1D4ED8] uppercase tracking-[0.08em]">NUEVA LEY ADUANERA 2026 · ARKHA TE PROTEGE</span>
          </div>

          <h1 className="text-[40px] md:text-[64px] font-black tracking-[-0.03em] leading-[1.05] text-[#0F172A] max-w-4xl mx-auto uppercase">
            Infraestructura Digital para el Comercio de <span className="bg-gradient-to-r from-[#4F8EF7] to-[#34D399] bg-clip-text text-transparent">Commodities</span> en LATAM
          </h1>

          <p className="text-[18px] md:text-[20px] text-[#64748B] font-medium max-w-2xl mx-auto leading-relaxed">
            Valida documentos con IA, gestiona operaciones y cumple la regulación aduanal desde una sola plataforma profesional.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Link href="/auth">
              <Button className="h-14 px-10 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold uppercase tracking-wider text-[15px] rounded-lg shadow-[0_8px_24px_rgba(37,99,235,0.4)] transition-all hover:scale-[1.02]">
                COMENZAR GRATIS →
              </Button>
            </Link>
            <Link href="mailto:hugo.ontiveros@arkha.lat">
              <Button variant="outline" className="h-14 px-10 border-[#CBD5E1] bg-transparent text-[#0F172A] font-bold uppercase tracking-wider text-[15px] rounded-lg hover:bg-[#F8FAFC] transition-colors">
                VER DEMO
              </Button>
            </Link>
          </div>

          <div className="flex items-center justify-center gap-4 text-[#64748B] text-[13px] font-medium">
            <span>✓ Sin tarjeta de crédito</span>
            <span className="opacity-30">·</span>
            <span>✓ Deploy en 5 minutos</span>
            <span className="opacity-30">·</span>
            <span>✓ Cumple Ley Aduanera 2026</span>
          </div>

          {/* TERMINAL MOCKUP - Mantener oscuro para contraste */}
          <div className="hidden md:block mt-16 max-w-2xl mx-auto transform hover:-translate-y-2 transition-transform duration-500">
            <div className="bg-[#0D1117] border border-[#4F8EF7]/20 rounded-xl shadow-[0_32px_64px_rgba(0,0,0,0.12),0_0_0_1px_rgba(79,142,247,0.1)] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-[#161B22] border-b border-white/5">
                <div className="flex gap-1.5">
                  <div className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
                  <div className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
                  <div className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
                </div>
                <span className="font-['JetBrains_Mono'] text-[10px] text-white/40 uppercase tracking-widest">ARKHA Terminal v1.0</span>
              </div>
              <div className="p-6 text-left space-y-2 font-['JetBrains_Mono'] text-[13px]">
                {typedLines.map((line, i) => (
                  <p key={i} className={cn(
                    "leading-relaxed",
                    line && (line.includes('✓') || line.includes('ACTIVO') || line.includes('APROBADO')) ? 'text-[#34D399]' : 'text-[#4F8EF7]'
                  )}>
                    {line}
                  </p>
                ))}
                <div className="h-4 w-2 bg-[#4F8EF7] animate-pulse inline-block ml-1" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* METRICS SECTION - Mantener oscuro para contraste */}
      <section className="bg-[#0F172A] py-16 border-y border-white/5">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12 md:gap-0 divide-y md:divide-y-0 md:divide-x divide-white/10">
          <MetricItem value="220,000+" label="empresas potenciales LATAM" />
          <MetricItem value="$50M" label="ARR objetivo 2030" />
          <MetricItem value="6" label="módulos activos" />
          <MetricItem value="99.9%" label="uptime garantizado" />
        </div>
      </section>

      {/* PROBLEM SECTION */}
      <section className="bg-white py-24 px-6 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto">
          <div className="mb-16">
            <h2 className="text-[32px] md:text-[42px] font-black tracking-[-0.02em] text-[#0F172A] uppercase leading-tight max-w-2xl">
              El comercio de commodities sigue operando por WhatsApp
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <ProblemCard 
              title="Documentos inválidos detienen operaciones"
              desc="Multas de hasta 300% del valor en aduana por errores en certificados de origen o MTC."
            />
            <ProblemCard 
              title="Sin trazabilidad ni auditoría"
              desc="Disputas sin evidencia documental, fraudes en el origen y falta de control sobre el historial del Ledger."
            />
            <ProblemCard 
              title="Financiamiento imposible para PYMES"
              desc="Sin un expediente digital íntegro, el acceso a crédito puente o factoring se vuelve una barrera insuperable."
            />
          </div>
        </div>
      </section>

      {/* SOLUTIONS GRID */}
      <section className="bg-[#F8FAFC] py-24 px-6 relative">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="space-y-4">
            <span className="text-[#2563EB] font-bold text-[11px] uppercase tracking-[0.1em]">LA PLATAFORMA</span>
            <h2 className="text-[32px] md:text-[42px] font-black text-[#0F172A] uppercase tracking-tight leading-tight">
              Todo lo que necesitas para operar commodities
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <ModuleCard icon={Handshake} name="Deal Rooms" desc="Sala de operaciones aislada por contrato con trazabilidad inmutable." />
            <ModuleCard icon={ShieldCheck} name="Compliance Agent" desc="Validación mediante IA de certificados MTC y assays industriales." />
            <ModuleCard icon={Tag} name="Clasificador Arancelario" desc="Determinación de fracciones HS precisas impulsada por Gemini." />
            <ModuleCard icon={Globe} name="ARKHA Network" desc="Directorio verificado de operadores y proveedores globales en tiempo real." />
            <ModuleCard icon={FileSearch} name="Auditoría Universal" desc="Log histórico centralizado de cada evento comercial y logístico." />
            <ModuleCard icon={Wallet} name="Flujo Escrow" desc="Liberación de fondos condicionada a la validación técnica de documentos." />
          </div>
        </div>
      </section>

      {/* PRICING SECTION */}
      <section className="bg-white py-24 px-6">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="text-center">
            <h2 className="text-[32px] md:text-[42px] font-black text-[#0F172A] uppercase tracking-tight">Precios que escalan con tu operación</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <PricingCard 
              tier="Starter" 
              price="299" 
              features={["2 Deal Rooms activos", "Compliance AI Basic", "Clasificador Arancelario", "Soporte vía Email"]} 
            />
            <PricingCard 
              tier="Pro" 
              price="799" 
              popular 
              features={["Deal Rooms ilimitados", "Compliance AI Pro (Vision)", "ARKHA Network Access", "Auditoría Universal", "Soporte Prioritario"]} 
            />
            <PricingCard 
              tier="Enterprise" 
              price="Custom" 
              features={["Custom Modules", "API Integración", "Escrow Fee Preferencial", "Account Manager dedicado"]} 
            />
          </div>
          <div className="flex justify-center">
            <div className="bg-[#2563EB]/10 border border-[#2563EB]/20 px-6 py-2 rounded-full">
              <p className="text-[#2563EB] font-bold text-[12px] uppercase tracking-wider">+ 0.5-1% sobre operaciones con Escrow</p>
            </div>
          </div>
        </div>
      </section>

      {/* REGULATION SECTION */}
      <section className="bg-white py-24 px-6">
        <div className="max-w-5xl mx-auto bg-[#EFF6FF] border border-[#BFDBFE] rounded-2xl p-8 md:p-12 flex flex-col md:flex-row items-center gap-10">
          <div className="h-20 w-20 rounded-2xl bg-[#2563EB]/10 flex items-center justify-center shrink-0">
            <Lock className="h-10 w-10 text-[#2563EB]" />
          </div>
          <div className="space-y-4 flex-1">
            <h3 className="text-2xl font-black text-[#0F172A] uppercase tracking-tight">Nueva Ley Aduanera 2026</h3>
            <p className="text-[#475569] font-medium leading-relaxed">
              Las empresas sin trazabilidad documental íntegra pueden perder su padrón de importadores. ARKHA garantiza el cumplimiento mediante evidencia inmutable en el Ledger.
            </p>
          </div>
          <Button className="h-14 px-8 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold uppercase tracking-widest whitespace-nowrap">
            Conocer más →
          </Button>
        </div>
      </section>

      {/* FOOTER - Mantener oscuro */}
      <footer className="bg-[#0F172A] py-16 px-6 border-t border-white/5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="space-y-4 text-center md:text-left">
            <span className="text-2xl font-black tracking-tighter text-white uppercase italic">ARKHA<span className="text-[#4F8EF7]">.</span></span>
            <p className="text-[#94A3B8] text-[13px] font-medium">
              © 2026 ARKHA. Infraestructura para el comercio de commodities en LATAM.
            </p>
          </div>
          <div className="flex gap-8 text-[13px] font-bold text-[#94A3B8] uppercase tracking-widest">
            <Link href="#" className="hover:text-white transition-colors">Plataforma</Link>
            <Link href="#" className="hover:text-white transition-colors">Pricing</Link>
            <Link href="#" className="hover:text-white transition-colors">Contacto</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function NavLink({ label }: { label: string }) {
  return (
    <Link href="#" className="text-[#475569] hover:text-[#2563EB] font-semibold text-[14px] transition-colors duration-150 uppercase tracking-wider">
      {label}
    </Link>
  );
}

function MetricItem({ value, label }: { value: string, label: string }) {
  return (
    <div className="px-8 py-4 space-y-2 text-center md:text-left">
      <p className="font-['JetBrains_Mono'] font-extrabold text-[40px] text-white leading-none tracking-tighter">{value}</p>
      <p className="text-[#94A3B8] font-semibold text-[11px] uppercase tracking-[0.08em]">{label}</p>
    </div>
  );
}

function ProblemCard({ title, desc }: { title: string, desc: string }) {
  return (
    <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-8 rounded-xl space-y-4 hover:shadow-xl transition-all duration-300">
      <div className="h-12 w-12 rounded-full bg-red-50 flex items-center justify-center">
        <Target className="h-6 w-6 text-red-500" />
      </div>
      <h3 className="text-[18px] font-bold text-[#0F172A] tracking-tight">{title}</h3>
      <p className="text-[14px] text-[#64748B] leading-relaxed font-medium">{desc}</p>
    </div>
  );
}

function ModuleCard({ icon: Icon, name, desc }: any) {
  return (
    <div className="bg-white border border-[#E2E8F0] p-6 rounded-xl space-y-4 hover:border-[#4F8EF7] hover:shadow-[0_8px_32px_rgba(79,142,247,0.12)] transition-all duration-300 group">
      <div className="flex justify-between items-start">
        <div className="h-10 w-10 rounded-lg bg-[#2563EB]/10 flex items-center justify-center">
          <Icon className="h-5 w-5 text-[#2563EB]" />
        </div>
        <div className="bg-[#34D399]/10 px-2 py-0.5 rounded text-[#34D399] font-bold text-[8px] uppercase tracking-widest">ACTIVO</div>
      </div>
      <div className="space-y-1">
        <h3 className="text-[#0F172A] font-bold text-[16px] tracking-tight">{name}</h3>
        <p className="text-[#64748B] text-[13px] leading-relaxed font-medium">{desc}</p>
      </div>
    </div>
  );
}

function PricingCard({ tier, price, features, popular }: any) {
  return (
    <div className={cn(
      "bg-white p-8 rounded-2xl space-y-8 flex flex-col border transition-all duration-300",
      popular ? "border-[#2563EB] shadow-[0_8px_32px_rgba(37,99,235,0.15)] relative scale-105 z-10" : "border-[#E2E8F0]"
    )}>
      {popular && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#2563EB] text-white font-black text-[10px] px-4 py-1 rounded-full uppercase tracking-widest">
          MÁS POPULAR
        </div>
      )}
      <div className="space-y-2">
        <h3 className="text-[14px] font-bold text-[#64748B] uppercase tracking-widest">{tier}</h3>
        <div className="flex items-baseline gap-1">
          <span className="text-[18px] font-bold text-[#0F172A]">$</span>
          <span className="font-['JetBrains_Mono'] font-extrabold text-[40px] text-[#0F172A] leading-none">{price}</span>
          {price !== 'Custom' && <span className="text-[14px] font-bold text-[#64748B]">/mes</span>}
        </div>
      </div>
      <div className="space-y-4 flex-1">
        {features.map((f: string, i: number) => (
          <div key={i} className="flex items-center gap-3 text-[14px] font-medium text-[#0F172A]">
            <Check className="h-4 w-4 text-[#34D399] shrink-0" />
            <span>{f}</span>
          </div>
        ))}
      </div>
      <Button className={cn(
        "w-full h-12 font-bold uppercase tracking-wider text-[12px] rounded-lg",
        popular ? "bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-lg" : "bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#2563EB]"
      )}>
        Seleccionar Plan
      </Button>
    </div>
  );
}
