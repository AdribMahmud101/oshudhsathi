import { ArrowUpRight } from 'lucide-react';
import type { CaseReview } from '../triage/TriageWorkbench';
import { sampleDistance, PILL_SAMPLES, THRESHOLD, type PillSampleId } from '../../data/groverDataset';
import { copy, TRIAGE_CASES, VERDICTS, type Lang } from '../../data/triageCases';

interface Props {
  lang: Lang;
  reviews: CaseReview[];
  flagged: PillSampleId[];
  onUnflag: (id: PillSampleId) => void;
  onTriage: () => void;
  onScreening: () => void;
}

export default function PartnerDashboard({ lang, reviews, flagged, onUnflag, onTriage, onScreening }: Props) {
  const scoreFormat = new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

  return (
    <>
      <header className="page-heading">
        <h1>{copy('Session review', 'সেশনের পর্যালোচনা')[lang]}</h1>
        <p>{copy('Review pharmacy decisions and pill samples flagged during this session.', 'এই সেশনে নথিভুক্ত সিদ্ধান্ত এবং পর্যালোচনার জন্য চিহ্নিত নমুনা দেখুন।')[lang]}</p>
      </header>
      <div className="review-layout">
        <section className="ledger" aria-labelledby="decision-log">
          <h2 id="decision-log">{copy('Case decisions', 'কেসের সিদ্ধান্ত')[lang]}</h2>
          {reviews.length ? <ul>{reviews.map(({ id, tone, signs }) => (
            <li key={id}>
              <span>
                {TRIAGE_CASES[id].title[lang]}
                {signs.length > 0 && <small>{signs.map((index) => TRIAGE_CASES[id].signs[index][lang]).join(' · ')}</small>}
              </span>
              <strong className={`outcome-text outcome-text--${tone}`}>{VERDICTS[tone].title[lang]}</strong>
            </li>
          ))}</ul> : <p>{copy('No case decisions recorded yet.', 'এখনও কোনো সিদ্ধান্ত নথিভুক্ত হয়নি।')[lang]}</p>}
          <button type="button" className="text-button" onClick={onTriage}>{copy('Open triage', 'প্রাথমিক বাছাই খুলুন')[lang]}<ArrowUpRight size={15} aria-hidden="true" /></button>
        </section>
        <section className="ledger" aria-labelledby="sample-log">
          <h2 id="sample-log">{copy('Samples flagged for review', 'পর্যালোচনার জন্য চিহ্নিত নমুনা')[lang]}</h2>
          {flagged.length ? <ul>{flagged.map((id) => (
            <li key={id}>
              <span>
                <strong>{PILL_SAMPLES[id].label[lang]}</strong>
                <small>{copy('Distance', 'পার্থক্য')[lang]} {scoreFormat.format(sampleDistance(id))} · {copy('Example threshold', 'উদাহরণের সীমা')[lang]} {scoreFormat.format(THRESHOLD)}</small>
              </span>
              <button type="button" className="text-button" onClick={() => onUnflag(id)}>{copy('Remove flag', 'চিহ্ন সরান')[lang]}</button>
            </li>
          ))}</ul> : <p>{copy('No samples flagged yet.', 'এখনও কোনো নমুনা চিহ্নিত হয়নি।')[lang]}</p>}
          <button type="button" className="text-button" onClick={onScreening}>{copy('Open pill screening', 'ট্যাবলেট যাচাই খুলুন')[lang]}<ArrowUpRight size={15} aria-hidden="true" /></button>
        </section>
      </div>
    </>
  );
}
