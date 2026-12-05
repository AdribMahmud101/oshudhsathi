import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, ChevronDown, MessageSquare } from 'lucide-react';
import { COUNTER_REPORTS, FOLLOW_UP_SIGN, getReportedSigns } from '../../data/counterReports';
import { CASE_IDS, copy, getVerdictTone, TRIAGE_CASES, VERDICTS, type CaseId, type Lang, type VerdictTone } from '../../data/triageCases';

export interface CaseReview {
  id: CaseId;
  tone: VerdictTone;
  signs: number[];
}

interface Props {
  lang: Lang;
  initialCaseId: CaseId;
  initialFollowUp: boolean;
  reviews: CaseReview[];
  onReview: (review: CaseReview) => void;
  onSessionReview: () => void;
  onScreening?: () => void;
}

function ScreeningNextStep({ lang, onScreening }: { lang: Lang; onScreening: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = button.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.intersectionRatio >= 0.75);
    }, { threshold: 0.75 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <button ref={button} type="button" className="button triage-screening-link" data-visible={visible} onClick={onScreening}>
      {copy('Explore pill screening', 'ট্যাবলেট যাচাই দেখুন')[lang]}<ArrowUpRight size={17} aria-hidden="true" />
    </button>
  );
}

export default function TriageWorkbench({ lang, initialCaseId, initialFollowUp, reviews, onReview, onSessionReview, onScreening }: Props) {
  const [caseId, setCaseId] = useState(initialCaseId);
  const [hasFollowUp, setHasFollowUp] = useState(initialFollowUp);
  const [extraSigns, setExtraSigns] = useState<number[]>([]);
  const current = TRIAGE_CASES[caseId];
  const reportedSigns = getReportedSigns(caseId, hasFollowUp);
  const signs = [...reportedSigns, ...extraSigns].sort((a, b) => a - b);
  const tone = getVerdictTone(caseId, signs);
  const verdict = VERDICTS[tone];
  const recorded = reviews.some((review) => review.id === caseId && review.tone === tone
    && review.signs.length === signs.length && review.signs.every((index, position) => index === signs[position]));

  function toggleFollowUp() {
    setHasFollowUp(!hasFollowUp);
    setExtraSigns((previous) => previous.filter((index) => index !== FOLLOW_UP_SIGN));
  }

  return (
    <>
      <header className="page-heading">
        <h1>{copy('Pharmacy triage', 'ওষুধের দোকানে প্রাথমিক বাছাই')[lang]}</h1>
        <p>{copy('Check for danger signs before dispensing at a rural pharmacy counter.', 'গ্রামের ওষুধের দোকানে ওষুধ দেওয়ার আগে বিপদচিহ্ন যাচাই করুন।')[lang]}</p>
      </header>

      <section aria-labelledby="cases-heading" className="case-library">
        <h2 id="cases-heading" className="small-heading">{copy('Case library', 'কেসের তালিকা')[lang]}</h2>
        <div className="case-picker">
          {CASE_IDS.map((id) => (
            <button key={id} type="button" aria-pressed={id === caseId} onClick={() => {
              if (id === caseId) return;
              setCaseId(id);
              setHasFollowUp(false);
              setExtraSigns([]);
            }}>
              <span>{TRIAGE_CASES[id].title[lang]}</span>
              <small>{TRIAGE_CASES[id].context[lang]}</small>
              {id === caseId && <Check size={17} aria-hidden="true" />}
            </button>
          ))}
        </div>
      </section>

      <div className="triage-layout">
        <section className="case-sheet" aria-labelledby="assessment-heading">
          <div className="case-account">
            <h2 id="assessment-heading">{copy('At the counter', 'দোকানে যা জানা গেল')[lang]}</h2>
            <p>{current.account[lang]}</p>
            {caseId === 'cold' && <button type="button" className="button button--outline flow-correction"
              aria-pressed={hasFollowUp} onClick={toggleFollowUp}>
              <MessageSquare size={15} aria-hidden="true" />{copy('Read the follow-up', 'ক্রেতার নতুন কথাটি পড়ুন')[lang]}
            </button>}
            {hasFollowUp && <div className="follow-up-quote">
              <blockquote lang="bn">“{COUNTER_REPORTS.cold.followUp.bn}”</blockquote>
              {lang === 'en' && <p>“{COUNTER_REPORTS.cold.followUp.en}”</p>}
            </div>}
          </div>
          <fieldset className="signs">
            <legend>{copy('Danger signs', 'বিপদচিহ্ন')[lang]}</legend>
            <p>{copy('Select any signs that are present.', 'যে লক্ষণগুলো আছে সেগুলো নির্বাচন করুন।')[lang]}</p>
            {current.signs.map((sign, index) => {
              const reported = reportedSigns.includes(index);
              return (
                <label key={sign.en} className="sign-row">
                  <input type="checkbox" checked={signs.includes(index)} disabled={reported}
                    onChange={(event) => {
                      const checked = event.currentTarget.checked;
                      setExtraSigns((previous) => checked ? [...previous, index] : previous.filter((item) => item !== index));
                    }} />
                  <span>{sign[lang]}</span>
                  {reported && <small>{copy('Reported', 'উল্লেখ আছে')[lang]}</small>}
                </label>
              );
            })}
          </fieldset>
        </section>

        <div className="triage-actions">
          <section className={`decision decision--${tone}`} aria-labelledby="decision-heading">
            <div aria-live="polite" aria-atomic="true">
              <div className="decision-label"><ArrowRight size={17} aria-hidden="true" />{copy('Next step', 'পরবর্তী করণীয়')[lang]}</div>
              <h2 id="decision-heading">{verdict.title[lang]}</h2>
              <p>{verdict.action[lang]}</p>
              {signs.length > 0 && <p className="decision-sign"><strong>{copy('Present', 'যে লক্ষণগুলো আছে')[lang]}</strong> {signs.map((index) => current.signs[index][lang]).join(' · ')}</p>}
            </div>
            <details className="decision-basis">
              <summary>{copy('Why this step?', 'কেন এই পদক্ষেপ?')[lang]}<ChevronDown size={16} aria-hidden="true" /></summary>
              <p>{verdict.basis[lang]}</p>
            </details>
            <button type="button" className="button button--decision" aria-disabled={recorded}
              onClick={() => {
                if (!recorded) onReview({ id: caseId, tone, signs });
              }}>
              {recorded && <Check size={16} aria-hidden="true" />}
              {recorded ? copy('Decision recorded', 'সিদ্ধান্ত নথিভুক্ত হয়েছে')[lang] : copy('Record decision', 'সিদ্ধান্ত নথিভুক্ত করুন')[lang]}
            </button>
            {recorded && <button type="button" className="text-button decision-review" onClick={onSessionReview}>
              {copy('Open session review', 'সেশনের পর্যালোচনা দেখুন')[lang]}<ArrowUpRight size={16} aria-hidden="true" />
            </button>}
          </section>
          {onScreening && <div className="triage-next">
            <ScreeningNextStep lang={lang} onScreening={onScreening} />
            <p>{copy('Separate from this case, compare a tablet sample’s breakdown with a reference.', 'এই কেসের বাইরে, একটি ট্যাবলেট নমুনার ভাঙার ধরন রেফারেন্সের সঙ্গে তুলনা করুন।')[lang]}</p>
          </div>}
        </div>
      </div>
    </>
  );
}
