
'use server';
/**
 * @fileOverview Flujo de extracción de datos de Certificados de Molino (MTC).
 * Utiliza Gemini 1.5 Flash para analizar documentos de acero y extraer composición química.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractMTCInputSchema = z.object({
  photoDataUri: z.string().describe("Imagen del certificado de molino como data URI base64."),
  fileName: z.string().optional(),
});
export type ExtractMTCInput = z.infer<typeof ExtractMTCInputSchema>;

const ExtractMTCOutputSchema = z.object({
  heatNumber: z.string().describe("Número de colada extraído."),
  carbon: z.number().describe("Porcentaje de Carbono (C)."),
  manganese: z.number().describe("Porcentaje de Manganeso (Mn)."),
  phosphorus: z.number().describe("Porcentaje de Fósforo (P)."),
  sulfur: z.number().describe("Porcentaje de Azufre (S)."),
  provider: z.string().describe("Nombre del molino o proveedor (ej. Ternium, Aceros Arequipa)."),
  confidence: z.number().describe("Nivel de confianza de la extracción (0-1)."),
});
export type ExtractMTCOutput = z.infer<typeof ExtractMTCOutputSchema>;

export async function extractMTC(input: ExtractMTCInput): Promise<ExtractMTCOutput> {
  return extractMTCFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractMTCPrompt',
  input: {schema: ExtractMTCInputSchema},
  output: {schema: ExtractMTCOutputSchema},
  prompt: `Eres un experto en metalurgia y control de calidad en la industria del acero.
Tu tarea es analizar el Certificado de Molino (MTC) proporcionado en la imagen.

Extrae con precisión quirúrgica los siguientes datos:
1. Heat Number (Número de Colada).
2. Composición química: Carbono (C), Manganeso (Mn), Fósforo (P) y Azufre (S).
3. Nombre del proveedor o molino fabricante.

Si no encuentras un valor específico, estima basado en el contexto o pon 0 si es ilegible.

Imagen del Certificado: {{media url=photoDataUri}}`,
});

const extractMTCFlow = ai.defineFlow(
  {
    name: 'extractMTCFlow',
    inputSchema: ExtractMTCInputSchema,
    outputSchema: ExtractMTCOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
