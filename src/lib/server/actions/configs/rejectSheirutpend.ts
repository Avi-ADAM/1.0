/**
 * rejectSheirutpend — the rikma declines a product request from a customer
 * (docs/inprogress/PLAN_NEGOTIATION_EVERYWHERE.md N5).
 *
 * The request comes from outside the rikma. While no member has backed it,
 * this plain "no" stays: the rikma declines an order it never took up. Once a
 * member said yes to it or put a version of the rikma's own on the table (a
 * quote), it is answered like everything else — approve, talk, or another
 * version (quoteSheirutpend) — and this refuses ($lib/nego/outsiderNo).
 */
import type { ActionConfig, ActionExecutionHandler } from '../types';
import { ActionError } from '../errors.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { loadQuote } from '../../sheirut/quote.js';
import { mergeSheirutpendVotes } from '../../sheirut/approveSheirutRequests';
import { memberBacked, MEMBER_BACKED_MESSAGE } from '$lib/nego/outsiderNo';

const rejectHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
    const id = String(params.id);
    const q = await loadQuote(strapi, id);
    if (!q) throw new ActionError('NOT_FOUND', 'Request not found');
    if (q.projectId !== String(params.projectId)) throw new ActionError('NOT_FOUND', 'The request is not of this rikma');
    if (q.closed) throw new ActionError('CONFLICT', 'This request is already closed');

    const backed = memberBacked({
        vots: mergeSheirutpendVotes(q.attrs),
        memberIds: q.memberIds,
        // A quote the shop put on the table is the rikma's own version.
        rounds: q.state.rounds.filter((r) => r.side === 'provider').map(() => ({ proposedBy: 'project' })),
        outsiderId: q.customerId
    });
    if (backed) throw new ActionError('CONFLICT', MEMBER_BACKED_MESSAGE);

    await strapi.execute('73updateSheirutpend', { id, data: { archived: true } });
    return {
        data: { id, rejected: true },
        requesterId: q.customerId,
        updateStrategy: { type: 'none' as const }
    };
};

export const rejectSheirutpendConfig: ActionConfig = {
    key: 'rejectSheirutpend',
    description:
        'Decline a product request — only while no member of the rikma has backed it (a yes or a quote). After that it is answered with another version (quoteSheirutpend).',
    graphqlOperation: rejectHandler,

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
                projectIdParam: 'projectId'
            },
            errorMessage: 'Must be a project member to reject requests'
        }
    ],

    notification: {
        recipients: {
            type: 'specificUsers',
            config: {
                userIdsParam: 'requesterId',
                excludeSender: false
            }
        },
        templates: {
            title: {
                he: 'בקשתך נדחתה',
                en: 'Request rejected',
                ar: 'تم رفض طلبك'
            },
            body: {
                he: 'הבקשה שלך למוצר/שירות נדחתה',
                en: 'Your product/service request has been rejected',
                ar: 'تم رفض طلب المنتج/الخدمة الخاص بك'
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

  realtime: {
    scopes: (p) =>
      scopeList([scope('project', p.projectId), scope('deal', p.id)]),
  },
};
