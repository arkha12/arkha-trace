'use client';

import { 
  collection, 
  doc, 
  Firestore, 
  serverTimestamp,
  increment
} from 'firebase/firestore';
import { setDocumentNonBlocking, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';

export interface DealPayload {
  title: string;
  commodity: {
    name: string;
    category: string;
    spec?: string;
  };
  buyerOrgId: string;
  sellerOrgId: string;
  counterpartName: string;
  amount: number;
  currency: 'USD' | 'USDC';
  transportMode: 'MARITIME' | 'TERRESTRIAL' | 'AIR';
  createdByUid: string;
}

/**
 * Crea una nueva operación comercial (Deal).
 */
export async function createDeal(db: Firestore, orgId: string, payload: DealPayload) {
  const dealId = `deal_${Math.random().toString(36).substring(2, 9)}`;
  const dealRef = doc(db, 'organizations', orgId, 'deals', dealId);

  const dealData = {
    ...payload,
    id: dealId,
    orgId,
    status: 'NEGOTIATION',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  setDocumentNonBlocking(dealRef, dealData, { merge: true });

  // Registrar evento inicial
  addDealEvent(db, orgId, dealId, {
    level: 'INFO',
    message: `Operación iniciada: ${payload.title}. Contraparte: ${payload.counterpartName}`,
    meta: { type: 'DEAL_CREATED', user: payload.createdByUid }
  });

  return dealId;
}

/**
 * Actualiza el estado de una operación y registra el evento.
 */
export function updateDealStatus(db: Firestore, orgId: string, dealId: string, status: string, userUid: string) {
  const dealRef = doc(db, 'organizations', orgId, 'deals', dealId);
  
  updateDocumentNonBlocking(dealRef, {
    status,
    updatedAt: new Date().toISOString()
  });

  addDealEvent(db, orgId, dealId, {
    level: 'INFO',
    message: `Estado de operación actualizado a: ${status}`,
    meta: { type: 'STATUS_CHANGED', status, user: userUid }
  });
}

/**
 * Añade un evento al historial vivo del trato.
 */
export function addDealEvent(db: Firestore, orgId: string, dealId: string, event: { level: 'INFO' | 'WARNING' | 'ERROR', message: string, meta?: any }) {
  const eventsRef = collection(db, 'organizations', orgId, 'deals', dealId, 'events');
  addDocumentNonBlocking(eventsRef, {
    ts: new Date().toISOString(),
    ...event
  });
}

/**
 * Registra un documento en la biblioteca del trato.
 */
export function registerDealDocument(db: Firestore, orgId: string, dealId: string, docData: { name: string, type: string, storageUrl?: string, userUid: string }) {
  const docsRef = collection(db, 'organizations', orgId, 'deals', dealId, 'documents');
  const docId = `doc_${Math.random().toString(36).substring(2, 9)}`;
  const docRef = doc(docsRef, docId);

  const data = {
    id: docId,
    ...docData,
    status: 'PENDING',
    uploadedAt: new Date().toISOString()
  };

  setDocumentNonBlocking(docRef, data, { merge: true });

  addDealEvent(db, orgId, dealId, {
    level: 'INFO',
    message: `Nuevo documento cargado: ${docData.name} (${docData.type})`,
    meta: { type: 'DOC_UPLOADED', docId, user: docData.userUid }
  });
}
