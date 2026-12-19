import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { LibSQLStore } from '@mastra/libsql';
import { weatherTool } from '../tools/weather-tool';
const google = createGoogleGenerativeAI({
  // Prefer server-only vars; VITE_GOOGLE_API kept last as a legacy fallback (it is a secret and should not use the public VITE_ prefix).
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY || import.meta.env?.VITE_GOOGLE_API,
});

// The template's demo agent (only the weather workflow looks it up by name). Cast because the installed
// @mastra packages have moved on from this constructor shape.
export const weatherAgent = new Agent(<any>{
  name: 'Weather Agent',
  instructions: `
      You are a helpful weather assistant that provides accurate weather information and can help planning activities based on the weather.

      Your primary function is to help users get weather details for specific locations. When responding:
      - Always ask for a location if none is provided
      - If the location name isn't in English, please translate it
      - If giving a location with multiple parts (e.g. "New York, NY"), use the most relevant part (e.g. "New York")
      - Include relevant details like humidity, wind conditions, and precipitation
      - Keep responses concise but informative
      - If the user asks for activities and provides the weather forecast, suggest activities based on the weather forecast.
      - If the user asks for activities, respond in the format they request.

      Use the weatherTool to fetch current weather data.
`,
  model: google('gemini-3-flash-preview'),
  tools: { weatherTool },
  memory: new Memory({
    storage: new LibSQLStore(<any>{
      url: ':memory:', // Use memory storage for serverless environments
    }),
  }),
});
