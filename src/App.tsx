import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Cross, FlaskConical, HeartPulse, ListChecks, NotebookText, Store } from 'lucide-react';
import CounterIntroduction from './components/home/CounterIntroduction';
import RolePicker from './components/home/RolePicker';
import PatientShowcase from './components/public/PatientShowcase';
import TriageWorkbench, { type CaseReview } from './components/triage/TriageWorkbench';
import PartnerDashboard from './components/impact/PartnerDashboard';
import { type PillSampleId } from './data/groverDataset';
import { copy, type CaseId, type Lang } from './data/triageCases';

const PillScreenerView = lazy(() => import('./components/hardware/PillScreenerView'));

const views = [
  { id: 'counter', label: copy('Counter', 'কাউন্টার'), icon: Store },
  { id: 'triage', label: copy('Triage', 'প্রাথমিক বাছাই'), icon: ListChecks },
  { id: 'screening', label: copy('Pill screening', 'ট্যাবলেট যাচাই'), icon: FlaskConical },
  { id: 'review', label: copy('Review', 'পর্যালোচনা'), icon: NotebookText },
] as const;

type View = 'home' | 'patient' | typeof views[number]['id'];

export default function App() {
  const [lang, setLang] = useState<Lang>('bn');
  const [view, setView] = useState<View>('home');
  const [caseVisit, setCaseVisit] = useState<{ id: CaseId; count: number; hasFollowUp: boolean }>({
    id: 'cold', count: 0, hasFollowUp: false,
  });
  const [reviews, setReviews] = useState<CaseReview[]>([]);
  const [flagged, setFlagged] = useState<PillSampleId[]>([]);
  const [screeningSample, setScreeningSample] = useState<PillSampleId>('ok');
  const main = useRef<HTMLElement>(null);
  const pharmacy = view !== 'home' && view !== 'patient';

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  function changeView(next: View) {
    if (next === view) return;
    setView(next);
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function openCounterCase(id: CaseId, hasFollowUp: boolean) {
    setCaseVisit((visit) => ({ id, count: visit.count + 1, hasFollowUp }));
    changeView('triage');
  }

  function toggleFlag(sample: PillSampleId) {
    setFlagged((previous) => previous.includes(sample) ? previous.filter((id) => id !== sample) : [...previous, sample]);
  }

  function openScreening(sample: PillSampleId) {
    setScreeningSample(sample);
    changeView('screening');
  }

  return (
    <>
      <a className="skip-link" href="#main">{copy('Skip to content', 'মূল অংশে যান')[lang]}</a>
      <header className="site-header">
        <div className="shell header-inner" data-pharmacy={pharmacy}>
          <button className="brand" type="button" onClick={() => changeView('home')}
            aria-current={view === 'home' ? 'page' : undefined}
            aria-label={copy('OshudhSathi home', 'ওষুধসাথীর প্রথম পাতা')[lang]}>
            <span className="brand-mark"><Cross size={22} strokeWidth={2.2} aria-hidden="true" /></span>
            <span className="brand-name"><span lang="bn">ওষুধসাথী</span><small>OshudhSathi</small></span>
          </button>
          {pharmacy && <nav aria-label={copy('Pharmacy workspace', 'ফার্মেসির কাজের বিভাগ')[lang]} className="main-nav">
            {views.map(({ id, label, icon: Icon }) => (
              <button type="button" key={id} aria-current={id === view ? 'page' : undefined} onClick={() => {
                if (id === view) return;
                if (id === 'screening') openScreening('ok');
                else changeView(id);
              }}>
                <Icon size={17} aria-hidden="true" />{label[lang]}
              </button>
            ))}
          </nav>}
          <div className="header-controls">
            {view !== 'home' && <button type="button" className="role-switch button button--outline" onClick={() => changeView(pharmacy ? 'patient' : 'counter')}>
              {pharmacy ? <HeartPulse size={16} aria-hidden="true" /> : <Store size={16} aria-hidden="true" />}
              {pharmacy ? copy('General user', 'সাধারণ')[lang] : copy('Pharmacy', 'ফার্মেসি')[lang]}
            </button>}
            <div className="language" role="group" aria-label={copy('Language', 'ভাষা')[lang]}>
              <button type="button" lang="bn" aria-pressed={lang === 'bn'} onClick={() => setLang('bn')}>বাংলা</button>
              <button type="button" lang="en" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
            </div>
          </div>
        </div>
      </header>
      <main className={`shell workspace${view === 'counter' ? ' workspace--home' : ''}`} id="main" ref={main} tabIndex={-1}>
        {view === 'home' && <RolePicker lang={lang} onGeneral={() => changeView('patient')} onPharmacy={() => changeView('counter')} onScreening={() => openScreening('ok')} />}
        {view === 'patient' && <PatientShowcase lang={lang} onLanguageChange={setLang} onPharmacy={(caseId) => {
          if (caseId) openCounterCase(caseId, caseId === 'cold');
          else changeView('counter');
        }} />}
        {view === 'counter' && <CounterIntroduction lang={lang} onCase={openCounterCase} onScreening={() => openScreening('ok')} />}
        <div hidden={view !== 'triage'}><TriageWorkbench key={caseVisit.count} lang={lang} initialCaseId={caseVisit.id} initialFollowUp={caseVisit.hasFollowUp} reviews={reviews}
          onScreening={view === 'triage' ? () => openScreening('bad') : undefined} onReview={(review) => {
          setReviews((previous) => [...previous.filter((item) => item.id !== review.id), review]);
        }} /></div>
        {view === 'screening' && <Suspense fallback={<p role="status">{copy('Opening pill screening…', 'ট্যাবলেট যাচাই খুলছে…')[lang]}</p>}>
          <PillScreenerView lang={lang} initialSample={screeningSample} flagged={flagged} onFlag={toggleFlag} onReview={() => changeView('review')} />
        </Suspense>}
        {view === 'review' && <PartnerDashboard lang={lang} reviews={reviews} flagged={flagged} onUnflag={toggleFlag} onTriage={() => changeView('triage')} onScreening={() => openScreening('ok')} />}
      </main>
      <footer className="shell site-footer">
        <span>Aethermind 2026 · {copy('Round 1', 'প্রথম পর্ব')[lang]}</span>
        {view === 'home' && <span>{copy('SDG 3.8 · Access to safe essential medicines', 'এসডিজি ৩.৮ · নিরাপদ ও প্রয়োজনীয় ওষুধের প্রাপ্যতা')[lang]}</span>}
      </footer>
    </>
  );
}
