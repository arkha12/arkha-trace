'use client';

import { useState } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase, useAuth } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Rocket, 
  ShieldCheck, 
  Zap, 
  FileText, 
  BarChart3, 
  History, 
  Upload, 
  Plus,
  Loader2,
  AlertCircle,
  CheckCircle2,
  HardHat,
  Box,
  Droplets,
  Factory,
  Diamond,
  Flame,
  Search,
  Menu,
  ChevronRight
} from "lucide-react";
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { collection, doc } from 'firebase/firestore';
import { extractMTC } from '@/ai/flows/extract-mtc-flow';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useToast } from '@/hooks/use-toast';

export default function ArkhaApp() {
  const { user, isUserLoading } = useUser();
  const { firestore } = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  // Memoized query for MTCs
  const mtcsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'users', user.uid, 'millTestCertificates');
  }, [firestore, user]);

  const { data: mtcs, isLoading: isMtcsLoading } = useCollection(mtcsQuery);

  if (isUserLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <LandingPage onStart={() => initiateAnonymousSignIn(auth)} />;
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firestore || !user) return;

    setIsProcessing(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        
        // Call GenAI Flow
        const extractedData = await extractMTC({ 
          photoDataUri: base64,
          fileName: file.name
        });

        // Business Logic: Check compliance against dummy standard (A36)
        const isCompliant = extractedData.carbon <= 0.26 && extractedData.manganese >= 0.80;
        
        const mtcId = doc(collection(firestore, 'temp')).id;
        const mtcData = {
          id: mtcId,
          fileName: file.name,
          storagePath: `certificates/${mtcId}`,
          uploadTimestamp: new Date().toISOString(),
          uploadedByUserId: user.uid,
          heatNumber: extractedData.heatNumber,
          carbonPercentage: extractedData.carbon,
          manganesePercentage: extractedData.manganese,
          phosphorusPercentage: extractedData.phosphorus,
          sulfurPercentage: extractedData.sulfur,
          complianceStandardId: 'ASTM-A36',
          complianceStatus: isCompliant ? 'APPROVED' : 'REJECTED',
          complianceReason: isCompliant ? 'Valores dentro de rangos ASTM A36' : 'Exceso de componentes químicos',
          analysisTimestamp: new Date().toISOString(),
          aiModelUsed: 'gemini-1.5-flash',
          processingDurationSeconds: 4.2
        };

        const mtcRef = doc(firestore, 'users', user.uid, 'millTestCertificates', mtcId);
        setDocumentNonBlocking(mtcRef, mtcData, { merge: true });

        const logId = doc(collection(firestore, 'temp')).id;
        const logRef = doc(firestore, 'users', user.uid, 'millTestCertificates', mtcId, 'auditLogs', logId);
        setDocumentNonBlocking(logRef, {
          id: logId,
          mtcId: mtcId,
          timestamp: new Date().toISOString(),
          eventType: 'MTC_PROCESSED',
          description: `Certificado ${file.name} procesado automáticamente.`,
          savedManualReviewMinutes: 20,
          processedBy: 'ARKHA_AI_ENGINE',
          status: 'SUCCESS'
        }, { merge: true });

        toast({
          title: "Certificado Procesado",
          description: `Heat Number ${extractedData.heatNumber} identificado con éxito.`,
        });
        setIsProcessing(false);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error(error);
      setIsProcessing(false);
      toast({
        variant: "destructive",
        title: "Error de procesamiento",
        description: "No se pudo analizar el certificado. Intenta con una imagen más clara.",
      });
    }
  };

  const totalSavedMinutes = mtcs?.reduce((acc, curr) => acc + 20, 0) || 0;

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* App Header */}
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between px-4 mx-auto">
          <div className="flex items-center gap-2 font-bold text-2xl tracking-tight text-primary">
            <Rocket className="h-6 w-6" />
            <span>ARKHA</span>
          </div>
          <div className="flex items-center gap-4">
             <Badge variant="outline" className="hidden sm:flex">
               Modo: Operador Aduanero
             </Badge>
             <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
               <span className="text-xs font-bold text-primary">{user.email?.[0].toUpperCase() || 'A'}</span>
             </div>
          </div>
        </div>
      </header>

      <main className="flex-1 container px-4 py-8 mx-auto space-y-8">
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Cumplimiento Total</CardTitle>
              <ShieldCheck className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {mtcs?.filter(m => m.complianceStatus === 'APPROVED').length || 0} / {mtcs?.length || 0}
              </div>
              <p className="text-xs text-muted-foreground">Certificados validados automáticamente</p>
              <Progress value={mtcs?.length ? (mtcs.filter(m => m.complianceStatus === 'APPROVED').length / mtcs.length) * 100 : 0} className="mt-2 h-1" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tiempo Ahorrado</CardTitle>
              <Zap className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{Math.round(totalSavedMinutes / 60)} hrs</div>
              <p className="text-xs text-muted-foreground">Basado en 20 min de revisión manual</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Procesados (IA)</CardTitle>
              <BarChart3 className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{mtcs?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Análisis por Gemini 1.5 Flash</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          <Card className="lg:col-span-1 border-dashed border-2 bg-muted/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5 text-primary" />
                Ingesta de MTC
              </CardTitle>
              <CardDescription>Sube un PDF o imagen del certificado</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center py-10">
              <div className="w-full relative">
                <input
                  type="file"
                  id="mtc-upload"
                  className="hidden"
                  accept="image/*,.pdf"
                  onChange={handleFileUpload}
                  disabled={isProcessing}
                />
                <label
                  htmlFor="mtc-upload"
                  className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                >
                  {isProcessing ? (
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      <span className="text-sm font-medium">ARKHA AI está analizando...</span>
                    </div>
                  ) : (
                    <>
                      <Plus className="h-10 w-10 text-muted-foreground mb-2" />
                      <span className="text-sm text-muted-foreground font-medium">Click para subir certificado</span>
                      <span className="text-xs text-muted-foreground/60 mt-1">JPG, PNG o PDF</span>
                    </>
                  )}
                </label>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5 text-primary" />
                Historial de Trazabilidad
              </CardTitle>
              <CardDescription>Monitoreo de certificados y estado de aduanas.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {isMtcsLoading ? (
                  <div className="flex justify-center py-10">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : mtcs?.length === 0 ? (
                  <div className="text-center py-10 text-muted-foreground italic">
                    No hay certificados procesados aún.
                  </div>
                ) : (
                  mtcs?.map((mtc) => (
                    <div key={mtc.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-full ${mtc.complianceStatus === 'APPROVED' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                          {mtc.complianceStatus === 'APPROVED' ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
                        </div>
                        <div>
                          <p className="font-semibold text-sm">Colada: {mtc.heatNumber}</p>
                          <p className="text-xs text-muted-foreground">{mtc.fileName} • {new Date(mtc.uploadTimestamp).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant={mtc.complianceStatus === 'APPROVED' ? 'default' : 'destructive'} className="mb-1">
                          {mtc.complianceStatus}
                        </Badge>
                        <div className="flex gap-2 text-[10px] text-muted-foreground">
                          <span>C: {mtc.carbonPercentage}%</span>
                          <span>Mn: {mtc.manganesePercentage}%</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <footer className="border-t py-6 bg-card">
        <div className="container px-4 mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2 opacity-60">
            <Rocket className="h-4 w-4" />
            <span className="text-sm font-semibold tracking-tighter">ARKHA</span>
          </div>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} ARKHA Autonomous Commerce.
          </p>
        </div>
      </footer>
    </div>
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
      {/* Top Nav based on image */}
      <nav className="container mx-auto px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-2xl tracking-tighter">
          <Rocket className="h-6 w-6 text-primary" />
          <span>ARKHA</span>
        </div>
        
        <div className="hidden md:flex items-center gap-1 bg-[#1a1a1c] px-4 py-2 rounded-full border border-white/5">
          {["Marketplace", "RFQs", "Suppliers", "Logistics", "About"].map((item) => (
            <Button key={item} variant="ghost" className="text-white/60 hover:text-white hover:bg-white/5 text-sm">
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

        {/* Commodity Grid based on image */}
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
