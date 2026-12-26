// The real 1lev1 card of "someone offers the rikma a resource" (lev/cards/rektom.svelte), alone on a
// page: the component, its words and its styles come straight from src/, only the data is made up.
import { mount } from 'svelte';
import '/@site/app.postcss';
import { loadTranslations } from '$lib/translations';
import { lang as langStore } from '$lib/stores/lang.js';
import { projects } from '$lib/stores/projectStore';
import Rektom from '$lib/components/lev/cards/rektom.svelte';

const lang = document.documentElement.lang = new URLSearchParams(location.search).get('lang') || 'he';
document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
document.documentElement.classList.add('dark');
const T = (he, en) => (lang === 'he' ? he : en);
const face = (emoji, color) => 'data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${color}"/><text x="50" y="54" font-size="66" text-anchor="middle" dominant-baseline="central" font-family="Segoe UI Emoji">${emoji}</text></svg>`);
const user = (id, username) => ({ id, attributes: { username, profilePic: { data: null } } });

langStore.set(lang);
await loadTranslations(lang, '/lev');
projects.set([{ id: '7', attributes: { projectName: T('הסטודיו', 'The Studio'), profilePic: { data: null }, user_1s: { data: [user('171', T('שירה', 'Shira')), user('173', T('תום', 'Tom'))] } } }]);
mount(Rektom, { target: document.getElementById('app'), props: {
  isVisible: true, projectId: '7', projectName: T('הסטודיו', 'The Studio'), src2: face('🎬', '#7c3aed'), src: face('😌', '#60a5fa'),
  openmissionName: T('אולפן הקלטות', 'Recording studio'), useraplyname: T('אורי', 'Ori'), candidateId: '172', joinsRikma: true,
  missionDetails: T('אולפן מאובזר עם חדר הקלטה, ליום בשבוע.', 'An equipped studio with a recording room, one day a week.'),
  openingMessage: T('יש לי אולפן שעומד ריק בימי שלישי. נשמע לכם?', 'I have a studio that stands empty on Tuesdays. Sound good?'),
  kindOf: 'total', price: 2400, easy: 2400, noofusersOk: 0, noofusersNo: 0, noofusersWaiting: 2 } });
await document.fonts.ready;
document.body.dataset.ready = '1';
