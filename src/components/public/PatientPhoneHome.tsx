import { Bell, FileText, Keyboard, Mic, Pill, Siren } from 'lucide-react';
import { copy, type Lang } from '../../data/triageCases';

const shortcuts = [
  { id: 'abba', icon: FileText, title: copy('Read a prescription', 'ব্যবস্থাপত্র পড়ুন'), detail: copy('Follow a photo example', 'ছবির একটি উদাহরণ দেখুন') },
  { id: 'explain', icon: Pill, title: copy('What is this medicine?', 'এই ওষুধটা কী?'), detail: copy('Explore a medicine lookup', 'ওষুধ খোঁজার উদাহরণ দেখুন') },
];

type Props = {
  lang: Lang;
  onStory: (id: string) => void;
  onReminders: () => void;
};

export default function PatientPhoneHome({ lang, onStory, onReminders }: Props) {
  return (
    <div className="patient-phone-home">
      <div className="patient-phone-greeting">
        <p>{copy('Assalamu alaikum', 'আসসালামু আলাইকুম')[lang]}</p>
        <h2>{copy('How can we help today?', 'আজ কীভাবে সাহায্য করতে পারি?')[lang]}</h2>
      </div>
      <button type="button" className="patient-phone-voice" onClick={() => onStory('karim')}>
        <span className="patient-phone-mic"><Mic size={24} aria-hidden="true" /></span>
        <span>
          <strong>{copy('Tell us what’s wrong', 'কী সমস্যা, বলুন')[lang]}</strong>
          <small>{copy('Follow a Bangla voice report from symptoms to the next step.', 'বাংলায় বলা সমস্যা থেকে পরের করণীয় পর্যন্ত দেখুন।')[lang]}</small>
        </span>
      </button>
      <button type="button" className="patient-phone-type" onClick={() => onStory('shuvo')}>
        <Keyboard size={16} aria-hidden="true" />{copy('Prefer to type? Start here', 'লিখতে চান? এখান থেকে শুরু')[lang]}
      </button>
      <div className="patient-phone-shortcuts">
        {shortcuts.map(({ id, icon: Icon, title, detail }) => (
          <button type="button" key={id} onClick={() => onStory(id)}>
            <Icon size={20} aria-hidden="true" />
            <span><strong>{title[lang]}</strong><small>{detail[lang]}</small></span>
          </button>
        ))}
        <button type="button" className="patient-phone-reminder" onClick={onReminders}>
          <Bell size={19} aria-hidden="true" />
          <span>
            <strong>{copy('My medicine times', 'আমার ওষুধের সময়')[lang]}</strong>
            <small>{copy('See an example reminder', 'ওষুধের সময়ের একটি উদাহরণ')[lang]}</small>
          </span>
        </button>
      </div>
      <button type="button" className="patient-phone-urgent" onClick={() => onStory('rina')}>
        <Siren size={19} aria-hidden="true" />
        <span>
          <strong>{copy('Emergency guidance', 'জরুরি সহায়তা')[lang]}</strong>
          <small>{copy('See how a danger sign changes the next step.', 'বিপদের লক্ষণ দেখা দিলে করণীয় কী, দেখুন।')[lang]}</small>
        </span>
      </button>
    </div>
  );
}
