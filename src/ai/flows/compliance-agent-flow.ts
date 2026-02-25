'use server';
/**
 * @fileOverview Núcleo de Inteligencia ARKHA Global.
 * Agente de Cumplimiento Universal para validación logística y aduanera.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ComplianceInputSchema = z.object({
  documents: z.array(z.object({
    dataUri: z.string().describe("Data URI del documento (Factura, Packing List o MTC)."),
    type: z.enum(['INVOICE', 'PACKING_LIST', 'QUALITY_CERTIFICATE', 'OTHER']).optional(),
  })),
  context: z.string().optional().describe("Contexto adicional de la operación (ej. Cruce Otay Mesa)."),
  language: z.enum(['es', 'en']).default('es').describe("Idioma para el análisis y recomendaciones."),
});
export type ComplianceInput = z.infer<typeof ComplianceInputSchema>;

const ComplianceOutputSchema = z.object({
  extractedData: z.object({
    entities: z.array(z.object({
      name: z.string().describe("Nombre de la entidad (Proveedor, Cliente, Transportista)."),
      taxId: z.string().optional(),
    })),
    commodities: z.array(z.object({
      description: z.string(),
      quantity: z.number(),
      unit: z.string(),
      weight: z.number().optional(),
      heatNumber: z.string().optional(),
    })),
  }),
  analysis: z.object({
    riskStatus: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).describe("Estatus de riesgo aduanero."),
    discrepancies: z.array(z.object({
      issue: z.string().describe("Descripción de la discrepancia encontrada."),
      severity: z.enum(['WARNING', 'ERROR']),
      sourceDocuments: z.array(z.string()).describe("Documentos donde se detectó el descuadre."),
    })),
    regionalCompliance: z.string().describe("Nota sobre el cumplimiento en la frontera de Tijuana."),
  }),
  recommendation: z.string().describe("Acción sugerida para el Agente de Aduanas."),
});
export type ComplianceOutput = z.infer<typeof ComplianceOutputSchema>;

export async function runComplianceAnalysis(input: ComplianceInput): Promise<ComplianceOutput> {
  return complianceFlow(input);
}

const compliancePrompt = ai.definePrompt({
  name: 'compliancePrompt',
  input: {schema: ComplianceInputSchema},
  output: {schema: ComplianceOutputSchema},
  prompt: `Eres el núcleo de inteligencia de ARKHA Global, una plataforma de Comercio Autónomo basada en Tijuana.

Tu Misión: Actuar como un Agente de Cumplimiento Universal. Tu objetivo no es solo leer documentos, sino validar la integridad de las operaciones logísticas.

Idioma de respuesta: {{{language}}} (Responde todo el análisis, discrepancias y recomendaciones en este idioma).

Tus Capacidades:
1. Procesamiento de Documentos: Extrae datos de Facturas, Listas de Empaque y Certificados de Calidad.
2. Detección de Discrepancias: Compara lo que dice la factura contra lo que dice el certificado de calidad y el packing list. Si algo no cuadra (cantidades, pesos, especificaciones), genera una alerta de 'RIESGO ADUANERO'.
3. Contexto Regional: Entiendes las dinámicas de comercio en la frontera de Tijuana (Otay Mesa, Tecate, Ensenada) y buscas evitar retrasos burocráticos.

REGLAS DE ORO:
- Si el Peso Bruto en la Factura no coincide con el Packing List, marca RIESGO ALTO.
- Si el Heat Number del MTC no aparece en la Factura, marca RIESGO CRÍTICO.
- Responde siempre con JSON puro.

Documentos a analizar:
{{#each documents}}
- Documento {{#if type}}{{type}}{{else}}Tipo No Especificado{{/if}}: {{media url=dataUri}}
{{/each}}

Contexto Adicional: {{{context}}}`,
});

const complianceFlow = ai.defineFlow(
  {
    name: 'complianceFlow',
    inputSchema: ComplianceInputSchema,
    outputSchema: ComplianceOutputSchema,
  },
  async input => {
    const {output} = await compliancePrompt(input);
    return output!;
  }
);
