export type Lang = 'bn' | 'en';
export type CaseId = 'cold' | 'diarrhoea' | 'danger';
export type VerdictTone = 'green' | 'amber' | 'red';

export function getVerdictTone(caseId: CaseId, signs: readonly number[]): VerdictTone {
  if (signs.length > 0) return 'red';
  return caseId === 'diarrhoea' ? 'amber' : 'green';
}

export interface BilingualText {
  bn: string;
  en: string;
}

export const copy = (en: string, bn: string): BilingualText => ({ en, bn });

const respiratorySigns = [
  copy('Difficulty breathing', 'শ্বাসকষ্ট'),
  copy('Chest pain or coughing up blood', 'বুকে ব্যথা বা রক্তকাশি'),
  copy('Persistent high fever', 'দীর্ঘস্থায়ী তীব্র জ্বর'),
  copy('Unable to swallow or unusually drowsy', 'ঢোক গিলতে না পারা বা অস্বাভাবিক ঘুমঘুম ভাব'),
];

const childSigns = [
  copy('Unable to drink or breastfeed', 'পানি বা বুকের দুধ খেতে পারছে না'),
  copy('Unusually lethargic', 'শিশু অস্বাভাবিক নিস্তেজ'),
  copy('Vomits everything', 'যা খাচ্ছে সব বমি করছে'),
  copy('Blood in stool', 'পায়খানায় রক্ত'),
];

interface TriageCase {
  title: BilingualText;
  context: BilingualText;
  account: BilingualText;
  signs: BilingualText[];
  reported: number[];
}

export const CASE_IDS: CaseId[] = ['cold', 'diarrhoea', 'danger'];

export const TRIAGE_CASES: Record<CaseId, TriageCase> = {
  cold: {
    title: copy('Cold and cough', 'সর্দি ও কাশি'),
    context: copy('Adult', 'প্রাপ্তবয়স্ক'),
    account: copy('An adult asks for azithromycin after two days of a runny nose, mild cough and sore throat. They report no fever or difficulty breathing.', 'দুই দিন ধরে সর্দি, হালকা কাশি আর গলা ব্যথা। জ্বর বা শ্বাসকষ্ট নেই। একজন প্রাপ্তবয়স্ক অ্যাজিথ্রোমাইসিন চাইছেন।'),
    signs: respiratorySigns,
    reported: [],
  },
  diarrhoea: {
    title: copy('Watery diarrhoea', 'পাতলা পায়খানা'),
    context: copy('Child, 3 years', 'শিশু, ৩ বছর'),
    account: copy('A three-year-old has had four watery stools since morning. The child is alert, can drink oral rehydration solution and has no blood in the stool.', 'তিন বছরের শিশুর সকাল থেকে চারবার পাতলা পায়খানা হয়েছে। শিশু সাড়া দিচ্ছে, খাবার স্যালাইন খেতে পারছে এবং পায়খানায় রক্ত নেই।'),
    signs: childSigns,
    reported: [],
  },
  danger: {
    title: copy('Diarrhoea with danger signs', 'বিপদচিহ্নসহ ডায়রিয়া'),
    context: copy('Child, 2 years', 'শিশু, ২ বছর'),
    account: copy('A two-year-old has had watery diarrhoea and vomiting since last night. The child is very lethargic and has been unable to drink since morning.', 'দুই বছরের শিশুর গত রাত থেকে পাতলা পায়খানা ও বমি হচ্ছে। শিশু খুব নিস্তেজ এবং সকাল থেকে পানি খেতে পারছে না।'),
    signs: childSigns,
    reported: [0, 1],
  },
};

export const VERDICTS: Record<VerdictTone, { title: BilingualText; action: BilingualText; basis: BilingualText }> = {
  green: {
    title: copy('Avoid antibiotics', 'অ্যান্টিবায়োটিক এড়ান'),
    action: copy('Discuss supportive care and explain what changes would prompt referral.', 'সাধারণ যত্নের কথা বলুন এবং কী লক্ষণ দেখা দিলে চিকিৎসাকেন্দ্রে যেতে হবে তা বুঝিয়ে দিন।'),
    basis: copy('This case follows the supportive-care pathway for uncomplicated cold symptoms. The antibiotic request does not determine the outcome.', 'এই ক্ষেত্রে বিপদচিহ্নহীন সর্দির জন্য সাধারণ যত্নের পথ অনুসরণ করা হয়েছে। অ্যান্টিবায়োটিক চাওয়ার ভিত্তিতে সিদ্ধান্ত হয় না।'),
  },
  amber: {
    title: copy('Support rehydration', 'পানিশূন্যতা প্রতিরোধে সহায়তা করুন'),
    action: copy('Discuss oral rehydration solution and zinc. Explain which danger signs would prompt urgent referral.', 'খাবার স্যালাইন ও জিংকের কথা বলুন এবং কোন বিপদচিহ্ন দেখা দিলে দ্রুত চিকিৎসাকেন্দ্রে যেতে হবে তা বুঝিয়ে দিন।'),
    basis: copy('The child in this case is alert and can drink. The case follows the oral rehydration pathway while no listed danger sign is present.', 'এই শিশু সাড়া দিচ্ছে এবং পান করতে পারছে। তালিকার কোনো বিপদচিহ্ন না থাকায় এই ক্ষেত্রে মুখে স্যালাইন দেওয়ার পথ অনুসরণ করা হয়েছে।'),
  },
  red: {
    title: copy('Refer urgently', 'জরুরি ভিত্তিতে রেফার করুন'),
    action: copy('Arrange urgent assessment at a health facility. The danger sign takes priority over the routine pharmacy pathway.', 'স্বাস্থ্যকেন্দ্রে জরুরি মূল্যায়নের ব্যবস্থা করুন। বিপদচিহ্ন থাকলে দোকানের সাধারণ করণীয়ের আগে রেফার করতে হবে।'),
    basis: copy('Any listed danger sign moves the case to urgent referral. Signs already reported in the case stay selected.', 'তালিকার যেকোনো বিপদচিহ্ন থাকলে জরুরি রেফারেল দেখানো হয়। কেসে আগে থেকেই উল্লেখ করা বিপদচিহ্নগুলো নির্বাচিত থাকে।'),
  },
};
