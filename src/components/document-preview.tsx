'use client';

import React from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { 
  Download, 
  FileText, 
  Zap, 
  X, 
  ExternalLink,
  Loader2,
  FileSearch,
  XCircle
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface DocumentPreviewProps {
  doc: any;
  isOpen: boolean;
  onClose: () => void;
  onReAnalyze?: (doc: any) => void;
  labels: any;
}

export function DocumentPreview({ doc, isOpen, onClose, onReAnalyze, labels }: DocumentPreviewProps) {
  if (!doc) return null;

  const isPDF = doc.mimeType === 'application/pdf' || doc.fileName?.toLowerCase().endsWith('.pdf');
  const isImage = doc.mimeType?.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(doc.fileName || '');
  const canAnalyze = doc.name === 'MTC';

  const handleDownload = () => {
    if (!doc.base64) return;
    const link = document.createElement('a');
    link.href = doc.base64;
    link.download = doc.fileName || `ARKHA_${doc.name}_${Date.now()}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full sm:max-w-2xl p-0 bg-[hsl(var(--bg-overlay))] border-l border-[hsl(var(--border-strong))] flex flex-col shadow-modal">
        <SheetHeader className="p-6 bg-[hsl(var(--bg-surface))] border-b border-[hsl(var(--border-subtle))] shrink-0">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary border border-primary/20">
                <FileText className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <SheetTitle className="text-lg font-extrabold uppercase tracking-tighter text-[hsl(var(--text-primary))]">
                  {doc.fileName || doc.name}
                </SheetTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[9px] font-bold uppercase tracking-widest px-2 h-5 bg-[hsl(var(--bg-input))]">
                    {doc.name}
                  </Badge>
                  <span className="text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase">
                    ID: {doc.id?.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full hover:bg-[hsl(var(--bg-input))]">
              <X className="h-5 w-5" />
            </Button>
          </div>
          
          <div className="flex gap-3">
            <Button 
              onClick={handleDownload}
              className="flex-1 h-10 bg-[hsl(var(--bg-input))] border border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] hover:border-primary font-bold uppercase text-[10px] tracking-widest transition-all"
            >
              <Download className="h-4 w-4 mr-2" /> {labels.download || 'DESCARGAR'}
            </Button>
            {canAnalyze && (
              <Button 
                onClick={() => onReAnalyze?.(doc)}
                className="flex-1 h-10 bg-primary hover:bg-primary/90 text-white font-bold uppercase text-[10px] tracking-widest shadow-lg"
              >
                <Zap className="h-4 w-4 mr-2" /> {labels.analyze || 'ANALIZAR CON IA'}
              </Button>
            )}
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-auto bg-[hsl(var(--bg-canvas))] p-6 flex flex-col items-center justify-center">
          {doc.status === 'UPLOADING' ? (
            <div className="text-center space-y-4 opacity-40">
              <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
              <p className="font-data text-[11px] font-bold uppercase tracking-[3px]">SYNCING_LEDGER</p>
            </div>
          ) : doc.base64 ? (
            <div className="w-full h-full flex flex-col">
              <div className="flex-1 rounded-xl border border-[hsl(var(--border-strong))] bg-[hsl(var(--bg-elevated))] overflow-hidden shadow-linear">
                {isPDF ? (
                  <iframe 
                    src={doc.base64} 
                    className="w-full h-full border-none" 
                    title="PDF Preview"
                  />
                ) : isImage ? (
                  <div className="w-full h-full flex items-center justify-center p-4">
                    <img 
                      src={doc.base64} 
                      alt="Document Preview" 
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center space-y-6 opacity-40 p-12 text-center">
                    <FileSearch className="h-20 w-20 text-[hsl(var(--text-muted))]" />
                    <div className="space-y-2">
                      <p className="text-lg font-bold uppercase tracking-tighter">PREVISUALIZACIÓN NO DISPONIBLE</p>
                      <p className="text-xs font-bold uppercase tracking-widest">Utilice el botón de descarga para revisar el archivo localmente.</p>
                    </div>
                  </div>
                )}
              </div>

              {doc.status === 'REJECTED' && doc.aiReason && (
                <div className="mt-6 p-5 rounded-lg bg-red-500/5 border border-red-500/20 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="flex items-center gap-3 mb-2">
                    <XCircle className="h-4 w-4 text-red-500" />
                    <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest">Razón del rechazo (ARKHA AI)</span>
                  </div>
                  <p className="text-xs font-semibold text-[hsl(var(--foreground))] leading-relaxed italic">
                    "{doc.aiReason}"
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center space-y-4 opacity-40">
              <X className="h-12 w-12 text-[hsl(var(--red))] mx-auto" />
              <p className="font-data text-[11px] font-bold uppercase tracking-[3px]">DATA_NOT_FOUND</p>
            </div>
          )}
        </div>

        <div className="p-6 bg-[hsl(var(--bg-surface))] border-t border-[hsl(var(--border-subtle))]">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest mb-1">REGISTRADO POR</p>
              <p className="text-[12px] font-bold text-[hsl(var(--text-primary))] uppercase">{doc.uploadedBy || 'SISTEMA'}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold text-[hsl(var(--text-muted))] uppercase tracking-widest mb-1">FECHA REGISTRO</p>
              <p className="text-[12px] font-bold text-[hsl(var(--text-primary))] uppercase">
                {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleString() : '---'}
              </p>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
