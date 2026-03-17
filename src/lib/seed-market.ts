
import { Firestore, doc, collection } from 'firebase/firestore';
import { setDocumentNonBlocking, addDocumentNonBlocking } from '@/firebase/non-blocking-updates';

export const COMMODITIES_SEED = [
  {
    id: 'LIST_STEEL_01',
    commodity: 'Steel Plate',
    grade: 'ASTM A36',
    price: 850,
    unit: 'MT',
    moq: 25,
    originPort: 'Manzanillo',
    incoterm: 'FOB',
    leadTime: '15d',
    supplier: 'Ternium Global',
    verification: 'VALIDATED',
    status: 'ACTIVE',
    sellerOrgId: 'org_arkha_suppliers',
    score: 96,
    mtcRate: 99,
    completedOps: 142
  },
  {
    id: 'LIST_STEEL_02',
    commodity: 'Hot Rolled Coil',
    grade: 'SAE1006',
    price: 780,
    unit: 'MT',
    moq: 50,
    originPort: 'Altamira',
    incoterm: 'CIF',
    leadTime: '12d',
    supplier: 'Deacero Monterrey',
    verification: 'COMPLIANCE CHECKED',
    status: 'ACTIVE',
    sellerOrgId: 'org_arkha_suppliers',
    score: 88,
    mtcRate: 94,
    completedOps: 89
  },
  {
    id: 'LIST_STEEL_03',
    commodity: 'Varilla Corrugada',
    grade: 'G60',
    price: 720,
    unit: 'MT',
    moq: 30,
    originPort: 'Veracruz',
    incoterm: 'FOB',
    leadTime: '18d',
    supplier: 'Grupo Simec',
    verification: 'VALIDATED',
    status: 'ACTIVE',
    sellerOrgId: 'org_arkha_suppliers',
    score: 92,
    mtcRate: 97,
    completedOps: 210
  },
  {
    id: 'LIST_STEEL_04',
    commodity: 'Placa Estructural',
    grade: 'A572 Gr50',
    price: 920,
    unit: 'MT',
    moq: 20,
    originPort: 'Lázaro Cárdenas',
    incoterm: 'CIF',
    leadTime: '20d',
    supplier: 'ArcelorMittal México',
    verification: 'VALIDATED',
    signal: 'HOT',
    status: 'ACTIVE',
    sellerOrgId: 'org_arkha_suppliers',
    score: 98,
    mtcRate: 100,
    completedOps: 345
  },
  {
    id: 'LIST_STEEL_05',
    commodity: 'Tubo Estructural',
    grade: 'ASTM A500',
    price: 1100,
    unit: 'MT',
    moq: 15,
    originPort: 'Manzanillo',
    incoterm: 'FOB',
    leadTime: '14d',
    supplier: 'Hylsa Norteamérica',
    verification: 'COMPLIANCE CHECKED',
    status: 'ACTIVE',
    sellerOrgId: 'org_arkha_suppliers',
    score: 85,
    mtcRate: 91,
    completedOps: 56
  }
];

export const NETWORK_SEED = [
  {
    id: 'net_mex_01',
    nombre: 'Aceros de México S.A.',
    pais: 'México',
    ciudad: 'Monterrey',
    commodities: ['Acero Estructural (ASTM A36)', 'Placa A572'],
    website: 'https://acerosmx.com',
    rfc: 'AME990101XYZ',
    descripcion: 'Distribuidor líder de acero estructural en el norte de México con más de 20 años de experiencia.',
    userId: 'system',
    createdAt: new Date(Date.now() - 180 * 86400000).toISOString(),
    operacionesCompletadas: 45,
    docsAprobados: 98,
    score: 95,
    verificado: true
  },
  {
    id: 'net_mex_02',
    nombre: 'Metales Industriales del Centro',
    pais: 'México',
    ciudad: 'Querétaro',
    commodities: ['Varilla Corrugada G60', 'Aluminio'],
    website: 'https://metalescentro.mx',
    rfc: 'MIC050505ABC',
    descripcion: 'Soluciones integrales en metales para la industria de la construcción.',
    userId: 'system',
    createdAt: new Date(Date.now() - 90 * 86400000).toISOString(),
    operacionesCompletadas: 12,
    docsAprobados: 85,
    score: 82,
    verificado: true
  },
  {
    id: 'net_col_01',
    nombre: 'Energía de los Andes',
    pais: 'Colombia',
    ciudad: 'Bogotá',
    commodities: ['Petróleo Crudo', 'Gas Natural'],
    website: 'https://andesenergy.co',
    rfc: 'NIT-900123456-1',
    descripcion: 'Operador logístico y comercializador de derivados de petróleo en la región andina.',
    userId: 'system',
    createdAt: new Date(Date.now() - 120 * 86400000).toISOString(),
    operacionesCompletadas: 28,
    docsAprobados: 92,
    score: 88,
    verificado: true
  },
  {
    id: 'net_chi_01',
    nombre: 'AgroExport del Sur',
    pais: 'Chile',
    ciudad: 'Santiago',
    commodities: ['Granos (Maíz, Trigo, Sorgo)', 'Aceites Vegetales'],
    website: 'https://agroexport.cl',
    rfc: '76.123.456-K',
    descripcion: 'Exportadora consolidada de granos y aceites con certificación fitosanitaria premium.',
    userId: 'system',
    createdAt: new Date(Date.now() - 45 * 86400000).toISOString(),
    operacionesCompletadas: 5,
    docsAprobados: 78,
    score: 65,
    verificado: true
  }
];

export async function seedMarketplace(db: Firestore) {
  const orgId = 'org_arkha_suppliers';
  
  const orgRef = doc(db, 'organizations', orgId);
  setDocumentNonBlocking(orgRef, {
    id: orgId,
    name: 'ARKHA GLOBAL SUPPLIERS',
    type: 'SELLER',
    createdAt: new Date().toISOString()
  }, { merge: true });

  for (const item of COMMODITIES_SEED) {
    const listingRef = doc(db, 'organizations', orgId, 'listings', item.id);
    setDocumentNonBlocking(listingRef, item, { merge: true });
  }

  return true;
}

export async function seedNetwork(db: Firestore) {
  for (const item of NETWORK_SEED) {
    const companyRef = doc(db, 'network', item.id);
    setDocumentNonBlocking(companyRef, item, { merge: true });
  }
  return true;
}

/**
 * Inyecta un Deal Room de demostración profesional.
 */
export async function seedDemoDeal(db: Firestore, orgId: string, userUid: string) {
  const dealId = 'deal_demo_ternium_2026';
  const dealRef = doc(db, 'organizations', orgId, 'deals', dealId);

  // 1. Crear el Deal principal
  const dealData = {
    id: dealId,
    orgId,
    buyerOrgId: orgId,
    sellerOrgId: 'org_arkha_suppliers',
    title: "Suministro Acero Estructural Q2 2026",
    commodity: {
      name: "Steel Plate ASTM A36",
      category: "INDUSTRIAL"
    },
    counterpartName: "Ternium Global",
    amountUsd: 212500,
    currency: 'USD',
    transportMode: 'MARITIME',
    status: 'FUNDED',
    stage: 'FUNDED',
    verificationPct: 85,
    sourceMarketplace: true,
    createdAt: new Date(Date.now() - 48 * 3600000).toISOString(),
    updatedAt: new Date().toISOString(),
    createdByUid: userUid
  };

  setDocumentNonBlocking(dealRef, dealData, { merge: true });

  // 2. Inyectar Documentos
  const docsRef = collection(dealRef, 'documents');
  const documents = [
    { id: 'doc_1', name: 'CONTRACT', fileName: 'Contrato_Ternium_Q2_2026.pdf', status: 'VALIDATED', type: 'CONTRACT', uploadedAt: new Date(Date.now() - 36 * 3600000).toISOString() },
    { id: 'doc_2', name: 'INVOICE', fileName: 'Invoice_PSS-2026-212500.pdf', status: 'VALIDATED', type: 'INVOICE', uploadedAt: new Date(Date.now() - 35 * 3600000).toISOString() },
    { id: 'doc_3', name: 'MTC', fileName: 'MTR_Heat265589A_ASTM_A36.pdf', status: 'VALIDATED', type: 'MTC', uploadedAt: new Date(Date.now() - 24 * 3600000).toISOString(), resultIA: 'APROBADO' },
    { id: 'doc_4', name: 'BILL_OF_LADING', fileName: 'BL_MANZ_2026_Q2.pdf', status: 'PENDING', type: 'BILL_OF_LADING', uploadedAt: null }
  ];

  for (const d of documents) {
    setDocumentNonBlocking(doc(docsRef, d.id), d, { merge: true });
  }

  // 3. Inyectar Eventos (Ledger)
  const eventsRef = collection(dealRef, 'events');
  const events = [
    { ts: new Date(Date.now() - 48 * 3600000).toISOString(), level: 'INFO', message: "Operación iniciada: Suministro Acero Estructural Q2 2026", meta: { type: 'DEAL_ROOM_OPENED', user: 'system' } },
    { ts: new Date(Date.now() - 36 * 3600000).toISOString(), level: 'INFO', message: "Contrato firmado subido por comprador", meta: { type: 'DOC_UPLOADED', user: userUid } },
    { ts: new Date(Date.now() - 24 * 3600000).toISOString(), level: 'INFO', message: "MTR Heat #265589-A validado por IA. Resultado: APROBADO. Norma ASTM A36 cumplida.", meta: { type: 'DOC_VALIDATED', user: 'arkha.ai' } },
    { ts: new Date(Date.now() - 12 * 3600000).toISOString(), level: 'INFO', message: "Escrow fondeado: $212,500 USD depositados en custodia ARKHA", meta: { type: 'FUNDS_DEPOSITED', user: 'system' } },
    { ts: new Date(Date.now() - 2 * 3600000).toISOString(), level: 'WARNING', message: "Bill of Lading pendiente. Operación en espera de documento para liberar fondos.", meta: { type: 'SYSTEM_ALERT', user: 'system' } }
  ];

  for (const e of events) {
    addDocumentNonBlocking(eventsRef, e);
  }

  // 4. Inyectar Mensaje Inicial Chat
  const messagesRef = collection(dealRef, 'messages');
  setDocumentNonBlocking(doc(messagesRef, 'initial_msg'), {
    text: "Deal Room activado. Operación: Suministro Acero Estructural Q2 2026. Contraparte: Ternium Global. Escrow: $212,500 USD en custodia. Todos los mensajes quedan registrados permanentemente en ARKHA.",
    authorId: "system",
    authorName: "ARKHA ENGINE",
    authorRole: "SYSTEM",
    timestamp: new Date(Date.now() - 48 * 3600000),
    dealRef: dealId
  }, { merge: true });

  return dealId;
}
