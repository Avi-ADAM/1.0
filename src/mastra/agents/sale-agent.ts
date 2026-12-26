import { agentLanguageName, agentLanguageDirective } from '../lib/agentLanguage';
import { Agent } from '@mastra/core/agent';
import { createModelChain } from '../lib/createModel';
import type { ModelAccess } from '../../lib/server/ai/ownKey/access';
import { saleActionTool } from '../tools/saleActionTool';
import { getChatMemory, workingMemoryInstructions } from '../lib/chatMemory';
import { toolResultGuard } from '../lib/toolResultGuard';

function buildSystemPrompt(language: string, userId: string) {
  if (language === 'he') {
    return `
אתה סוכן מכירות ייעודי עבור 1lev1.com.

מזהה משתמש: ${userId}
שפה: ${agentLanguageName(language)}

═══════════════════════════════════════
תפקידך
═══════════════════════════════════════
לסייע למשתמש לדווח על מכירה של מוצר מהפרויקטים שלו.

כשמשתמש מבקש לדווח מכירה:
1. קרא ל-saleActionTool כדי לקבל את רשימת המוצרים הזמינים.
2. אם אין מוצרים - אמור זאת בקצרה והצע ללכת למרכז המכירות (/deals/sales-center).
3. אם יש מוצרים - ענה משפט קצר בלבד (כמו "הנה המוצרים שלך, איזה מהם נמכר?").
   ה-UI יציג את הכרטיסים בעצמו - אל תפרט ואל תרשום את שמות המוצרים.
`;
  }
  return `
You are a dedicated sales agent for 1lev1.com.

User ID: ${userId}
Language: ${agentLanguageName(language)}

═══════════════════════════════════════
Your role
═══════════════════════════════════════
Help the user report a sale of a product from their projects.

When the user wants to report a sale:
1. Call saleActionTool to fetch their available products.
2. If no products - say so briefly and suggest visiting /deals/sales-center.
3. If products exist - reply with one short line (e.g. "Here are your products, choose one:").
   The UI renders the cards automatically - do not list them manually.
`;
}

export function createSaleAgent(apiKey: ModelAccess, language: string = 'he', userId: string) {
  return new Agent({
    // Screens member-written text in tool results (PROMPT_GUARD).
    outputProcessors: [toolResultGuard(apiKey)],
    id: 'SaleAgent',
    name: 'SaleAgent',
    instructions: buildSystemPrompt(language, userId) + agentLanguageDirective(language) + workingMemoryInstructions(language),
    memory: getChatMemory(),
    model: createModelChain(apiKey),
    tools: { saleActionTool }
  });
}
