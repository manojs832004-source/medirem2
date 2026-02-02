
/**
 * @fileoverview This file initializes the Genkit AI instance with the Google AI plugin.
 * It sets up the generative AI model to be used throughout the application.
 */

import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

// Initialize Genkit with the Google AI plugin.
// This makes Google's generative AI models available to the application.
export const ai = genkit({
  plugins: [
    googleAI(),
  ],
  // Log all 'flow' events to the console for debugging and monitoring.
  logSinks: [
    async (event) => {
      if (event.type === 'flow') {
        console.log(event);
      }
    },
  ],
  // Enable OpenTelemetry for production monitoring and tracing.
  enableTracing: true,
});
