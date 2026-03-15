'use client';

import React, { useState, useEffect, memo, useMemo } from 'react';
import { useUser, useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { initiateEmailSignUp, initiateEmailSignIn } from '@/firebase/non-blocking-login';
import { doc } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Button } from "@/components/ui/button";
import { Loader2, Zap } from "lucide-react";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/language-context';

const AuthLayout = memo(function AuthLayout({ children, tagline }: { children: React.ReactNode, tagline: string }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col lg:flex-row bg-white">
      <div className="hidden lg:flex w-1/2 bg-[#0C0E14] relative flex-col items-center justify-center p-12 overflow-hidden border-r border-white/5">
        <div className="absolute inset-0 bg-grid-industrial opacity-20" />
        <div className="relative z-10 text-center space-y-12 max-w-md">
          <div className="space-y-6">
            <div className="h-20 w-20 relative mx-auto">
              <Zap className="h-20 w-20 text-[#4F8EF7] drop-shadow-[0_0_20px_rgba(79,142,247,0.3)]" />
            </div>
            <div className="space-y-4">
              <h1 className="text-[72px] font-extrabold text-white tracking-tighter leading-none uppercase">arkha.</h1>
              <p className="text-slate-400 font-bold uppercase tracking-[4px] text-[11px] leading-relaxed max-w-[280px] mx-auto">
                {tagline || "INFRAESTRUCTURA DE COMMODITIES"}
              </p>
            </div>
          </div>
        </div>
        <div className="absolute bottom-12 left-12 right-12 flex justify-between items-center border-t border-white/5 pt-8">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[3px]">GLOBAL TERMINAL</p>
            <p className="text-[11px] font-black text-primary uppercase tracking-widest">V2.5 NUCLEUS</p>
          </div>
          <div className="flex gap-1">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className={`h-1 w-4 rounded-full ${i <= 3 ? 'bg-primary' : 'bg-white/10'}`} />
            ))}
          </div>
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center p-8 md:p-16 overflow-y-auto bg-white">
        <div className="max-w-md w-full space-y-10">
          {children}
        </div>
      </div>
    </div>
  );
});

export default function AuthPage() {
  const { user, isUserLoading } = useUser();
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  const { t } = useLanguage();
  const router = useRouter();
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [authMode, setAuthMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [onboardingOrgType, setOnboardingOrgType] = useState('BUYER');

  const profileRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return doc(firestore, 'userProfiles', user.uid);
  }, [firestore, user?.uid]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);

  // Redirect if already logged in and has profile
  useEffect(() => {
    if (user && !isProfileLoading && profile) {
      router.push('/dashboard');
    }
  }, [user, profile, isProfileLoading, router]);

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsProcessing(true);
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    
    initiateEmailSignIn(auth, email, password).catch((err: any) => {
      setIsProcessing(false);
      toast({
        variant: 'destructive',
        title: "ERROR DE ACCESO",
        description: "Credenciales incorrectas o nodo no activo."
      });
    });
  };

  const handleRegister = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsProcessing(true);
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    
    initiateEmailSignUp(auth, email, password).catch((err: any) => {
      setIsProcessing(false);
      toast({
        variant: 'destructive',
        title: "ERROR DE REGISTRO",
        description: err.message
      });
    });
  };

  const handleOnboarding = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    setIsProcessing(true);

    const formData = new FormData(e.currentTarget);
    const orgName = formData.get('orgName') as string;
    const orgId = `org_${Math.random().toString(36).substring(2, 9)}`;

    try {
      setDocumentNonBlocking(doc(firestore, 'organizations', orgId), {
        id: orgId,
        name: orgName,
        type: onboardingOrgType,
        createdAt: new Date().toISOString()
      }, { merge: true });

      setDocumentNonBlocking(doc(firestore, 'userProfiles', user.uid), {
        id: user.uid,
        email: user.email,
        orgId: orgId,
        role: 'ADMIN',
        createdAt: new Date().toISOString()
      }, { merge: true });

      toast({ title: "NODO ACTIVADO", description: "ACCESO CONCEDIDO" });
      router.push('/dashboard');
    } catch (error: any) {
      toast({ variant: "destructive", title: "ERROR", description: error.message });
    } finally {
      setIsProcessing(false);
    }
  };

  if (isUserLoading || (user && isProfileLoading)) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="font-data text-[11px] font-bold uppercase tracking-[3px] text-primary mt-6">ARKHA NUCLEUS</p>
      </div>
    );
  }

  // Onboarding view
  if (user && !profile && !isProfileLoading) {
    return (
      <AuthLayout tagline={t.common.tagline}>
        <div className="space-y-3">
          <h2 className="text-[32px] font-extrabold text-[#0C0E14] tracking-tighter uppercase leading-none">{t.auth.register.title}</h2>
          <p className="text-slate-500 font-bold text-sm uppercase tracking-wide">PASO FINAL: CONFIGURACIÓN DE NODO</p>
        </div>

        <form onSubmit={handleOnboarding} className="space-y-8">
          <div className="space-y-2">
            <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-[1.5px] ml-1">{t.auth.register.orgName}</Label>
            <Input name="orgName" required className="h-12 border-slate-200 focus:ring-primary focus:border-primary rounded-lg font-medium" placeholder={t.common.orgPlaceholder} />
          </div>
          
          <div className="space-y-2">
            <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-[1.5px] ml-1">{t.auth.register.profile}</Label>
            <Select onValueChange={setOnboardingOrgType} defaultValue={onboardingOrgType}>
              <SelectTrigger className="h-12 border-slate-200 focus:ring-primary rounded-lg font-bold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-white border-slate-200">
                <SelectItem value="BUYER" className="font-bold uppercase text-xs py-3">{t.auth.register.profiles.buyer}</SelectItem>
                <SelectItem value="SELLER" className="font-bold uppercase text-xs py-3">{t.auth.register.profiles.supplier}</SelectItem>
                <SelectItem value="LOGISTICS" className="font-bold uppercase text-xs py-3">{t.auth.register.profiles.broker}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button type="submit" disabled={isProcessing} className="w-full h-14 bg-primary hover:bg-[#3B6FD4] text-white font-extrabold uppercase tracking-[2.5px] rounded-xl shadow-xl active:scale-95 transition-all">
            {isProcessing ? <Loader2 className="h-6 w-6 animate-spin mx-auto" /> : t.auth.register.btn}
          </Button>
        </form>
      </AuthLayout>
    );
  }

  // Login/Register view
  return (
    <AuthLayout tagline={t.common.tagline}>
      {authMode === 'LOGIN' ? (
        <>
          <div className="space-y-3">
            <h2 className="text-[32px] font-extrabold text-[#0C0E14] tracking-tighter uppercase leading-none">{t.auth.login.title}</h2>
            <p className="text-slate-500 font-bold text-sm uppercase tracking-wide">{t.auth.login.subtitle}</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-[1.5px] ml-1">{t.auth.login.email}</Label>
              <Input name="email" type="email" required className="h-12 border-slate-200 focus:ring-primary focus:border-primary rounded-lg font-medium" placeholder="nombre@empresa.com" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-end px-1">
                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-[1.5px]">{t.auth.login.password}</Label>
                <Button type="button" variant="link" className="h-auto p-0 text-[10px] font-bold uppercase text-primary tracking-wider">¿Olvidaste tu contraseña?</Button>
              </div>
              <Input name="password" type="password" required className="h-12 border-slate-200 focus:ring-primary focus:border-primary rounded-lg" />
            </div>
            
            <div className="flex items-center space-x-2 px-1">
              <Checkbox id="remember" className="border-slate-300 data-[state=checked]:bg-primary" />
              <label htmlFor="remember" className="text-[11px] font-bold text-slate-500 uppercase tracking-wide cursor-pointer select-none">
                {t.auth.login.remember}
              </label>
            </div>

            <Button type="submit" disabled={isProcessing} className="w-full h-12 bg-primary hover:bg-[#3B6FD4] text-white font-extrabold uppercase tracking-[2px] rounded-lg shadow-lg active:scale-95 transition-all">
              {isProcessing ? <Loader2 className="h-5 w-5 animate-spin mx-auto" /> : t.auth.login.btn}
            </Button>
          </form>

          <div className="text-center pt-4">
            <button 
              type="button"
              onClick={() => setAuthMode('REGISTER')}
              className="text-[13px] font-bold text-primary hover:text-[#3B6FD4] uppercase tracking-[2px] transition-colors"
            >
              {t.auth.login.noAccount}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="space-y-3">
            <h2 className="text-[32px] font-extrabold text-[#0C0E14] tracking-tighter uppercase leading-none">{t.auth.register.title}</h2>
            <p className="text-slate-500 font-bold text-sm uppercase tracking-wide">{t.auth.register.subtitle}</p>
          </div>

          <form onSubmit={handleRegister} className="space-y-5">
            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-[1.5px] ml-1">{t.auth.register.email}</Label>
              <Input name="email" type="email" required className="h-11 border-slate-200 focus:ring-primary focus:border-primary rounded-lg font-medium" />
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-[1.5px] ml-1">{t.auth.register.password}</Label>
              <Input name="password" type="password" required className="h-11 border-slate-200 focus:ring-primary focus:border-primary rounded-lg" />
            </div>

            <Button type="submit" disabled={isProcessing} className="w-full h-12 bg-primary hover:bg-[#3B6FD4] text-white font-extrabold uppercase tracking-[2px] rounded-lg shadow-lg mt-4 active:scale-95 transition-all">
              {isProcessing ? <Loader2 className="h-5 w-5 animate-spin mx-auto" /> : t.auth.register.btn}
            </Button>
          </form>

          <div className="text-center pt-4">
            <button 
              type="button"
              onClick={() => setAuthMode('LOGIN')}
              className="text-[13px] font-bold text-primary hover:text-[#3B6FD4] uppercase tracking-[2px] transition-colors"
            >
              {t.auth.register.hasAccount}
            </button>
          </div>
        </>
      )}
    </AuthLayout>
  );
}
