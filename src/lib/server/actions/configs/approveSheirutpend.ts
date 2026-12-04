import type { ActionConfig } from '../types';
import { scope, scopeList } from '$lib/realtime/scopes.js';

export const approveSheirutpendConfig: ActionConfig = {
    key: 'approveSheirutpend',
    description: 'Approve a product request',
    graphqlOperation: '73updateSheirutpend',

    paramSchema: {
        id: {
            type: 'string',
            required: true
        },
        projectId: {
            type: 'string',
            required: true
        }
    },

    authRules: [
        {
            type: 'jwt',
            errorMessage: 'Must be authenticated'
        },
        {
            type: 'projectMember',
            config: {
                projectIdParam: 'projectId', orStakeSigner: true
            },
            errorMessage: 'Must be a project member to approve requests'
        }
    ],

    notification: {
        recipients: {
            type: 'specificUsers',
            config: {
                userIdsParam: 'requesterId', // We might need to fetch this or pass it
                excludeSender: false
            }
        },
        templates: {
            title: {
                he: 'בקשתך אושרה!',
                en: 'Request approved!',
                ar: 'تمت الموافقة على طلبك!'
            },
            body: {
                he: 'הבקשה שלך למוצר/שירות אושרה בהצלחה',
                en: 'Your product/service request has been approved',
                ar: 'لقد تمت الموافقة على طلب المنتج/الخدمة الخاص بك'
            }
        },
        intent: 'personal',
        metadata: {
            type: 'sheirutUpdate',
            url: 'lev'
        }
    },

    updateStrategy: {
        type: 'refetchScope', // Re-read the slice: the raw result is not in the lev store's shape (REALTIME_TRACKING B1).
        config: {
            dataKeys: ['sheirutpends']
        }
    },

    // Before execution, we want to set archived: true
    // In the action system, we can sometimes use a transform or just pass it from client
    // But usually, it's safer to have it in the config if it's always the same
    // However, the current action system uses the raw data passed to the mutation.
    // I'll assume the client passes the data or I'll implement a middleware if needed.
    // Actually, I can just use a specific mutation if I want it fixed.,

  realtime: {
    scopes: (p) =>
      scopeList([scope('project', p.projectId), scope('deal', p.id)]),
  },
};
