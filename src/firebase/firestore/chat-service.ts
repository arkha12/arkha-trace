'use client';

import { 
  collection, 
  doc, 
  addDoc, 
  serverTimestamp, 
  Firestore,
  query,
  where,
  getDocs,
  orderBy,
  limit
} from 'firebase/firestore';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';

export interface ChatMessage {
  text: string;
  authorId: string;
  authorName: string;
  authorRole: 'BUYER' | 'SUPPLIER' | 'SYSTEM';
  timestamp: any;
  dealRef: string;
}

/**
 * Envía un mensaje al chat de la operación.
 */
export function sendMessage(
  db: Firestore, 
  orgId: string, 
  dealId: string, 
  data: { text: string, authorId: string, authorName: string, authorRole: 'BUYER' | 'SUPPLIER' | 'SYSTEM' }
) {
  const messagesRef = collection(db, 'organizations', orgId, 'deals', dealId, 'messages');
  
  addDocumentNonBlocking(messagesRef, {
    ...data,
    dealRef: dealId,
    timestamp: serverTimestamp(),
  });
}

/**
 * Inicializa el chat con un mensaje de bienvenida del sistema si está vacío.
 */
export async function initializeChat(
  db: Firestore, 
  orgId: string, 
  dealId: string, 
  dealTitle: string, 
  counterpartName: string
) {
  const messagesRef = collection(db, 'organizations', orgId, 'deals', dealId, 'messages');
  const q = query(messagesRef, limit(1));
  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    sendMessage(db, orgId, dealId, {
      text: `Deal Room iniciado. Operación: ${dealTitle}. Contraparte: ${counterpartName}. Todos los mensajes quedan registrados permanentemente en ARKHA.`,
      authorId: 'arkha-engine',
      authorName: 'ARKHA ENGINE',
      authorRole: 'SYSTEM'
    });
  }
}
