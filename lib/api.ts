
'use server';

import { diagnoseSymptoms, processPrescriptionImage } from '@/ai/flows/diagnose-symptoms-flow';

export const callGeminiAPI = async (prompt: string, imageBase64: string | null = null) => {
  try {
    if (imageBase64) {
      const result = await processPrescriptionImage({
        prompt: prompt,
        imageBase64: imageBase64,
      });
      return result;
    } else {
      const result = await diagnoseSymptoms({ prompt });
      return result;
    }
  } catch (error: any) {
    console.error("Genkit Flow Error:", error);
    // Re-throwing the original error to get more specific feedback on the client.
    if (error.message?.includes("API_KEY_SERVICE_BLOCKED") || error.message?.includes("permission") || error.message?.includes("404")) {
      throw new Error(error.message || "API_KEY_SERVICE_BLOCKED");
    }
    throw new Error(`AI request failed: ${error.message}`);
  }
};
