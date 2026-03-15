'use server';
/**
 * @fileOverview ARKHA Compliance AI - Industrial Document Intelligence Engine.
 * Specialized in analyzing Mill Test Certificates (MTC), assays, and industrial batch certifications.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ComplianceInputSchema = z.object({
  documentDataUri: z
    .string()
    .describe(
      "The document image or PDF as a data URI. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  context: z.string().optional().describe('Optional additional context for the audit.'),
  language: z.string().optional().default('Spanish').describe('The language for the AI output.'),
});
export type ComplianceInput = z.infer<typeof ComplianceInputSchema>;

const ComplianceOutputSchema = z.object({
  entities: z.object({
    supplier: z.string().describe('Supplier or Manufacturer identified.'),
    tax_id: z.string().describe('Tax ID or registration number if detected.'),
    standard: z.string().describe('Standard referenced (ASTM, EN, API, ISO, etc.).'),
    country: z.string().describe('Country of origin.'),
  }),
  material: z.object({
    type: z.string().describe('Material type (e.g., Structural Steel, Crude Oil).'),
    grade: z.string().describe('Grade or specification.'),
    heat_number: z.string().describe('Heat Number, Batch ID or Cargo ID.'),
    quantity: z.string().describe('Batch size or quantity described.'),
    date_emitted: z.string().describe('The emission date of the certificate found in the document.'),
    signature_present: z.boolean().describe('Whether a signature or seal is visually present in the document.'),
  }),
  analysis: z.object({
    carbon: z.string().optional(),
    manganese: z.string().optional(),
    phosphorus: z.string().optional(),
    sulfur: z.string().optional(),
    silicon: z.string().optional(),
    api_gravity: z.string().optional(),
    viscosity: z.string().optional(),
    density: z.string().optional(),
  }).describe('Chemical composition or petroleum technical values.'),
  status: z.enum(['validated', 'warning', 'error', 'critical']),
  discrepancies: z.array(z.object({
    severity: z.enum(['INFO', 'WARNING', 'ERROR', 'CRITICAL']),
    section: z.string().describe('Document section affected.'),
    message: z.string().describe('Detailed explanation of the issue.'),
  })),
  compliance_risk: z.string().describe('Analysis of implications for customs and supply chain.'),
  strategic_recommendation: z.string().describe('Professional recommendation to the logistics/procurement team.'),
});
export type ComplianceOutput = z.infer<typeof ComplianceOutputSchema>;

export async function runComplianceAudit(input: ComplianceInput): Promise<ComplianceOutput> {
  return complianceAuditFlow(input);
}

const compliancePrompt = ai.definePrompt({
  name: 'complianceAuditPrompt',
  input: { schema: ComplianceInputSchema },
  output: { schema: ComplianceOutputSchema },
  prompt: `You are ARKHA Compliance AI, an industrial document intelligence engine. 
Your task is to extract, validate and analyze critical compliance data from the provided industrial certificate.

Behave like a trade compliance auditor for global commodity logistics.

TASKS:
1. Extract structured data (Entities, Material, Technical Analysis).
2. Identify entities involved (Supplier, Standard, Origin).
3. Detect discrepancies or compliance risks (Illegible fields, missing identifiers, out-of-range values).
4. Identify emission date and if signature/seal is present.
5. Produce a strategic compliance recommendation.

OUTPUT LANGUAGE: {{{language}}}

RULES:
- Never hallucinate values.
- If data is unreadable or missing, mark as "NOT DETECTED" or "ILLEGIBLE".
- For Steel MTCs, extract C, Mn, P, S, Si.
- For Oil certificates, extract API Gravity, Sulfur, Viscosity, Density.
- Tone: Professional, compliance-focused.
- Respond in the specified output language.

Document: {{media url=documentDataUri}}
Context: {{{context}}}`,
});

const complianceAuditFlow = ai.defineFlow(
  {
    name: 'complianceAuditFlow',
    inputSchema: ComplianceInputSchema,
    outputSchema: ComplianceOutputSchema,
  },
  async (input) => {
    const { output } = await compliancePrompt(input);
    return output!;
  }
);