import { useEffect, useRef, useState } from 'react';
import { ArrowRight, AudioLines, CalendarClock, Check, ChevronDown, ChevronRight, CircleAlert, FileText, Home, ListChecks, Pause, Pill, Play, RotateCcw, ScanText, Settings, ShieldCheck, WifiOff } from 'lucide-react';
import { patientStories } from '../../data/patientStories';
import { copy, type CaseId, type Lang } from '../../data/triageCases';
import PatientPhoneHome from './PatientPhoneHome';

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

const phoneTabs = [
  { id: 'home', icon: Home, label: copy('Home', 'হোম') },
  { id: 'medicine', icon: Pill, label: copy('Medicine', 'ওষুধ') },
  { id: 'reminders', icon: CalendarClock, label: copy('Reminders', 'সময়সূচি') },
  { id: 'settings', icon: Settings, label: copy('Settings', 'সেটিংস') },
] as const;

type PhoneTab = typeof phoneTabs[number]['id'];
type PhoneView = Exclude<PhoneTab, 'medicine'> | 'story';
type Props = { active: boolean; lang: Lang; onLanguageChange: (lang: Lang) => void; onPharmacy: (caseId: CaseId, hasFollowUp: boolean) => void };

export default function PatientShowcase({ active, lang, onLanguageChange, onPharmacy }: Props) {
  const [phoneView, setPhoneView] = useState<PhoneView>('home');
  const [storyId, setStoryId] = useState(patientStories[0].id);
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(false);
  const phoneContent = useRef<HTMLDivElement>(null);
  const story = patientStories.find((item) => item.id === storyId) ?? patientStories[0];
  const showingStory = phoneView === 'story';
  const channel = channels[story.channel];
  const done = stage === lastStage;
  const counterCase = story.counterCase;
  const StageIcon = stage === 0 ? channel.icon : stage === 1 ? ScanText : story.tone === 'urgent' ? CircleAlert : ListChecks;

  useEffect(() => {
    if (!active) {
      setPlaying(false);
      return;
    }
    if (!playing || done) return;
    const timer = window.setTimeout(() => {
      setStage(stage + 1);
      if (stage + 1 === lastStage) setPlaying(false);
    }, 3100);
    return () => window.clearTimeout(timer);
  }, [active, playing, stage, done]);

  function showPhoneContent() {
    phoneContent.current?.focus({ preventScroll: true });
    phoneContent.current?.scrollIntoView({ block: 'nearest' });
  }

  function selectStory(id: string, focusContent = false) {
    if (focusContent) phoneContent.current?.focus({ preventScroll: true });
    setPhoneView('story');
    setStoryId(id);
    setStage(0);
    setPlaying(false);
  }

  function selectStage(index: number) {
    setPhoneView('story');
    setStage(index);
    setPlaying(false);
  }

  function selectTab(tab: PhoneTab, focusContent = false) {
    if (tab === 'medicine') {
      selectStory('explain', focusContent);
      return;
    }
    if (focusContent) phoneContent.current?.focus({ preventScroll: true });
    setPhoneView(tab);
    setStage(0);
    setPlaying(false);
  }

  return (
    <div className="patient-showcase">
      <section className="patient-stories" aria-labelledby="patient-title">
        <h1 id="patient-title">{copy('From patient report to next step', 'রোগীর কথা থেকে পরের করণীয়')[lang]}</h1>
        <p>{copy('Start on the phone or choose a story below. See what OshudhSathi picks up and what happens next.', 'ফোন থেকে শুরু করুন বা নিচে একটি গল্প বেছে নিন। ওষুধসাথী কোন তথ্য তুলে ধরে ও এরপর কী হয়, দেখুন।')[lang]}</p>
        <h2 className="patient-story-label" id="patient-story-label">{copy('Choose a patient story', 'একটি গল্প বেছে নিন')[lang]}</h2>
        <ul className="patient-story-list" aria-labelledby="patient-story-label">
          {patientStories.map((item) => (
            <li key={item.id}>
              <button type="button" aria-pressed={showingStory && item.id === storyId} onClick={() => selectStory(item.id)}>
                <span>{item.title[lang]}</span><ChevronRight size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <div className="patient-story-select">
          <select aria-labelledby="patient-story-label" value={showingStory ? storyId : ''} onChange={(event) => selectStory(event.target.value)}>
            <option value="" disabled>{copy('Select a story', 'একটি গল্প নির্বাচন করুন')[lang]}</option>
            {patientStories.map((item) => <option key={item.id} value={item.id}>{item.title[lang]}</option>)}
          </select>
          <ChevronDown size={17} aria-hidden="true" />
        </div>
      </section>

      <section className="patient-phone" aria-label={copy('Patient screen', 'রোগীর পর্দা')[lang]}>
        <div className="patient-phone-display">
          <div className="patient-phone-hardware" aria-hidden="true"><span /></div>
          <div className="patient-phone-brand"><strong lang="bn">ওষুধসাথী</strong>{showingStory && <span>{copy('Patient story', 'রোগীর গল্প')[lang]}</span>}</div>
          <div ref={phoneContent} tabIndex={-1} className="patient-phone-content">
            {phoneView === 'home' && <PatientPhoneHome lang={lang} onStory={(id) => selectStory(id, true)} onReminders={() => selectTab('reminders', true)} />}
            {phoneView === 'reminders' && <div className="patient-phone-panel">
              <h2>{copy('My medicine times', 'আমার ওষুধের সময়')[lang]}</h2>
              <div className="patient-phone-example">
                <CalendarClock size={20} aria-hidden="true" />
                <span>
                  <strong>{copy('Example reminder', 'সময়সূচির উদাহরণ')[lang]}</strong>
                  <small>{copy('8:00 AM · Check your prescription', 'সকাল ৮টা · ব্যবস্থাপত্র দেখে নিন')[lang]}</small>
                </span>
              </div>
            </div>}
            {phoneView === 'settings' && <div className="patient-phone-panel">
              <h2>{copy('Settings', 'সেটিংস')[lang]}</h2>
              <div className="patient-phone-languages" role="group" aria-label={copy('Phone language', 'ফোনের ভাষা')[lang]}>
                <button type="button" lang="bn" aria-pressed={lang === 'bn'} onClick={() => onLanguageChange('bn')}>বাংলা</button>
                <button type="button" lang="en" aria-pressed={lang === 'en'} onClick={() => onLanguageChange('en')}>English</button>
              </div>
            </div>}
            {showingStory && <>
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
                {done ? (counterCase ? <button type="button" className="button button--outline" onClick={() => onPharmacy(counterCase, story.counterFollowUp ?? false)}>
                  {(story.channel === 'offline' ? copy('Open manual checklist', 'বিপদচিহ্নের তালিকা খুলুন') : copy('Continue in pharmacy triage', 'ফার্মেসিতে কেসটি যাচাই করুন'))[lang]}<ArrowRight size={16} aria-hidden="true" />
                </button> : <button type="button" className="button button--outline" onClick={() => selectTab('home', true)}>
                  {copy('Back to phone home', 'ফোনের হোমে ফিরুন')[lang]}
                </button>) : <button type="button" className="button button--outline" onClick={() => selectStage(stage + 1)}>
                  {copy('Next step', 'পরের ধাপ')[lang]}<ChevronRight size={16} aria-hidden="true" />
                </button>}
              </div>
            </>}
          </div>
          <nav className="patient-phone-dock" aria-label={copy('Phone navigation', 'ফোনের মেনু')[lang]}>
            {phoneTabs.map(({ id, icon: Icon, label }) => (
              <button type="button" key={id} aria-current={phoneView === id || (id === 'medicine' && showingStory && story.channel === 'lookup') ? 'page' : undefined} onClick={() => selectTab(id)}>
                <span><Icon size={19} aria-hidden="true" /></span>{label[lang]}
              </button>
            ))}
          </nav>
        </div>
      </section>

      <section className="patient-pipeline" aria-labelledby="patient-pipeline-title">
        <h2 id="patient-pipeline-title">{copy('How the proposed system works', 'প্রস্তাবিত সিস্টেম যেভাবে কাজ করবে')[lang]}</h2>
        <ol>
          {stages.map(({ icon: Icon, title, detail }, index) => (
            <li key={title.en} data-complete={showingStory && index < stage}>
              <button type="button" aria-current={showingStory && index === stage ? 'step' : undefined} onClick={() => {
                selectStage(index);
                showPhoneContent();
              }}>
                <span className="patient-stage-icon">{showingStory && index < stage ? <Check size={17} aria-hidden="true" /> : <Icon size={17} aria-hidden="true" />}</span>
                <span><strong>{title[lang]}</strong><span>{detail[lang]}</span></span>
              </button>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
