'use server';
/**
 * @fileOverview Defines Genkit flows for symptom diagnosis and prescription image processing.
 *
 * - diagnoseSymptoms: A flow that takes a user's symptoms and returns AI-driven advice.
 * - processPrescriptionImage: A flow that analyzes an image of a prescription and extracts medication details.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

// Define the input schema for the symptom diagnosis flow.
const DiagnoseSymptomsInputSchema = z.object({
  prompt: z.string().describe("The user's described symptoms and language."),
});

// Define the input schema for the prescription processing flow.
const ProcessPrescriptionInputSchema = z.object({
  prompt: z.string().describe('The prompt for processing the prescription.'),
  imageBase64: z.string().describe('The Base64 encoded image of the prescription.'),
});

/**
 * A Genkit flow that provides medical advice based on user-reported symptoms.
 * It uses a specified model and prompt to generate a helpful response.
 */
const diagnoseSymptomsFlow = ai.defineFlow(
  {
    name: 'diagnoseSymptomsFlow',
    inputSchema: DiagnoseSymptomsInputSchema,
    outputSchema: z.string(),
  },
  async ({ prompt }) => {
    const { text } = await ai.generate({
      model: 'googleai/gemini-2.5-flash',
      prompt: prompt,
    });
    return text;
  }
);

/**
 * A Genkit flow that analyzes an image of a prescription and extracts medication information.
 * It uses a multimodal model to process both the instructional prompt and the image data.
 */
const processPrescriptionImageFlow = ai.defineFlow(
  {
    name: 'processPrescriptionImageFlow',
    inputSchema: ProcessPrescriptionInputSchema,
    outputSchema: z.string(),
  },
  async ({ prompt, imageBase64 }) => {
    const promptParts = [
      { text: prompt },
      { media: { url: `data:image/jpeg;base64,${imageBase64}` } },
    ];
    const { text } = await ai.generate({
      model: 'googleai/gemini-2.5-flash',
      prompt: promptParts,
    });
    return text;
  }
);

/**
 * Wrapper function to invoke the symptom diagnosis flow.
 * @param input The user's symptoms.
 * @returns A promise that resolves to the AI's response.
 */
export async function diagnoseSymptoms(input: z.infer<typeof DiagnoseSymptomsInputSchema>): Promise<string> {
  return await diagnoseSymptomsFlow(input);
}

/**
 * Wrapper function to invoke the prescription image processing flow.
 * @param input The prompt and image data.
 * @returns A promise that resolves to the extracted JSON data as a string.
 */
export async function processPrescriptionImage(input: z.infer<typeof ProcessPrescriptionInputSchema>): Promise<string> {
  return await processPrescriptionImageFlow(input);
}
