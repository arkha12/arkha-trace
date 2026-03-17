'use server';
/**
 * @fileOverview ARKHA Trade Classifier AI - Expert in Mexican Customs Classification.
 * Uses Gemini 2.5 Flash to determine HS codes, duties, and trade regulations.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ClassifierInputSchema = z.object({
  description: z.string().describe('Natural language description of the commodity.'),
  countryOfOrigin: z.string().describe('The country where the goods are manufactured.'),
  treaties: z.array(z.string()).describe('List of trade agreements to evaluate.'),
});
export type ClassifierInput = z.infer<typeof ClassifierInputSchema>;

const ClassifierOutputSchema = z.object({
  fraccionHS: z.string().describe('8-digit HS code.'),
  descripcionOficial: z.string().describe('Official description from the tariff schedule.'),
  unidadMedida: z.string().describe('Official unit of measure (KG, PZ, M2, etc).'),
  arancelGeneral: z.number().describe('General duty percentage.'),
  arancelTMEC: z.number().nullable().describe('Duty under T-MEC.'),
  arancelTLCUEM: z.number().nullable().describe('Duty under TLCUEM.'),
  arancelAlianzaPacifico: z.number().nullable().describe('Duty under Alianza del Pacífico.'),
  tlcRecomendado: z.string().describe('The name of the most convenient treaty.'),
  iva: z.number().default(16),
  dta: z.number().describe('Customs processing fee (DTA) percentage.'),
  impuestoTotal: z.number().describe('Total estimated tax percentage.'),
  reglasDeOrigen: z.string().describe('Rule of origin requirement for the recommended treaty.'),
  permisosPrevios: z.array(z.string()).describe('List of required prior permits.'),
  normasAplicables: z.array(z.string()).describe('Applicable NOMs or standards.'),
  documentosRequeridos: z.array(z.string()).describe('List of documents required for clearance.'),
  riesgoClasificacion: z.enum(['BAJO', 'MEDIO', 'ALTO']).describe('Risk level of the classification.'),
  notasAduanales: z.string().describe('Important customs observations.'),
  advertencias: z.array(z.string()).describe('Critical warnings for the importer.'),
});
export type ClassifierOutput = z.infer<typeof ClassifierOutputSchema>;

export async function classifyTradeCommodity(input: ClassifierInput): Promise<ClassifierOutput> {
  return tradeClassifierFlow(input);
}

const classifierPrompt = ai.definePrompt({
  name: 'tradeClassifierPrompt',
  input: { schema: ClassifierInputSchema },
  output: { schema: ClassifierOutputSchema },
  prompt: `Eres un experto en comercio exterior y clasificación arancelaria mexicana. El usuario quiere importar la siguiente mercancía a México:

Descripción del usuario: {{{description}}}
País de origen: {{{countryOfOrigin}}}
TLCs a evaluar: {{#each treaties}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}

Tu tarea es determinar la fracción arancelaria (8 dígitos) correcta según la LIGIE actual y analizar las implicaciones fiscales y regulatorias.

Responde ÚNICAMENTE en formato JSON puro.

REGLAS:
1. Sé extremadamente preciso con la fracción HS.
2. Si el país de origen no es parte de un TLC solicitado, marca ese arancel como null.
3. El impuesto total debe ser una estimación lógica (Arancel + DTA + IVA).
4. El riesgo es ALTO si la descripción es ambigua o si la fracción tiene Notas Explicativas complejas.
5. Las advertencias deben incluir si hay cuotas compensatorias (antidumping) para el país de origen.`,
});

const tradeClassifierFlow = ai.defineFlow(
  {
    name: 'tradeClassifierFlow',
    inputSchema: ClassifierInputSchema,
    outputSchema: ClassifierOutputSchema,
  },
  async (input) => {
    const { output } = await classifierPrompt(input);
    if (!output) throw new Error("No se pudo obtener una clasificación válida.");
    return output;
  }
);
