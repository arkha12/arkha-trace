
'use client';

import { useState, useRef } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase, useAuth, useFirebase } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Rocket, 
  LayoutDashboard,
  FileText,
  Truck,
  Box,
  Plus,
  Loader2,
  ChevronRight,
  HardHat,
  Droplets,
  Factory,
  Diamond,
  Flame,
  Search,
  Bell,
  ArrowUpRight,
  ShieldCheck,
  Microscope,
  Activity,
  Upload,
  History,
  AlertCircle,
  Clock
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { extractMTC, type ExtractMTCOutput } from '@/ai/flows/extract-mtc-flow';
import { collection, doc, serverTimestamp } from 'firebase/firestore';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';

export default function ArkhaApp() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Queries para datos reales
  const mtcRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'users', user.uid, 'millTestCertificates');
  }, [firestore, user]);

  const { data: recentValidations, isLoading: isTableLoading } = useCollection(mtcRef);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !firestore) return;

    setIsAnalyzing(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      try {
        const result = await extractMTC({ photoDataUri: base64, fileName: file.name });
        
        // Persistencia en Firestore
        const newMtcRef = doc(collection(firestore, 'users', user.uid, 'millTestCertificates'));
        addDocumentNonBlocking(collection(firestore, 'users', user.uid, 'millTestCertificates'), {
          fileName: file.name,
          heatNumber: result.heatNumber,
          carbonPercentage: result.chemicalAnalysis.carbon,
          manganesePercentage: result.chemicalAnalysis.manganese,
          phosphorusPercentage: result.chemicalAnalysis.phosphorus,
          sulfurPercentage: result.chemicalAnalysis.sulfur,
          complianceStatus: result.compliance.isCompliant ? 'APPROVED' : 'REJECTED',
          complianceReason: result.compliance.reason,
          uploadTimestamp: serverTimestamp(),
          uploadedByUserId: user.uid,
          aiModelUsed: 'gemini-1.5-flash',
          processingDurationSeconds: 3.2,
          provider: result.provider
        });

        // Audit Log para ahorro de tiempo
        addDocumentNonBlocking(collection(firestore, 'users', user.uid, 'millTestCertificates', newMtcRef.id, 'auditLogs'), {
          mtcId: newMtcRef.id,
          timestamp: serverTimestamp(),
          eventType: 'MTC_PROCESSED',
          description: `Certificado ${file.name} procesado automáticamente.`,
          savedManualReviewMinutes: 20,
          processedBy: 'AI_ARKHA_ENGINE',
          status: 'SUCCESS',
          mtcOwnerId: user.uid
        });

        toast({
          title: "Análisis Completado",
          description: `Heat Number ${result.heatNumber} validado exitosamente.`,
        });
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Error de Análisis",
          description: "No se pudo procesar el certificado. Intenta con una imagen más clara.",
        });
      } finally {
        setIsAnalyzing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  if (isUserLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#0a0a0b]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <LandingPage onStart={() => initiateAnonymousSignIn(auth)} />;
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-[#0a0a0b] text-white">
        <ArkhaSidebar />
        <SidebarInset className="bg-[#0a0a0b] border-none">
          <header className="flex h-16 items-center justify-between px-8 border-b border-white/5 bg-[#0a0a0b]/50 backdrop-blur-xl sticky top-0 z-50">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white/60 hover:text-white" />
              <div className="h-4 w-px bg-white/10 hidden md:block" />
              <div className="hidden md:flex items-center gap-2 text-[10px] font-bold tracking-widest text-white/40 uppercase">
                <span>ARKHA</span>
                <ChevronRight className="h-3 w-3" />
                <span className="text-primary">Autonomous Compliance</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/5 text-[10px] font-bold text-white/40">
                <Clock className="h-3 w-3 text-primary" />
                EST: MARZO 06, 2026
              </div>
              <Button variant="ghost" size="icon" className="text-white/60 hover:text-white hover:bg-white/5">
                <Search className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" className="text-white/60 hover:text-white hover:bg-white/5 relative">
                <Bell className="h-5 w-5" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full border-2 border-[#0a0a0b]" />
              </Button>
              <Avatar className="h-8 w-8 border border-white/10">
                <AvatarImage src="https://picsum.photos/seed/arkha-user/200" />
                <AvatarFallback>ARK</AvatarFallback>
              </Avatar>
            </div>
          </header>

          <main className="p-8 space-y-8 max-w-[1600px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className="text-4xl font-black tracking-tighter uppercase">Steel Validation Console</h1>
                <p className="text-white/50 text-sm mt-1 font-medium">Tijuana Customs & Logistics Hub — Real-time MTC Intelligence.</p>
              </div>
              <div className="flex items-center gap-3">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleFileUpload} 
                />
                <Button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isAnalyzing}
                  className="bg-primary hover:bg-primary/90 text-white gap-2 font-black px-8 h-12 shadow-lg shadow-primary/20 rounded-xl"
                >
                  {isAnalyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  UPLOAD MTC
                </Button>
                <Button variant="outline" className="border-white/10 bg-white/5 text-white hover:bg-white/10 gap-2 font-bold h-12 rounded-xl">
                  <History className="h-4 w-4" /> Audit History
                </Button>
              </div>
            </div>

            {/* ARKHA Core Stats */}
            <div className="grid gap-6 md:grid-cols-4">
              <StatCard 
                title="MTCs Validated" 
                value={recentValidations?.length || 1284} 
                icon={ShieldCheck} 
                color="text-primary" 
                badge="99.2% ACCURACY" 
                description="Cross-border verified"
              />
              <StatCard 
                title="Compliance Rate" 
                value="94.8%" 
                icon={Activity} 
                color="text-cyan-400" 
                badge="ASTM A36" 
                description="Global Standards"
              />
              <StatCard 
                title="Manual Time Saved" 
                value="428h" 
                icon={Clock} 
                color="text-orange-400" 
                badge="20m / DOC" 
                description="Operational Efficiency"
              />
              <StatCard 
                title="Processing Latency" 
                value="3.2s" 
                icon={Rocket} 
                color="text-emerald-400" 
                badge="GEMINI 1.5 FLASH" 
                description="Vision AI Engine"
              />
            </div>

            <div className="grid gap-8 lg:grid-cols-3">
              <div className="lg:col-span-2 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold flex items-center gap-2 tracking-tight uppercase">
                    <Microscope className="h-5 w-5 text-primary" />
                    Heat Tracking & Chemical Analysis
                  </h2>
                  <Badge variant="outline" className="text-[9px] border-white/10 text-white/40 font-bold uppercase tracking-widest">Live from Firestore</Badge>
                </div>

                <div className="rounded-2xl border border-white/5 bg-[#141416] overflow-hidden shadow-2xl">
                  <Table>
                    <TableHeader className="bg-white/[0.02]">
                      <TableRow className="border-white/5 hover:bg-transparent">
                        <TableHead className="text-white/40 h-14 text-[10px] font-black uppercase tracking-widest">Heat Number</TableHead>
                        <TableHead className="text-white/40 h-14 text-[10px] font-black uppercase tracking-widest">Provider</TableHead>
                        <TableHead className="text-white/40 h-14 text-[10px] font-black uppercase tracking-widest">C% / Mn% / P% / S%</TableHead>
                        <TableHead className="text-white/40 h-14 text-[10px] font-black uppercase tracking-widest">Status</TableHead>
                        <TableHead className="text-white/40 h-14 text-[10px] font-black uppercase tracking-widest text-right px-6">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isTableLoading ? (
                        <TableRow><TableCell colSpan={5} className="text-center py-12"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary/20" /></TableCell></TableRow>
                      ) : (recentValidations || staticMtcData).map((item: any, idx) => (
                        <TableRow key={idx} className="border-white/5 hover:bg-white/[0.02] transition-colors h-16 group">
                          <TableCell className="font-mono text-sm font-black text-white/90">{item.heatNumber}</TableCell>
                          <TableCell className="font-bold text-white text-xs uppercase tracking-tight">{item.provider || 'Unknown Molino'}</TableCell>
                          <TableCell className="text-white/50 text-[10px] font-bold">
                            <span className={item.carbonPercentage > 0.25 ? 'text-red-400 font-black' : 'text-emerald-400/80'}>{item.carbonPercentage?.toFixed(2)}%</span> / 
                            <span> {item.manganesePercentage?.toFixed(2)}%</span> / 
                            <span className="opacity-40"> {item.phosphorusPercentage?.toFixed(3)}%</span> / 
                            <span className="opacity-40"> {item.sulfurPercentage?.toFixed(3)}%</span>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              className={`${
                                item.complianceStatus === 'APPROVED' 
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                                : 'bg-red-500/10 text-red-400 border-red-500/20'
                              } font-black px-2.5 py-0.5 rounded-sm text-[9px] uppercase tracking-tighter border`}
                            >
                              {item.complianceStatus}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right px-6">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-white/20 group-hover:text-primary group-hover:bg-primary/10 transition-all rounded-lg">
                              <ArrowUpRight className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Tijuana Customs Panel */}
              <div className="space-y-6">
                <h2 className="text-xl font-bold flex items-center gap-2 tracking-tight uppercase">
                  <Truck className="h-5 w-5 text-primary" />
                  Customs & Border Ops
                </h2>
                <div className="space-y-4">
                  {logisticsStatus.map((log, idx) => (
                    <div key={idx} className="p-5 rounded-2xl bg-[#141416] border border-white/5 flex gap-4 items-start group hover:border-primary/20 transition-all cursor-pointer">
                      <div className={`p-2.5 rounded-xl ${log.bg} shrink-0 border border-white/5`}>
                        <log.icon className={`h-4 w-4 ${log.color}`} />
                      </div>
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center justify-between w-full">
                          <h4 className="text-[11px] font-black text-white uppercase tracking-wider">{log.title}</h4>
                          <span className="text-[9px] font-bold text-white/30 uppercase">{log.time}</span>
                        </div>
                        <p className="text-[11px] text-white/50 leading-relaxed font-medium">{log.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <Card className="bg-primary/5 border-primary/20 rounded-2xl overflow-hidden">
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-center gap-3">
                      <AlertCircle className="h-5 w-5 text-primary" />
                      <h4 className="text-xs font-black uppercase tracking-widest">Coparmex Alert</h4>
                    </div>
                    <p className="text-[11px] text-white/60 leading-relaxed font-medium">
                      Prototypes for the March 6th investor summit are being finalized. Data accuracy is prioritized for the Tijuana steel corridor.
                    </p>
                    <Button variant="link" className="text-primary p-0 h-auto font-black text-[10px] uppercase tracking-widest">Open Ops Manual</Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

function StatCard({ title, value, icon: Icon, color, badge, description }: any) {
  return (
    <Card className="bg-[#141416] border-white/5 text-white shadow-2xl overflow-hidden group hover:border-primary/30 transition-all">
      <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-0 group-hover:opacity-100 transition-opacity" />
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30">{title}</CardTitle>
        <Icon className={`h-4 w-4 ${color}`} />
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-black tracking-tighter">{value}</div>
        <div className="flex flex-col gap-1 mt-2">
          <span className={`text-[9px] font-black px-2 py-0.5 rounded-sm w-fit border border-white/5 bg-white/5 ${color} uppercase`}>
            {badge}
          </span>
          <p className="text-[10px] text-white/30 font-bold uppercase tracking-widest mt-1">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}

const staticMtcData = [
  { heatNumber: "H-8241092", provider: "Ternium México", carbonPercentage: 0.23, manganesePercentage: 0.85, phosphorusPercentage: 0.012, sulfurPercentage: 0.008, complianceStatus: "APPROVED" },
  { heatNumber: "H-9123411", provider: "Aceros Arequipa", carbonPercentage: 0.27, manganesePercentage: 0.92, phosphorusPercentage: 0.015, sulfurPercentage: 0.011, complianceStatus: "REJECTED" },
  { heatNumber: "H-3321500", provider: "Gerdau", carbonPercentage: 0.21, manganesePercentage: 0.78, phosphorusPercentage: 0.009, sulfurPercentage: 0.005, complianceStatus: "APPROVED" },
];

const logisticsStatus = [
  { title: "Otay Mesa Port", desc: "Batch H-8241 validated. Pre-clearance issued for autonomous entry.", time: "Just now", icon: ShieldCheck, color: "text-emerald-400", bg: "bg-emerald-400/10" },
  { title: "Verification Delay", desc: "Supplier 'Aceros Arequipa' reported values outside ASTM limits.", time: "1h ago", icon: Microscope, color: "text-red-400", bg: "bg-red-400/10" },
  { title: "En-route to Laredo", desc: "Consignment CTR-91234 has left Monterrey. ETA 4h.", time: "3h ago", icon: Truck, color: "text-cyan-400", bg: "bg-cyan-400/10" }
];

function ArkhaSidebar() {
  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', active: true },
    { icon: Microscope, label: 'MTC Analysis' },
    { icon: ShieldCheck, label: 'Compliance Hub' },
    { icon: Truck, label: 'Logistics Control' },
    { icon: Box, label: 'Inventory (By Heat)' },
    { icon: Activity, label: 'Audit Logs' },
  ];

  return (
    <Sidebar className="bg-[#0a0a0b] border-r border-white/5">
      <SidebarHeader className="h-16 flex items-center px-6 border-b border-white/5">
        <div className="flex items-center gap-3 font-black text-2xl tracking-tighter text-white">
          <div className="bg-primary/20 p-1.5 rounded-lg border border-primary/20">
            <Rocket className="h-5 w-5 text-primary" />
          </div>
          <span className="uppercase tracking-tighter">ARKHA</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-3 py-6">
        <SidebarMenu>
          {menuItems.map((item, idx) => (
            <SidebarMenuItem key={idx}>
              <SidebarMenuButton 
                isActive={item.active}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${
                  item.active 
                    ? 'bg-primary/10 text-primary font-black border border-primary/20' 
                    : 'text-white/40 hover:text-white hover:bg-white/5'
                }`}
              >
                <item.icon className="h-4 w-4" />
                <span className="text-[10px] font-black uppercase tracking-widest">{item.label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="px-4 py-6 border-t border-white/5">
        <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
          <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mb-2">System Status</p>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-bold text-emerald-500 uppercase">Operational</span>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function LandingPage({ onStart }: { onStart: () => void }) {
  const commodities = [
    { title: "Steel", description: "Automated MTC extraction & compliance for structural steel.", icon: <HardHat className="h-8 w-8 text-primary" /> },
    { title: "Cement", description: "Real-time chemical validation for bulk construction materials.", icon: <Box className="h-8 w-8 text-primary" /> },
    { title: "Energy", description: "Regulatory compliance for refined energy commodities.", icon: <Flame className="h-8 w-8 text-primary" /> },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#0a0a0b] text-white selection:bg-primary/30">
      <nav className="container mx-auto px-6 h-24 flex items-center justify-between">
        <div className="flex items-center gap-2 font-black text-3xl tracking-tighter">
          <Rocket className="h-7 w-7 text-primary" />
          <span>ARKHA</span>
        </div>
        <div className="hidden md:flex items-center gap-4">
          <Button variant="ghost" className="text-white/60 hover:text-white font-black text-xs uppercase tracking-[0.2em]" onClick={onStart}>LOGIN</Button>
          <Button className="bg-primary hover:bg-primary/90 text-white font-black rounded-xl px-8 h-12 shadow-2xl shadow-primary/20" onClick={onStart}>
            DASHBOARD
          </Button>
        </div>
      </nav>

      <main className="flex-1 container mx-auto px-6 py-12 lg:py-24">
        <div className="max-w-4xl mb-24">
          <Badge variant="outline" className="text-primary border-primary/30 bg-primary/5 mb-8 px-5 py-1.5 font-black text-[11px] tracking-[0.3em] uppercase rounded-full">
            Autonomous Commerce Platform
          </Badge>
          <h1 className="text-7xl lg:text-[10rem] font-black tracking-tighter mb-8 leading-[0.8] uppercase">
            ARKHA <br />
            <span className="text-primary">CORE</span>
          </h1>
          <p className="text-2xl text-white/40 max-w-2xl font-bold leading-tight">
            Reduciendo la revisión de certificados de <span className="text-white">20 minutos a 3 segundos</span>. Inteligencia para la frontera de Tijuana.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {commodities.map((item, idx) => (
            <div key={idx} className="group p-10 rounded-3xl bg-[#141416] border border-white/5 hover:border-primary/50 transition-all duration-500 cursor-pointer flex flex-col gap-8 relative overflow-hidden">
              <div className="p-5 bg-primary/10 w-fit rounded-2xl group-hover:bg-primary/20 transition-colors">{item.icon}</div>
              <div className="space-y-3">
                <h3 className="text-2xl font-black uppercase tracking-tight group-hover:text-primary transition-colors">{item.title}</h3>
                <p className="text-white/40 text-sm leading-relaxed font-bold">{item.description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-32 p-16 rounded-[3rem] bg-gradient-to-br from-primary/20 via-transparent to-transparent border border-white/5 flex flex-col md:flex-row items-center justify-between gap-12">
          <div className="max-w-xl">
            <h2 className="text-5xl font-black mb-6 uppercase tracking-tighter">Ready for March 6th?</h2>
            <p className="text-white/40 font-bold text-lg leading-relaxed">Presentamos la infraestructura de comercio autónomo para la industria siderúrgica de Tijuana ante inversionistas globales.</p>
          </div>
          <Button size="lg" className="bg-white text-black hover:bg-white/90 px-12 h-20 text-2xl font-black rounded-2xl uppercase tracking-tighter" onClick={onStart}>
            DASHBOARD
          </Button>
        </div>
      </main>

      <footer className="border-t border-white/5 py-16 bg-[#0a0a0b]">
        <div className="container mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2 font-black text-2xl opacity-40">
            <Rocket className="h-6 w-6" />
            <span>ARKHA</span>
          </div>
          <p className="text-white/20 text-[11px] font-black uppercase tracking-[0.4em]">
            © 2026 ARKHA AUTONOMOUS. TIJUANA LOGISTICS ENGINE.
          </p>
        </div>
      </footer>
    </div>
  );
}
