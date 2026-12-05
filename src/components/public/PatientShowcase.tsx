import { useEffect, useState } from 'react';
import { ArrowRight, AudioLines, Check, ChevronDown, ChevronRight, CircleAlert, FileText, ListChecks, Pause, Play, RotateCcw, ScanText, ShieldCheck, WifiOff } from 'lucide-react';
import { patientStories } from '../../data/patientStories';
import { copy, type CaseId, type Lang } from '../../data/triageCases';

const channels = {
  voice: { icon: AudioLines, label: copy('Voice report', 'কণ্ঠে বলা সমস্যা') },
  photo: { icon: FileText, label: copy('Prescription photo', 'ব্যবস্থাপত্রের ছবি') },
  lookup: { icon: ScanText, label: copy('Medicine lookup', 'ওষুধ খোঁজা') },
  text: { icon: FileText, label: copy('Typed report', 'লিখে জানানো সমস্যা') },
  offline: { icon: WifiOff, label: copy('Connection lost', 'সংযোগ বিচ্ছিন্ন') },
};

const stages = [
  { icon: AudioLines, title: copy('Capture the report', 'সমস্যা গ্রহণ'), detail: copy('Start with what the person said or shared.', 'ব্যবহারকারী কী বলেছেন বা দিয়েছেন, সেখান থেকে শুরু।') },
  { icon: ScanText, title: copy('Extract the evidence', 'প্রাসঙ্গিক তথ্য বের করা'), detail: copy('Speech recognition or an AI vision model surfaces evidence. Uncertainty stays visible.', 'কণ্ঠ শনাক্তকরণ বা এআই মডেল তথ্য তুলে ধরে। অনিশ্চয়তাও দেখা যায়।') },
  { icon: ShieldCheck, title: copy('Check before acting', 'পদক্ষেপের আগে যাচাই'), detail: copy('A safety rule or a human review determines the next action.', 'নিরাপত্তা নিয়ম বা মানুষের যাচাই থেকে পরের করণীয় ঠিক হয়।') },
];
const lastStage = stages.length - 1;

export default function PatientShowcase({ lang, onPharmacy }: { lang: Lang; onPharmacy: (caseId?: CaseId) => void }) {
  const [storyIndex, setStoryIndex] = useState(0);
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(false);
  const story = patientStories[storyIndex];
  const channel = channels[story.channel];
  const done = stage === lastStage;
  const StageIcon = stage === 0 ? channel.icon : stage === 1 ? ScanText : story.tone === 'urgent' ? CircleAlert : ListChecks;

  useEffect(() => {
    if (!playing || done) return;
    const timer = window.setTimeout(() => {
      setStage(stage + 1);
      if (stage + 1 === lastStage) setPlaying(false);
    }, 3100);
    return () => window.clearTimeout(timer);
  }, [playing, stage, done]);

  function selectStory(index: number) {
    setStoryIndex(index);
    setStage(0);
    setPlaying(false);
  }

  function selectStage(index: number) {
    setStage(index);
    setPlaying(false);
  }

  return (
    <div className="patient-showcase">
      <section className="patient-stories" aria-labelledby="patient-title">
        <h1 id="patient-title">{copy('What should happen next?', 'এখন কী করা উচিত?')[lang]}</h1>
        <p>{copy('Follow a patient story to see what OshudhSathi picks up and how it shows the next step.', 'ওষুধসাথী কোন তথ্য তুলে ধরে এবং কীভাবে পরের করণীয় দেখায়, একটি গল্পে দেখুন।')[lang]}</p>
        <h2 className="patient-story-label" id="patient-story-label">{copy('Choose a patient story', 'একটি গল্প বেছে নিন')[lang]}</h2>
        <ul className="patient-story-list" aria-labelledby="patient-story-label">
          {patientStories.map((item, index) => (
            <li key={item.id}>
              <button type="button" aria-pressed={index === storyIndex} onClick={() => selectStory(index)}>
                <span>{item.title[lang]}</span><ChevronRight size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <div className="patient-story-select">
          <select aria-labelledby="patient-story-label" value={storyIndex} onChange={(event) => selectStory(Number(event.target.value))}>
            {patientStories.map((item, index) => <option key={item.id} value={index}>{item.title[lang]}</option>)}
          </select>
          <ChevronDown size={17} aria-hidden="true" />
        </div>
      </section>

      <section className="patient-phone" aria-label={copy('Patient screen', 'রোগীর পর্দা')[lang]}>
        <div className="patient-phone-display">
          <div className="patient-phone-brand"><strong lang="bn">ওষুধসাথী</strong><span>{copy('Patient story', 'রোগীর গল্প')[lang]}</span></div>
          <div className="patient-live" aria-live="polite" aria-atomic="true">
            <div key={`${story.id}-${stage}`} className="patient-screen" data-tone={done ? story.tone : undefined}>
              <span className="patient-screen-icon"><StageIcon size={28} aria-hidden="true" /></span>
              <span className="patient-screen-label">{(stage === 0 ? channel.label : stage === 1 ? copy('Evidence found', 'পাওয়া তথ্য') : copy('Next step', 'পরের করণীয়'))[lang]}</span>
              {done ? <>
                <h2>{story.result[lang]}</h2>
                <p>{story.safeguard[lang]}</p>
              </> : <p className="patient-screen-message">{(stage === 0 ? story.source : story.evidence)[lang]}</p>}
            </div>
          </div>
          <div className="patient-player">
            <button type="button" className="button patient-play" onClick={() => {
              if (done) setStage(0);
              setPlaying(!playing);
            }}>
              {playing ? <Pause size={17} aria-hidden="true" /> : done ? <RotateCcw size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
              {(playing ? copy('Pause', 'থামান') : done ? copy('Replay', 'আবার দেখুন') : stage > 0 ? copy('Resume', 'চালিয়ে যান') : copy('Play story', 'গল্প চালান'))[lang]}
            </button>
            {done ? <button type="button" className="button button--outline" onClick={() => onPharmacy(story.counterCase)}>
              {copy('Pharmacy counter', 'ফার্মেসির কাউন্টার')[lang]}<ArrowRight size={16} aria-hidden="true" />
            </button> : <button type="button" className="button button--outline" onClick={() => selectStage(stage + 1)}>
              {copy('Next step', 'পরের ধাপ')[lang]}<ChevronRight size={16} aria-hidden="true" />
            </button>}
          </div>
        </div>
      </section>

      <section className="patient-pipeline" aria-labelledby="patient-pipeline-title">
        <h2 id="patient-pipeline-title">{copy('How the proposed system works', 'প্রস্তাবিত সিস্টেম যেভাবে কাজ করবে')[lang]}</h2>
        <ol>
          {stages.map(({ icon: Icon, title, detail }, index) => (
            <li key={title.en} data-complete={index < stage}>
              <button type="button" aria-current={index === stage ? 'step' : undefined} onClick={() => selectStage(index)}>
                <span className="patient-stage-icon">{index < stage ? <Check size={17} aria-hidden="true" /> : <Icon size={17} aria-hidden="true" />}</span>
                <span><strong>{title[lang]}</strong><span>{detail[lang]}</span></span>
              </button>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
