/**
 * A living wish's range got clearly tighter: the people whose answer or change is in it
 * hear what came of it (docs/inprogress/PLAN_LIVING_WISH.md §5.6). When that is worth a
 * notice is decided by `worthTelling` ($lib/wishPlan/ops). Server only.
 */

import type { ActionConfig } from '../types.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

export const wishPlanMovedConfig: ActionConfig = {
  key: 'wishPlanMoved',
  description: 'Tell the people who helped a living wish that its price range narrowed (server only)',
  graphqlOperation: async (params) => ({ userIds: params.userIds }),
  paramSchema: {
    userIds: { type: 'array', required: true, description: 'The accounts whose contribution is in the plan' },
    title: { type: 'string', required: true, description: 'What the plan is for' },
    from: { type: 'string', required: true, description: 'The range they last knew, written out' },
    now: { type: 'string', required: true, description: 'The range now, written out' },
    path: { type: 'string', required: true, description: '/plan/<key>' }
  },
  access: ['serviceAdmin'],
  authRules: [],
  updateStrategy: { type: 'none' },
  notification: {
    recipients: { type: 'specificUsers', config: { userIdsParam: 'userIds' } },
    templates: {
      title: {
        he: 'התוכנית שעזרתם לה התקדמה',
        en: 'A plan you helped got closer',
        ar: 'الخطة التي ساعدتم فيها تقدّمت',
        ru: 'План, которому вы помогли, продвинулся',
        es: 'Un plan en el que ayudaste ha avanzado',
        fr: 'Un plan que vous avez aidé a avancé',
        zh: '你帮助过的计划有了进展',
        hi: 'जिस योजना में आपने मदद की, वह आगे बढ़ी',
        ja: '協力した計画が前に進みました'
      },
      body: {
        he: '״{{title}}״: האומדן עכשיו {{now}}, במקום {{from}}.',
        en: '"{{title}}": the estimate is now {{now}}, instead of {{from}}.',
        ar: '"{{title}}": التقدير الآن {{now}} بدلًا من {{from}}.',
        ru: '«{{title}}»: оценка теперь {{now}} вместо {{from}}.',
        es: '«{{title}}»: la estimación es ahora {{now}}, en lugar de {{from}}.',
        fr: '« {{title}} » : l’estimation est maintenant de {{now}}, au lieu de {{from}}.',
        zh: '“{{title}}”：目前估价为 {{now}}，之前是 {{from}}。',
        hi: '"{{title}}": अनुमान अब {{now}} है, पहले {{from}} था।',
        ja: '「{{title}}」：見積もりは{{from}}から{{now}}になりました。'
      }
    },
    intent: 'personal',
    metadata: { priority: 'normal', url: '{{path}}' }
  },
  realtime: { scopes: (p) => scopeList((p.userIds ?? []).map((id: string) => scope('user', id))) }
};
