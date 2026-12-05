import { useEffect, useRef, useState } from 'react';
import { copy, type Lang } from '../../data/triageCases';

type Props = { lang: Lang; onExit: () => void };

export default function PatientStory({ lang, onExit }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const initialLanguage = useRef(lang);
  const [height, setHeight] = useState(820);

  function syncLanguage() {
    frame.current?.contentWindow?.postMessage({ type: 'oshudh-story-language', lang }, location.origin);
  }

  useEffect(syncLanguage, [lang]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === 'oshudh-story-height' && Number.isFinite(event.data.height) && event.data.height > 0) {
        setHeight(Math.ceil(event.data.height));
      }
      if (event.data?.type === 'oshudh-story-exit') onExit();
    }

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onExit]);

  return <iframe
    ref={frame}
    className="patient-story-frame"
    src={`${import.meta.env.BASE_URL}story/player.html?lang=${initialLanguage.current}`}
    title={copy('General user · Rupa and Habib’s story', 'সাধারণ ব্যবহারকারী · রূপা ও হাবিবের গল্প')[lang]}
    height={height}
    onLoad={syncLanguage}
  />;
}
