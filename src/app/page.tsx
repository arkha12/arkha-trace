'use client';

import { useState } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase, useAuth, useFirebase } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Rocket, 
  LayoutDashboard,
  ShoppingBag,
  FileText,
  ClipboardList,
  Wrench,
  Truck,
  Users,
  Box,
  Tag,
  Settings,
  HelpCircle,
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
  FileSearch,
  Activity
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

export default function ArkhaApp() {
  const { user, isUserLoading } = useUser();
  const { auth } = useFirebase();
  const { toast } = useToast();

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
          <header className="flex h-16 items-center justify-between px-8 border-b border-white/5">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white/60 hover:text-white" />
              <div className="h-4 w-px bg-white/10 hidden md:block" />
              <div className="hidden md:flex items-center gap-2 text-xs font-medium text-white/40">
                <span>ARKHA</span>
                <ChevronRight className="h-3 w-3" />
                <span className="text-white/80">Quality Control Dashboard</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" className="text-white/60 hover:text-white hover:bg-white/5">
                <Search className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" className="text-white/60 hover:text-white hover:bg-white/5 relative">
                <Bell className="h-5 w-5" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full border-2 border-[#0a0a0b]" />
              </Button>
              <Avatar className="h-8 w-8 border border-white/10">
                <AvatarImage src="https://picsum.photos/seed/arkha-user/200" />
                <AvatarFallback>JD</AvatarFallback>
              </Avatar>
            </div>
          </header>

          <main className="p-8 space-y-8 max-w-[1600px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Steel Analysis Console</h1>
                <p className="text-white/50 text-sm mt-1">Real-time MTC validation & compliance engine.</p>
              </div>
              <div className="flex items-center gap-3">
                <Button className="bg-primary hover:bg-primary/90 text-white gap-2 font-bold px-6 shadow-lg shadow-primary/20">
                  <Plus className="h-4 w-4" /> Upload MTC
                </Button>
                <Button variant="outline" className="border-white/10 bg-white/5 text-white hover:bg-white/10 gap-2 font-semibold">
                  <FileSearch className="h-4 w-4" /> Batch Process
                </Button>
              </div>
            </div>

            {/* Stats Grid - Focused on ARKHA core */}
            <div className="grid gap-6 md:grid-cols-4">
              <Card className="bg-[#141416] border-white/5 text-white shadow-xl overflow-hidden group">
                <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-white/40">MTCs Validated</CardTitle>
                  <ShieldCheck className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">1,284</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-emerald-400 font-bold bg-emerald-400/10 px-1.5 py-0.5 rounded">99.2% ACCURACY</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-[#141416] border-white/5 text-white shadow-xl overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-white/40">Compliance Rate</CardTitle>
                  <Activity className="h-4 w-4 text-cyan-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">94.8%</div>
                  <p className="text-[10px] text-white/40 mt-1">ASTM A36 / EN 10204</p>
                </CardContent>
              </Card>

              <Card className="bg-[#141416] border-white/5 text-white shadow-xl overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-white/40">Time Saved</CardTitle>
                  <Rocket className="h-4 w-4 text-orange-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">428h</div>
                  <p className="text-[10px] text-white/40 mt-1">vs manual review (20m/doc)</p>
                </CardContent>
              </Card>

              <Card className="bg-[#141416] border-white/5 text-white shadow-xl overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-white/40">Avg. Processing</CardTitle>
                  <Loader2 className="h-4 w-4 text-white/40" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">3.2s</div>
                  <p className="text-[10px] text-white/40 mt-1">Gemini 1.5 Flash latency</p>
                </CardContent>
              </Card>
            </div>

            {/* MTC Tracking Section */}
            <div className="grid gap-8 lg:grid-cols-3">
              <div className="lg:col-span-2 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    Recent Validations (Heat Numbers)
                  </h2>
                  <Button variant="link" className="text-primary font-bold text-xs p-0 h-auto">View All History</Button>
                </div>

                <div className="rounded-xl border border-white/5 bg-[#141416] overflow-hidden shadow-2xl">
                  <Table>
                    <TableHeader className="bg-white/[0.02]">
                      <TableRow className="border-white/5 hover:bg-transparent">
                        <TableHead className="text-white/40 h-14 text-xs font-bold">HEAT NUMBER</TableHead>
                        <TableHead className="text-white/40 h-14 text-xs font-bold">PROVIDER</TableHead>
                        <TableHead className="text-white/40 h-14 text-xs font-bold">C% / Mn%</TableHead>
                        <TableHead className="text-white/40 h-14 text-xs font-bold">STATUS</TableHead>
                        <TableHead className="text-white/40 h-14 text-xs font-bold">VERIFIED</TableHead>
                        <TableHead className="w-[60px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {mtcValidations.map((item, idx) => (
                        <TableRow key={idx} className="border-white/5 hover:bg-white/[0.02] transition-colors h-16">
                          <TableCell className="font-mono text-sm font-bold text-white/90">{item.heatNumber}</TableCell>
                          <TableCell className="font-semibold text-white text-sm">{item.provider}</TableCell>
                          <TableCell className="text-white/50 text-xs">
                            <span className={item.c > 0.25 ? 'text-red-400 font-bold' : ''}>{item.c}%</span> / {item.mn}%
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant="secondary" 
                              className={`${item.statusColor} border-none font-black px-2.5 py-0.5 rounded-sm text-[9px] uppercase tracking-tighter`}
                            >
                              {item.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-white/40 text-xs">{item.time}</TableCell>
                          <TableCell>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-white/40 hover:text-white hover:bg-white/10">
                              <ArrowUpRight className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Right Sidebar: Logistics / Customs Status */}
              <div className="space-y-6">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Truck className="h-5 w-5 text-primary" />
                  Customs & Logistics
                </h2>
                <div className="space-y-4">
                  {logisticsStatus.map((log, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-[#141416] border border-white/5 flex gap-4 items-start group hover:border-white/10 transition-colors">
                      <div className={`p-2 rounded-lg ${log.bg} shrink-0`}>
                        <log.icon className={`h-4 w-4 ${log.color}`} />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between w-full">
                          <h4 className="text-xs font-bold text-white/90">{log.title}</h4>
                          <span className="text-[10px] text-white/30">{log.time}</span>
                        </div>
                        <p className="text-[11px] text-white/50 leading-relaxed">{log.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <Button variant="outline" className="w-full border-white/10 bg-white/5 text-white hover:bg-white/10 text-xs font-bold h-12">
                  Configure Alerts
                </Button>
              </div>
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

const mtcValidations = [
  {
    heatNumber: "H-8241092",
    provider: "Ternium México",
    c: 0.23,
    mn: 0.85,
    status: "APPROVED",
    statusColor: "bg-emerald-500/20 text-emerald-400",
    time: "2m ago"
  },
  {
    heatNumber: "H-9123411",
    provider: "Aceros Arequipa",
    c: 0.27,
    mn: 0.92,
    status: "REJECTED (High C)",
    statusColor: "bg-red-500/20 text-red-400",
    time: "45m ago"
  },
  {
    heatNumber: "H-3321500",
    provider: "Gerdau",
    c: 0.21,
    mn: 0.78,
    status: "PENDING REVIEW",
    statusColor: "bg-cyan-500/20 text-cyan-400",
    time: "3h ago"
  },
  {
    heatNumber: "H-0823922",
    provider: "DeAcero",
    c: 0.24,
    mn: 0.81,
    status: "APPROVED",
    statusColor: "bg-emerald-500/20 text-emerald-400",
    time: "1d ago"
  },
];

const logisticsStatus = [
  {
    title: "Tijuana Port Clearing",
    desc: "Documentation for Batch H-8241 validated. Pre-clearance issued.",
    time: "Just now",
    icon: ShieldCheck,
    color: "text-emerald-400",
    bg: "bg-emerald-400/10"
  },
  {
    title: "MTC Discrepancy",
    desc: "Supplier 'Aceros Arequipa' reported values outside ASTM A36 limits.",
    time: "1h ago",
    icon: Microscope,
    color: "text-red-400",
    bg: "bg-red-400/10"
  },
  {
    title: "En-route to Laredo",
    desc: "Consignment CTR-91234 has left Monterrey. ETA 4h.",
    time: "3h ago",
    icon: Truck,
    color: "text-cyan-400",
    bg: "bg-cyan-400/10"
  }
];

function ArkhaSidebar() {
  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', active: true },
    { icon: Microscope, label: 'MTC Analysis' },
    { icon: ShieldCheck, label: 'Compliance Hub' },
    { icon: ShoppingBag, label: 'ARKHA Market' },
    { icon: Truck, label: 'Logistics Control' },
    { icon: Box, label: 'Inventory (By Heat)' },
    { icon: Users, label: 'Verified Suppliers' },
    { icon: FileText, label: 'RFQs & Contracts' },
  ];

  const footerItems = [
    { icon: Settings, label: 'Admin Settings' },
    { icon: HelpCircle, label: 'Technical Support' },
  ];

  return (
    <Sidebar className="bg-[#0a0a0b] border-r border-white/5">
      <SidebarHeader className="h-16 flex items-center px-6 border-b border-white/5">
        <div className="flex items-center gap-3 font-bold text-xl tracking-tighter text-white">
          <div className="bg-primary/20 p-1.5 rounded-lg border border-primary/20">
            <Rocket className="h-5 w-5 text-primary shadow-[0_0_15px_rgba(var(--primary),0.3)]" />
          </div>
          <span className="tracking-tight uppercase">ARKHA</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-3 py-6">
        <SidebarMenu>
          {menuItems.map((item, idx) => (
            <SidebarMenuItem key={idx}>
              <SidebarMenuButton 
                isActive={item.active}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 ${
                  item.active 
                    ? 'bg-white/5 text-white font-bold' 
                    : 'text-white/40 hover:text-white hover:bg-white/5'
                }`}
              >
                <item.icon className={`h-4 w-4 ${item.active ? 'text-primary' : ''}`} />
                <span className="text-xs uppercase tracking-wide">{item.label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="px-3 py-6 border-t border-white/5">
        <SidebarMenu>
          {footerItems.map((item, idx) => (
            <SidebarMenuItem key={idx}>
              <SidebarMenuButton 
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-white/40 hover:text-white hover:bg-white/5 transition-all duration-200"
              >
                <item.icon className="h-4 w-4" />
                <span className="text-xs uppercase tracking-wide">{item.label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

function LandingPage({ onStart }: { onStart: () => void }) {
  const commodities = [
    {
      title: "Steel",
      description: "Automated MTC extraction & compliance for structural steel.",
      icon: <HardHat className="h-8 w-8 text-primary" />,
    },
    {
      title: "Cement & Clinker",
      description: "Real-time chemical validation for bulk construction materials.",
      icon: <Box className="h-8 w-8 text-primary" />,
    },
    {
      title: "Petrochemicals",
      description: "Autonomous feedstock quality control & tracking.",
      icon: <Droplets className="h-8 w-8 text-primary" />,
    },
    {
      title: "Machinery",
      description: "Logistics automation for mining & infrastructure equipment.",
      icon: <Factory className="h-8 w-8 text-primary" />,
    },
    {
      title: "Minerals",
      description: "Verified ore purity analysis via vision AI.",
      icon: <Diamond className="h-8 w-8 text-primary" />,
    },
    {
      title: "Energy Products",
      description: "Regulatory compliance for refined energy commodities.",
      icon: <Flame className="h-8 w-8 text-primary" />,
    }
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#0a0a0b] text-white">
      <nav className="container mx-auto px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-2xl tracking-tighter">
          <Rocket className="h-6 w-6 text-primary" />
          <span>ARKHA</span>
        </div>
        
        <div className="hidden md:flex items-center gap-1 bg-[#1a1a1c] px-4 py-2 rounded-full border border-white/5">
          {["Marketplace", "Compliance", "Suppliers", "Logistics", "About"].map((item) => (
            <Button key={item} variant="ghost" className="text-white/60 hover:text-white hover:bg-white/5 text-xs font-bold px-4 uppercase tracking-widest">
              {item}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <Button variant="ghost" className="text-white/60 hover:text-white font-bold" onClick={onStart}>
            LOGIN
          </Button>
          <Button className="bg-primary hover:bg-primary/90 text-white font-black rounded-lg px-6 shadow-xl shadow-primary/20" onClick={onStart}>
            DASHBOARD
          </Button>
        </div>
      </nav>

      <main className="flex-1 container mx-auto px-6 py-12 lg:py-24">
        <div className="max-w-4xl mb-20">
          <Badge variant="outline" className="text-primary border-primary/20 bg-primary/5 mb-6 px-4 py-1 font-black text-[10px] tracking-[0.2em] uppercase">
            Autonomous Commerce Platform
          </Badge>
          <h1 className="text-6xl lg:text-8xl font-black tracking-tighter mb-8 leading-[0.9]">
            STEEL <br />
            <span className="text-primary">INTELLIGENCE</span>
          </h1>
          <p className="text-xl text-white/50 max-w-2xl font-medium leading-relaxed">
            ARKHA automate cross-border logistics and quality control. Reducing manual MTC review from <span className="text-white">20 minutes to 3 seconds</span> using Gemini 1.5 Flash.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {commodities.map((item, idx) => (
            <div 
              key={idx} 
              className="group p-8 rounded-2xl bg-[#141416] border border-white/5 hover:border-primary/50 transition-all duration-300 cursor-pointer flex flex-col gap-6 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-100 transition-opacity">
                <ArrowUpRight className="h-6 w-6 text-primary" />
              </div>
              <div className="p-4 bg-primary/10 w-fit rounded-xl group-hover:bg-primary/20 transition-colors">
                {item.icon}
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-black uppercase tracking-tight group-hover:text-primary transition-colors">{item.title}</h3>
                <p className="text-white/50 text-sm leading-relaxed font-medium">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-24 p-12 rounded-3xl bg-gradient-to-br from-primary/10 via-transparent to-transparent border border-white/5 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="text-4xl font-black mb-4 uppercase">Ready to automate?</h2>
            <p className="text-white/60 font-medium leading-relaxed">Join the leaders reducing operational costs in Tijuana and beyond with ARKHA's logistics engine.</p>
          </div>
          <Button size="lg" className="bg-white text-black hover:bg-white/90 px-10 h-16 text-xl font-black rounded-xl uppercase tracking-tighter" onClick={onStart}>
            Get Started
          </Button>
        </div>
      </main>

      <footer className="border-t border-white/5 py-12 bg-[#0a0a0b]">
        <div className="container mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2 font-black text-xl opacity-60">
            <Rocket className="h-5 w-5" />
            <span>ARKHA</span>
          </div>
          <div className="flex gap-8 text-white/40 text-xs font-bold uppercase tracking-widest">
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Contact</a>
          </div>
          <p className="text-white/20 text-[10px] font-bold uppercase tracking-widest">
            © {new Date().getFullYear()} ARKHA Autonomous. Tijuana Logistics Engine.
          </p>
        </div>
      </footer>
    </div>
  );
}
