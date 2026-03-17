
'use client';

import * as React from 'react';
import Image from 'next/image';
import { 
  LayoutDashboard, 
  Handshake, 
  Store, 
  ShieldCheck, 
  LogOut,
  Globe,
  User,
  FileSearch,
  Sun,
  Moon,
  Database,
  Tag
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
import { useTheme } from '@/components/theme-context';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export function AppSidebar() {
  const { user } = useUser();
  const { auth, firestore } = useFirebase();
  const pathname = usePathname();
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  const arkhaLogo = PlaceHolderImages.find(img => img.id === 'arkha-logo');

  const profileRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return doc(firestore, 'userProfiles', user.uid);
  }, [firestore, user?.uid]);
  
  const { data: profile } = useDoc(profileRef);

  const menuItems = [
    { icon: LayoutDashboard, label: t.sidebar.control, href: '/dashboard' },
    { icon: Handshake, label: t.sidebar.deals, href: '/operations' },
    { icon: Store, label: t.sidebar.marketplace, href: '/marketplace' },
    { icon: Globe, label: t.sidebar.network, href: '/network' },
    { icon: Tag, label: t.sidebar.classifier, href: '/clasificador' },
    { icon: ShieldCheck, label: t.sidebar.agent, href: '/compliance' },
    { icon: FileSearch, label: t.sidebar.audit, href: '/audit' },
  ];

  return (
    <Sidebar collapsible="icon" className="border-r border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-surface))] text-[hsl(var(--text-secondary))]">
      <SidebarHeader className="p-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="h-8 w-8 relative flex items-center justify-center">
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
          <span className="text-xl font-extrabold tracking-tighter text-[hsl(var(--foreground))] group-data-[collapsible=icon]:hidden uppercase">
            arkha.
          </span>
        </Link>
      </SidebarHeader>
      
      <SidebarContent className="py-4 px-3">
        <SidebarMenu className="gap-1">
          {menuItems.map((item) => (
            <SidebarMenuItem key={item.label}>
              <SidebarMenuButton 
                asChild 
                isActive={pathname === item.href}
                className={`w-full transition-all duration-150 h-9 rounded-md px-3 ${
                  pathname === item.href 
                    ? 'bg-[rgba(79,142,247,0.08)] text-[#4F8EF7] border-l-4 border-[#4F8EF7] font-semibold' 
                    : 'hover:bg-foreground/[0.03] hover:text-[hsl(var(--foreground))]'
                }`}
                tooltip={item.label}
              >
                <Link href={item.href}>
                  <item.icon className={`h-4 w-4 ${pathname === item.href ? 'text-[#4F8EF7]' : ''}`} />
                  <span className="text-[13px] group-data-[collapsible=icon]:hidden">
                    {item.label}
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
        
        <div className="mt-8 px-3 group-data-[collapsible=icon]:hidden">
          <p className="text-[11px] font-bold uppercase tracking-[1.5px] text-[hsl(var(--text-muted))] mb-4">{t.sidebar.admin}</p>
        </div>
        
        <SidebarMenu className="gap-1 px-3">
          <SidebarMenuItem>
            <SidebarMenuButton 
              asChild
              className="hover:bg-foreground/[0.03] h-9 rounded-md px-3" 
              tooltip={t.sidebar.sync}
            >
              <Link href="/admin/seed">
                <Database className="h-4 w-4" />
                <span className="font-medium text-[13px] group-data-[collapsible=icon]:hidden">{t.sidebar.sync}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem>
            <SidebarMenuButton 
              onClick={toggleTheme} 
              className="hover:bg-foreground/[0.03] h-9 rounded-md px-3" 
              tooltip={theme === 'dark' ? t.sidebar.solar : t.sidebar.lunar}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span className="font-medium text-[13px] group-data-[collapsible=icon]:hidden">
                {theme === 'dark' ? t.sidebar.solar : t.sidebar.lunar}
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton className="hover:bg-foreground/[0.03] h-9 rounded-md px-3" tooltip={t.sidebar.language}>
                  <Globe className="h-4 w-4" />
                  <span className="font-medium text-[13px] group-data-[collapsible=icon]:hidden">
                    {language === 'es' ? 'Español' : 'English'}
                  </span>
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-xl border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-overlay))] text-[hsl(var(--foreground))] shadow-modal">
                <DropdownMenuItem onClick={() => setLanguage('es')} className="font-semibold focus:bg-[#4F8EF7] focus:text-white cursor-pointer">Español</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLanguage('en')} className="font-semibold focus:bg-[#4F8EF7] focus:text-white cursor-pointer">English</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-[hsl(var(--border-subtle))]">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 px-2 group-data-[collapsible=icon]:hidden">
            <div className="h-9 w-9 rounded-md bg-[hsl(var(--bg-elevated))] flex items-center justify-center font-data font-bold text-[#4F8EF7] border border-[hsl(var(--border-default))]">
              {profile?.orgId?.substring(0, 2).toUpperCase() || <User className="h-4 w-4" />}
            </div>
            <div className="overflow-hidden">
              <p className="text-[12px] font-semibold truncate text-[hsl(var(--foreground))]">{profile?.email || 'ARKHA User'}</p>
              <p className="text-[10px] text-[hsl(var(--text-secondary))] font-bold uppercase tracking-[1px]">{profile?.role || 'Operator'}</p>
            </div>
          </div>
          <Button variant="ghost" onClick={() => signOut(auth)} className="w-full justify-start text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--red))] hover:bg-red-500/10 rounded-md h-9 px-3">
            <LogOut className="h-4 w-4 mr-3" />
            <span className="font-semibold text-[13px] group-data-[collapsible=icon]:hidden">{t.sidebar.logout}</span>
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
