'use client';

import * as React from 'react';
import { 
  Zap, 
  LayoutDashboard, 
  Handshake, 
  Store, 
  ShieldCheck, 
  History, 
  Wallet, 
  Settings, 
  LogOut,
  ChevronRight,
  User,
  FileSearch,
  Globe
} from 'lucide-react';
import { useUser, useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { signOut } from 'firebase/auth';
import { doc } from 'firebase/firestore';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuAction,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/components/language-context';

export function AppSidebar() {
  const { user } = useUser();
  const { auth, firestore } = useFirebase();
  const pathname = usePathname();
  const { language, setLanguage, t } = useLanguage();

  const profileRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return doc(firestore, 'userProfiles', user.uid);
  }, [firestore, user?.uid]);
  
  const { data: profile } = useDoc(profileRef);

  const menuItems = [
    { icon: LayoutDashboard, label: t.sidebar.control, href: '/' },
    { icon: Handshake, label: t.sidebar.deals, href: '/operations' },
    { icon: Store, label: t.sidebar.marketplace, href: '/marketplace' },
    { icon: ShieldCheck, label: t.sidebar.agent, href: '/compliance' },
    { icon: FileSearch, label: t.sidebar.audit, href: '/audit' },
    { icon: Wallet, label: t.sidebar.payments, href: '#' },
  ];

  return (
    <Sidebar collapsible="icon" className="border-r border-slate-800 bg-[#020617] text-white">
      <SidebarHeader className="p-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
            <Zap className="h-5 w-5 text-white fill-white" />
          </div>
          <span className="text-xl font-black italic tracking-tighter group-data-[collapsible=icon]:hidden">
            arkha.
          </span>
        </div>
      </SidebarHeader>
      
      <SidebarContent className="py-6 px-3">
        <SidebarMenu>
          {menuItems.map((item) => (
            <SidebarMenuItem key={item.label}>
              <SidebarMenuButton 
                asChild 
                isActive={pathname === item.href}
                className={`w-full transition-all duration-200 h-11 rounded-xl px-3 group-data-[collapsible=icon]:justify-center ${
                  pathname === item.href 
                    ? 'bg-primary text-white hover:bg-primary/90' 
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
                }`}
                tooltip={item.label}
              >
                <Link href={item.href}>
                  <item.icon className={`h-5 w-5 ${pathname === item.href ? 'text-white' : 'text-slate-400'}`} />
                  <span className="font-bold text-sm group-data-[collapsible=icon]:hidden">
                    {item.label}
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
        
        <SidebarSeparator className="my-6 bg-slate-800" />
        
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton 
                  className="text-slate-400 hover:bg-slate-800/50 hover:text-white h-11 rounded-xl px-3"
                  tooltip={t.sidebar.language}
                >
                  <Globe className="h-5 w-5" />
                  <span className="font-bold text-sm group-data-[collapsible=icon]:hidden">
                    {language === 'es' ? 'Español' : 'English'}
                  </span>
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-xl border-slate-800 bg-[#020617] text-white">
                <DropdownMenuItem onClick={() => setLanguage('es')} className="font-bold focus:bg-primary focus:text-white cursor-pointer">Español</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLanguage('en')} className="font-bold focus:bg-primary focus:text-white cursor-pointer">English</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
          
          <SidebarMenuItem>
            <SidebarMenuButton 
              className="text-slate-400 hover:bg-slate-800/50 hover:text-white h-11 rounded-xl px-3"
              tooltip={t.sidebar.settings}
            >
              <Settings className="h-5 w-5" />
              <span className="font-bold text-sm group-data-[collapsible=icon]:hidden">{t.sidebar.settings}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-slate-800">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 px-2 group-data-[collapsible=icon]:hidden">
            <div className="h-10 w-10 rounded-xl bg-slate-800 flex items-center justify-center font-bold text-slate-400 border border-slate-700">
              {profile?.orgId?.substring(0, 2).toUpperCase() || <User className="h-5 w-5" />}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-black truncate text-white">{profile?.email || 'Usuario Arkha'}</p>
              <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">{profile?.role || 'Visitante'}</p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            onClick={() => signOut(auth)} 
            className="w-full justify-start text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-xl px-3"
          >
            <LogOut className="h-5 w-5 mr-3" />
            <span className="font-bold group-data-[collapsible=icon]:hidden">{t.sidebar.logout}</span>
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}