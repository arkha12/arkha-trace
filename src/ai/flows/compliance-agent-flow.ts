'use server';
/**
 * @fileOverview Núcleo de Inteligencia ARKHA Global.
 * Agente de Cumplimiento Universal optimizado para Visión y OCR de fotos físicas.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ComplianceInputSchema = z.object({
  documents: z.array(z.object({
    dataUri: z.string().describe("Data URI del documento (Factura, Packing List o MTC)."),
    type: z.enum(['INVOICE', 'PACKING_LIST', 'QUALITY_CERTIFICATE', 'OTHER']).optional(),
  })),
  context: z.string().optional().describe("Contexto adicional de la operación."),
  language: z.enum(['es', 'en']).default('es').describe("Idioma para el análisis."),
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
    regionalCompliance: z.string().describe("Nota sobre el cumplimiento en la frontera."),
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
  prompt: `Eres el núcleo de inteligencia de ARKHA Global. Estás analizando FOTOGRAFÍAS de documentos físicos.

TU TAREA:
1. Realiza un OCR avanzado sobre las imágenes. Las fotos pueden estar rotadas o tener ruido de fondo; ignora el ruido y enfócate en el texto del documento.
2. Identifica si es una Factura, Packing List o Certificado de Molino (MTC).
3. Extrae datos críticos: Heat Numbers, Pesos, Cantidades y Nombres de Empresas.
4. VALIDACIÓN CRUZADA: Si el Heat Number en la factura no coincide con el del MTC, es un RIESGO CRÍTICO.

Idioma de respuesta: {{{language}}}.

Documentos capturados:
{{#each documents}}
- Imagen de Documento: {{media url=dataUri}}
{{/each}}

Contexto: {{{context}}}`,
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