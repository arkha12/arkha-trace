
import { Firestore, doc, collection } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';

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
    sellerOrgId: 'org_arkha_suppliers'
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
    sellerOrgId: 'org_arkha_suppliers'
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
    sellerOrgId: 'org_arkha_suppliers'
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
    sellerOrgId: 'org_arkha_suppliers'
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
    sellerOrgId: 'org_arkha_suppliers'
  }
];

export async function seedMarketplace(db: Firestore) {
  const orgId = 'org_arkha_suppliers';
  
  // Aseguramos que la organización proveedora exista
  const orgRef = doc(db, 'organizations', orgId);
  setDocumentNonBlocking(orgRef, {
    id: orgId,
    name: 'ARKHA GLOBAL SUPPLIERS',
    type: 'SELLER',
    createdAt: new Date().toISOString()
  }, { merge: true });

  // Cargamos los listings
  for (const item of COMMODITIES_SEED) {
    const listingRef = doc(db, 'organizations', orgId, 'listings', item.id);
    setDocumentNonBlocking(listingRef, item, { merge: true });
  }

  return true;
}
