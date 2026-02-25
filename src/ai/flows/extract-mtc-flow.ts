
'use server';
/**
 * @fileOverview Flujo de extracción de datos de Certificados de Molino (MTC).
 * Utiliza Gemini 1.5 Flash para analizar documentos de acero y extraer composición química y cumplimiento.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractMTCInputSchema = z.object({
  photoDataUri: z.string().describe("Imagen del certificado de molino como data URI base64."),
  fileName: z.string().optional(),
});
export type ExtractMTCInput = z.infer<typeof ExtractMTCInputSchema>;

const ExtractMTCOutputSchema = z.object({
  heatNumber: z.string().describe("Número de colada extraído (Heat Number)."),
  chemicalAnalysis: z.object({
    carbon: z.number().describe("Porcentaje de Carbono (C)."),
    manganese: z.number().describe("Porcentaje de Manganeso (Mn)."),
    phosphorus: z.number().describe("Porcentaje de Fósforo (P)."),
    sulfur: z.number().describe("Porcentaje de Azufre (S)."),
  }),
  provider: z.string().describe("Nombre del molino o proveedor (ej. Ternium, Aceros Arequipa)."),
  compliance: z.object({
    standard: z.string().describe("Norma detectada (ej. ASTM A36)."),
    isCompliant: z.boolean().describe("¿Cumple con la norma detectada?"),
    reason: z.string().describe("Explicación breve del cumplimiento o fallo."),
  }),
  confidenceScore: z.number().describe("Nivel de confianza de la extracción (0-1)."),
});
export type ExtractMTCOutput = z.infer<typeof ExtractMTCOutputSchema>;

export async function extractMTC(input: ExtractMTCInput): Promise<ExtractMTCOutput> {
  return extractMTCFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractMTCPrompt',
  input: {schema: ExtractMTCInputSchema},
  output: {schema: ExtractMTCOutputSchema},
  prompt: `Eres un experto en metalurgia y control de calidad aduanera de ARKHA.
Tu tarea es analizar el Certificado de Molino (MTC) proporcionado.

REGLAS CRÍTICAS:
1. Extrae el Heat Number (Número de Colada) con precisión absoluta.
2. Identifica la composición química: Carbono (C), Manganeso (Mn), Fósforo (P) y Azufre (S).
3. Determina si el material cumple con la norma ASTM A36 (C < 0.26%, Mn 0.60-0.90%, P < 0.04%, S < 0.05%).
4. Ignora cualquier texto introductorio. Responde ÚNICAMENTE con el objeto JSON puro.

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
