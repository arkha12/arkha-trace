'use server';
/**
 * @fileOverview ARKHA Document Validation AI.
 * Handles specialized visual validation for trade and logistics documents.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const DocumentValidationInputSchema = z.object({
  documentDataUri: z.string().describe("Data URI of the document."),
  documentType: z.string().describe("The name/type of the document."),
});

const DocumentValidationOutputSchema = z.object({
  isValid: z.boolean().describe("Whether the document is valid based on its type requirements."),
  reason: z.string().describe("Brief explanation of the validation result."),
});

export async function validateDocument(input: { documentDataUri: string, documentType: string }) {
  return validateDocumentFlow(input);
}

const prompts: Record<string, string> = {
  "Contrato": "¿Este documento es un contrato comercial válido? Verifica que tenga: partes involucradas, objeto del contrato, valor o condiciones económicas, firmas o sellos. Responde VÁLIDO o INVÁLIDO y una razón breve en español.",
  "Factura Comercial": "¿Este documento es una factura comercial? Verifica: emisor, receptor, descripción de mercancía, valor total, fecha. Responde VÁLIDO o INVÁLIDO y razón breve en español.",
  "Certificado de Calidad (CoQ)": "¿Este documento es un certificado de calidad o CoQ? Verifica: producto, especificaciones técnicas, laboratorio o emisor certificado, fecha. Responde VÁLIDO o INVÁLIDO y razón breve en español.",
  "Bill of Lading": "¿Este documento es un Bill of Lading (BL)? Verifica: shipper, consignee, descripción de carga, puerto origen y destino, número de BL. Responde VÁLIDO o INVÁLIDO y razón breve.",
  "Ficha MSDS (Químicos)": "¿Este documento es una ficha MSDS o SDS de seguridad química? Verifica: nombre del producto, sección de riesgos, composición, empresa emisora. Responde VÁLIDO o INVÁLIDO y razón breve en español.",
  "Certificado de Origen": "¿Este documento es un certificado de origen? Verifica: país de origen, producto, exportador, autoridad emisora. Responde VÁLIDO o INVÁLIDO y razón breve.",
  "Cert. de Calidad (MTC)": "¿Este documento es un Mill Test Certificate (MTC) de acero? Verifica: Heat Number, análisis químico (C, Mn, P, S), norma (ej. ASTM A36) y sellos del molino. Responde VÁLIDO o INVÁLIDO y razón breve en español."
};

const defaultPrompt = "¿Este documento es un documento comercial o logístico válido y legible? Responde VÁLIDO o INVÁLIDO y razón breve en español.";

const validateDocumentFlow = ai.defineFlow(
  {
    name: 'validateDocumentFlow',
    inputSchema: DocumentValidationInputSchema,
    outputSchema: DocumentValidationOutputSchema,
  },
  async (input) => {
    const promptText = prompts[input.documentType] || defaultPrompt;
    
    const { output } = await ai.generate({
      prompt: [
        { media: { url: input.documentDataUri, contentType: 'image/jpeg' } },
        { text: promptText },
      ],
      output: {
        schema: DocumentValidationOutputSchema,
      }
    });

    return output!;
  }
);
