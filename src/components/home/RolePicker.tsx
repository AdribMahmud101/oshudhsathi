import { ArrowRight, ArrowUpRight, HeartPulse, Play, Store } from 'lucide-react';
import readerImage from '../../assets/optical-reader.webp';
import { copy, type Lang } from '../../data/triageCases';

type Props = {
  lang: Lang;
  storyUrl: string;
  onGeneral: () => void;
  onPharmacy: () => void;
  onScreening: () => void;
};

export default function RolePicker({ lang, storyUrl, onGeneral, onPharmacy, onScreening }: Props) {
  return (
    <section className="role-picker" aria-labelledby="role-title">
      <h1 id="role-title">{copy('Before the pill changes hands.', 'ওষুধ হাতে তুলে দেওয়ার আগে।')[lang]}</h1>
      <p className="role-lede">{copy(
        'At a village drug shop, one symptom can change what happens next. Follow the decision from a Bangla voice report to the pharmacy counter.',
        'গ্রামের ওষুধের দোকানে একটি লক্ষণই বদলে দিতে পারে পরের পদক্ষেপ। বাংলায় বলা সমস্যা থেকে ফার্মেসির কাউন্টার পর্যন্ত দেখুন কীভাবে সিদ্ধান্ত বদলায়।',
      )[lang]}</p>
      <a className="button button--primary role-story-link" href={storyUrl}>
        <Play size={17} aria-hidden="true" />
        {copy('Play Rupa and Habib’s story', 'রূপা ও হাবিবের পুরো গল্প দেখুন')[lang]}
      </a>
      <div className="role-grid">
        <button type="button" className="role-card role-card--patient" onClick={onGeneral}>
          <span className="role-icon"><HeartPulse size={25} aria-hidden="true" /></span>
          <strong>{copy('General user', 'সাধারণ ব্যবহারকারী')[lang]}</strong>
          <span>{copy('See how a voice report or prescription photo becomes a next step you can understand.', 'মুখে বলা সমস্যা বা ব্যবস্থাপত্রের ছবি থেকে কীভাবে পরের করণীয় বোঝা যায়, দেখুন।')[lang]}</span>
          <span className="role-action">{copy('Follow a patient story', 'একটি গল্প দেখুন')[lang]}<ArrowRight size={17} aria-hidden="true" /></span>
        </button>
        <button type="button" className="role-card role-card--shop" onClick={onPharmacy}>
          <span className="role-icon"><Store size={25} aria-hidden="true" /></span>
          <strong>{copy('Pharmacy', 'ফার্মেসি')[lang]}</strong>
          <span>{copy('Check danger signs at the counter, screen a tablet sample and review the session.', 'কাউন্টারে বিপদচিহ্ন যাচাই, ট্যাবলেটের নমুনা তুলনা ও সেশনের পর্যালোচনা করুন।')[lang]}</span>
          <span className="role-action">{copy('Open the pharmacy counter', 'ফার্মেসির কাউন্টার খুলুন')[lang]}<ArrowRight size={17} aria-hidden="true" /></span>
        </button>
      </div>
      <button type="button" className="role-reader" onClick={onScreening}>
        <img src={readerImage} width={1060} height={845} alt="" />
        <span><strong>{copy('Optical pill reader', 'অপটিক্যাল ট্যাবলেট রিডার')[lang]}</strong><span>{copy('Explore the 3D reader and compare recordings', 'থ্রিডি রিডার দেখুন ও রেকর্ডিং তুলনা করুন')[lang]}</span></span>
        <ArrowUpRight size={19} aria-hidden="true" />
      </button>
    </section>
  );
}
