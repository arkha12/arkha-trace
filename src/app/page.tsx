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
  LayoutGrid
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
            </div>
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" className="text-white/60">
                <Search className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" className="text-white/60">
                <Bell className="h-5 w-5" />
              </Button>
              <Avatar className="h-8 w-8 border border-white/10">
                <AvatarImage src="https://picsum.photos/seed/arkha-user/200" />
                <AvatarFallback>A</AvatarFallback>
              </Avatar>
            </div>
          </header>

          <main className="p-8 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
                <p className="text-white/50 text-sm">Welcome back, here's your trade overview.</p>
              </div>
              <div className="flex items-center gap-3">
                <Button className="bg-primary hover:bg-primary/90 text-white gap-2 font-semibold">
                  <Plus className="h-4 w-4" /> Create RFQ
                </Button>
                <Button variant="outline" className="border-white/10 bg-white/5 text-white hover:bg-white/10 gap-2">
                  <FileText className="h-4 w-4" /> New Contract
                </Button>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid gap-6 md:grid-cols-3">
              <Card className="bg-[#141416] border-white/5 text-white shadow-xl">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-white/60">Active RFQs</CardTitle>
                  <FileText className="h-4 w-4 text-white/40" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">12</div>
                  <p className="text-xs text-primary mt-1">+2 this week</p>
                </CardContent>
              </Card>
              <Card className="bg-[#141416] border-white/5 text-white shadow-xl">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-white/60">Pending Contracts</CardTitle>
                  <ClipboardList className="h-4 w-4 text-white/40" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">3</div>
                  <p className="text-xs text-white/40 mt-1">1 new</p>
                </CardContent>
              </Card>
              <Card className="bg-[#141416] border-white/5 text-white shadow-xl">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-white/60">Shipments in Transit</CardTitle>
                  <Truck className="h-4 w-4 text-white/40" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">5</div>
                  <p className="text-xs text-white/40 mt-1">Real-time tracking active</p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity Section */}
            <div className="space-y-6">
              <div className="flex flex-col">
                <h2 className="text-xl font-bold">Recent Activity</h2>
                <p className="text-sm text-white/40">An overview of your recent trading activities.</p>
              </div>

              <div className="rounded-xl border border-white/5 bg-[#141416] overflow-hidden shadow-2xl">
                <Table>
                  <TableHeader className="bg-white/[0.02]">
                    <TableRow className="border-white/5 hover:bg-transparent">
                      <TableHead className="text-white/40 h-14">Reference</TableHead>
                      <TableHead className="text-white/40 h-14">Activity</TableHead>
                      <TableHead className="text-white/40 h-14">Details</TableHead>
                      <TableHead className="text-white/40 h-14">Status</TableHead>
                      <TableHead className="text-white/40 h-14">Time</TableHead>
                      <TableHead className="w-[60px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentActivities.map((activity, idx) => (
                      <TableRow key={idx} className="border-white/5 hover:bg-white/[0.02] transition-colors h-16">
                        <TableCell className="font-medium text-white/90">{activity.reference}</TableCell>
                        <TableCell className="font-semibold text-white">{activity.activity}</TableCell>
                        <TableCell className="text-white/50">{activity.details}</TableCell>
                        <TableCell>
                          <Badge 
                            variant="secondary" 
                            className={`${activity.statusColor} border-none font-bold px-3 py-1 rounded-full text-[10px] uppercase tracking-wider`}
                          >
                            {activity.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-white/40">{activity.time}</TableCell>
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
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

const recentActivities = [
  {
    reference: "RFQ-08241",
    activity: "New Offer Received",
    details: "From: Hebei Steel Group",
    status: "Requires Review",
    statusColor: "bg-red-500/20 text-red-400",
    time: "2m ago"
  },
  {
    reference: "CTR-91234",
    activity: "Contract Signed",
    details: "For: 5,000 MT Cement",
    status: "Completed",
    statusColor: "bg-blue-500/20 text-blue-400",
    time: "1h ago"
  },
  {
    reference: "SHP-33215",
    activity: "Shipment Update",
    details: "ETA: 25th Dec 2024",
    status: "In Transit",
    statusColor: "bg-cyan-500/20 text-cyan-400",
    time: "3h ago"
  },
  {
    reference: "RFQ-08239",
    activity: "RFQ Submitted",
    details: "Product: Urea Fertilizer",
    status: "Awaiting Offers",
    statusColor: "bg-cyan-500/20 text-cyan-400",
    time: "1d ago"
  },
  {
    reference: "SUP-China-01",
    activity: "New Supplier Verified",
    details: "Sinotrans Ltd",
    status: "View Profile",
    statusColor: "bg-white/10 text-white/80",
    time: "2d ago"
  }
];

function ArkhaSidebar() {
  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', active: true },
    { icon: ShoppingBag, label: 'Marketplace' },
    { icon: FileText, label: 'RFQs' },
    { icon: ClipboardList, label: 'Contracts' },
    { icon: Wrench, label: 'Trade Tools' },
    { icon: Truck, label: 'Logistics' },
    { icon: Users, label: 'Suppliers' },
    { icon: Box, label: 'Products' },
    { icon: Tag, label: 'Pricing' },
  ];

  const footerItems = [
    { icon: Settings, label: 'Settings' },
    { icon: HelpCircle, label: 'Help' },
  ];

  return (
    <Sidebar className="bg-[#0a0a0b] border-r border-white/5">
      <SidebarHeader className="h-16 flex items-center px-6 border-b border-white/5">
        <div className="flex items-center gap-3 font-bold text-xl tracking-tighter text-white">
          <div className="bg-primary/20 p-1.5 rounded-lg border border-primary/20">
            <Rocket className="h-5 w-5 text-primary" />
          </div>
          <span className="tracking-tight">ARKHA</span>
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
                    ? 'bg-white/5 text-white font-semibold' 
                    : 'text-white/40 hover:text-white hover:bg-white/5'
                }`}
              >
                <item.icon className={`h-4 w-4 ${item.active ? 'text-primary' : ''}`} />
                <span className="text-sm">{item.label}</span>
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
                <span className="text-sm">{item.label}</span>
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
      description: "Coils, beams, plates and structural profiles.",
      icon: <HardHat className="h-8 w-8 text-primary" />,
    },
    {
      title: "Cement & Clinker",
      description: "Bulk and bagged cement and clinker for construction and infrastructure.",
      icon: <Box className="h-8 w-8 text-primary" />,
    },
    {
      title: "Petrochemicals",
      description: "Urea, polymers and industrial feedstocks.",
      icon: <Droplets className="h-8 w-8 text-primary" />,
    },
    {
      title: "Machinery",
      description: "Heavy machinery for mining and infrastructure projects.",
      icon: <Factory className="h-8 w-8 text-primary" />,
    },
    {
      title: "Minerals",
      description: "Iron ore, aggregates and industrial minerals.",
      icon: <Diamond className="h-8 w-8 text-primary" />,
    },
    {
      title: "Energy Products",
      description: "Fuel oil, diesel and other energy products (subject to regulations).",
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
          {["Marketplace", "RFQs", "Suppliers", "Logistics", "About"].map((item) => (
            <Button key={item} variant="ghost" className="text-white/60 hover:text-white hover:bg-white/5 text-sm px-4">
              {item}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <Button variant="ghost" className="text-white/60 hover:text-white" onClick={onStart}>
            Login
          </Button>
          <Button className="bg-primary hover:bg-primary/90 text-white font-semibold rounded-lg px-6" onClick={onStart}>
            Dashboard
          </Button>
        </div>
      </nav>

      <main className="flex-1 container mx-auto px-6 py-12 lg:py-24">
        <div className="max-w-3xl mb-16">
          <Badge variant="outline" className="text-primary border-primary/20 bg-primary/5 mb-6 px-4 py-1">
            Plataforma de Comercio Autónomo
          </Badge>
          <h1 className="text-5xl lg:text-7xl font-bold tracking-tight mb-6 leading-[1.1]">
            Global Commodities, <br />
            <span className="text-primary">Autonomous</span> Logistics.
          </h1>
          <p className="text-xl text-white/50 max-w-2xl leading-relaxed">
            ARKHA automatiza la cadena de suministro para industrias pesadas. Desde la validación química hasta el despacho aduanero, impulsado por IA.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {commodities.map((item, idx) => (
            <div 
              key={idx} 
              className="group p-8 rounded-2xl bg-[#141416] border border-white/5 hover:border-primary/50 transition-all duration-300 cursor-pointer flex flex-col gap-6"
            >
              <div className="p-3 bg-primary/10 w-fit rounded-xl group-hover:bg-primary/20 transition-colors">
                {item.icon}
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold group-hover:text-primary transition-colors">{item.title}</h3>
                <p className="text-white/50 text-sm leading-relaxed">
                  {item.description}
                </p>
              </div>
              <div className="mt-auto pt-4 flex items-center text-primary font-medium text-sm opacity-0 group-hover:opacity-100 transition-opacity">
                Ver soluciones <ChevronRight className="h-4 w-4 ml-1" />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-24 p-12 rounded-3xl bg-gradient-to-br from-primary/20 to-transparent border border-primary/10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="text-3xl font-bold mb-4">¿Listo para automatizar su cadena de suministro?</h2>
            <p className="text-white/60">Únase a los líderes de la industria que ya están reduciendo costos operativos y tiempos de espera con ARKHA.</p>
          </div>
          <Button size="lg" className="bg-white text-black hover:bg-white/90 px-8 h-14 text-lg font-bold" onClick={onStart}>
            Solicitar Demo
          </Button>
        </div>
      </main>

      <footer className="border-t border-white/5 py-12 bg-[#0a0a0b]">
        <div className="container mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2 font-bold text-xl opacity-60">
            <Rocket className="h-5 w-5" />
            <span>ARKHA</span>
          </div>
          <div className="flex gap-8 text-white/40 text-sm">
            <a href="#" className="hover:text-white">Términos</a>
            <a href="#" className="hover:text-white">Privacidad</a>
            <a href="#" className="hover:text-white">Contacto</a>
          </div>
          <p className="text-white/20 text-xs">
            © {new Date().getFullYear()} ARKHA Autonomous Commerce. Tijuana Logistics Engine.
          </p>
        </div>
      </footer>
    </div>
  );
}