'use client';

import { 
  collection, 
  doc, 
  Firestore, 
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, FirebaseStorage } from 'firebase/storage';
import { setDocumentNonBlocking, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { runComplianceAudit } from '@/ai/flows/compliance-agent-flow';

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
  amountUsd: number;
  currency: 'USD' | 'USDC';
  transportMode: 'MARITIME' | 'TERRESTRIAL' | 'AIR';
  createdByUid: string;
  sourceMarketplace?: boolean;
  commodityId?: string;
}

/**
 * Crea una nueva operación comercial (Deal) unificada.
 */
export async function createDeal(db: Firestore, orgId: string, payload: DealPayload) {
  const dealId = `deal_${Math.random().toString(36).substring(2, 9)}`;
  const dealRef = doc(db, 'organizations', orgId, 'deals', dealId);

  const dealData = {
    ...payload,
    id: dealId,
    orgId,
    status: 'CREATED',
    stage: 'CREATED',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  setDocumentNonBlocking(dealRef, dealData, { merge: true });

  // Registrar evento inicial V1
  addDealEvent(db, orgId, dealId, {
    level: 'INFO',
    message: `Operación ${payload.transportMode} Iniciada desde Marketplace.`,
    meta: { type: 'DEAL_ROOM_OPENED', user: 'system' }
  });

  return dealId;
}

/**
 * Actualiza el estado de una operación y registra el evento en el Ledger.
 */
export function updateDealStatus(db: Firestore, orgId: string, dealId: string, status: string, userUid: string) {
  const dealRef = doc(db, 'organizations', orgId, 'deals', dealId);
  
  updateDocumentNonBlocking(dealRef, {
    status,
    stage: status,
    updatedAt: new Date().toISOString()
  });

  const eventType = status === 'FUNDED' ? 'FUNDS_DEPOSITED' : 
                    status === 'SETTLED' ? 'PAYMENT_RELEASED' : 
                    status === 'INSPECTION' ? 'INSPECTION_OK' : 'STATUS_CHANGED';

  const message = status === 'FUNDED' ? 'Fondos en custodia verificados por ARKHA Escrow.' :
                  status === 'SETTLED' ? 'Liquidación final autorizada y enviada al proveedor.' :
                  `Estado de operación actualizado a: ${status}`;

  addDealEvent(db, orgId, dealId, {
    level: 'INFO',
    message,
    meta: { type: eventType, status, user: userUid }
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
 * Sube un documento a Firebase Storage y actualiza Firestore.
 * Si es MTC, ejecuta el flujo de Compliance AI.
 */
export async function uploadDealDocument(
  db: Firestore,
  storage: FirebaseStorage,
  orgId: string,
  dealId: string,
  file: File,
  docType: string,
  userUid: string
) {
  const storageRef = ref(storage, `deals/${dealId}/documents/${docType}/${file.name}`);
  const docsRef = collection(db, 'organizations', orgId, 'deals', dealId, 'documents');
  const docId = docType.toLowerCase();
  const docRef = doc(docsRef, docId);

  // 1. Marcar como UPLOADING
  updateDocumentNonBlocking(docRef, { status: 'UPLOADING' });

  try {
    // 2. Cargar a Storage
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);

    // 3. Preparar datos base
    const data: any = {
      id: docId,
      name: docType,
      fileName: file.name,
      storageUrl: downloadURL,
      status: 'READY',
      uploadedAt: new Date().toISOString(),
      uploadedBy: userUid
    };

    // 4. Si es MTC, disparar IA
    if (docType === 'MTC') {
      updateDocumentNonBlocking(docRef, { status: 'VALIDATING' });
      
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
      
      const dataUri = await base64Promise;
      const aiResult = await runComplianceAudit({ documentDataUri: dataUri });
      
      data.status = aiResult.status === 'validated' ? 'VALIDATED' : 'WARNING';
      data.aiAnalysis = aiResult;

      addDealEvent(db, orgId, dealId, {
        level: data.status === 'VALIDATED' ? 'INFO' : 'WARNING',
        message: `MTC analizado por IA. Resultado: ${data.status}. ${aiResult.strategic_recommendation}`,
        meta: { type: 'DOC_VALIDATED', docId, user: 'arkha.ai' }
      });
    } else {
      addDealEvent(db, orgId, dealId, {
        level: 'INFO',
        message: `Documento ${docType} cargado exitosamente.`,
        meta: { type: 'DOC_UPLOADED', docId, user: userUid }
      });
    }

    setDocumentNonBlocking(docRef, data, { merge: true });
    return docId;

  } catch (error) {
    console.error("Upload error:", error);
    updateDocumentNonBlocking(docRef, { status: 'ERROR' });
    throw error;
  }
}

/**
 * Registra y valida un documento mediante simulación de IA ARKHA (Legacy).
 */
export function registerDealDocument(db: Firestore, orgId: string, dealId: string, docData: { name: string, type: string, userUid: string }) {
  const docsRef = collection(db, 'organizations', orgId, 'deals', dealId, 'documents');
  const docId = `doc_${Math.random().toString(36).substring(2, 9)}`;
  const docRef = doc(docsRef, docId);

  const status = docData.type === 'MTC' ? 'VALIDATED' : 'READY';

  const data = {
    id: docId,
    ...docData,
    status,
    uploadedAt: new Date().toISOString()
  };

  setDocumentNonBlocking(docRef, data, { merge: true });

  addDealEvent(db, orgId, dealId, {
    level: 'INFO',
    message: `Documento ${docData.name} procesado y validado por ARKHA AI.`,
    meta: { type: 'DOC_VALIDATED', docId, user: 'arkha.ai' }
  });
}
