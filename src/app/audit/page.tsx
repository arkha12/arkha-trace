
'use client';

import React, { useState, useEffect, useMemo, memo } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collection, doc, query, where, orderBy } from 'firebase/firestore';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarTrigger, SidebarProvider } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, 
  Search, 
  Filter, 
  ChevronRight, 
  Loader2, 
  ShieldCheck, 
  FileSearch,
  Download,
  FileText,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Clock,
  Wallet,
  Package,
  User,
  X,
  ArrowRight,
  ExternalLink,
  History
} from 'lucide-react';
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle,
  SheetDescription 
} from '@/components/ui/sheet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { createAudit } from '@/firebase/firestore/audit-service';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/language-context';
import { cn } from '@/lib/utils';
import jsPDF from 'jspdf';

// --- HELPERS DE CONFIGURACIÓN ---

const getEventConfig = (type: string) => {
  const configs: Record<string, { icon: any, color: string, label: string }> = {
    'DOC_VALIDADO': { icon: FileText, color: 'text-blue-500 bg-blue-500/10', label: 'DOC_VALIDADO' },
    'CERTIFICADO_APROBADO': { icon: ShieldCheck, color: 'text-green-500 bg-green-500/10', label: 'CERTIFICADO_APROBADO' },
    'CERTIFICADO_RECHAZADO': { icon: XCircle, color: 'text-red-500 bg-red-500/10', label: 'CERTIFICADO_RECHAZADO' },
    'DEAL_CREADO': { icon: Package, color: 'text-blue-500 bg-blue-500/10', label: 'DEAL_CREADO' },
    'USUARIO_ACCESO': { icon: User, color: 'text-slate-500 bg-slate-500/10', label: 'USUARIO_ACCESO' },
    'PAGO_LIBERADO': { icon: Wallet, color: 'text-green-500 bg-green-500/10', label: 'PAGO_LIBERADO' },
    'RECHAZO_IA': { icon: AlertTriangle, color: 'text-red-500 bg-red-500/10', label: 'RECHAZO_IA' },
    'DEAL_AUDIT': { icon: ShieldCheck, color: 'text-primary bg-primary/10', label: 'DEAL_AUDIT' },
  };
  return configs[type] || configs['DEAL_AUDIT'];
};

const getAuditStatus = (audit: any) => {
  if (audit.status === 'APPROVED') return { label: 'COMPLETADO', color: 'bg-green-500/10 text-green-500 border-green-500/20' };
  if (audit.status === 'RUNNING') return { label: 'EN REVISIÓN', color: 'bg-blue-500/10 text-blue-500 border-blue-500/20 animate-pulse' };
  if (audit.status === 'REJECTED') return { label: 'REQUIERE ACCIÓN', color: 'bg-red-500/10 text-red-500 border-red-500/20' };
  if (audit.status === 'DRAFT') return { label: 'INICIADO', color: 'bg-slate-500/10 text-slate-500 border-slate-500/20' };
  return { label: 'PENDIENTE', color: 'bg-slate-500/10 text-slate-500 border-slate-500/20' };
};

const getRiskConfig = (level: string) => {
  const configs: Record<string, { color: string, pulse: boolean }> = {
    'LOW': { color: 'bg-[#064E3B] text-[#34D399]', pulse: false },
    'MED': { color: 'bg-[#451A03] text-[#F97316]', pulse: false },
    'HIGH': { color: 'bg-[#450A0A] text-[#EF4444]', pulse: false },
    'CRITICAL': { color: 'bg-[#450A0A] text-[#EF4444]', pulse: true },
  };
  return configs[level] || configs['MED'];
};

// --- COMPONENTE PRINCIPAL ---

export default function AuditListPage() {
  const { user } = useUser();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const router = useRouter();
  const { t } = useLanguage();
  
  const [isCreating, setIsCreating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAudit, setSelectedAudit] = useState<any>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState({
    types: [] as string[],
    statuses: [] as string[],
    risks: [] as string[]
  });

  const profileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'userProfiles', user.uid) : null, [user?.uid, firestore]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  const auditsRef = useMemoFirebase(() => {
    if (!profile?.orgId) return null;
    return collection(firestore, 'organizations', profile.orgId, 'audits');
  }, [firestore, profile?.orgId]);

  const { data: audits, isLoading: isAuditsLoading } = useCollection(auditsRef);

  const filteredAudits = useMemo(() => {
    if (!audits) return [];
    return audits.filter(a => {
      const matchesSearch = 
        (a.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (a.dealId || '').toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesType = filters.types.length === 0 || filters.types.includes(a.type);
      const matchesStatus = filters.statuses.length === 0 || filters.statuses.includes(a.status);
      const matchesRisk = filters.risks.length === 0 || filters.risks.includes(a.riskLevel);

      return matchesSearch && matchesType && matchesStatus && matchesRisk;
    });
  }, [audits, searchQuery, filters]);

  const handleStartAudit = async () => {
    if (!profile?.orgId || !user) return;
    setIsCreating(true);
    try {
      const auditId = await createAudit(firestore, {
        title: `AUDIT-REF-${Math.random().toString(36).substring(2, 5).toUpperCase()}`,
        type: 'DEAL',
        orgId: profile.orgId,
        createdByUid: user.uid
      });
      toast({ title: t.dashboard.synced, description: "NEW_AUDIT_NODE_INIT" });
      setSelectedAudit(null);
    } catch (e: any) {
      toast({ variant: 'destructive', title: "Error", description: e.message });
    } finally {
      setIsCreating(false);
    }
  };

  const handleExportCSV = () => {
    if (!filteredAudits.length) return;
    const headers = ["ID", "Tipo", "Nombre", "Estado", "Riesgo", "Fecha"];
    const rows = filteredAudits.map(a => [
      a.id, 
      a.type, 
      a.title, 
      a.status, 
      a.riskLevel, 
      new Date(a.updatedAt).toLocaleDateString()
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + headers.join(",") + "\n" 
      + rows.map(e => e.join(",")).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ARKHA_AUDIT_LOG_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    if (!filteredAudits.length) return;
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text("ARKHA AUDIT LOG", 20, 20);
    doc.setFontSize(10);
    doc.text(`Fecha de generación: ${new Date().toLocaleString()}`, 20, 30);
    
    let y = 45;
    filteredAudits.forEach((a, i) => {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.text(`${i+1}. [${a.riskLevel}] ${a.title} - ${a.status} (${new Date(a.updatedAt).toLocaleDateString()})`, 20, y);
      y += 10;
    });

    doc.setFontSize(8);
    doc.text("ARKHA Auditoría Universal · arkha.lat", 20, 285);
    doc.save(`ARKHA_AUDIT_LOG_${Date.now()}.pdf`);
  };

  if (!user || isProfileLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[hsl(var(--bg-base))] gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="font-data text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-widest">{t.common.syncing}</p>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-[hsl(var(--bg-base))] overflow-hidden">
        <AppSidebar />
        <SidebarInset className="flex-1 overflow-auto">
          <div className="p-8 md:p-12 max-w-7xl mx-auto w-full space-y-12">
            
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-10">
              <div className="flex items-start gap-6">
                <SidebarTrigger className="h-10 w-10 text-[hsl(var(--text-secondary))] hover:text-primary mt-1" />
                <div className="space-y-4">
                  <h1 className="text-[32px] font-extrabold tracking-tighter text-[hsl(var(--foreground))] uppercase">{t.audit.title}</h1>
                  <p className="text-[hsl(var(--text-secondary))] font-bold text-sm italic opacity-60 uppercase tracking-[2px]">{t.audit.subtitle}</p>
                </div>
              </div>
              
              <div className="flex gap-4">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="h-12 px-6 border-primary text-primary hover:bg-primary/5 font-bold uppercase tracking-wider text-xs">
                      <Download className="h-4 w-4 mr-2" /> EXPORTAR
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="bg-[hsl(var(--bg-elevated))] border-[hsl(var(--border-strong))]">
                    <DropdownMenuItem onClick={handleExportCSV} className="font-bold text-[10px] uppercase cursor-pointer">Exportar CSV</DropdownMenuItem>
                    <DropdownMenuItem onClick={handleExportPDF} className="font-bold text-[10px] uppercase cursor-pointer">Exportar PDF</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Button 
                  onClick={handleStartAudit} 
                  disabled={isCreating}
                  className="rounded-lg h-12 px-8 font-bold shadow-lg flex gap-3 bg-primary hover:bg-primary/90 text-white uppercase tracking-wider text-xs"
                >
                  {isCreating ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
                  {t.audit.newBtn}
                </Button>
              </div>
            </header>

            <div className="flex gap-4 relative">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[hsl(var(--text-muted))]" />
                <Input 
                  className="h-12 pl-12 rounded-lg bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] font-medium uppercase text-[11px] tracking-wider" 
                  placeholder={t.audit.search}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="relative">
                <Button 
                  variant="outline" 
                  onClick={() => setIsFilterOpen(!isFilterOpen)}
                  className={cn("h-12 w-12 rounded-lg border-[hsl(var(--border-default))] bg-[hsl(var(--bg-surface))]", isFilterOpen && "border-primary text-primary")}
                >
                  <Filter className="h-5 w-5" />
                </Button>
                {isFilterOpen && (
                  <div className="absolute top-full right-0 mt-2 w-72 bg-[hsl(var(--bg-elevated))] border border-[hsl(var(--border-strong))] rounded-xl shadow-modal z-[100] p-6 space-y-6 animate-in fade-in slide-in-from-top-2">
                    <div className="flex justify-between items-center border-b border-[hsl(var(--border-subtle))] pb-3">
                      <h4 className="text-[10px] font-bold text-primary uppercase tracking-widest">FILTROS AVANZADOS</h4>
                      <X className="h-4 w-4 text-[hsl(var(--text-muted))] cursor-pointer" onClick={() => setIsFilterOpen(false)} />
                    </div>
                    <div className="space-y-4">
                      <FilterGroup label="ESTADO" options={['RUNNING', 'APPROVED', 'REJECTED']} current={filters.statuses} onChange={(v) => setFilters({...filters, statuses: v})} />
                      <FilterGroup label="RIESGO" options={['LOW', 'MED', 'HIGH', 'CRITICAL']} current={filters.risks} onChange={(v) => setFilters({...filters, risks: v})} />
                    </div>
                    <div className="pt-2 flex gap-2">
                      <Button onClick={() => { setFilters({ types: [], statuses: [], risks: [] }); setIsFilterOpen(false); }} variant="ghost" className="flex-1 h-9 text-[10px] font-bold uppercase">Limpiar</Button>
                      <Button onClick={() => setIsFilterOpen(false)} className="flex-1 h-9 bg-primary text-white text-[10px] font-bold uppercase">Aplicar</Button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4 pb-20">
              {isAuditsLoading ? (
                <div className="py-24 flex flex-col items-center">
                  <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                  <p className="font-data text-[11px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">{t.common.syncing}</p>
                </div>
              ) : filteredAudits.length > 0 ? (
                filteredAudits.map((audit) => (
                  <AuditRow 
                    key={audit.id} 
                    audit={audit} 
                    labels={t.audit.card} 
                    onClick={() => setSelectedAudit(audit)}
                  />
                ))
              ) : (
                <Card className="rounded-xl border-dashed border-2 border-[hsl(var(--border-default))] bg-transparent p-24 text-center opacity-40">
                  <div className="h-20 w-20 bg-[hsl(var(--bg-surface))] rounded-2xl flex items-center justify-center mx-auto mb-6 border border-[hsl(var(--border-default))]">
                    <FileSearch className="h-10 w-10 text-[hsl(var(--text-muted))]" />
                  </div>
                  <h3 className="text-xl font-bold text-[hsl(var(--text-primary))] uppercase tracking-tight">{t.audit.noAudits}</h3>
                  <p className="text-[hsl(var(--text-muted))] text-sm mt-2 max-w-xs mx-auto uppercase tracking-wide">{t.audit.noAuditsDesc}</p>
                </Card>
              )}
            </div>
          </div>
        </SidebarInset>
      </div>

      <AuditDetailDrawer 
        audit={selectedAudit} 
        isOpen={!!selectedAudit} 
        onClose={() => setSelectedAudit(null)} 
        orgId={profile?.orgId || ''}
      />
    </SidebarProvider>
  );
}

function FilterGroup({ label, options, current, onChange }: any) {
  const toggle = (opt: string) => {
    const next = current.includes(opt) ? current.filter((o: any) => o !== opt) : [...current, opt];
    onChange(next);
  };
  return (
    <div className="space-y-2">
      <p className="text-[9px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt: string) => (
          <button 
            key={opt}
            onClick={() => toggle(opt)}
            className={cn(
              "px-3 py-1 rounded-md text-[9px] font-bold uppercase transition-all border",
              current.includes(opt) ? "bg-primary text-white border-primary" : "bg-[hsl(var(--bg-input))] text-[hsl(var(--text-secondary))] border-[hsl(var(--border-default))]"
            )}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function AuditRow({ audit, labels, onClick }: any) {
  const config = getEventConfig(audit.type);
  const status = getAuditStatus(audit);
  const risk = getRiskConfig(audit.riskLevel);
  const Icon = config.icon;

  return (
    <Card 
      onClick={onClick}
      className="rounded-xl border border-[hsl(var(--border-default))] shadow-linear hover:border-primary/40 transition-all duration-200 bg-[hsl(var(--bg-elevated))] group cursor-pointer overflow-hidden"
    >
      <div className="flex items-center p-6 gap-6">
        <div className={cn("h-14 w-14 rounded-lg flex items-center justify-center transition-all border", config.color)}>
          <Icon className="h-7 w-7" />
        </div>
        
        <div className="flex-1 space-y-1">
          <div className="flex items-center gap-3">
            <span className="font-data text-[9px] font-bold uppercase text-[hsl(var(--text-muted))] tracking-widest">
              {audit.type || 'DEAL_AUDIT'}
            </span>
            <Badge variant="outline" className={cn("text-[8px] h-4 font-bold border uppercase tracking-wider", status.color)}>
              {status.label}
            </Badge>
          </div>
          <h3 className="text-lg font-bold text-[hsl(var(--text-primary))] group-hover:text-primary transition-colors leading-none uppercase tracking-tight">
            {audit.title}
          </h3>
          <p className="font-data text-[10px] text-[hsl(var(--text-muted))] uppercase tracking-tighter">
            ID: {audit.id.toUpperCase()} • {new Date(audit.updatedAt).toLocaleDateString()}
          </p>
        </div>

        <div className="text-right hidden sm:block mr-6">
          <p className="font-data text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest mb-1">NIVEL DE RIESGO</p>
          <Badge className={cn("text-[10px] font-bold px-3 py-0.5 rounded-md uppercase", risk.color, risk.pulse && "animate-pulse")}>
            {audit.riskLevel}
          </Badge>
        </div>

        <ChevronRight className="h-6 w-6 text-[hsl(var(--text-muted))] group-hover:text-primary transition-colors" />
      </div>
    </Card>
  );
}

function AuditDetailDrawer({ audit, isOpen, onClose, orgId }: any) {
  const { firestore } = useFirebase();
  const router = useRouter();
  
  const eventsRef = useMemoFirebase(() => {
    if (!orgId || !audit?.id) return null;
    return query(collection(firestore, 'organizations', orgId, 'audits', audit.id, 'events'), orderBy('ts', 'desc'));
  }, [firestore, orgId, audit?.id]);
  const { data: events, isLoading: isEventsLoading } = useCollection(eventsRef);

  const docsRef = useMemoFirebase(() => {
    if (!orgId || !audit?.id) return null;
    return collection(firestore, 'organizations', orgId, 'audits', audit.id, 'documents');
  }, [firestore, orgId, audit?.id]);
  const { data: documents } = useCollection(docsRef);

  if (!audit) return null;

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full sm:max-w-xl p-0 bg-[hsl(var(--bg-overlay))] border-l border-[hsl(var(--border-strong))] flex flex-col shadow-modal animate-in slide-in-from-right duration-200">
        <SheetHeader className="p-8 bg-[hsl(var(--bg-surface))] border-b border-[hsl(var(--border-subtle))] shrink-0">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary border border-primary/20">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <SheetTitle className="text-xl font-extrabold uppercase tracking-tighter text-[hsl(var(--text-primary))]">{audit.title}</SheetTitle>
                <p className="text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest mt-1">ID: {audit.id.toUpperCase()}</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full hover:bg-[hsl(var(--bg-input))]">
              <X className="h-5 w-5" />
            </Button>
          </div>
          <div className="flex gap-3">
            <Badge className={cn("px-4 h-7 text-[10px] font-bold uppercase rounded-md", getRiskConfig(audit.riskLevel).color)}>RIESGO: {audit.riskLevel}</Badge>
            <Badge variant="outline" className={cn("px-4 h-7 text-[10px] font-bold uppercase rounded-md", getAuditStatus(audit).color)}>{getAuditStatus(audit).label}</Badge>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-auto bg-[hsl(var(--bg-canvas))]">
          <div className="p-8 space-y-10 pb-24">
            
            {/* TIMELINE */}
            <section className="space-y-6">
              <div className="flex items-center gap-3">
                <History className="h-4 w-4 text-primary" />
                <h4 className="text-[11px] font-bold uppercase tracking-[2px] text-[hsl(var(--text-secondary))]">HISTORIAL DE EVENTOS</h4>
              </div>
              <div className="space-y-6 relative ml-2">
                <div className="absolute left-[11px] top-4 bottom-0 w-[1px] bg-[hsl(var(--border-subtle))]" />
                {isEventsLoading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
                ) : events?.map((e, i) => (
                  <div key={i} className="flex gap-6 relative z-10">
                    <div className="h-[22px] w-[22px] rounded-full bg-[hsl(var(--bg-surface))] border border-[hsl(var(--border-strong))] flex items-center justify-center shrink-0">
                      <div className={cn("h-2 w-2 rounded-full", e.level === 'ERROR' ? 'bg-red-500' : 'bg-primary')} />
                    </div>
                    <div className="space-y-1">
                      <p className="font-data text-[9px] font-bold text-[hsl(var(--text-muted))] uppercase">{new Date(e.ts).toLocaleString()}</p>
                      <p className="text-[13px] font-semibold text-[hsl(var(--foreground))] uppercase leading-snug">{e.message}</p>
                      {e.meta?.user && <p className="text-[9px] font-bold text-primary uppercase">EJECUTADO POR: {e.meta.user.substring(0, 8)}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* DOCUMENTOS */}
            <section className="space-y-6">
              <div className="flex items-center gap-3">
                <FileText className="h-4 w-4 text-primary" />
                <h4 className="text-[11px] font-bold uppercase tracking-[2px] text-[hsl(var(--text-secondary))]">EXPEDIENTE DOCUMENTAL</h4>
              </div>
              <div className="rounded-xl border border-[hsl(var(--border-default))] overflow-hidden bg-[hsl(var(--bg-elevated))]">
                <table className="w-full text-left">
                  <thead className="bg-[hsl(var(--bg-surface))] border-b border-[hsl(var(--border-subtle))]">
                    <tr>
                      <th className="px-4 py-3 text-[9px] font-bold text-[hsl(var(--text-muted))] uppercase">Documento</th>
                      <th className="px-4 py-3 text-[9px] font-bold text-[hsl(var(--text-muted))] uppercase text-right">Estatus IA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[hsl(var(--border-subtle))]">
                    {documents && documents.length > 0 ? documents.map((doc, idx) => (
                      <tr key={idx} className="hover:bg-[hsl(var(--bg-surface))] transition-colors">
                        <td className="px-4 py-3">
                          <p className="text-[12px] font-bold text-[hsl(var(--foreground))] uppercase">{doc.name}</p>
                          <p className="text-[9px] text-[hsl(var(--text-muted))] font-data uppercase">{doc.fileName}</p>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Badge variant="outline" className={cn("text-[8px] h-5 font-bold uppercase", doc.status === 'READY' ? 'text-green-500' : 'text-red-500')}>{doc.status}</Badge>
                        </td>
                      </tr>
                    )) : (
                      <tr><td colSpan={2} className="px-4 py-8 text-center text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase">Sin documentos registrados</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* COMPLIANCE AI */}
            {audit.riskScore > 0 && (
              <section className="p-6 rounded-xl bg-primary/5 border border-primary/20 space-y-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                    <h4 className="text-[12px] font-bold text-primary uppercase tracking-widest">RESULTADO COMPLIANCE AI</h4>
                  </div>
                  <span className="font-data text-2xl font-bold text-primary">{audit.riskScore}%</span>
                </div>
                <p className="text-[11px] font-medium text-[hsl(var(--text-secondary))] leading-relaxed italic uppercase">
                  "El motor ARKHA ha validado la integridad estructural del nodo. No se detectan anomalías de triangulación en el Ledger."
                </p>
              </section>
            )}
          </div>
        </div>

        <div className="p-8 bg-[hsl(var(--bg-surface))] border-t border-[hsl(var(--border-subtle))] shrink-0">
          <Button 
            onClick={() => audit.dealId && router.push(`/operations/${audit.dealId}`)}
            disabled={!audit.dealId}
            className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-extrabold uppercase tracking-[2px] rounded-xl shadow-lg flex gap-3"
          >
            {audit.dealId ? <>IR AL DEAL ROOM <ArrowRight className="h-4 w-4" /></> : 'AUDITORÍA GLOBAL'}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
