import { copy, TRIAGE_CASES, type CaseId } from './triageCases';

export const COUNTER_REPORTS = {
  danger: {
    label: copy('Child with diarrhoea', 'শিশুর ডায়রিয়া'),
    before: 'আমার দুই বছরের ছেলের গত রাত থেকে পাতলা পায়খানা আর বমি। আজ ',
    cue: 'খুব নিস্তেজ, পানি খেতে পারছে না',
    after: '।',
    translation: 'My two-year-old has had diarrhoea and vomiting since last night. He’s unusually lethargic and can’t drink.',
    symptoms: copy('Diarrhoea, vomiting', 'পাতলা পায়খানা, বমি'),
    reason: copy('A reported danger sign triggers referral.', 'বিপদচিহ্ন থাকলে জরুরি রেফারেল দেখায়।'),
  },
  cold: {
    label: copy('Antibiotic request', 'অ্যান্টিবায়োটিকের অনুরোধ'),
    before: 'আমার বয়স ত্রিশ। দুই দিন ধরে সর্দি, হালকা কাশি আর গলা ব্যথা। ',
    cue: 'জ্বর বা শ্বাসকষ্ট নেই',
    after: '। অ্যাজিথ্রোমাইসিন পাব?',
    translation: 'I’m 30. I’ve had a runny nose, mild cough and sore throat for two days. No fever or trouble breathing. Can I get azithromycin?',
    followUp: copy('Actually, I’m having trouble breathing now.', 'এখন আমার শ্বাস নিতে কষ্ট হচ্ছে।'),
    symptoms: copy('Runny nose, cough, sore throat', 'সর্দি, কাশি, গলা ব্যথা'),
    reason: copy('This case follows the routine cold pathway.', 'এই কেসে সাধারণ সর্দির করণীয় দেখায়।'),
  },
} as const;

export const FOLLOW_UP_SIGN = 0;

export function getReportedSigns(caseId: CaseId, hasFollowUp: boolean): readonly number[] {
  return caseId === 'cold' && hasFollowUp ? [FOLLOW_UP_SIGN] : TRIAGE_CASES[caseId].reported;
}
