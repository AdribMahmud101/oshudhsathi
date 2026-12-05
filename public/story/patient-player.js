import { mountStory } from './assets/story-player.js';

const root = document.getElementById('root');
const origin = location.origin;
const params = new URLSearchParams(location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'bn';

function setDocumentLanguage(language) {
  document.documentElement.lang = language;
  document.title = language === 'bn' ? 'রূপা ও হাবিব · OshudhSathi' : 'Rupa & Habib · OshudhSathi';
}

setDocumentLanguage(lang);
const story = mountStory(root, {
  lang,
  onExit() {
    if (window.parent === window) {
      location.replace(new URL('../?view=home', location.href));
    } else {
      window.parent.postMessage({ type: 'oshudh-story-exit' }, origin);
    }
  },
});

function syncViewport() {
  document.documentElement.style.setProperty('--story-viewport-height', `${window.parent.innerHeight}px`);
}

if (window.parent !== window) {
  const desktopLayout = window.parent.matchMedia('(min-width: 960px) and (min-height: 640px)');
  const syncLayout = () => root.toggleAttribute('data-fit-viewport', desktopLayout.matches);
  syncLayout();
  desktopLayout.addEventListener('change', syncLayout);

  syncViewport();
  window.addEventListener('resize', syncViewport);
  window.addEventListener('message', (event) => {
    if (event.source !== window.parent || event.origin !== origin) return;
    const { type, lang } = event.data ?? {};
    if (type !== 'oshudh-story-language' || (lang !== 'en' && lang !== 'bn')) return;
    setDocumentLanguage(lang);
    story.setLanguage(lang);
  });

  new ResizeObserver(() => {
    const height = root.getBoundingClientRect().height;
    window.parent.postMessage({ type: 'oshudh-story-height', height }, origin);
  }).observe(root);
}

const mobileLayout = matchMedia('(max-width: 700px)');
new MutationObserver(() => {
  if (!mobileLayout.matches) return;
  const rail = root.querySelector('.chapter-rail');
  const current = rail?.querySelector('[aria-current="step"]');
  if (!current) return;

  const bounds = rail.getBoundingClientRect();
  const chapter = current.getBoundingClientRect();
  if (chapter.left < bounds.left || chapter.right > bounds.right) {
    rail.scrollLeft += chapter.left - bounds.left - rail.clientLeft;
  }
}).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-current'] });
