'use client';

import { 
  collection, 
  doc, 
  Firestore, 
} from 'firebase/firestore';
import { setDocumentNonBlocking, addDocumentNonBlocking, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { runComplianceAudit } from '@/ai/flows/compliance-agent-flow';
import { validateDocument } from '@/ai/flows/validate-document-flow';

export interface DealPayload {
  title: string;
  commodity: {
    name: string;
    category: string;
    type?: string;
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
  commodityId?: string | null;
}

/**
 * Limpia un objeto de valores 'undefined' recursivamente para evitar errores en Firestore.
 */
function cleanFirestoreData(data: any): any {
  if (data === undefined) return null;
  if (data === null || typeof data !== 'object') return data;
  
  if (Array.isArray(data)) {
    return data.map(item => cleanFirestoreData(item));
  }

  const cleaned: any = {};
  Object.keys(data).forEach(key => {
    const value = data[key];
    cleaned[key] = cleanFirestoreData(value);
  });
  return cleaned;
}

/**
 * Crea una nueva operación comercial (Deal) unificada con configuración automática.
 */
export async function createDeal(db: Firestore, orgId: string, payload: DealPayload) {
  const dealId = `deal_${Math.random().toString(36).substring(2, 9)}`;
  const dealRef = doc(db, 'organizations', orgId, 'deals', dealId);

  // Lógica de configuración automática basada en el tipo de commodity
  const type = payload.commodity.type || 'GENERIC';
  
  const docRequirements: Record<string, string[]> = {
    STEEL: ['CONTRACT', 'INVOICE', 'MTC', 'BOL', 'PACKING_LIST', 'CO', 'PEDIMENTO'],
    CLINKER: ['CONTRACT', 'INVOICE', 'COQ', 'BOL', 'PACKING_LIST', 'CO'],
    ENERGY: ['CONTRACT', 'INVOICE', 'COQ', 'BOL', 'MSDS', 'CO'],
    MACHINERY: ['CONTRACT', 'INVOICE', 'PACKING_LIST', 'CO', 'PEDIMENTO', 'FACTORY_INVOICE'],
    AGRO: ['CONTRACT', 'INVOICE', 'FITOSANITARIO', 'BOL', 'COQ', 'CO'],
    GENERIC: ['CONTRACT', 'INVOICE', 'BOL', 'PACKING_LIST', 'CO']
  };

  const riskAlerts: Record<string, string[]> = {
    STEEL: ['HEAT_NUMBER', 'ASTM_STANDARD', 'TRIANGULATION'],
    CLINKER: ['CLINKER_PCT', 'TRANS_TEMP'],
    ENERGY: ['API_GRAVITY', 'SULFUR_LEVEL', 'STORAGE_TEMP'],
    MACHINERY: ['IATA_PROTOCOL', 'LITHIUM_BATTERY'],
    AGRO: ['MOISTURE', 'TEMP_CONTROL', 'PEST_FREE'],
    GENERIC: ['DOC_CONSISTENCY']
  };

  const rawData = {
    ...payload,
    id: dealId,
    orgId,
    status: 'CREATED',
    stage: 'CREATED',
    requiredDocs: docRequirements[type] || docRequirements.GENERIC,
    alertsConfig: riskAlerts[type] || riskAlerts.GENERIC,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    commodityId: payload.commodityId || null
  };

  const dealData = cleanFirestoreData(rawData);

  setDocumentNonBlocking(dealRef, dealData, { merge: true });

  // Registrar evento inicial
  addDealEvent(db, orgId, dealId, {
    level: 'INFO',
    message: `Operación ${payload.transportMode} Iniciada para ${payload.commodity.name}. Terminal configurada automáticamente.`,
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
 * Elimina un documento de la operación y registra el evento.
 */
export function deleteDealDocument(db: Firestore, orgId: string, dealId: string, docType: string, userUid: string) {
  const docId = docType.toLowerCase();
  const docRef = doc(db, 'organizations', orgId, 'deals', dealId, 'documents', docId);
  
  deleteDocumentNonBlocking(docRef);

  addDealEvent(db, orgId, dealId, {
    level: 'WARNING',
    message: `Documento ${docType} eliminado por el usuario.`,
    meta: { type: 'DOC_DELETED', docId, user: userUid }
  });
}

/**
 * Sube un documento convirtiéndolo a Base64 y guardándolo en Firestore.
 */
export async function uploadDealDocument(
  db: Firestore,
  orgId: string,
  dealId: string,
  file: File,
  docType: string,
  userUid: string,
  language: string = 'es'
) {
  if (file.size > 900000) {
    throw new Error("Archivo demasiado grande. Máximo 900KB permitido.");
  }

  const docsRef = collection(db, 'organizations', orgId, 'deals', dealId, 'documents');
  const docId = docType.toLowerCase();
  const docRef = doc(docsRef, docId);

  setDocumentNonBlocking(docRef, { status: 'ANALYZING' }, { merge: true });

  try {
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
    });

    const rawData: any = {
      id: docId,
      name: docType,
      fileName: file.name,
      base64: base64,
      status: 'ANALYZING',
      uploadedAt: new Date().toISOString(),
      uploadedBy: userUid,
      mimeType: file.type
    };

    // 1. Ejecutar Validación General IA Estricta con Gemini 2.5 Flash
    const validationResult = await validateDocument({
      documentDataUri: base64,
      documentType: docType
    });

    rawData.status = validationResult.isValid ? 'READY' : 'REJECTED';
    rawData.aiReason = validationResult.reason;

    // 2. Si es MTC, ejecutar además la Auditoría de Cumplimiento detallada si pasó la validación inicial
    if (docType === 'MTC' && validationResult.isValid) {
      const aiResult = await runComplianceAudit({ 
        documentDataUri: base64,
        language: language === 'es' ? 'Spanish' : 'English'
      });
      rawData.aiAnalysis = aiResult;
      rawData.status = aiResult.status === 'validated' ? 'READY' : 'WARNING';
    }

    addDealEvent(db, orgId, dealId, {
      level: rawData.status === 'REJECTED' ? 'ERROR' : (rawData.status === 'WARNING' ? 'WARNING' : 'INFO'),
      message: `Documento ${docType} procesado por ARKHA AI. Resultado: ${rawData.status}. ${validationResult.reason}`,
      meta: { type: 'DOC_VALIDATED', docId, user: 'arkha.ai' }
    });

    const data = cleanFirestoreData(rawData);
    setDocumentNonBlocking(docRef, data, { merge: true });
    return docId;

  } catch (error) {
    console.error("Upload error:", error);
    setDocumentNonBlocking(docRef, { status: 'ERROR' }, { merge: true });
    throw error;
  }
}
