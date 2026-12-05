import { mountStory } from './assets/story-player.js';

const params = new URLSearchParams(location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'bn';
const returnViews = ['patient', 'counter', 'triage', 'screening', 'review'];
const returnView = params.get('from');

document.documentElement.lang = lang;
document.title = lang === 'bn' ? 'রূপা ও হাবিব · OshudhSathi' : 'Rupa & Habib · OshudhSathi';

mountStory(document.getElementById('root'), {
  lang,
  autoPlay: params.get('autoplay') === '1' && !matchMedia('(prefers-reduced-motion: reduce)').matches,
  onExit() {
    const home = new URL('../', location.href);
    home.searchParams.set('view', returnViews.includes(returnView) ? returnView : 'home');
    if (lang === 'en') home.searchParams.set('lang', 'en');
    const referrer = document.referrer ? new URL(document.referrer) : null;
    const fromLauncher = params.has('from') && referrer?.origin === home.origin
      && [home.pathname, `${home.pathname}index.html`].includes(referrer.pathname)
      && referrer.searchParams.get('view') === home.searchParams.get('view');

    if (fromLauncher) {
      history.back();
    } else {
      location.replace(home);
    }
  },
});

const storyRoot = document.getElementById('root');
const mobileLayout = matchMedia('(max-width: 700px)');
new MutationObserver(() => {
  if (!mobileLayout.matches) return;
  const rail = storyRoot.querySelector('.chapter-rail');
  const current = rail?.querySelector('[aria-current="step"]');
  if (!current) return;

  const bounds = rail.getBoundingClientRect();
  const chapter = current.getBoundingClientRect();
  if (chapter.left < bounds.left || chapter.right > bounds.right) {
    rail.scrollLeft += chapter.left - bounds.left - rail.clientLeft;
  }
}).observe(storyRoot, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['aria-current'],
});
