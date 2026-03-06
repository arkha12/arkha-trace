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
    <Sidebar collapsible="icon" className="border-r border-border bg-[#0D1117] text-[#8A9099]">
      <SidebarHeader className="p-6 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 bg-primary rounded-sm flex items-center justify-center shadow-glow-amber">
            <Zap className="h-5 w-5 text-black fill-black" />
          </div>
          <span className="text-2xl font-display font-extrabold italic tracking-tighter text-[#F5F5F0] group-data-[collapsible=icon]:hidden">
            arkha.
          </span>
        </div>
      </SidebarHeader>
      
      <SidebarContent className="py-8 px-4">
        <SidebarMenu className="gap-2">
          {menuItems.map((item) => (
            <SidebarMenuItem key={item.label}>
              <SidebarMenuButton 
                asChild 
                isActive={pathname === item.href}
                className={`w-full transition-all duration-300 h-12 rounded-sm px-4 group-data-[collapsible=icon]:justify-center ${
                  pathname === item.href 
                    ? 'bg-primary/10 text-primary border-l-2 border-primary' 
                    : 'text-[#8A9099] hover:bg-secondary hover:text-[#F5F5F0]'
                }`}
                tooltip={item.label}
              >
                <Link href={item.href}>
                  <item.icon className={`h-5 w-5 ${pathname === item.href ? 'text-primary' : 'text-[#8A9099]'}`} />
                  <span className="font-bold text-xs uppercase tracking-widest group-data-[collapsible=icon]:hidden">
                    {item.label}
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
        
        <SidebarSeparator className="my-8 bg-border" />
        
        <SidebarMenu className="gap-2">
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton 
                  className="text-[#8A9099] hover:bg-secondary hover:text-[#F5F5F0] h-12 rounded-sm px-4"
                  tooltip={t.sidebar.language}
                >
                  <Globe className="h-5 w-5" />
                  <span className="font-bold text-xs uppercase tracking-widest group-data-[collapsible=icon]:hidden">
                    {language === 'es' ? 'ESPAÑOL' : 'ENGLISH'}
                  </span>
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-sm border-border bg-[#0D1117] text-[#F5F5F0]">
                <DropdownMenuItem onClick={() => setLanguage('es')} className="font-bold focus:bg-primary focus:text-black cursor-pointer">ESPAÑOL</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLanguage('en')} className="font-bold focus:bg-primary focus:text-black cursor-pointer">ENGLISH</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
          
          <SidebarMenuItem>
            <SidebarMenuButton 
              className="text-[#8A9099] hover:bg-secondary hover:text-[#F5F5F0] h-12 rounded-sm px-4"
              tooltip={t.sidebar.settings}
            >
              <Settings className="h-5 w-5" />
              <span className="font-bold text-xs uppercase tracking-widest group-data-[collapsible=icon]:hidden">{t.sidebar.settings}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="p-6 border-t border-border">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-3 px-2 group-data-[collapsible=icon]:hidden">
            <div className="h-10 w-10 rounded-sm bg-secondary flex items-center justify-center font-data font-bold text-primary border border-border">
              {profile?.orgId?.substring(0, 2).toUpperCase() || <User className="h-5 w-5" />}
            </div>
            <div className="overflow-hidden">
              <p className="text-[11px] font-bold truncate text-[#F5F5F0]">{profile?.email || 'USUARIO ARKHA'}</p>
              <p className="text-[9px] text-primary font-bold uppercase tracking-widest">{profile?.role || 'OPERATOR'}</p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            onClick={() => signOut(auth)} 
            className="w-full justify-start text-[#8A9099] hover:text-destructive hover:bg-destructive/10 rounded-sm px-4 h-11"
          >
            <LogOut className="h-5 w-5 mr-3" />
            <span className="font-bold text-xs uppercase tracking-widest group-data-[collapsible=icon]:hidden">{t.sidebar.logout}</span>
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
