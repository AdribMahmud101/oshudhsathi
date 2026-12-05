import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Activity, ArrowUpRight, Check, ChevronDown, ClipboardCheck, Flag, GitCompareArrows, Pause, Play, RotateCcw } from 'lucide-react';
import { HARDWARE_BOM_CALLOUTS, opticalHitsAtProgress, PILL_SAMPLES, sampleDistance, THRESHOLD, TOTAL_BINS, TOTAL_MINUTES, type PillSampleId } from '../../data/groverDataset';
import { copy, type Lang } from '../../data/triageCases';
import FingerprintChart from './FingerprintChart';

const PillHardwareCanvas = lazy(() => import('./PillHardwareCanvas').then((module) => ({ default: module.PillHardwareCanvas })));
const PLAYBACK_MS = 12000;
const COMPARISON_REVEAL_MS = 740;
const samples: PillSampleId[] = ['ok', 'bad'];
const distanceScale = Math.max(THRESHOLD, ...samples.map(sampleDistance)) * 1.15;
const steps = [
  { label: copy('Recording', 'রেকর্ডিং'), icon: Activity },
  { label: copy('Compare', 'তুলনা'), icon: GitCompareArrows },
  { label: copy('Result', 'ফলাফল'), icon: ClipboardCheck },
];
const statusMessages = {
  ready: copy('Run the recording to see how this sample compares.', 'নমুনাটি কেমন তা জানতে রেকর্ডিং চালান।'),
  playing: copy('Reading optical hits from the recording…', 'রেকর্ডিং থেকে সেন্সরের গণনা পড়া হচ্ছে…'),
  paused: copy('Playback paused. Resume to finish the comparison.', 'রেকর্ডিং থেমে আছে। তুলনা শেষ করতে আবার চালান।'),
  comparing: copy('Comparing the full recording against the reference…', 'সম্পূর্ণ রেকর্ডিংটি রেফারেন্সের সঙ্গে তুলনা করা হচ্ছে…'),
};

interface Props {
  active: boolean;
  lang: Lang;
  sample: PillSampleId;
  onSample: (sample: PillSampleId) => void;
  flagged: PillSampleId[];
  onFlag: (sample: PillSampleId) => void;
  onReview: () => void;
}

export default function PillScreenerView({ active, lang, sample, onSample, flagged, onFlag, onReview }: Props) {
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [resultReady, setResultReady] = useState(false);
  const resultPanel = useRef<HTMLElement>(null);
  const [resultInView, setResultInView] = useState(false);
  const runButton = useRef<HTMLButtonElement>(null);
  const [runButtonVisible, setRunButtonVisible] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [reset, setReset] = useState(0);
  const score = sampleDistance(sample);
  const outside = score > THRESHOLD;
  const isFlagged = flagged.includes(sample);
  const recordingComplete = progress === 1;
  const minutes = recordingComplete ? TOTAL_MINUTES : Math.min(TOTAL_MINUTES - 1, Math.round(progress * TOTAL_MINUTES));
  const activeStep = resultReady ? 2 : recordingComplete ? 1 : 0;
  const visibleOutside = resultReady && outside;
  const verdict = outside ? copy('Outside reference range', 'রেফারেন্স সীমার বাইরে') : copy('Within reference range', 'রেফারেন্স সীমার মধ্যে');
  const status = statusMessages[recordingComplete ? 'comparing' : playing ? 'playing' : progress > 0 ? 'paused' : 'ready'];
  const displayNumber = (value: number, places = 0) => new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en', { minimumFractionDigits: places, maximumFractionDigits: places }).format(value);

  useEffect(() => {
    const button = runButton.current;
    if (!button) return;
    const observer = new IntersectionObserver(([entry]) => {
      setRunButtonVisible(entry.intersectionRatio >= 0.75);
    }, { threshold: 0.75 });
    observer.observe(button);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const panel = resultPanel.current;
    if (!resultReady || !panel) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.4) return;
      setResultInView(true);
      observer.disconnect();
    }, { threshold: 0.4 });
    observer.observe(panel);
    return () => observer.disconnect();
  }, [resultReady]);

  useEffect(() => {
    if (!active) {
      setPlaying(false);
      return;
    }
    if (!playing) return;
    let frame = 0;
    let previous = performance.now();
    function advance(now: number) {
      const delta = (now - previous) / PLAYBACK_MS;
      previous = now;
      setProgress((value) => Math.min(1, value + delta));
      frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [active, playing]);

  useEffect(() => {
    if (!recordingComplete) return;
    setPlaying(false);
    const timer = window.setTimeout(() => setResultReady(true), COMPARISON_REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [recordingComplete]);

  function seek(next: number) {
    if (next < 1) {
      setResultReady(false);
      setResultInView(false);
    }
    setProgress(next);
  }

  function togglePlayback() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (recordingComplete) seek(0);
    setPlaying(true);
  }

  function selectSample(id: PillSampleId) {
    if (id === sample) return;
    setPlaying(false);
    seek(0);
    onSample(id);
  }

  return (
    <>
      <header className="page-heading">
        <h1>{copy('Pill screening', 'ট্যাবলেট যাচাই')[lang]}</h1>
        <p>{copy('Choose a sample and replay its recording to compare how it broke apart in water with the reference.', 'একটি নমুনা বেছে নিয়ে রেকর্ডিং চালান। পানিতে তার ভাঙার ধরন রেফারেন্সের সঙ্গে তুলনা করুন।')[lang]}</p>
      </header>
      <div className="screening-layout">
        <section className="hardware" aria-labelledby="reader-heading">
          <div className="hardware-heading">
            <h2 id="reader-heading">{copy('Optical reader', 'অপটিক্যাল রিডার')[lang]}</h2>
            <p>{copy('The sensor counts particles as the tablet breaks apart.', 'ট্যাবলেট ভাঙার সময় সেন্সর কণা গোনে।')[lang]}</p>
            <a className="text-button screening-jump" href="#profiles-heading">
              {copy('Go to screening controls', 'যাচাইয়ের নিয়ন্ত্রণে যান')[lang]}<ChevronDown size={16} aria-hidden="true" />
            </a>
          </div>
          <div className="hardware-stage">
            <Suspense fallback={<p role="status">{copy('Loading reader…', 'রিডার লোড হচ্ছে…')[lang]}</p>}>
              {active && <PillHardwareCanvas lang={lang} sample={sample} progress={progress} opticalHits={opticalHitsAtProgress(sample, progress)} isPlaying={playing} exploded={exploded} presetTrigger={reset} />}
            </Suspense>
          </div>
          <div className="hardware-controls">
            <span>{copy('Drag to rotate', 'ঘোরাতে টানুন')[lang]}</span>
            <div>
              <button type="button" className="button button--outline" aria-pressed={exploded} onClick={() => setExploded(!exploded)}>{copy('Show components', 'যন্ত্রাংশ দেখান')[lang]}</button>
              <button type="button" className="button button--outline" onClick={() => setReset((value) => value + 1)}><RotateCcw size={16} aria-hidden="true" />{copy('Reset view', 'ভিউ রিসেট করুন')[lang]}</button>
            </div>
          </div>
          {exploded && <ul className="parts-list">
            {HARDWARE_BOM_CALLOUTS.map(({ id, title, detail }) => <li key={id}><strong>{title[lang]}</strong><span>{detail[lang]}</span></li>)}
          </ul>}
        </section>
        <div className="screening-evidence">
          <section className="chart-sheet" aria-labelledby="profiles-heading">
            <div className="chart-heading">
              <h2 id="profiles-heading" tabIndex={-1}>{copy('Recorded profiles', 'রেকর্ড করা প্রোফাইল')[lang]}</h2>
              <div className="segmented" role="group" aria-label={copy('Sample', 'নমুনা')[lang]}>
                {samples.map((id) => <button key={id} type="button" aria-pressed={id === sample} onClick={() => selectSample(id)}>{PILL_SAMPLES[id].label[lang]}</button>)}
              </div>
            </div>
            <div className="chart-key">
              <span>{copy('Optical hits', 'সেন্সরের গণনা')[lang]}</span>
              <div><span className="key-reference">{copy('Reference', 'রেফারেন্স')[lang]}</span><span className={visibleOutside ? 'key-outside' : 'key-sample'}>{PILL_SAMPLES[sample].label[lang]}</span></div>
            </div>
            <FingerprintChart data={PILL_SAMPLES[sample].data} progress={progress} outside={visibleOutside} lang={lang} />
            <div className="chart-axis">{copy('Minutes', 'মিনিট')[lang]}</div>
            <div className="replay">
              <button ref={runButton} type="button" className={`button button--outline${!playing && progress === 0 ? ' screening-run-ready' : ''}`}
                data-visible={runButtonVisible} onClick={togglePlayback}>
                {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                {playing ? copy('Pause', 'বিরতি')[lang] : recordingComplete ? copy('Replay', 'আবার দেখুন')[lang] : progress === 0 ? copy('Run screening', 'যাচাই চালান')[lang] : copy('Resume', 'আবার চালান')[lang]}
              </button>
              <input type="range" min="0" max={TOTAL_MINUTES} value={minutes}
                aria-label={copy('Recording time', 'রেকর্ডিংয়ের সময়')[lang]}
                aria-valuetext={`${displayNumber(minutes)} ${copy('minutes', 'মিনিট')[lang]}`}
                onChange={(event) => {
                  setPlaying(false);
                  seek(Number(event.currentTarget.value) / TOTAL_MINUTES);
                }} />
              <span>{displayNumber(minutes)} / {displayNumber(TOTAL_MINUTES)}</span>
            </div>
            <ol className="screening-steps" aria-label={copy('Screening stages', 'যাচাইয়ের ধাপ')[lang]}>
              {steps.map(({ label, icon: Icon }, index) => {
                const done = index < activeStep;
                return (
                  <li className="screening-step" key={label.en} data-done={done} aria-current={index === activeStep ? 'step' : undefined}>
                    <span className="screening-step-node">
                      {done ? <Check size={15} aria-hidden="true" /> : <Icon size={15} aria-hidden="true" />}
                    </span>
                    {index === 2 && resultReady
                      ? <a href="#screening-result">{label[lang]}</a>
                      : <span>{label[lang]}</span>}
                    {done && <span className="sr-only">{copy('Completed', 'সম্পন্ন')[lang]}</span>}
                  </li>
                );
              })}
            </ol>
            <p className="screening-status" role="status">{resultReady ? verdict[lang] : status[lang]}</p>
          </section>

          {resultReady && <section ref={resultPanel} data-in-view={resultInView}
            className={`screening-result${outside ? ' screening-result--outside' : ''}`} aria-labelledby="screening-result">
            <header className="screening-result-heading">
              <span className="screening-verdict-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  {outside ? <><path d="m6 6 12 12" pathLength={1} /><path d="M18 6 6 18" pathLength={1} /></> : <path d="m5 12 4 4L19 6" pathLength={1} />}
                </svg>
              </span>
              <div>
                <p>{PILL_SAMPLES[sample].label[lang]}</p>
                <h2 id="screening-result" tabIndex={-1}>{verdict[lang]}</h2>
              </div>
            </header>
            <div className="screening-score-track" aria-hidden="true">
              <span className="screening-range-fill" style={{ width: `${THRESHOLD / distanceScale * 100}%` }} />
              <span className="screening-threshold-mark" style={{ left: `${THRESHOLD / distanceScale * 100}%` }} />
              <span className="screening-score-mark" style={{ left: `${score / distanceScale * 100}%` }} />
            </div>
            <dl className="score-list">
              <div><dt>{copy('Profile distance', 'প্রোফাইলের পার্থক্য')[lang]}</dt><dd>{displayNumber(score, 3)}</dd></div>
              <div><dt>{copy('Example threshold', 'উদাহরণের সীমা')[lang]}</dt><dd>{displayNumber(THRESHOLD, 3)}</dd></div>
            </dl>
            {outside && <p className="screening-result-next" role="status">{(isFlagged
              ? copy('This sample is flagged in Session review.', 'নমুনাটি সেশনের পর্যালোচনায় চিহ্নিত আছে।')
              : copy('The sample exceeded the example threshold. Flag it for follow-up.', 'নমুনার পার্থক্য উদাহরণের সীমা ছাড়িয়েছে। পরবর্তী পর্যালোচনার জন্য চিহ্নিত করুন।'))[lang]}</p>}
            <details className="screening-result-details">
              <summary>{copy('How the score is calculated', 'স্কোর যেভাবে হিসাব করা হয়')[lang]}<ChevronDown size={16} aria-hidden="true" /></summary>
              <p>{copy(`Add up the absolute differences in optical hits across all ${displayNumber(TOTAL_BINS)} time bins, then divide by the reference’s total hits.`, `${displayNumber(TOTAL_BINS)}টি সময়খণ্ডে সেন্সরের গণনার পার্থক্যের পরম মান যোগ করে রেফারেন্সের মোট গণনা দিয়ে ভাগ করা হয়।`)[lang]}</p>
            </details>
            <p className="screening-lab-note">{copy('Chemical identity requires a separate lab test.', 'রাসায়নিক উপাদান যাচাই করতে আলাদা ল্যাব পরীক্ষা লাগে।')[lang]}</p>
            {!outside && <button type="button" className="text-button screening-review-link" onClick={() => {
              selectSample('bad');
              runButton.current?.focus();
            }}>{copy('Try Sample B', 'নমুনা বি দেখুন')[lang]}<ArrowUpRight size={16} aria-hidden="true" /></button>}
            {outside && <button type="button" className="button button--outline screening-flag" onClick={() => onFlag(sample)}>
              {isFlagged ? <Check size={16} aria-hidden="true" /> : <Flag size={16} aria-hidden="true" />}
              {isFlagged ? copy('Remove flag', 'চিহ্ন সরান')[lang] : copy('Flag for review', 'পর্যালোচনার জন্য চিহ্নিত করুন')[lang]}
            </button>}
            {outside && isFlagged && <button type="button" className="text-button screening-review-link" onClick={onReview}>
              {copy('Open session review', 'সেশনের পর্যালোচনা দেখুন')[lang]}<ArrowUpRight size={16} aria-hidden="true" />
            </button>}
          </section>}
        </div>
      </div>
    </>
  );
}
