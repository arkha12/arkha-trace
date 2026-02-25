'use client';

import { useState, useRef } from 'react';
import { useUser, useFirebase, useCollection, useMemoFirebase } from '@/firebase';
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
  ArrowUpRight,
  BarChart3,
  Container,
  Clock,
  UserCheck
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
import { collection, query, orderBy, limit, serverTimestamp, doc, where } from 'firebase/firestore';
import { addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Progress } from '@/components/ui/progress';
import { useLanguage } from '@/components/language-context';
import { format } from 'date-fns';

type TabType = 'control' | 'agent' | 'risk' | 'border' | 'audit' | 'expert';

export default function ArkhaGlobalApp() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  const { language, setLanguage, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabType>('control');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ComplianceOutput | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Real-time Feed: Last 5 audits
  const recentAuditsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'users', user.uid, 'complianceAudits'),
      orderBy('timestamp', 'desc'),
      limit(5)
    );
  }, [firestore, user?.uid]);
  const { data: recentAudits } = useCollection(recentAuditsQuery);

  // Expert Validation: Audits with high/critical risk pending review
  const pendingReviewQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'users', user.uid, 'complianceAudits'),
      where('validatedByExpert', '==', false),
      where('riskStatus', 'in', ['HIGH', 'CRITICAL']),
      orderBy('timestamp', 'desc')
    );
  }, [firestore, user?.uid]);
  const { data: pendingAudits } = useCollection(pendingReviewQuery);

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
      
      const risk = result.analysis.riskStatus;
      const requiresReview = risk === 'HIGH' || risk === 'CRITICAL';

      addDocumentNonBlocking(collection(firestore, 'users', user.uid, 'complianceAudits'), {
        timestamp: serverTimestamp(),
        riskStatus: risk,
        discrepanciesCount: result.analysis.discrepancies.length,
        processedBy: 'ARKHA_CORE_AGENT',
        recommendation: result.recommendation,
        regionalContext: 'TIJUANA_BORDER_OPS',
        manualReviewRequired: requiresReview,
        validatedByExpert: false,
        expertNotes: ''
      });

      toast({
        title: language === 'es' ? "Análisis Completado" : "Analysis Ready",
        description: `Status: ${risk}. ${requiresReview ? (language === 'es' ? "Requiere validación experta." : "Expert validation required.") : ""}`,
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

  const handleExpertValidation = (auditId: string) => {
    if (!user || !firestore) return;
    updateDocumentNonBlocking(doc(firestore, 'users', user.uid, 'complianceAudits', auditId), {
      validatedByExpert: true,
      expertNotes: 'Validated by Regional Expert'
    });
    toast({
      title: language === 'es' ? "Validación Exitosa" : "Validation Successful",
      description: language === 'es' ? "Operación aprobada por experto." : "Operation approved by expert.",
    });
  };

  if (isUserLoading) return <div className="flex items-center justify-center min-h-screen bg-[#050505]"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!user) return <LandingPage onStart={() => initiateAnonymousSignIn(auth)} />;

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-[#050505] text-white selection:bg-primary/30">
        <ArkhaSidebar activeTab={activeTab} onTabChange={setActiveTab} />
        <SidebarInset className="bg-transparent border-none">
          <header className="flex h-16 items-center justify-between px-8 border-b border-white/5 bg-[#050505]/80 backdrop-blur-2xl sticky top-0 z-50">
            <div className="flex items-center gap-6">
              <SidebarTrigger className="text-white hover:text-primary transition-colors" />
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="bg-primary/10 border-primary/20 text-primary text-[10px] font-black tracking-[0.2em] px-3 py-1">ARKHA CORE v2.1</Badge>
                <div className="h-4 w-px bg-white/10" />
                <span className="text-[10px] font-bold text-white uppercase tracking-widest">{t.dashboard.nucleus} {t.dashboard.nucleusSpan}</span>
              </div>
            </div>
            <div className="flex items-center gap-5">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-white hover:text-primary text-[10px] font-black uppercase tracking-widest"
                onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}
              >
                <Globe className="h-4 w-4 mr-2" />
                {language === 'es' ? 'EN' : 'ES'}
              </Button>
              <Button variant="ghost" size="icon" className="text-white hover:text-primary hover:bg-white/5 relative">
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
            {activeTab === 'control' && (
              <>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-[#0a0a0a] p-8 rounded-[2rem] border border-white/5 shadow-2xl">
                  <div className="space-y-2">
                    <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-white">{t.dashboard.nucleus} <span className="text-primary">{t.dashboard.nucleusSpan}</span></h1>
                    <p className="text-white text-sm font-medium">{t.dashboard.nucleusDesc}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <input type="file" ref={fileInputRef} className="hidden" multiple onChange={handleFileUpload} />
                    <Button 
                      onClick={() => { setActiveTab('agent'); fileInputRef.current?.click(); }}
                      disabled={isAnalyzing}
                      className="bg-primary hover:bg-primary/90 text-white gap-3 font-black px-10 h-14 rounded-2xl shadow-xl shadow-primary/20 group"
                    >
                      {isAnalyzing ? <Loader2 className="h-5 w-5 animate-spin" /> : <Zap className="h-5 w-5 fill-current" />}
                      {t.dashboard.initiate}
                    </Button>
                    <Button variant="outline" onClick={() => setActiveTab('expert')} className="border-white/10 bg-white/5 text-white hover:text-primary hover:bg-white/10 gap-3 font-bold h-14 rounded-2xl px-8 relative">
                      <UserCheck className="h-5 w-5" /> 
                      {t.sidebar.expert}
                      {pendingAudits && pendingAudits.length > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500 text-[8px] items-center justify-center font-black">{pendingAudits.length}</span>
                        </span>
                      )}
                    </Button>
                  </div>
                </div>

                <div className="grid gap-6 md:grid-cols-4">
                  <StatCard title={t.dashboard.health} value="99.4%" icon={ShieldCheck} color="text-emerald-400" badge={t.stats.stable} description={t.stats.corridor} />
                  <StatCard title={t.dashboard.active} value="1,240" icon={FileSearch} color="text-primary" badge="+12% AVG" description={t.stats.live} />
                  <StatCard title={t.dashboard.mitigation} value="24/7" icon={Zap} color="text-orange-400" badge={t.stats.aiEnabled} description={t.stats.autonomous} />
                  <StatCard title={t.dashboard.manual} value="82%" icon={Activity} color="text-cyan-400" badge={t.stats.saved} description={t.stats.efficiency} />
                </div>

                <div className="grid lg:grid-cols-2 gap-8">
                  {/* Real-time Activity Feed */}
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-black uppercase tracking-tighter flex items-center gap-3 text-white">
                        <Clock className="h-5 w-5 text-primary" />
                        {t.dashboard.recentAudits}
                      </h2>
                    </div>
                    <div className="space-y-4">
                      {recentAudits?.map((audit) => (
                        <div key={audit.id} className="p-6 rounded-3xl bg-[#0a0a0a] border border-white/5 flex gap-5 items-center group hover:border-primary/30 transition-all shadow-xl">
                          <div className={`p-4 rounded-2xl shrink-0 border border-white/5 ${
                            audit.riskStatus === 'LOW' ? 'bg-emerald-400/5' : 
                            audit.riskStatus === 'MEDIUM' ? 'bg-orange-400/5' : 'bg-red-400/5'
                          }`}>
                            {audit.riskStatus === 'LOW' ? (
                              <ShieldCheck className="h-5 w-5 text-emerald-400" />
                            ) : (
                              <AlertTriangle className="h-5 w-5 text-orange-400" />
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <h4 className="text-[10px] font-black text-white uppercase tracking-wider">
                                {audit.processedBy}
                              </h4>
                              <span className="text-[9px] font-bold text-white uppercase opacity-70">
                                {audit.timestamp ? format(audit.timestamp.toDate(), 'HH:mm:ss') : '...'}
                              </span>
                            </div>
                            <p className="text-[11px] text-white leading-relaxed font-bold truncate max-w-[300px]">
                              {audit.recommendation}
                            </p>
                          </div>
                          <Badge className={`${
                            audit.riskStatus === 'LOW' ? 'bg-emerald-500/20 text-emerald-400' : 
                            audit.riskStatus === 'MEDIUM' ? 'bg-orange-500/20 text-orange-400' : 'bg-red-500/20 text-red-400'
                          } font-black text-[9px]`}>
                            {audit.riskStatus}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Border Ops Feed */}
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-black uppercase tracking-tighter flex items-center gap-3 text-white">
                        <MapPin className="h-5 w-5 text-primary" />
                        {t.dashboard.liveOps}
                      </h2>
                    </div>
                    <div className="space-y-4">
                      {logisticsStatus.map((log, idx) => (
                        <div key={idx} className="p-6 rounded-3xl bg-[#0a0a0a] border border-white/5 flex gap-5 items-center group hover:border-primary/30 transition-all shadow-xl">
                          <div className={`p-4 rounded-2xl ${log.bg} shrink-0 border border-white/5 group-hover:scale-110 transition-transform`}>
                            <log.icon className={`h-5 w-5 ${log.color}`} />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <h4 className="text-[10px] font-black text-white uppercase tracking-wider">{log.title}</h4>
                              <span className="text-[9px] font-bold text-white uppercase opacity-70">{log.time}</span>
                            </div>
                            <p className="text-[11px] text-white leading-relaxed font-bold">{log.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'agent' && (
              <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center justify-between bg-[#0a0a0a] p-8 rounded-[2rem] border border-white/5">
                  <div className="space-y-2">
                    <h1 className="text-4xl font-black tracking-tighter uppercase text-white">{t.sidebar.agent}</h1>
                    <p className="text-white text-sm font-medium">{t.dashboard.nucleusDesc}</p>
                  </div>
                  <Button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isAnalyzing}
                    className="bg-primary hover:bg-primary/90 text-white gap-3 font-black px-10 h-14 rounded-2xl"
                  >
                    <Plus className="h-5 w-5" />
                    {t.dashboard.initiate}
                  </Button>
                </div>

                {isAnalyzing && (
                  <div className="space-y-4 p-8 rounded-[2rem] bg-[#0a0a0a] border border-white/5">
                    <div className="flex items-center justify-between text-xs font-black uppercase tracking-widest text-primary">
                      <span>{t.dashboard.syncing}</span>
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </div>
                    <Progress value={65} className="h-2 bg-white/5" />
                  </div>
                )}

                {analysisResult && (
                  <div className="grid gap-8 lg:grid-cols-3">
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
                              <h3 className="text-[10px] font-black text-white uppercase tracking-[0.2em]">{t.results.entities}</h3>
                              <div className="space-y-2">
                                {analysisResult.extractedData.entities.map((e, i) => (
                                  <div key={i} className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
                                    <span className="font-bold text-sm text-white">{e.name}</span>
                                    <Badge variant="outline" className="text-[9px] border-white text-white">{e.taxId || 'Verified'}</Badge>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div className="space-y-4">
                              <h3 className="text-[10px] font-black text-white uppercase tracking-[0.2em]">{t.results.tracking}</h3>
                              <div className="space-y-2">
                                {analysisResult.extractedData.commodities.map((c, i) => (
                                  <div key={i} className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-1">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-sm text-white">{c.description}</span>
                                      <span className="text-primary font-black text-xs">{c.quantity} {c.unit}</span>
                                    </div>
                                    {c.heatNumber && <div className="text-[10px] text-white font-mono">HEAT: {c.heatNumber}</div>}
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
                        <p className="text-base font-bold text-white leading-relaxed italic">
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
                              <p className="text-[10px] font-bold text-white uppercase">{t.results.zeroDiscrepancies}</p>
                            </div>
                          ) : (
                            analysisResult.analysis.discrepancies.map((d, i) => (
                              <div key={i} className="p-5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
                                <Badge variant="outline" className="text-[9px] text-orange-400 border-orange-400">{d.severity}</Badge>
                                <p className="text-[12px] font-bold leading-relaxed text-white">{d.issue}</p>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'expert' && (
              <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                <div className="flex flex-col gap-2">
                  <h1 className="text-4xl font-black tracking-tighter uppercase text-white">{t.sidebar.expert}</h1>
                  <p className="text-white text-sm font-medium uppercase tracking-widest">{t.dashboard.pendingReview}</p>
                </div>

                <div className="grid gap-6">
                  {(!pendingAudits || pendingAudits.length === 0) ? (
                    <div className="flex flex-col items-center justify-center py-20 bg-[#0a0a0a] rounded-[2rem] border border-white/5 space-y-4">
                      <CheckCircle2 className="h-16 w-16 text-emerald-400 opacity-20" />
                      <p className="text-white font-black uppercase tracking-widest opacity-60">{t.dashboard.noPending}</p>
                    </div>
                  ) : (
                    pendingAudits.map((audit) => (
                      <Card key={audit.id} className="bg-[#0a0a0a] border-white/5 rounded-[2rem] overflow-hidden group hover:border-primary/30 transition-all">
                        <CardContent className="p-8">
                          <div className="flex flex-col lg:flex-row gap-8 items-start lg:items-center">
                            <div className="shrink-0 p-6 rounded-3xl bg-red-400/5 border border-red-400/10">
                              <AlertTriangle className="h-8 w-8 text-red-400" />
                            </div>
                            <div className="flex-1 space-y-4">
                              <div className="flex items-center gap-3">
                                <Badge className="bg-red-500/20 text-red-400 font-black uppercase tracking-widest px-3">{audit.riskStatus}</Badge>
                                <span className="text-[10px] font-black text-white uppercase tracking-widest opacity-70">
                                  {audit.timestamp ? format(audit.timestamp.toDate(), 'PPP p') : '...'}
                                </span>
                              </div>
                              <div className="space-y-2">
                                <h3 className="text-sm font-black text-white uppercase tracking-widest">{t.results.recommendation}</h3>
                                <p className="text-base font-bold text-white leading-relaxed italic">"{audit.recommendation}"</p>
                              </div>
                              <div className="pt-4 flex items-center gap-4">
                                <Button 
                                  onClick={() => handleExpertValidation(audit.id)}
                                  className="bg-emerald-500 hover:bg-emerald-600 text-white font-black px-8 rounded-xl gap-2"
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                  {t.dashboard.approve}
                                </Button>
                              </div>
                            </div>
                            <div className="w-full lg:w-72 p-6 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
                              <h4 className="text-[10px] font-black text-white uppercase tracking-widest flex items-center gap-2">
                                <MapPin className="h-3 w-3" />
                                {t.results.regional}
                              </h4>
                              <p className="text-[11px] font-bold text-white uppercase">{audit.regionalContext}</p>
                              <div className="h-px bg-white/10 w-full" />
                              <div className="flex items-center justify-between">
                                <span className="text-[9px] font-black text-white uppercase opacity-70">Issues Found</span>
                                <span className="text-[9px] font-black text-red-400">{audit.discrepanciesCount}</span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            )}

            {(activeTab === 'risk' || activeTab === 'border' || activeTab === 'audit') && (
              <div className="flex flex-col items-center justify-center py-32 space-y-6 animate-in fade-in duration-1000">
                <div className="relative">
                  <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full" />
                  <BarChart3 className="h-24 w-24 text-primary relative" />
                </div>
                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-black uppercase tracking-tighter text-white">
                    {activeTab === 'risk' ? t.sidebar.risk : activeTab === 'border' ? t.sidebar.border : t.sidebar.audit}
                  </h2>
                  <p className="text-white text-sm font-medium uppercase tracking-[0.2em]">{t.sidebar.status}</p>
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
        <CardTitle className="text-[9px] font-black uppercase tracking-[0.3em] text-white">{title}</CardTitle>
        <div className={`p-2 rounded-lg bg-white/5 ${color} group-hover:scale-110 transition-transform`}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="px-6 pb-6">
        <div className="text-4xl font-black tracking-tighter mb-2 text-white">{value}</div>
        <div className="flex flex-col gap-1.5">
          <Badge variant="outline" className={`text-[9px] font-black px-3 py-0.5 rounded-full border-white/10 bg-white/5 ${color} uppercase tracking-widest`}>
            {badge}
          </Badge>
          <p className="text-[9px] text-white font-bold uppercase tracking-widest opacity-80">{description}</p>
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

function ArkhaSidebar({ activeTab, onTabChange }: { activeTab: TabType, onTabChange: (tab: TabType) => void }) {
  const { t } = useLanguage();
  const menuItems: { icon: any, label: string, tab: TabType }[] = [
    { icon: LayoutDashboard, label: t.sidebar.control, tab: 'control' },
    { icon: FileSearch, label: t.sidebar.agent, tab: 'agent' },
    { icon: UserCheck, label: t.sidebar.expert, tab: 'expert' },
    { icon: ShieldCheck, label: t.sidebar.risk, tab: 'risk' },
    { icon: Truck, label: t.sidebar.border, tab: 'border' },
    { icon: Activity, label: t.sidebar.audit, tab: 'audit' },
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
      <SidebarContent className="px-4 py-8 space-y-1">
        <SidebarMenu>
          {menuItems.map((item, idx) => (
            <SidebarMenuItem key={idx}>
              <SidebarMenuButton 
                isActive={activeTab === item.tab}
                onClick={() => onTabChange(item.tab)}
                className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl transition-all duration-300 relative group overflow-hidden ${
                  activeTab === item.tab 
                    ? 'bg-white/10 text-white shadow-inner' 
                    : 'text-white/60 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                {activeTab === item.tab && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary shadow-[0_0_10px_rgba(37,99,235,0.8)]" />
                )}
                <item.icon className={`h-5 w-5 shrink-0 transition-colors ${activeTab === item.tab ? 'text-primary' : 'text-current'}`} />
                <span className={`text-[10px] font-black uppercase tracking-[0.2em] whitespace-nowrap transition-all ${activeTab === item.tab ? 'translate-x-1' : ''}`}>
                  {item.label}
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="px-6 py-8 border-t border-white/5">
        <div className="p-6 rounded-[1.5rem] bg-white/5 border border-white/5 space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse" />
            <span className="text-[10px] font-black text-white uppercase tracking-widest">{t.sidebar.globalOps}</span>
          </div>
          <p className="text-[9px] font-bold text-white uppercase tracking-widest leading-relaxed opacity-70">{t.sidebar.status}</p>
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
        <div className="flex items-center gap-4 font-black text-3xl tracking-tighter text-white">
          <div className="bg-primary/10 p-2.5 rounded-xl border border-primary/20 ring-8 ring-primary/5">
            <Zap className="h-7 w-7 text-primary fill-current" />
          </div>
          <span>ARKHA</span>
        </div>
        <div className="flex items-center gap-8">
          <div className="hidden lg:flex items-center gap-8 mr-8">
            <button className="text-white hover:text-primary font-black text-[10px] uppercase tracking-[0.3em] transition-colors">{t.nav.marketplace}</button>
            <button className="text-white hover:text-primary font-black text-[10px] uppercase tracking-[0.3em] transition-colors">{t.nav.rfqs}</button>
            <button className="text-white hover:text-primary font-black text-[10px] uppercase tracking-[0.3em] transition-colors">{t.nav.suppliers}</button>
            <button className="text-white hover:text-primary font-black text-[10px] uppercase tracking-[0.3em] transition-colors">{t.nav.logistics}</button>
            <button className="text-white hover:text-primary font-black text-[10px] uppercase tracking-[0.3em] transition-colors">{t.nav.about}</button>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-white hover:text-primary text-[10px] font-black uppercase tracking-widest"
            onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}
          >
            <Globe className="h-4 w-4 mr-2" />
            {language === 'es' ? 'EN' : 'ES'}
          </Button>
          <button className="text-white hover:text-primary font-black text-[11px] uppercase tracking-[0.3em] transition-colors" onClick={onStart}>{t.nav.login}</button>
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
          <h1 className="text-8xl lg:text-[11rem] font-black tracking-tighter leading-[0.8] uppercase text-white">
            {t.hero.title1} <br />
            <span className="text-primary">{t.hero.title2}</span>
          </h1>
          <p className="text-3xl text-white max-w-3xl font-bold leading-tight opacity-80">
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
          <div className="flex items-center gap-3 font-black text-2xl opacity-40 text-white">
            <Zap className="h-6 w-6" />
            <span>ARKHA GLOBAL</span>
          </div>
          <p className="text-white text-[10px] font-black uppercase tracking-[0.6em] opacity-60">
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
      <div className="space-y-4 text-white">
        <h3 className="text-3xl font-black uppercase tracking-tight group-hover:text-primary transition-colors">{title}</h3>
        <p className="text-base leading-relaxed font-bold opacity-70">{desc}</p>
      </div>
    </div>
  );
}

function CommodityCard({ title, icon }: { title: string, icon: string }) {
  return (
    <div className="p-8 rounded-[2rem] bg-[#0a0a0a] border border-white/5 hover:bg-white/5 transition-all text-center space-y-4 group cursor-pointer">
      <div className="text-4xl group-hover:scale-110 transition-transform">{icon}</div>
      <div className="text-[10px] font-black uppercase tracking-widest text-white group-hover:text-primary transition-colors opacity-70">{title}</div>
    </div>
  );
}
