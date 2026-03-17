'use server';
/**
 * @fileOverview ARKHA Document Validation AI.
 * Handles specialized visual validation for trade and logistics documents using Gemini 2.5 Flash.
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
  "Contrato": "Analiza este documento con criterio estricto. SOLO responde VÁLIDO si ES CLARAMENTE un contrato comercial con: partes involucradas, cláusulas, objeto y firmas o fecha. Si es presentación, factura, certificado u otro tipo distinto, responde INVÁLIDO. Formato obligatorio: VÁLIDO: [razón breve] o INVÁLIDO: [razón breve]",
  "Factura Comercial": "Eres un validador estricto de documentos comerciales. Tu única tarea es determinar si este documento ES una Factura Comercial (Commercial Invoice). Una Factura Comercial DEBE tener TODOS estos elementos: - Palabra 'INVOICE', 'FACTURA' o 'FACTURA COMERCIAL' visible en el documento - Nombre y dirección del vendedor (seller/exporter) - Nombre y dirección del comprador (buyer/importer) - Lista de productos o mercancías con precio unitario - Monto total de la transacción - Fecha de emisión RECHAZA INMEDIATAMENTE si el documento es: - Bill of Lading (contiene: shipper, consignee, vessel, port of loading, port of discharge, B/L number) - Certificado de cualquier tipo - Contrato o acuerdo - Packing List - Cualquier otro documento que NO sea explícitamente una factura. Si el documento tiene características de Bill of Lading como 'B/L', 'Bill of Lading', 'vessel', 'port of loading', 'shipper', 'consignee', 'notify party' — responde INVÁLIDO inmediatamente. Formato obligatorio de respuesta: VÁLIDO: [razón de 1 línea] o INVÁLIDO: [razón específica de por qué no es una factura comercial]",
  "Certificado de Calidad (CoQ)": "Analiza este documento con criterio estricto. SOLO responde VÁLIDO si ES CLARAMENTE un certificado de calidad con: producto, especificaciones técnicas, entidad certificadora y fecha. Si es otro tipo, responde INVÁLIDO. Formato: VÁLIDO: [razón] o INVÁLIDO: [razón]",
  "Cert. de Calidad (MTC)": "Analiza este documento con criterio estricto. SOLO responde VÁLIDO si ES CLARAMENTE un Mill Test Certificate (MTC) de acero con: Heat Number, análisis químico (C, Mn, P, S), norma (ej. ASTM A36) y sellos del molino. Formato: VÁLIDO: [razón] o INVÁLIDO: [razón]",
  "Bill of Lading": "Analiza este documento con criterio estricto. SOLO responde VÁLIDO si ES CLARAMENTE un Bill of Lading con: número BL, shipper, consignee, carga y puertos. Si es otro tipo, responde INVÁLIDO. Formato: VÁLIDO: [razón] o INVÁLIDO: [razón]",
  "Ficha MSDS (Químicos)": "Analiza este documento con criterio estricto. SOLO responde VÁLIDO si ES CLARAMENTE una ficha MSDS/SDS con: nombre del químico, secciones de seguridad numeradas. Si es otro tipo, responde INVÁLIDO. Formato: VÁLIDO: [razón] o INVÁLIDO: [razón]",
  "Certificado de Origen": "Analiza este documento con criterio estricto. SOLO responde VÁLIDO si es un certificado de origen con: país de origen, producto, exportador y autoridad emisora. Si es otro tipo, responde INVÁLIDO. Formato: VÁLIDO: [razón] o INVÁLIDO: [razón]"
};

const defaultPrompt = "Analiza este documento con criterio estricto. SOLO responde VÁLIDO si es un documento comercial o logístico claramente identificable. Si es presentación genérica o archivo no comercial, responde INVÁLIDO. Formato: VÁLIDO: [razón] o INVÁLIDO: [razón]";

const validateDocumentFlow = ai.defineFlow(
  {
    name: 'validateDocumentFlow',
    inputSchema: DocumentValidationInputSchema,
    outputSchema: DocumentValidationOutputSchema,
  },
  async (input) => {
    const promptText = prompts[input.documentType] || defaultPrompt;
    
    // Extraer MIME type del data URI
    const mimeType = input.documentDataUri.split(';')[0].split(':')[1] || 'image/jpeg';
    
    try {
      const { output } = await ai.generate({
        prompt: [
          { media: { url: input.documentDataUri, contentType: mimeType } },
          { text: promptText },
        ],
        output: {
          schema: DocumentValidationOutputSchema,
        }
      });

      if (!output) {
        return { isValid: false, reason: "No se pudo verificar el contenido por restricciones del sistema." };
      }

      return output;
    } catch (error) {
      console.error("Gemini Validation Error:", error);
      return { isValid: false, reason: "Error técnico durante el análisis de visión." };
    }
  }
);