'use client';

import { 
  collection, 
  doc, 
  Firestore, 
} from 'firebase/firestore';
import { setDocumentNonBlocking, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { runComplianceAudit } from '@/ai/flows/compliance-agent-flow';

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
 * Sube un documento convirtiéndolo a Base64 y guardándolo en Firestore.
 * Si es MTC, ejecuta el flujo de Compliance IA.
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
  // 1. Validar tamaño (Firestore limit is 1MB total per doc, we cap at 900KB for safety)
  if (file.size > 900000) {
    throw new Error("Archivo demasiado grande. Máximo 900KB permitido para almacenamiento en Ledger.");
  }

  const docsRef = collection(db, 'organizations', orgId, 'deals', dealId, 'documents');
  const docId = docType.toLowerCase();
  const docRef = doc(docsRef, docId);

  // 2. Marcar como UPLOADING usando set con merge para asegurar que exista
  setDocumentNonBlocking(docRef, { status: 'UPLOADING' }, { merge: true });

  try {
    // 3. Convertir a Base64
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
    });

    // 4. Preparar datos base
    const rawData: any = {
      id: docId,
      name: docType,
      fileName: file.name,
      base64: base64, // Almacenado directamente en Firestore
      status: 'READY',
      uploadedAt: new Date().toISOString(),
      uploadedBy: userUid,
      mimeType: file.type
    };

    // 5. Si es MTC, disparar IA
    if (docType === 'MTC') {
      setDocumentNonBlocking(docRef, { status: 'ANALIZANDO' }, { merge: true });
      
      const aiResult = await runComplianceAudit({ 
        documentDataUri: base64,
        language: language === 'es' ? 'Spanish' : 'English'
      });
      
      rawData.status = aiResult.status === 'validated' ? 'VALIDATED' : 'WARNING';
      rawData.aiAnalysis = aiResult;

      addDealEvent(db, orgId, dealId, {
        level: rawData.status === 'VALIDATED' ? 'INFO' : 'WARNING',
        message: `MTC analizado por ARKHA AI. Resultado: ${rawData.status.toUpperCase()}. ${aiResult.strategic_recommendation}`,
        meta: { type: 'DOC_VALIDATED', docId, user: 'arkha.ai' }
      });
    } else {
      addDealEvent(db, orgId, dealId, {
        level: 'INFO',
        message: `Documento ${docType} cargado exitosamente al Ledger.`,
        meta: { type: 'DOC_UPLOADED', docId, user: userUid }
      });
    }

    const data = cleanFirestoreData(rawData);
    setDocumentNonBlocking(docRef, data, { merge: true });
    return docId;

  } catch (error) {
    console.error("Upload error:", error);
    setDocumentNonBlocking(docRef, { status: 'ERROR' }, { merge: true });
    throw error;
  }
}
