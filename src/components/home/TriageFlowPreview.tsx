import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ClipboardCheck, ListFilter, MessageSquare, RotateCcw } from 'lucide-react';
import { COUNTER_REPORTS, getReportedSigns } from '../../data/counterReports';
import { copy, getVerdictTone, TRIAGE_CASES, VERDICTS, type CaseId, type Lang } from '../../data/triageCases';

const flowIds = ['cold', 'danger'] as const;
type FlowCaseId = typeof flowIds[number];

interface Props {
  lang: Lang;
  onCase: (id: CaseId, hasFollowUp: boolean) => void;
}

export default function TriageFlowPreview({ lang, onCase }: Props) {
  const [caseId, setCaseId] = useState<FlowCaseId>('cold');
  const [hasFollowUp, setHasFollowUp] = useState<boolean | null>(null);
  const [run, setRun] = useState(0);
  const reportRef = useRef<HTMLLIElement>(null);
  const decisionRef = useRef<HTMLParagraphElement>(null);
  const story = COUNTER_REPORTS[caseId];
  const current = TRIAGE_CASES[caseId];
  const followUp = caseId === 'cold' && hasFollowUp === true;
  const reportedSigns = getReportedSigns(caseId, followUp);
  const tone = getVerdictTone(caseId, reportedSigns);
  const verdict = VERDICTS[tone];
  const signs = reportedSigns.map((index) => current.signs[index][lang]);

  useEffect(() => {
    const report = reportRef.current;
    if (!report) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.6) return;
      observer.disconnect();
      setRun((previous) => previous + 1);
    }, { threshold: 0.6 });
    observer.observe(report);
    return () => observer.disconnect();
  }, []);

  function selectCase(id: FlowCaseId) {
    if (caseId === id) return;
    setCaseId(id);
    setHasFollowUp(null);
    setRun((previous) => previous + 1);
  }

  return (
    <section className="triage-preview" aria-labelledby="flow-title">
      <div className="flow-header">
        <h2 id="flow-title">{copy('From Bangla to a decision', 'বাংলা বর্ণনা থেকে সিদ্ধান্ত')[lang]}</h2>
        <button type="button" className="text-button flow-replay" onClick={() => setRun((previous) => previous + 1)}>
          <RotateCcw size={15} aria-hidden="true" />{copy('Replay', 'আবার দেখুন')[lang]}
        </button>
      </div>
      <div className="flow-cases" role="group" aria-label={copy('Choose a case', 'একটি কেস বেছে নিন')[lang]}>
        {flowIds.map((id) => (
          <button type="button" key={id} aria-pressed={id === caseId} onClick={() => selectCase(id)}>
            {COUNTER_REPORTS[id].label[lang]}
          </button>
        ))}
      </div>

      <ol className={`flow-steps flow-steps--${tone}${run ? ' flow-steps--play' : ''}`} key={run}>
        <li className="flow-step flow-report" ref={reportRef}>
          <span className="flow-node"><MessageSquare size={15} aria-hidden="true" /></span>
          <h3>{copy('At the counter', 'দোকানে যা জানা গেল')[lang]}</h3>
          <blockquote lang="bn">“{story.before}<mark>{story.cue}</mark>{story.after}”</blockquote>
          {lang === 'en' && <p className="flow-translation">{story.translation}</p>}
          {caseId === 'cold' && <button type="button" className={`button flow-correction ${followUp ? 'button--outline' : 'button--primary'}`} aria-pressed={followUp}
            onClick={() => setHasFollowUp((previous) => !previous)}>
            <MessageSquare size={15} aria-hidden="true" />{copy('Read the follow-up', 'ক্রেতার নতুন কথাটি পড়ুন')[lang]}
          </button>}
          {followUp && <div className="follow-up-quote">
            <blockquote lang="bn">“{COUNTER_REPORTS.cold.followUp.bn}”</blockquote>
            {lang === 'en' && <p>“{COUNTER_REPORTS.cold.followUp.en}”</p>}
            <button type="button" className="text-button flow-result-link" onClick={() => {
              const result = decisionRef.current;
              result?.focus({ preventScroll: true });
              result?.scrollIntoView({ block: 'nearest' });
            }}>
              {copy('See what changed', 'কী বদলাল দেখুন')[lang]}<ArrowDown size={15} aria-hidden="true" />
            </button>
          </div>}
        </li>
        <li className="flow-step flow-extract">
          <span className="flow-node"><ListFilter size={15} aria-hidden="true" /></span>
          <h3>{copy('Planned on-device AI', 'ডিভাইসে চলবে যে এআই')[lang]}</h3>
          <dl className="flow-facts">
            <div><dt>{copy('Patient', 'রোগী')[lang]}</dt><dd>{current.context[lang]}</dd></div>
            <div><dt>{copy('Symptoms', 'লক্ষণ')[lang]}</dt><dd>{story.symptoms[lang]}</dd></div>
            <div className={`flow-signs${hasFollowUp !== null ? ' flow-signs--updated' : ''}`} key={String(followUp)}>
              <dt>{copy('Danger signs', 'বিপদচিহ্ন')[lang]}</dt>
              <dd>{signs.length ? signs.join(' · ') : copy('Reports no difficulty breathing', 'শ্বাসকষ্ট নেই বলে জানিয়েছেন')[lang]}</dd>
            </div>
          </dl>
        </li>
        <li className="flow-step flow-verdict">
          <span className="flow-node"><ClipboardCheck size={16} aria-hidden="true" /></span>
          <div className={`flow-outcome${hasFollowUp !== null ? ' flow-outcome--updated' : ''}`} key={tone}>
            <h3>{copy('Rule-based decision', 'নিয়মভিত্তিক সিদ্ধান্ত')[lang]}</h3>
            <p ref={decisionRef} className="flow-verdict-title" tabIndex={-1}>{verdict.title[lang]}</p>
            <p className="flow-reason">{followUp ? copy('The new breathing difficulty triggers referral.', 'নতুন শ্বাসকষ্টের তথ্যের ভিত্তিতে জরুরি রেফারেল দেখায়।')[lang] : story.reason[lang]}</p>
          </div>
        </li>
      </ol>

      <div className="flow-footer">
        <button type="button" className={`button counter-start ${caseId === 'cold' && !followUp ? 'button--outline' : 'button--primary'}`} onClick={() => onCase(caseId, followUp)}>
          {copy('Check this case', 'কেসটি যাচাই করুন')[lang]}<ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
      <span className="sr-only" role="status">{verdict.title[lang]}</span>
    </section>
  );
}
