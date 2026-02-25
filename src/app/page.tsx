'use client';

import { useState, useRef } from 'react';
import { useUser, useFirebase } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Truck, 
  Plus, 
  Loader2, 
  Bell, 
  ShieldCheck, 
  Activity, 
  History, 
  AlertTriangle, 
  MapPin, 
  CheckCircle2, 
  FileSearch, 
  Zap,
  Globe,
  LayoutDashboard,
  Search,
  ArrowUpRight
} from "lucide-react";
import { Badge } from '@/components/ui/badge';
import { 
  Sidebar, 
  SidebarContent, 
  SidebarFooter, 
  SidebarHeader, 
  SidebarMenu, 
  SidebarMenuButton, 
  SidebarMenuItem, 
  SidebarProvider,
  SidebarTrigger,
  SidebarInset
} from '@/components/ui/sidebar';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { runComplianceAnalysis, type ComplianceOutput } from '@/ai/flows/compliance-agent-flow';
import { collection, serverTimestamp } from 'firebase/firestore';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Progress } from '@/components/ui/progress';
import { useLanguage } from '@/components/language-context';

export default function ArkhaGlobalApp() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  const { language, setLanguage, t } = useLanguage();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ComplianceOutput | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !user || !firestore) return;

    setIsAnalyzing(true);
    setAnalysisResult(null);

    const documentPromises = Array.from(files).map(file => {
      return new Promise<{dataUri: string, fileName: string}>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve({ dataUri: reader.result as string, fileName: file.name });
        reader.readAsDataURL(file);
      });
    });

    try {
      const docs = await Promise.all(documentPromises);
      const result = await runComplianceAnalysis({
        documents: docs.map(d => ({ dataUri: d.dataUri })),
        language: language
      });

      setAnalysisResult(result);
      
      addDocumentNonBlocking(collection(firestore, 'users', user.uid, 'complianceAudits'), {
        timestamp: serverTimestamp(),
        riskStatus: result.analysis.riskStatus,
        discrepanciesCount: result.analysis.discrepancies.length,
        processedBy: 'ARKHA_CORE_AGENT',
        recommendation: result.recommendation,
        regionalContext: 'TIJUANA_BORDER_OPS'
      });

      toast({
        title: language === 'es' ? "Análisis Completado" : "Analysis Ready",
        description: `Status: ${result.analysis.riskStatus}.`,
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: language === 'es' ? "Fallo en Análisis" : "Analysis Failure",
        description: "Error synchronizing intelligence core.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (isUserLoading) return <div className="flex items-center justify-center min-h-screen bg-[#050505]"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!user) return <LandingPage onStart={() => initiateAnonymousSignIn(auth)} />;

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-[#050505] text-white selection:bg-primary/30">
        <ArkhaSidebar />
        <SidebarInset className="bg-transparent border-none">
          <header className="flex h-16 items-center justify-between px-8 border-b border-white/5 bg-[#050505]/80 backdrop-blur-2xl sticky top-0 z-50">
            <div className="flex items-center gap-6">
              <SidebarTrigger className="text-white/40 hover:text-white transition-colors" />
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="bg-primary/10 border-primary/20 text-primary text-[10px] font-black tracking-[0.2em] px-3 py-1">CORE 1.5 FLASH</Badge>
                <div className="h-4 w-px bg-white/10" />
                <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">{t.dashboard.nucleus} {t.dashboard.nucleusSpan}</span>
              </div>
            </div>
            <div className="flex items-center gap-5">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-white/40 hover:text-white text-[10px] font-black uppercase tracking-widest"
                onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}
              >
                <Globe className="h-4 w-4 mr-2" />
                {language === 'es' ? 'EN' : 'ES'}
              </Button>
              <Button variant="ghost" size="icon" className="text-white/40 hover:text-white hover:bg-white/5 relative">
                <Bell className="h-5 w-5" />
                <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 bg-primary rounded-full" />
              </Button>
              <Avatar className="h-9 w-9 border border-white/10 ring-2 ring-primary/20">
                <AvatarImage src="https://picsum.photos/seed/arkha-admin/200" />
                <AvatarFallback className="bg-[#111] text-primary font-black">ARK</AvatarFallback>
              </Avatar>
            </div>
          </header>

          <main className="p-8 space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-700">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-[#0a0a0a] p-8 rounded-[2rem] border border-white/5 shadow-2xl">
              <div className="space-y-2">
                <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-white">{t.dashboard.nucleus} <span className="text-primary">{t.dashboard.nucleusSpan}</span></h1>
                <p className="text-white/40 text-sm font-medium">{t.dashboard.nucleusDesc}</p>
              </div>
              <div className="flex items-center gap-3">
                <input type="file" ref={fileInputRef} className="hidden" multiple onChange={handleFileUpload} />
                <Button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isAnalyzing}
                  className="bg-primary hover:bg-primary/90 text-white gap-3 font-black px-10 h-14 rounded-2xl shadow-xl shadow-primary/20 group"
                >
                  {isAnalyzing ? <Loader2 className="h-5 w-5 animate-spin" /> : <Zap className="h-5 w-5 fill-current" />}
                  {t.dashboard.initiate}
                </Button>
                <Button variant="outline" className="border-white/10 bg-white/5 text-white/60 hover:text-white hover:bg-white/10 gap-3 font-bold h-14 rounded-2xl px-8">
                  <History className="h-5 w-5" /> {t.dashboard.recent}
                </Button>
              </div>
            </div>

            {isAnalyzing && (
              <div className="space-y-4 animate-pulse">
                <div className="flex items-center justify-between text-xs font-black uppercase tracking-widest text-primary">
                  <span>{t.dashboard.syncing}</span>
                  <span>45%</span>
                </div>
                <Progress value={45} className="h-2 bg-white/5" />
              </div>
            )}

            {analysisResult ? (
              <div className="grid gap-8 lg:grid-cols-3 animate-in slide-in-from-bottom-4 duration-500">
                <div className="lg:col-span-2 space-y-8">
                  <Card className="bg-[#0a0a0a] border-white/5 rounded-[2rem] overflow-hidden">
                    <CardHeader className="border-b border-white/5 px-8 py-6">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg font-black uppercase tracking-widest flex items-center gap-3 text-white">
                          <FileSearch className="h-5 w-5 text-primary" />
                          {t.results.intelligence}
                        </CardTitle>
                        <Badge className={`${
                          analysisResult.analysis.riskStatus === 'LOW' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 
                          analysisResult.analysis.riskStatus === 'MEDIUM' ? 'bg-orange-500/20 text-orange-400 border-orange-500/30' : 
                          'bg-red-500/20 text-red-400 border-red-500/30'
                        } font-black uppercase tracking-widest px-4`}>
                          {t.results.risk}: {analysisResult.analysis.riskStatus}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-8 space-y-8">
                      <div className="grid md:grid-cols-2 gap-8">
                        <div className="space-y-4">
                          <h3 className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">{t.results.entities}</h3>
                          <div className="space-y-2">
                            {analysisResult.extractedData.entities.map((e, i) => (
                              <div key={i} className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
                                <span className="font-bold text-xs text-white">{e.name}</span>
                                <Badge variant="outline" className="text-[9px] border-white/20 text-white/80">{e.taxId || 'Verified'}</Badge>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-4">
                          <h3 className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">{t.results.tracking}</h3>
                          <div className="space-y-2">
                            {analysisResult.extractedData.commodities.map((c, i) => (
                              <div key={i} className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-xs text-white">{c.description}</span>
                                  <span className="text-primary font-black text-[10px]">{c.quantity} {c.unit}</span>
                                </div>
                                {c.heatNumber && <div className="text-[9px] text-white/50 font-mono">HEAT: {c.heatNumber}</div>}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="p-8 rounded-[2rem] bg-primary/5 border border-primary/10 space-y-4">
                    <h3 className="text-sm font-black uppercase tracking-widest flex items-center gap-2 text-primary">
                      <Zap className="h-4 w-4 fill-current" />
                      {t.results.recommendation}
                    </h3>
                    <p className="text-sm font-medium text-white leading-relaxed italic">
                      "{analysisResult.recommendation}"
                    </p>
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="p-8 rounded-[2rem] bg-[#0a0a0a] border border-white/5 space-y-6">
                    <h3 className="text-sm font-black uppercase tracking-widest flex items-center gap-2 text-white">
                      <AlertTriangle className="h-4 w-4 text-orange-400" />
                      {t.results.discrepancy}
                    </h3>
                    <div className="space-y-4">
                      {analysisResult.analysis.discrepancies.length === 0 ? (
                        <div className="text-center py-10 space-y-2">
                          <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto opacity-20" />
                          <p className="text-[10px] font-bold text-white/20 uppercase">{t.results.zeroDiscrepancies}</p>
                        </div>
                      ) : (
                        analysisResult.analysis.discrepancies.map((d, i) => (
                          <div key={i} className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3 hover:border-orange-500/30 transition-colors">
                            <div className="flex items-center justify-between">
                              <Badge variant="outline" className="text-[9px] text-orange-400 border-orange-400/20">{d.severity}</Badge>
                              <div className="flex gap-1">
                                {d.sourceDocuments.map((s, si) => <div key={si} className="w-1.5 h-1.5 rounded-full bg-white/10" />)}
                              </div>
                            </div>
                            <p className="text-[11px] font-bold leading-relaxed text-white">{d.issue}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="p-8 rounded-[2rem] bg-gradient-to-br from-primary/10 to-transparent border border-white/5 space-y-4">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-primary" />
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-white/60">{t.results.regional}</h3>
                    </div>
                    <p className="text-[11px] font-bold leading-relaxed text-white/80">
                      {analysisResult.analysis.regionalCompliance}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-4">
                <StatCard title={t.dashboard.health} value="99.4%" icon={ShieldCheck} color="text-emerald-400" badge={t.stats.stable} description={t.stats.corridor} />
                <StatCard title={t.dashboard.active} value="1,240" icon={FileSearch} color="text-primary" badge="+12% AVG" description={t.stats.live} />
                <StatCard title={t.dashboard.mitigation} value="24/7" icon={Zap} color="text-orange-400" badge={t.stats.aiEnabled} description={t.stats.autonomous} />
                <StatCard title={t.dashboard.manual} value="82%" icon={Activity} color="text-cyan-400" badge={t.stats.saved} description={t.stats.efficiency} />
              </div>
            )}

            {!analysisResult && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-black uppercase tracking-tighter flex items-center gap-3 text-white">
                    <Truck className="h-5 w-5 text-primary" />
                    {t.dashboard.liveOps}
                  </h2>
                  <Button variant="ghost" className="text-[10px] font-black text-white/20 uppercase tracking-widest hover:text-white">{t.dashboard.viewRegistry}</Button>
                </div>
                <div className="grid lg:grid-cols-3 gap-6">
                  {logisticsStatus.map((log, idx) => (
                    <div key={idx} className="p-6 rounded-3xl bg-[#0a0a0a] border border-white/5 flex gap-5 items-start group hover:border-primary/30 transition-all cursor-pointer shadow-xl">
                      <div className={`p-4 rounded-2xl ${log.bg} shrink-0 border border-white/5 group-hover:scale-110 transition-transform`}>
                        <log.icon className={`h-5 w-5 ${log.color}`} />
                      </div>
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="text-[10px] font-black text-white uppercase tracking-wider">{log.title}</h4>
                          <span className="text-[9px] font-bold text-white/20 uppercase">{log.time}</span>
                        </div>
                        <p className="text-[11px] text-white/40 leading-relaxed font-bold">{log.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

function StatCard({ title, value, icon: Icon, color, badge, description }: any) {
  return (
    <Card className="bg-[#0a0a0a] border-white/5 text-white shadow-2xl overflow-hidden group hover:border-primary/20 transition-all rounded-[2rem]">
      <CardHeader className="flex flex-row items-center justify-between pb-2 px-6 pt-6">
        <CardTitle className="text-[9px] font-black uppercase tracking-[0.3em] text-white/20">{title}</CardTitle>
        <div className={`p-2 rounded-lg bg-white/5 ${color} group-hover:scale-110 transition-transform`}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="px-6 pb-6">
        <div className="text-4xl font-black tracking-tighter mb-2 text-white">{value}</div>
        <div className="flex flex-col gap-1.5">
          <Badge variant="outline" className={`text-[9px] font-black px-3 py-0.5 rounded-full border-white/5 bg-white/5 ${color} uppercase tracking-widest`}>
            {badge}
          </Badge>
          <p className="text-[9px] text-white/20 font-bold uppercase tracking-widest">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}

const logisticsStatus = [
  { title: "Otay Mesa Port", desc: "Batch H-8241 validated. Pre-clearance issued for autonomous entry.", time: "Just now", icon: ShieldCheck, color: "text-emerald-400", bg: "bg-emerald-400/5" },
  { title: "Risk Detection", desc: "Invoice-MTC discrepancy found in Shipment #9123. Delayed.", time: "12m ago", icon: AlertTriangle, color: "text-red-400", bg: "bg-red-400/5" },
  { title: "Customs Clearance", desc: "Consignment CTR-91234 cleared Ensenada Port. En-route.", time: "1h ago", icon: Truck, color: "text-primary", bg: "bg-primary/5" }
];

function ArkhaSidebar() {
  const { t } = useLanguage();
  const menuItems = [
    { icon: LayoutDashboard, label: t.sidebar.control, active: true },
    { icon: FileSearch, label: t.sidebar.agent },
    { icon: ShieldCheck, label: t.sidebar.risk },
    { icon: Truck, label: t.sidebar.border },
    { icon: Activity, label: t.sidebar.audit },
  ];

  return (
    <Sidebar className="bg-[#050505] border-r border-white/5">
      <SidebarHeader className="h-16 flex items-center px-8 border-b border-white/5">
        <div className="flex items-center gap-4 font-black text-2xl tracking-tighter text-white">
          <div className="bg-primary/10 p-2 rounded-xl border border-primary/20 ring-4 ring-primary/5">
            <Zap className="h-5 w-5 text-primary fill-current" />
          </div>
          <span className="uppercase tracking-tighter">ARKHA</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-4 py-8 space-y-8">
        <SidebarMenu>
          {menuItems.map((item, idx) => (
            <SidebarMenuItem key={idx}>
              <SidebarMenuButton 
                isActive={item.active}
                className={`w-full flex items-center gap-4 px-4 py-4 rounded-2xl transition-all duration-300 ${
                  item.active 
                    ? 'bg-primary text-white font-black shadow-lg shadow-primary/20' 
                    : 'text-white/20 hover:text-white hover:bg-white/5'
                }`}
              >
                <item.icon className={`h-5 w-5 ${item.active ? 'text-white' : ''}`} />
                <span className="text-[10px] font-black uppercase tracking-[0.2em]">{item.label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="px-6 py-8 border-t border-white/5">
        <div className="p-6 rounded-[1.5rem] bg-white/5 border border-white/5 space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse" />
            <span className="text-[10px] font-black text-white/60 uppercase tracking-widest">{t.sidebar.globalOps}</span>
          </div>
          <p className="text-[9px] font-bold text-white/20 uppercase tracking-widest leading-relaxed">{t.sidebar.status}</p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function LandingPage({ onStart }: { onStart: () => void }) {
  const { language, setLanguage, t } = useLanguage();
  return (
    <div className="flex flex-col min-h-screen bg-[#050505] text-white selection:bg-primary/30 font-body">
      <nav className="container mx-auto px-10 h-28 flex items-center justify-between">
        <div className="flex items-center gap-4 font-black text-3xl tracking-tighter">
          <div className="bg-primary/10 p-2.5 rounded-xl border border-primary/20 ring-8 ring-primary/5">
            <Zap className="h-7 w-7 text-primary fill-current" />
          </div>
          <span>ARKHA</span>
        </div>
        <div className="flex items-center gap-8">
          <div className="hidden lg:flex items-center gap-8 mr-8">
            <button className="text-white/40 hover:text-white font-black text-[10px] uppercase tracking-[0.3em] transition-colors">{t.nav.marketplace}</button>
            <button className="text-white/40 hover:text-white font-black text-[10px] uppercase tracking-[0.3em] transition-colors">{t.nav.rfqs}</button>
            <button className="text-white/40 hover:text-white font-black text-[10px] uppercase tracking-[0.3em] transition-colors">{t.nav.suppliers}</button>
            <button className="text-white/40 hover:text-white font-black text-[10px] uppercase tracking-[0.3em] transition-colors">{t.nav.logistics}</button>
            <button className="text-white/40 hover:text-white font-black text-[10px] uppercase tracking-[0.3em] transition-colors">{t.nav.about}</button>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-white/40 hover:text-white text-[10px] font-black uppercase tracking-widest"
            onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}
          >
            <Globe className="h-4 w-4 mr-2" />
            {language === 'es' ? 'EN' : 'ES'}
          </Button>
          <button className="text-white/40 hover:text-white font-black text-[11px] uppercase tracking-[0.3em] transition-colors" onClick={onStart}>{t.nav.login}</button>
          <Button className="bg-primary hover:bg-primary/90 text-white font-black rounded-2xl px-10 h-14 shadow-2xl shadow-primary/30" onClick={onStart}>
            {t.nav.activate}
          </Button>
        </div>
      </nav>

      <main className="flex-1 container mx-auto px-10 py-16 lg:py-32">
        <div className="max-w-5xl mb-32 space-y-12">
          <Badge variant="outline" className="text-primary border-primary/30 bg-primary/10 px-6 py-2 font-black text-[11px] tracking-[0.5em] uppercase rounded-full">
            {t.hero.badge}
          </Badge>
          <h1 className="text-8xl lg:text-[11rem] font-black tracking-tighter leading-[0.8] uppercase">
            {t.hero.title1} <br />
            <span className="text-primary">{t.hero.title2}</span>
          </h1>
          <p className="text-3xl text-white/30 max-w-3xl font-bold leading-tight">
            {t.hero.desc}
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-10">
          <FeatureCard title={t.features.agent.title} desc={t.features.agent.desc} icon={<FileSearch className="h-8 w-8 text-primary" />} />
          <FeatureCard title={t.features.risk.title} desc={t.features.risk.desc} icon={<ShieldCheck className="h-8 w-8 text-primary" />} />
          <FeatureCard title={t.features.ops.title} desc={t.features.ops.desc} icon={<Zap className="h-8 w-8 text-primary" />} />
        </div>

        <div className="mt-40 grid md:grid-cols-3 lg:grid-cols-6 gap-6">
          <CommodityCard title={language === 'es' ? "Acero" : "Steel"} icon="🏗️" />
          <CommodityCard title={language === 'es' ? "Cemento" : "Cement"} icon="🧱" />
          <CommodityCard title={language === 'es' ? "Petroquímica" : "Petrochemical"} icon="🧪" />
          <CommodityCard title={language === 'es' ? "Maquinaria" : "Machinery"} icon="🚜" />
          <CommodityCard title={language === 'es' ? "Minerales" : "Minerals"} icon="💎" />
          <CommodityCard title={language === 'es' ? "Energía" : "Energy"} icon="⚡" />
        </div>
      </main>

      <footer className="border-t border-white/5 py-24 bg-[#050505]">
        <div className="container mx-auto px-10 flex flex-col md:flex-row justify-between items-center gap-12">
          <div className="flex items-center gap-3 font-black text-2xl opacity-40">
            <Zap className="h-6 w-6" />
            <span>ARKHA GLOBAL</span>
          </div>
          <p className="text-white/20 text-[10px] font-black uppercase tracking-[0.6em]">
            © 2026 ARKHA GLOBAL. TIJUANA - OTAY MESA - ENSENADA.
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ title, desc, icon }: any) {
  return (
    <div className="group p-12 rounded-[3rem] bg-[#0a0a0a] border border-white/5 hover:border-primary/50 transition-all duration-700 cursor-pointer flex flex-col gap-10 shadow-2xl">
      <div className="p-6 bg-primary/5 w-fit rounded-2xl group-hover:bg-primary/20 transition-all group-hover:scale-110">{icon}</div>
      <div className="space-y-4">
        <h3 className="text-3xl font-black uppercase tracking-tight group-hover:text-primary transition-colors">{title}</h3>
        <p className="text-white/30 text-base leading-relaxed font-bold">{desc}</p>
      </div>
    </div>
  );
}

function CommodityCard({ title, icon }: { title: string, icon: string }) {
  return (
    <div className="p-8 rounded-[2rem] bg-[#0a0a0a] border border-white/5 hover:bg-white/5 transition-all text-center space-y-4 group cursor-pointer">
      <div className="text-4xl group-hover:scale-110 transition-transform">{icon}</div>
      <div className="text-[10px] font-black uppercase tracking-widest text-white/40 group-hover:text-white transition-colors">{title}</div>
    </div>
  );
}
