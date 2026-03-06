'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  SheetContent, 
  SheetHeader, 
  SheetTitle, 
  SheetDescription 
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, MessageSquare, Loader2, Zap } from 'lucide-react';
import { useUser, useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, DocumentData } from 'firebase/firestore';
import { sendMessage, initializeChat } from '@/firebase/firestore/chat-service';
import { cn } from '@/lib/utils';

interface ChatRoomProps {
  dealId: string;
  orgId: string;
  dealTitle: string;
  counterpartName: string;
  buyerOrgId: string;
}

export function ChatRoom({ dealId, orgId, dealTitle, counterpartName, buyerOrgId }: ChatRoomProps) {
  const { user } = useUser();
  const { firestore } = useFirebase();
  const [inputText, setInputText] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  // Determinar rol del usuario actual
  const userRole = useMemo(() => {
    return orgId === buyerOrgId ? 'BUYER' : 'SUPPLIER';
  }, [orgId, buyerOrgId]);

  const messagesQuery = useMemoFirebase(() => {
    if (!orgId || !dealId) return null;
    return query(
      collection(firestore, 'organizations', orgId, 'deals', dealId, 'messages'),
      orderBy('timestamp', 'asc')
    );
  }, [firestore, orgId, dealId]);

  const { data: messages, isLoading } = useCollection(messagesQuery);

  // Inicializar chat si es necesario
  useEffect(() => {
    if (dealId && orgId && dealTitle && counterpartName) {
      initializeChat(firestore, orgId, dealId, dealTitle, counterpartName);
    }
  }, [firestore, orgId, dealId, dealTitle, counterpartName]);

  // Scroll al final al recibir mensajes
  useEffect(() => {
    if (scrollRef.current) {
      const scrollContainer = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages]);

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || !user) return;

    sendMessage(firestore, orgId, dealId, {
      text: inputText.trim(),
      authorId: user.uid,
      authorName: user.email || 'Anonymous',
      authorRole: userRole as 'BUYER' | 'SUPPLIER'
    });

    setInputText('');
  };

  return (
    <SheetContent className="w-full sm:max-w-md p-0 bg-[hsl(var(--bg-overlay))] border-l border-[hsl(var(--border-strong))] flex flex-col shadow-modal">
      <SheetHeader className="p-6 bg-[hsl(var(--bg-surface))] border-b border-[hsl(var(--border-subtle))] shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <MessageSquare className="h-5 w-5 text-[hsl(var(--blue-bright))]" />
            <SheetTitle className="text-lg font-extrabold uppercase tracking-tighter text-[hsl(var(--text-primary))]">CHAT ROOM</SheetTitle>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-1.5 bg-[hsl(var(--green))] rounded-full animate-pulse" />
            <span className="text-[10px] font-bold text-[hsl(var(--green))] uppercase tracking-[1.5px]">LIVE</span>
          </div>
        </div>
        <SheetDescription className="text-[11px] font-bold uppercase tracking-[1px] text-[hsl(var(--text-secondary))] truncate">
          {dealTitle} • {counterpartName}
        </SheetDescription>
      </SheetHeader>

      <ScrollArea ref={scrollRef} className="flex-1 p-6 bg-[hsl(var(--bg-canvas))]">
        <div className="space-y-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 opacity-20">
              <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--blue-bright))] mb-4" />
              <p className="font-data text-[10px] font-bold uppercase tracking-[3px]">SYNCING CHAT</p>
            </div>
          ) : messages && messages.length > 0 ? (
            messages.map((msg, i) => {
              const isMe = msg.authorId === user?.uid;
              const isSystem = msg.authorRole === 'SYSTEM';

              if (isSystem) {
                return (
                  <div key={i} className="flex flex-col items-center gap-2 py-4">
                    <div className="h-[1px] w-full bg-[hsl(var(--border-subtle))]" />
                    <p className="bg-[hsl(var(--bg-canvas))] px-3 text-[10px] font-bold text-[hsl(var(--blue-bright))] uppercase tracking-widest text-center">
                      ARKHA_AI: {msg.text}
                    </p>
                  </div>
                );
              }

              return (
                <div key={i} className={cn("flex flex-col max-w-[85%] gap-1.5", isMe ? "ml-auto items-end" : "mr-auto items-start")}>
                  <div className="flex items-center gap-2 px-1">
                    <span className="text-[10px] font-bold uppercase tracking-[1px] text-[hsl(var(--text-secondary))]">
                      {msg.authorName.split('@')[0]}
                    </span>
                    <span className="font-data text-[8px] text-[hsl(var(--text-muted))]">
                      {msg.timestamp?.toDate() ? new Date(msg.timestamp.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '...'}
                    </span>
                  </div>
                  <div className={cn(
                    "p-4 rounded-xl text-sm font-medium leading-relaxed",
                    isMe 
                      ? "bg-[hsl(var(--blue-dim))] text-[hsl(var(--blue-bright))] border border-[hsl(var(--blue-bright))]/20 rounded-tr-none" 
                      : "bg-[hsl(var(--bg-elevated))] text-[hsl(var(--text-primary))] border border-[hsl(var(--border-default))] rounded-tl-none"
                  )}>
                    {msg.text}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center py-32 opacity-10">
              <MessageSquare className="h-16 w-16 mb-4" />
              <p className="text-xs font-bold uppercase tracking-widest text-center">Inicia la conversación con {counterpartName}</p>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-6 bg-[hsl(var(--bg-surface))] border-t border-[hsl(var(--border-subtle))] shrink-0">
        <form onSubmit={handleSend} className="flex gap-3">
          <Input 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Escribe un mensaje..."
            className="h-11 bg-[hsl(var(--bg-input))] border-[hsl(var(--border-default))] text-[hsl(var(--text-primary))] focus:ring-[hsl(var(--blue-bright))]"
          />
          <Button type="submit" size="icon" className="h-11 w-11 bg-[hsl(var(--blue-bright))] hover:bg-[hsl(var(--blue-mid))] text-white shrink-0">
            <Send className="h-5 w-5" />
          </Button>
        </form>
      </div>
    </SheetContent>
  );
}
