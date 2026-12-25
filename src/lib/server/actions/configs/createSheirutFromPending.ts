import type { ActionConfig, ActionExecutionHandler } from '../types';
import { activateBom } from '$lib/server/deal/activateBom';

const createSheirutFromPendingHandler: ActionExecutionHandler = async (params, context, util) => {
    const { sheirutpendId, projectId, clientId } = params;
    // Several people may pay for one deal (a wish bought together); each is its customer.
    const clientIds: string[] = params.clientIds?.length ? params.clientIds : clientId ? [clientId] : [];
    const { strapi } = util;

    // 1. Fetch SheirutParam
    const spRes = await strapi.execute('72getSheirutpendById', { id: sheirutpendId }, context.jwt, context.fetch);
    const spData = spRes?.data?.sheirutpend?.data?.attributes;
    const spId = spRes?.data?.sheirutpend?.data?.id;

    if (!spData) {
        throw new Error(`Sheirutpend ${sheirutpendId} not found`);
    }

    // 2. Prepare Service Data
    // Using info from request and user mappings
    const serviceData = {
        project: projectId,
        // User structure says: users_permissions_users (Relation with User).
        users_permissions_users: clientIds,

        price: spData.price,
        quant: spData.quant,
        total: spData.total,
        startDate: spData.startDate,
        finnishDate: spData.finnishDate, // From query 72 (corrected typo)

        sheirutpend: spId,

        isApruved: true, // As per instructions for the new object
        archived: false, // Service is active

        // Mapping other fields if present in pending or default
        // No placeholder text: whatever lands here is shown to the customer and the
        // providers on the deal page (QA C-21 — they read "Generated from pending request").
        name: spData.matanots?.data?.[0]?.attributes?.name || "",
        descrip: spData.matanots?.data?.[0]?.attributes?.desc || "",

        // Defaults for missing fields. A caller that knows the deal is paid once (a
        // wish deal) says so, so the record agrees with the "one-time payment" label.
        oneTime: typeof params.oneTime === 'boolean' ? params.oneTime : (spData.oneTime ?? false),
        equaliSplited: spData.equaliSplited ?? false,

        // Map additional fields if available in sheirutpend
        matanot: spData.matanots?.data?.[0]?.id, // Linking the primary matanot (gift/service type)
    };

    // 3. Create Service
    // Using newly added '87createSheirut' mutation
    const createRes = await strapi.execute('87createSheirut', { data: serviceData }, context.jwt, context.fetch);

    const newServiceId = createRes?.data?.createSheirut?.data?.id;

    if (!newServiceId) {
        console.error("Failed to create Sheirut:", JSON.stringify(createRes, null, 2));
        throw new Error("Failed to create Sheirut object");
    }

    // 4a. Activate BOM for complex matanot (pricingMode !== 'fixed') — $lib/server/deal/activateBom.
    const firstMatanot = spData.matanots?.data?.[0];
    const pricingMode = firstMatanot?.attributes?.pricingMode;

    if (pricingMode && pricingMode !== 'fixed' && firstMatanot) {
        await activateBom(
            (qid, vars) => strapi.execute(qid, vars, context.jwt, context.fetch),
            { projectId: String(projectId), matanot: firstMatanot, fallbackSellerId: context.userId }
        );
    }

    // 4b. Update Pending Request
    // Mark as approved and archived, link to new service
    await strapi.execute('73updateSheirutpend', {
        id: spId,
        data: {
            appruved: true,
            archived: true,
            sheirut: newServiceId
        }
    }, context.jwt, context.fetch);

    return {
        data: { id: spId, success: true, serviceId: newServiceId, _deleted: true },
        updateStrategy: {
            type: 'partialUpdate',
            config: {
                dataKeys: ['sheiruts', 'sheirutpends'],
                updateFunction: 'refreshServices'
            }
        }
    };
};

export const createSheirutFromPendingConfig: ActionConfig = {
    key: 'createSheirutFromPending',
    description: 'Create approved service from pending request',
    graphqlOperation: createSheirutFromPendingHandler,
    paramSchema: {
        sheirutpendId: { type: 'string', required: true },
        projectId: { type: 'string', required: true },
        clientId: { type: 'string', required: false },
        clientIds: { type: 'array', required: false, description: 'All the customers, when several pay for it' },
        recipientIds: { type: 'array', required: true },
        oneTime: { type: 'boolean', required: false }
    },
    authRules: [{ type: 'jwt', errorMessage: 'Auth required' }],
    notification: {
        recipients: {
            type: 'specificUsers',
            config: {
                userIdsParam: 'recipientIds',
                excludeSender: false
            }
        },
        templates: {
            title: {
                he: 'הבקשה אושרה!',
                en: 'Request Approved!',
                ar: 'تمت الموافقة على الطلب!'
            },
            body: {
                he: 'נוצר שירות חדש בעקבות אישור הבקשה',
                en: 'A new service was created following request approval',
                ar: 'تم إنشاء خدمة جديدة بعد الموافقة على الطلب'
            }
        },
        // Her request was approved; nothing waits on her.
        intent: 'personal',
        metadata: {
            type: 'sheirutCreated',
            url: 'lev'
        }
    }
};
