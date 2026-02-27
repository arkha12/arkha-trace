'use server';
/**
 * @fileOverview Flujo de obtención de datos de mercado en tiempo real.
 * Utiliza Alpha Vantage para sincronizar precios de commodities industriales.
 */

import { z } from 'zod';

const ALPHA_VANTAGE_KEY = 'RAV68W79YP1UHT2S';

export interface CommodityPrice {
  name: string;
  value: string;
  unit: string;
  date: string;
}

export async function getLiveCommodityPrices(): Promise<CommodityPrice[]> {
  try {
    // Definimos los commodities que queremos rastrear
    const commodities = [
      { id: 'WTI', name: 'Crude Oil', function: 'WTI' },
      { id: 'ALUMINUM', name: 'Aluminum', function: 'ALUMINUM' },
      { id: 'COPPER', name: 'Copper', function: 'COPPER' }
    ];

    const results = await Promise.all(
      commodities.map(async (c) => {
        const response = await fetch(
          `https://www.alphavantage.co/query?function=${c.function}&interval=monthly&apikey=${ALPHA_VANTAGE_KEY}`
        );
        const data = await response.json();
        
        // Alpha Vantage devuelve los datos en un array "data"
        if (data && data.data && data.data.length > 0) {
          const latest = data.data[0];
          return {
            name: c.name,
            value: latest.value,
            unit: data.unit || 'MT',
            date: latest.date
          };
        }
        return null;
      })
    );

    return results.filter((r): r is CommodityPrice => r !== null);
  } catch (error) {
    console.error('Error fetching Alpha Vantage data:', error);
    return [];
  }
}
