import { createTool } from '@mastra/core/tools'
import { z } from 'zod';

const PageSchema = z.object({
    name: z.string().describe('A concise name for the page or action.'),
    path: z.string().describe('The URL path for navigation.'),
    description: z.string().describe('A detailed description of the page, its purpose, and any special requirements.'),
    authRequired: z.boolean().describe('Indicates if the user must be registered to access this page.'),
    params: z.array(z.string()).optional().describe('A list of dynamic parameters required in the path (e.g., [id]).'),
    aliases: z.record(z.string(), z.string()).optional().describe('Alternative paths for different languages (e.g., { "he": "/hascama" }).'),
});

export const getSitePagesTool = createTool({
    id: 'getSitePages',
    description: 'Get a structured list of available pages on the 1lev1.com site, useful for navigation.',
    inputSchema: z.object({}),
    outputSchema: z.object({
        pages: z.array(PageSchema).describe('An array of page objects.')
    }),
    execute: async (inputData, context) => {
        const pages = [
          {
            "name": "Home",
            "path": "/",
            "description": "Home",
            "authRequired": false
          },
          {
            "name": "About",
            "path": "/about",
            "description": "About",
            "authRequired": false
          },
          {
            "name": "FAQ",
            "path": "/faq",
            "description": "FAQ",
            "authRequired": false
          },
          {
            "name": "Login",
            "path": "/login",
            "description": "Login",
            "authRequired": false
          },
          {
            "name": "Products / Gift",
            "path": "/gift/[id]",
            "description": "Product / gift page",
            "authRequired": false,
            "params": ["id"]
          },
          {
            "name": "Convention",
            "path": "/convention",
            "description": "The agreement every member signs: acting by consent, resolving disagreements only by mutual agreement",
            "authRequired": false,
            "aliases": {
              "he": "/hascama",
              "ar": "/aitifaqia"
            }
          },
          {
            "name": "Personal concierge (Made for you)",
            "path": "/made-for-you",
            "description": "The concierge for customers: describe in your own words what you need (a gift, a renovation, an event, a trip, a regular service) and get one plan made for you. Starting to write needs no account",
            "authRequired": false
          },
          {
            "name": "Plan it together",
            "path": "/plan/new",
            "description": "Explains planning something with other people, and starts it in the concierge: write what you want to happen, send one link, and find out together what needs doing, what it may cost and what is still missing. Anyone with the link fills in a part without an account",
            "authRequired": false
          },
          {
            "name": "Ask through your AI agent",
            "path": "/ask-your-agent",
            "description": "For people who work with an AI agent: a text to copy so the agent writes the concierge request, and the link format an agent can build by itself",
            "authRequired": false
          },
          {
            "name": "Let AI agents find your business",
            "path": "/get-found-by-ai",
            "description": "For businesses and professionals: from a website to a clear card of services, prices and area that agents can read",
            "authRequired": false
          },
          {
            "name": "New request (wish)",
            "path": "/wish/new",
            "description": "Write a new concierge request; can be started without signing up and is saved as a draft",
            "authRequired": false
          },
          {
            "name": "How it all connects",
            "path": "/structure",
            "description": "An animated map: request or dream, rikma, missions and resources, product, income and the split by each partner's share",
            "authRequired": false
          },
          {
            "name": "Who it is for",
            "path": "/uses",
            "description": "The use cases: a sales partner programme, a team for a project, an idea looking for people, a customer's request, working the land, group buying",
            "authRequired": false
          },
          {
            "name": "Plugin store",
            "path": "/plugins",
            "description": "Tools a rikma can add to itself by a shared decision. Each has a public page at /plugins/[key], such as /plugins/promo (promo tracker)",
            "authRequired": false
          },
          {
            "name": "Write a plugin",
            "path": "/plugins/develop",
            "description": "For developers: what a plugin can bring, the guide and a prompt for an AI agent. Registering a plugin needs an account",
            "authRequired": false
          },
          {
            "name": "Why 1lev1",
            "path": "/why",
            "description": "The reasoning: consent that is checked again at every step instead of given once",
            "authRequired": false
          },
          {
            "name": "Vision - turn an idea into a rikma",
            "path": "/vision",
            "description": "For founders: the people who build your idea become partners by what they contribute, instead of chasing investors",
            "authRequired": false
          },
          {
            "name": "Partnership and fair split",
            "path": "/partnership",
            "description": "How each partner's contribution (time, money, equipment) is measured and the split derived from it, with a calculator",
            "authRequired": false
          },
          {
            "name": "Join a venture as a partner",
            "path": "/join",
            "description": "Find a rikma to join with your skills and time, and earn a share of the profit by what you gave",
            "authRequired": false
          },
          {
            "name": "Join as a supplier",
            "path": "/join/supplier",
            "description": "Suppliers and professionals join in about a minute (the card can be drafted from a catalog, price list or photos) and receive matching customer requests",
            "authRequired": false
          },
          {
            "name": "Demand pools",
            "path": "/demand",
            "description": "What people around you are looking for and offering: join a group demand or offer a service",
            "authRequired": false
          },
          {
            "name": "Build a shop",
            "path": "/shop",
            "description": "A rikma's online shop: a ready storefront in one click or an existing site via API, with variants, stock, orders and shipping",
            "authRequired": false
          },
          {
            "name": "Grow together",
            "path": "/grow",
            "description": "Farming and produce: sell directly to customers, or put land, seedlings, hands and time together",
            "authRequired": false
          },
          {
            "name": "No boss / Freelance / Flexible work",
            "path": "/no-boss",
            "description": "Working with partners instead of for a boss. Related pages: /freelance (income that grows with partners) and /flexible-work (work on your own terms)",
            "authRequired": false
          },
          {
            "name": "Open resources",
            "path": "/availiableResorce",
            "description": "Browse resources (equipment, money, services, space) that rikmas are looking for",
            "authRequired": false
          },
          {
            "name": "Products",
            "path": "/gift",
            "description": "Browse products that rikmas offer",
            "authRequired": false
          },
          {
            "name": "MCP for agents",
            "path": "/mcp",
            "description": "How outside AI agents (Claude and others) connect to 1lev1 and work in a rikma on a member's behalf",
            "authRequired": false
          },
          {
            "name": "Sign up",
            "path": "/signup",
            "description": "Create an account: sign the agreement, email and password",
            "authRequired": false
          },
          {
            "name": "User Profile (public)",
            "path": "/user/[id]",
            "description": "Public profile page of any user",
            "authRequired": false,
            "params": ["id"]
          },
          {
            "name": "Project Public Page",
            "path": "/project/[id]",
            "description": "Public page of a project (Rikma)",
            "authRequired": false,
            "params": ["id"]
          },
          {
            "name": "User Profile (edit)",
            "path": "/me",
            "description": "Edit your own profile: skills, roles, values, way of work, resources list (registered users only)",
            "authRequired": true
          },
          {
            "name": "Main / Lev",
            "path": "/lev",
            "description": "Main dashboard: notifications, suggestions, votes and more (registered users only)",
            "authRequired": true
          },
          {
            "name": "Available Missions",
            "path": "/availableMission",
            "description": "Browse all available missions to apply for",
            "authRequired": false
          },
          {
            "name": "Specific Available Mission",
            "path": "/availableMission/[id]",
            "description": "Detail page for a specific mission available for application",
            "authRequired": false,
            "params": ["id"]
          },
          {
            "name": "Timers",
            "path": "/timers",
            "description": "All my timers (registered users only)",
            "authRequired": true
          },
          {
            "name": "My month",
            "path": "/me/calendar",
            "description": "What I accrued this month: hours, their value, missions and money received, on one calendar with my resources and who holds them (?show=resources for the resources alone) (registered users only)",
            "authRequired": true
          },
          {
            "name": "Moach - My Projects List",
            "path": "/moach",
            "description": "Select or manage your rikmas. Landing page that redirects to a specific project if one is already selected (registered users only)",
            "authRequired": true
          },
          {
            "name": "Moach - Specific Project Overview",
            "path": "/moach/[projectId]",
            "description": "Main overview page for a specific project (registered users only)",
            "authRequired": true,
            "params": ["projectId"]
          },
          {
            "name": "Moach - Project Kanban",
            "path": "/moach/[projectId]/kanban",
            "description": "Kanban board for tasks within a specific project (registered users only)",
            "authRequired": true,
            "params": ["projectId"]
          },
          {
            "name": "Moach - Project Gantt",
            "path": "/moach/[projectId]/gantt",
            "description": "Gantt / timeline view for a specific project (registered users only)",
            "authRequired": true,
            "params": ["projectId"]
          },
          {
            "name": "Moach - Project Members / Acts",
            "path": "/moach/[projectId]/acts",
            "description": "Members and activity management for a specific project (registered users only)",
            "authRequired": true,
            "params": ["projectId"]
          },
          {
            "name": "Moach - Project Votes",
            "path": "/moach/[projectId]/votes",
            "description": "Voting page for decisions within a specific project (registered users only)",
            "authRequired": true,
            "params": ["projectId"]
          },
          {
            "name": "Moach - Project Shifts",
            "path": "/moach/[projectId]/shifts",
            "description": "Shift scheduling for a specific project (registered users only)",
            "authRequired": true,
            "params": ["projectId"]
          },
          {
            "name": "Moach - Project Sales",
            "path": "/moach/[projectId]/sales",
            "description": "Sales management within a specific project (registered users only)",
            "authRequired": true,
            "params": ["projectId"]
          },
          {
            "name": "Moach - Project Services",
            "path": "/moach/[projectId]/services",
            "description": "Services offered by a specific project (registered users only)",
            "authRequired": true,
            "params": ["projectId"]
          },
          {
            "name": "Moach - Project Wishes",
            "path": "/moach/[projectId]/wishes",
            "description": "Wishes / requests linked to a specific project (registered users only)",
            "authRequired": true,
            "params": ["projectId"]
          },
          {
            "name": "Moach - Project Processes",
            "path": "/moach/[projectId]/processes",
            "description": "Process management for a specific project (registered users only)",
            "authRequired": true,
            "params": ["projectId"]
          },
          {
            "name": "Moach - Project Progress",
            "path": "/moach/[projectId]/progress",
            "description": "Progress tracking for a specific project (registered users only)",
            "authRequired": true,
            "params": ["projectId"]
          },
          {
            "name": "Moach - Project Chains",
            "path": "/moach/[projectId]/chains",
            "description": "Chain / workflow management for a specific project (registered users only)",
            "authRequired": true,
            "params": ["projectId"]
          },
          {
            "name": "Moach - Process Detail",
            "path": "/moach/process/[processid]",
            "description": "Detail page for a specific process (registered users only)",
            "authRequired": true,
            "params": ["processid"]
          },
          {
            "name": "Deals",
            "path": "/deals",
            "description": "My deals dashboard: view purchases, sales, pending requests, and incoming wishes. Links to Sales Center and Concierge",
            "authRequired": false
          },
          {
            "name": "Deal Detail",
            "path": "/deals/[id]",
            "description": "Detail page for a specific deal",
            "authRequired": false,
            "params": ["id"]
          },
          {
            "name": "Deal Request Detail",
            "path": "/deals/request/[id]",
            "description": "Detail page for a specific deal request",
            "authRequired": false,
            "params": ["id"]
          },
          {
            "name": "Concierge",
            "path": "/concierge",
            "description": "Personal concierge hub: create and manage your wishes (requests for help/services), browse community wishes, and offer proposals. Registered users only",
            "authRequired": true
          },
          {
            "name": "Concierge - New Wish",
            "path": "/concierge/new",
            "description": "Create a new wish / request in the concierge system (registered users only)",
            "authRequired": true
          },
          {
            "name": "Concierge - Wish Detail",
            "path": "/concierge/[id]",
            "description": "Detail page for a specific wish, showing proposals, missions, and resources (registered users only)",
            "authRequired": true,
            "params": ["id"]
          },
          {
            "name": "Sales Center",
            "path": "/deals/sales-center",
            "description": "Sales center: manage and list products or services for sale (registered users only)",
            "authRequired": true
          },
          {
            "name": "Create New Project",
            "path": "/me?action=createproject",
            "description": "Shortcut to create a new Rikma project via the profile page",
            "authRequired": true
          },
          {
            "name": "Edit Basic Profile",
            "path": "/me/settings",
            "description": "Edit basic profile info and register for Telegram / push notifications",
            "authRequired": true
          }
        ];
        return { pages };
    }
});
