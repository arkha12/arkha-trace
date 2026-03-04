
'use client';

import { 
  collection, 
  doc, 
  serverTimestamp, 
  Firestore,
  CollectionReference,
  DocumentReference
} from 'firebase/firestore';
import { setDocumentNonBlocking, addDocumentNonBlocking } from '@/firebase/non-blocking-updates';

export interface AuditPayload {
  title: string;
  type: 'DEAL' | 'SUPPLIER';
  dealId?: string;
  supplierId?: string;
  orgId: string;
  createdByUid: string;
}

/**
 * Inicia una nueva auditoría corporativa.
 */
export async function createAudit(db: Firestore, payload: AuditPayload) {
  const auditsRef = collection(db, 'organizations', payload.orgId, 'audits');
  const auditId = `audit_${Math.random().toString(36).substring(2, 9)}`;
  const auditDocRef = doc(db, 'organizations', payload.orgId, 'audits', auditId);

  const auditData = {
    ...payload,
    id: auditId,
    status: 'RUNNING',
    riskLevel: 'LOW',
    riskScore: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  setDocumentNonBlocking(auditDocRef, auditData, { merge: true });

  // Add initial event
  const eventsRef = collection(auditDocRef, 'events');
  addDocumentNonBlocking(eventsRef, {
    ts: new Date().toISOString(),
    level: 'INFO',
    message: `Auditoría ${payload.type} iniciada por terminal ARKHA.`,
    meta: { user: payload.createdByUid }
  });

  return auditId;
}

/**
 * Registra un evento en el historial vivo de la auditoría.
 */
export function addAuditEvent(db: Firestore, orgId: string, auditId: string, message: string, level: 'INFO' | 'WARNING' | 'ERROR' = 'INFO') {
  const eventsRef = collection(db, 'organizations', orgId, 'audits', auditId, 'events');
  addDocumentNonBlocking(eventsRef, {
    ts: new Date().toISOString(),
    level,
    message
  });
}
