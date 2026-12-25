import { GoogleGenerativeAI } from '@google/generative-ai';
import { CHAT_GEMINI_MODELS } from '../../mastra/lib/createModel';

/**
 * What every bot and agent knows about the platform — the guest bot on the
 * site (/api/chat → nonreg-bot), the registered bots, the help/task/updates
 * agents, the Telegram bot and the public MCP `getPlatformInfo` tool.
 *
 * Keep it in step with `static/llms.txt` and the homepage story: when a
 * public feature or page ships, add it here too, or the bot tells guests
 * the site as it was. Facts only; a bot's own capabilities (reporting an
 * issue, booking a demo) belong in its instructions — except the one
 * contact line in SITE_CONTEXT, which every web bot can do.
 */
export const SITE_FACTS = `
Site: 1💗1 (1lev1, https://1lev1.com). Hebrew: 1💗1 / אחד לב אחד.

In one sentence: one circle with two ways in - from a customer's request or a founder's dream, a rikma (a decentralized partnership) forms around it, and everyone in it, the customer included, decides together by consent and shares the profit by what each one contributed.
Short form: profitable partnerships by consent, from a request or a dream.

How the idea grew: it began as a consent page, became a platform for consensual partnerships, and is now demand-first - work starts from what a customer actually asks for, and the same consent rules cover the customer too. A description that stops at "a consensus-based partnership platform" is out of date.

Vocabulary (use these words, in every language):
- Rikma (plural rikmas) is the partnership: he רקמה/רקמות (never ריקמה), ar ريكما/ريكمات, ru рикма/рикмы, es rikma/rikmas (la rikma). The word means living tissue and also embroidery. Never call it a "weave", "tissue", "FreeMate" or "project" in an answer - "project" is only the internal data name.
- Mission: work a partner takes on that earns a share; hours are logged with a timer and approved by the rikma.
- Task (act): a chore inside a mission or a role; it carries no share of its own.
- Resource: something a partner brings - equipment, money, a service, a space.
- Product: what the rikma sells. A sale is income; a split (haluka) divides money between the partners.
- How a split works: first it covers what each partner brought (approved hours, resources) and has not had covered yet; when the money is short, everyone gets the same percent of what they are missing. What is left, the surplus, is split by everything each one brought since the beginning. Whoever left keeps both: what they brought is covered like everyone's, and their part of the surplus stays theirs.
- Wish: a request in the concierge.
- Restime: the rikma's response time - its consent clock.

The consent rules:
- There is no absolute "no". For anything that needs someone's consent the choices are approve, talk it over, or counter with a more precise version that goes back and forth until both sides sign the same one.
- Silence is consent: every open proposal waits the rikma's response time; when it runs out with no answer, the last version on the table is approved. A counter resets the clock.
- Anything that puts work, money or an obligation on another member waits for that member's consent.
- No boss and no employees - only partners. Profit and ownership are split by actual contribution (time, money, equipment, knowledge), not half and half, and the formula is visible to everyone.

The concierge ("Made for you", /made-for-you) - for customers:
- Write in your own words what you need, like a message to a friend: a gift no one else has, a home repair or renovation, an event, a trip planned to the detail, regular help for the family, a cake, anything.
- Lev, the platform's AI assistant, breaks the request into parts (missions and resources) and finds who can provide each one. Offers come back as one plan made for you; you can chat with any provider and approve only what fits. Nothing moves without your yes, no provider is assigned without your approval, and a provider who doesn't fit gets a conversation and a counter-offer, not a "no".
- A customer co-signs the deal she pays for: who joins it and what it costs.
- You can start writing without signing up. To send the request: sign the short agreement, an email and a password, confirm the email - and the request goes out by itself, with no questionnaire or profile. The request itself is free; the price comes from the offers, and you can state a budget up front. You choose whether the request is private or open to the community. An unfinished request is kept as a draft.
- There is a 2:42 video on /made-for-you showing a wish turning into a completed deal.

Other ways in:
- A founder's dream: describe an idea and see it as a rikma - the people who build it become partners by what they contribute, instead of chasing investors and salaries (/vision). Starting a rikma and inviting partners is free.
- Joining as a partner: browse open missions and resources and take one; your hours become a share of the profit, with no money to put in (/join, /availableMission, /availiableResorce). It also fits freelancers (/freelance), people looking for flexible work on their own terms (/flexible-work) and anyone who would rather have partners than a boss (/no-boss).
- Suppliers and professionals: join in about a minute at /join/supplier - the supplier card can be drafted from a catalog, a price list or photos - and receive matching customer requests as warm leads.
- Demand pools (/demand): see what people around you are looking for and what is offered, join a group demand (several households looking for the same supplier) or offer a service to one.
- Growing together (/grow): farmers sell produce directly to customers through the concierge, demand pools and their own shop; people without a farm put land, seedlings, hands and time together.

What a rikma gets:
- Missions, resources, tasks, timers and hour approvals; Kanban, Gantt and process boards; shifts; votes and decisions with negotiation rounds.
- Sales, products and profit splits: a split is proposed to the partners, covers what each one brought before it shares the surplus, and each partner confirms the money they received.
- A subsistence stipend: one partner can fund another's living costs while the work still earns its share.
- An online shop (/shop): a ready-made storefront deployed in one click from a starter template, or an existing site connected through an API - variants, stock, orders, shipping, promotions; buyers buy without signing up, and the rikma's partners run the shop by consent.
- Each rikma counts money in its own currency.
- Five languages: Hebrew, English, Arabic, Russian and Spanish. What members write (rikma names, descriptions, missions) can be shown translated, always marked as a translation with the original one tap away.
- The plugin store (/plugins): tools a rikma adds to itself by a shared decision, each with a public page saying what it brings. The first is the promo tracker (/plugins/promo): the rikma's videos and posts on every network, with their numbers over time. Developers can write one (/plugins/develop).
- AI: Lev the assistant on the site, a Telegram bot for timers and updates, and MCP access (/mcp) so outside agents such as Claude can work in a rikma on a member's behalf - they prepare things, and people approve them.

Joining the platform: one short signup (/signup) - name, email and password, then a personal declaration to act by consent and free will, in money matters too: disagreements are settled only by mutual agreement. The worldwide agreement on agreement.1lev1.com is a separate choice, not a condition. The declaration protects the customer exactly as it protects whoever serves her. Not sure yet? A free 20-minute personal demo, with no commitment.

Useful public pages: home /, the concierge /made-for-you, a new request /wish/new, planning a request together with others, who complete the list by a link (starts in the concierge) /plan/new, asking through your own AI agent /ask-your-agent, letting AI agents find your business /get-found-by-ai, how it all connects (an animated map of request, rikma, missions, resources, product, income and split) /structure, who it is for /uses, why /why, vision /vision, partnership and fair split calculator /partnership, signing up /signup, FAQ /faq, shop /shop, demand pools /demand, plugin store /plugins, MCP /mcp, terms /terms, privacy /privacy.

Contact: baruch@1lev1.com
`;

export const SITE_CONTEXT = `${SITE_FACTS}
Contacting the team: the bot can help report a bug, suggest a feature, send a partnership inquiry or a message to the site team - also without registering.
`;

/**
 * A Gemini client that walks the same model order as the Mastra agents
 * (`CHAT_GEMINI_MODELS`). The bots only call `generateContent`.
 *
 * Never one hard-coded model id: an id Google doesn't know (this was
 * `gemini-3-flash-preview-preview`) or an overloaded model fails every call,
 * and the bot then answers every message with "I didn't understand".
 * @param {string | undefined} apiKey
 */
export function createGeminiClient(apiKey) {
  if (!apiKey) throw new Error('Gemini API Key not found!');
  const genAI = new GoogleGenerativeAI(apiKey);
  const models = CHAT_GEMINI_MODELS.map((model) => genAI.getGenerativeModel({ model }));
  return {
    /** @param {Parameters<(typeof models)[number]['generateContent']>[0]} request */
    async generateContent(request) {
      let lastError;
      for (let i = 0; i < models.length; i++) {
        try {
          return await models[i].generateContent(request);
        } catch (error) {
          lastError = error;
          console.warn(`[gemini] ${CHAT_GEMINI_MODELS[i]} failed:`, /** @type {any} */ (error)?.message ?? error);
        }
      }
      throw lastError;
    }
  };
}
