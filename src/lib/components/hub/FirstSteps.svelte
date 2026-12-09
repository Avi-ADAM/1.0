<script lang="ts">
  import { locale } from '$lib/translations';

  interface Props {
    username?: string;
  }

  let { username = '' }: Props = $props();

  // The assistant card points at /chat — that is where Lev actually is.
  // It used to point at /lev, the heart-cards screen, which has no chat input
  // at all and greets a brand-new user with "no suggestions found": one of the
  // three first steps we hand every new user led nowhere.
  const tr = {
    he: {
      hello: 'ברוכים הבאים',
      sub: 'ההרשמה הושלמה 🎉 עדיין אין כאן פעילות - ככה מתחילים בשלושה צעדים:',
      steps: [
        {
          icon: '🚀',
          title: 'בונים פרופיל או מקימים רקמה',
          desc: 'כ־4 דקות - אפשר להעלות קורות חיים או אתר קיים וה־AI ימלא בשבילכם',
          href: '/onboard',
          cta: 'להתחלה'
        },
        {
          icon: '🤖',
          title: 'מכירים את Lev - העוזר החכם',
          desc: 'מנווט, פותח משימות ועונה על כל שאלה על המערכת',
          href: '/chat',
          cta: 'לשיחה עם Lev'
        },
        {
          icon: '✨',
          title: 'מספרים מה אתם רוצים ליצור',
          desc: "הקונסיירז' מפרק את הבקשה ומחבר אתכם לשותפים מתאימים",
          href: '/concierge',
          cta: 'לבקשה'
        }
      ]
    },
    en: {
      hello: 'Welcome',
      sub: "You're in 🎉 Nothing here yet - here's how to start in three steps:",
      steps: [
        {
          icon: '🚀',
          title: 'Build your profile or start a partnership',
          desc: 'About 4 minutes - upload a CV or a website and the AI fills it in for you',
          href: '/onboard',
          cta: 'Start'
        },
        {
          icon: '🤖',
          title: 'Meet Lev - the smart assistant',
          desc: 'Navigates, opens missions and answers any question about the system',
          href: '/chat',
          cta: 'Talk to Lev'
        },
        {
          icon: '✨',
          title: 'Tell us what you want to create',
          desc: 'The concierge breaks down your request and connects you with matching partners',
          href: '/concierge',
          cta: 'Make a request'
        }
      ]
    },
    ar: {
      hello: 'مرحباً بك',
      sub: 'أنت هنا 🎉 لا يوجد شيء بعد - إليك كيفية البدء في ثلاث خطوات:',
      steps: [
        {
          icon: '🚀',
          title: 'بناء ملفك الشخصي أو إطلاق شراكة',
          desc: 'نحو 4 دقائق - حمّل سيرتك الذاتية أو موقعك الحالي وسيملأ الذكاء الاصطناعي البقية',
          href: '/onboard',
          cta: 'ابدأ'
        },
        {
          icon: '🤖',
          title: 'تعرف على Lev - المساعد الذكي',
          desc: 'يتنقل ويفتح المهام ويجيب على أي سؤال حول النظام',
          href: '/chat',
          cta: 'تحدث إلى Lev'
        },
        {
          icon: '✨',
          title: 'أخبرنا بما تريد إنشاؤه',
          desc: 'يقوم الكونسيرج بتفكيك طلبك وربطك بالشركاء المناسبين',
          href: '/concierge',
          cta: 'قدم طلبًا'
        }
      ]
    },
    ru: {
      hello: 'Добро пожаловать',
      sub: 'Вы здесь 🎉 Пока ничего нет - вот как начать за три шага:',
      steps: [
        {
          icon: '🚀',
          title: 'Создайте профиль или запустите партнёрство',
          desc: 'Около 4 минут - загрузите резюме или сайт, и ИИ заполнит всё за вас',
          href: '/onboard',
          cta: 'Начать'
        },
        {
          icon: '🤖',
          title: 'Познакомьтесь с Lev - умным помощником',
          desc: 'Навигирует, открывает задания и отвечает на любой вопрос о системе',
          href: '/chat',
          cta: 'Поговорить с Lev'
        },
        {
          icon: '✨',
          title: 'Расскажите, что хотите создать',
          desc: 'Консьерж разбивает ваш запрос и находит подходящих партнёров',
          href: '/concierge',
          cta: 'Подать запрос'
        }
      ]
    },
    fr: {
      hello: 'Bienvenue',
      sub: 'Vous y êtes 🎉 Rien ici pour l’instant - voici comment commencer en trois étapes :',
      steps: [
        {
          icon: '🚀',
          title: 'Créez votre profil ou lancez un partenariat',
          desc: 'Environ 4 minutes - importez un CV ou un site web et l’IA le remplit pour vous',
          href: '/onboard',
          cta: 'Commencer'
        },
        {
          icon: '🤖',
          title: 'Faites connaissance avec Lev - l’assistant intelligent',
          desc: 'Il vous guide, ouvre des missions et répond à toute question sur le système',
          href: '/chat',
          cta: 'Parler à Lev'
        },
        {
          icon: '✨',
          title: 'Dites-nous ce que vous voulez créer',
          desc: 'La conciergerie décompose votre demande et vous met en relation avec des partenaires qui correspondent',
          href: '/concierge',
          cta: 'Faire une demande'
        }
      ]
    },
    zh: {
      hello: '欢迎',
      sub: '您已加入 🎉 这里还什么都没有——三步即可开始：',
      steps: [
        {
          icon: '🚀',
          title: '建立个人资料，或发起一个合伙',
          desc: '大约 4 分钟——上传简历或网站，AI 会帮您填好',
          href: '/onboard',
          cta: '开始'
        },
        {
          icon: '🤖',
          title: '认识 Lev——智能助手',
          desc: '帮您导航、打开任务，并回答关于系统的任何问题',
          href: '/chat',
          cta: '和 Lev 聊聊'
        },
        {
          icon: '✨',
          title: '告诉我们您想创造什么',
          desc: '礼宾服务会拆解您的需求，并为您匹配合适的伙伴',
          href: '/concierge',
          cta: '提出需求'
        }
      ]
    }
  };

  let labels = $derived(tr[$locale as keyof typeof tr] ?? tr.en);
</script>

<section
  class="rounded-2xl border border-white/15 bg-gradient-to-br from-white/10 via-white/5 to-transparent p-4 shadow-lg"
>
  <h2 class="text-lg font-bold text-white">
    👋 {labels.hello}{username ? ` ${username}` : ''}!
  </h2>
  <p class="text-sm text-white/60 mt-1">{labels.sub}</p>

  <ol class="mt-4 space-y-2">
    {#each labels.steps as step, i (step.href)}
      <li>
        <a
          href={step.href}
          class="flex items-center gap-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/25 transition-all px-3 py-3 no-underline"
        >
          <span
            class="shrink-0 w-7 h-7 rounded-full bg-white/10 border border-white/20 text-white/80 text-sm font-bold flex items-center justify-center"
            >{i + 1}</span
          >
          <span class="text-xl shrink-0">{step.icon}</span>
          <span class="flex-1 min-w-0">
            <span class="block text-sm font-semibold text-white">{step.title}</span>
            <span class="block text-xs text-white/50">{step.desc}</span>
          </span>
          <span
            class="shrink-0 text-xs font-bold text-white bg-white/10 border border-white/20 rounded-full px-3 py-1.5 whitespace-nowrap"
            >{step.cta}</span
          >
        </a>
      </li>
    {/each}
  </ol>
</section>
