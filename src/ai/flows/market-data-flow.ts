'use server';
/**
 * @fileOverview Flujo de obtención de datos de mercado en tiempo real.
 * Utiliza Alpha Vantage para sincronizar precios de commodities industriales.
 */

const ALPHA_VANTAGE_KEY = 'RAV68W79YP1UHT2S';

export interface CommodityPrice {
  id: string;
  name: string;
  value: string;
  unit: string;
  date: string;
}

/**
 * Obtiene los precios más recientes de commodities industriales.
 * @returns Promesa con un arreglo de precios de commodities.
 */
export async function getLiveCommodityPrices(): Promise<CommodityPrice[]> {
  try {
    const commoditiesToTrack = [
      { id: 'OIL', name: 'Crude Oil WTI', function: 'WTI' },
      { id: 'ALUMINUM', name: 'Aluminum', function: 'ALUMINUM' },
      { id: 'COPPER', name: 'Copper', function: 'COPPER' }
    ];

    const results = await Promise.all(
      commoditiesToTrack.map(async (c) => {
        try {
          const response = await fetch(
            `https://www.alphavantage.co/query?function=${c.function}&interval=monthly&apikey=${ALPHA_VANTAGE_KEY}`,
            { next: { revalidate: 3600 } } // Cache por 1 hora
          );
          const data = await response.json();
          
          if (data && data.data && data.data.length > 0) {
            const latest = data.data[0];
            return {
              id: c.id,
              name: c.name,
              value: parseFloat(latest.value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
              unit: data.unit || (c.id === 'OIL' ? 'BBL' : 'MT'),
              date: latest.date
            };
          }
          return null;
        } catch (e) {
          console.error(`Error fetching ${c.name}:`, e);
          return null;
        }
      })
    );

    return results.filter((r): r is CommodityPrice => r !== null);
  } catch (error) {
    console.error('Market sync error:', error);
    return [];
  }
}
