/**
 * Someone answered on a living wish's link (docs/inprogress/PLAN_LIVING_WISH.md §3) —
 * its owner hears of it. The answer itself is already saved by
 * `$lib/server/wishPlan/store`; this exists for the notice and for a page the
 * owner has open. Server only: the visitor who answered may have no account.
 */

import type { ActionConfig } from '../types.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

export const wishPlanAnsweredConfig: ActionConfig = {
  key: 'wishPlanAnswered',
  description: "Tell the owner of a living wish that someone answered on its link (server only)",
  graphqlOperation: async (params) => ({ ownerId: String(params.ownerId) }),
  paramSchema: {
    ownerId: { type: 'string', required: true, description: 'The account the plan belongs to' },
    who: { type: 'string', required: true, description: 'First name, as the visitor wrote it' },
    what: { type: 'string', required: true, description: 'The question or row they answered' },
    path: { type: 'string', required: true, description: '/plan/<key>' }
  },
  access: ['serviceAdmin'],
  authRules: [],
  updateStrategy: { type: 'none' },
  notification: {
    recipients: { type: 'specificUsers', config: { userIdsParam: 'ownerId' } },
    templates: {
      title: {
        he: 'תשובה חדשה בתוכנית שלך',
        en: 'A new answer on your plan',
        ar: 'إجابة جديدة على خطتك',
        ru: 'Новый ответ в вашем плане',
        es: 'Una respuesta nueva en tu plan',
        fr: 'Une nouvelle réponse sur votre plan',
        zh: '你的计划收到了新回答',
        hi: 'आपकी योजना पर एक नया जवाब',
        ja: '計画に新しい返事がありました'
      },
      body: {
        he: '{{who}}: ״{{what}}״. התשובה מחכה לך, ותיכנס לתוכנית רק כשתכניסו אותה.',
        en: '{{who}}: "{{what}}". It waits for you, and joins the plan only when you add it.',
        ar: '{{who}}: "{{what}}". الإجابة بانتظارك، ولا تدخل الخطة إلا عندما تضيفها.',
        ru: '{{who}}: «{{what}}». Ответ ждёт вас и попадёт в план, только когда вы его добавите.',
        es: '{{who}}: «{{what}}». Te espera, y entra en el plan solo cuando la añadas.',
        fr: '{{who}} : « {{what}} ». Elle vous attend et n’entre dans le plan que si vous l’ajoutez.',
        zh: '{{who}}：“{{what}}”。回答在等你查看，只有你加入后才会进入计划。',
        hi: '{{who}}: "{{what}}"। जवाब आपकी प्रतीक्षा में है और आपके जोड़ने पर ही योजना में आएगा।',
        ja: '{{who}}：「{{what}}」。あなたの確認を待っています。計画に入るのは、あなたが加えたときだけです。'
      }
    },
    intent: 'personal',
    metadata: { priority: 'normal', url: '{{path}}' }
  },
  realtime: { scopes: (p) => scopeList([scope('user', p.ownerId)]) }
};
