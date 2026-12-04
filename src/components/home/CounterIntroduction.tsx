import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import readerImage from '../../assets/optical-reader.webp';
import { copy, type CaseId, type Lang } from '../../data/triageCases';
import TriageFlowPreview from './TriageFlowPreview';

interface Props {
  lang: Lang;
  onCase: (id: CaseId, hasFollowUp: boolean) => void;
  onScreening: () => void;
}

export default function CounterIntroduction({ lang, onCase, onScreening }: Props) {
  const readerRef = useRef<HTMLElement>(null);
  const [readerVisible, setReaderVisible] = useState(false);

  useEffect(() => {
    const reader = readerRef.current;
    if (!reader) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.5) return;
      setReaderVisible(true);
      observer.disconnect();
    }, { threshold: 0.5 });
    observer.observe(reader);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="counter-intro">
      <div className="counter-story">
        <h1>{copy('Before the pill changes hands.', 'ওষুধ হাতে তুলে দেওয়ার আগে।')[lang]}</h1>
        <p className="counter-purpose">
          {copy('At a village drug shop, one new symptom can change the next step. Read the customer’s follow-up to see the checklist and decision update.', 'গ্রামের ওষুধের দোকানে একটি নতুন লক্ষণই পরের পদক্ষেপ বদলে দিতে পারে। ক্রেতার নতুন কথাটি পড়ে দেখুন, কীভাবে যাচাইয়ের তালিকা ও সিদ্ধান্ত বদলায়।')[lang]}
        </p>
      </div>

      <TriageFlowPreview lang={lang} onCase={onCase} />

      <figure ref={readerRef} className={readerVisible ? 'counter-reader counter-reader--visible' : 'counter-reader'}>
        <img src={readerImage} width={1060} height={845}
          alt={copy('Optical reader model with a clear cup, infrared sensor, stirrer and controller.', 'স্বচ্ছ কাপ, ইনফ্রারেড সেন্সর, স্টিরার ও কন্ট্রোলারসহ অপটিক্যাল রিডারের মডেল।')[lang]} />
        <figcaption>
          <div>
            <h2>{copy('Optical pill reader', 'অপটিক্যাল ট্যাবলেট রিডার')[lang]}</h2>
            <p>{copy('Reads how a tablet breaks apart in water.', 'পানিতে ট্যাবলেট কীভাবে ভাঙে তা মাপে।')[lang]}</p>
          </div>
          <button type="button" className="text-button counter-compare" onClick={onScreening}>
            {copy('Compare two samples', 'দুটি নমুনা তুলনা করুন')[lang]}<ArrowUpRight size={17} aria-hidden="true" />
          </button>
        </figcaption>
      </figure>
    </div>
  );
}
