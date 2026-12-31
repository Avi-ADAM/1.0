/**
 * Someone wrote beside a row of a living wish (docs/inprogress/PLAN_LIVING_WISH.md §3.3):
 * its owner, and the accounts in that row's conversation, hear of it. The message is
 * already saved by `$lib/server/wishPlan/store`, which also decides whom to tell. Server
 * only: whoever wrote may have no account.
 */

import type { ActionConfig } from '../types.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

export const wishPlanSaidConfig: ActionConfig = {
  key: 'wishPlanSaid',
  description: 'Tell the people in the conversation beside a row of a living wish of a new message (server only)',
  graphqlOperation: async (params) => ({ userIds: params.userIds }),
  paramSchema: {
    userIds: { type: 'array', required: true, description: 'The accounts to tell' },
    who: { type: 'string', required: true, description: 'First name, as they wrote it' },
    what: { type: 'string', required: true, description: 'The question or row it is about' },
    path: { type: 'string', required: true, description: '/plan/<key>?gap=<row>' }
  },
  access: ['serviceAdmin'],
  authRules: [],
  updateStrategy: { type: 'none' },
  notification: {
    recipients: { type: 'specificUsers', config: { userIdsParam: 'userIds' } },
    templates: {
      title: {
        he: 'הודעה חדשה בתוכנית משותפת',
        en: 'A new message on a shared plan',
        ar: 'رسالة جديدة في خطة مشتركة',
        ru: 'Новое сообщение в общем плане',
        es: 'Un mensaje nuevo en un plan compartido',
        fr: 'Un nouveau message sur un plan partagé',
        zh: '共享计划中有新消息',
        hi: 'साझा योजना पर एक नया संदेश',
        ja: '共有の計画に新しいメッセージがあります'
      },
      body: {
        he: 'הודעה מ-{{who}} על ״{{what}}״.',
        en: 'From {{who}}, about "{{what}}".',
        ar: 'من {{who}} حول "{{what}}".',
        ru: 'От {{who}}: «{{what}}».',
        es: 'De {{who}}, sobre «{{what}}».',
        fr: 'De {{who}}, au sujet de « {{what}} ».',
        zh: '来自{{who}}，关于“{{what}}”。',
        hi: '{{who}} की ओर से, "{{what}}" के बारे में।',
        ja: '{{who}}から、「{{what}}」について。'
      }
    },
    intent: 'personal',
    metadata: { priority: 'normal', url: '{{path}}' }
  },
  realtime: { scopes: (p) => scopeList((p.userIds ?? []).map((id: string) => scope('user', id))) }
};
