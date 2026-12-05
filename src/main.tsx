import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './roundOne.css';

const params = new URLSearchParams(window.location.search);
if (!params.has('view')) {
  const story = new URL(`${import.meta.env.BASE_URL}story/`, window.location.href);
  story.searchParams.set('autoplay', '1');
  if (params.get('lang') === 'en') story.searchParams.set('lang', 'en');
  window.location.replace(story);
} else {
  createRoot(document.getElementById('root')!).render(<App />);
}
