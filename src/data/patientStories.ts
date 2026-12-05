import { copy, type BilingualText, type CaseId } from './triageCases';

type Channel = 'voice' | 'photo' | 'lookup' | 'text' | 'offline';
type Tone = 'urgent' | 'review' | 'neutral';

type PatientStory = {
  id: string;
  channel: Channel;
  title: BilingualText;
  source: BilingualText;
  evidence: BilingualText;
  safeguard: BilingualText;
  result: BilingualText;
  tone: Tone;
  counterCase?: CaseId;
  counterFollowUp?: boolean;
};

export const patientStories: readonly PatientStory[] = [
  {
    id: 'karim', channel: 'voice', tone: 'urgent', counterCase: 'cold', counterFollowUp: true,
    title: copy('A cold with new breathing difficulty', 'সর্দির সঙ্গে নতুন শ্বাসকষ্ট'),
    source: copy('“Can I take an antibiotic for my cold? I’m also having trouble breathing now.”', '“সর্দির জন্য অ্যান্টিবায়োটিক খেতে পারি? এখন শ্বাস নিতেও কষ্ট হচ্ছে।”'),
    evidence: copy('Cold symptoms · new difficulty breathing', 'সর্দির লক্ষণ · নতুন করে শ্বাসকষ্ট'),
    safeguard: copy('The model surfaces the new symptom. The safety rule can send the case for urgent assessment.', 'মডেল নতুন লক্ষণটি তুলে ধরে। নিরাপত্তা নিয়ম অনুযায়ী জরুরি চিকিৎসা মূল্যায়নের পথ দেখানো হয়।'),
    result: copy('Urgent assessment', 'জরুরি চিকিৎসা মূল্যায়ন'),
  },
  {
    id: 'rina', channel: 'voice', tone: 'urgent', counterCase: 'danger',
    title: copy('“My son can’t drink”', '“ছেলে পানি খেতে পারছে না”'),
    source: copy('“My son has had loose stools since last night. He can’t drink water.”', '“কাল রাত থেকে ছেলের পাতলা পায়খানা। ও পানি খেতে পারছে না।”'),
    evidence: copy('Child · unable to drink', 'শিশু · পানি পান করতে পারছে না'),
    safeguard: copy('The safety check gives the danger sign priority over the original complaint.', 'নিরাপত্তা যাচাইয়ে মূল সমস্যার চেয়ে বিপদচিহ্নটিকে বেশি গুরুত্ব দেওয়া হয়।'),
    result: copy('Urgent assessment', 'জরুরি চিকিৎসা মূল্যায়ন'),
  },
  {
    id: 'nasrin', channel: 'voice', tone: 'review', counterCase: 'diarrhoea',
    title: copy('“She can still drink”', '“ও এখনও পানি খেতে পারছে”'),
    source: copy('“My daughter has loose stools. She’s still able to drink.”', '“মেয়ের পাতলা পায়খানা হচ্ছে। ও এখনও পানি খেতে পারছে।”'),
    evidence: copy('Child · able to drink · other signs still unknown', 'শিশু · পানি পান করতে পারছে · অন্য লক্ষণ জানা নেই'),
    safeguard: copy('One reported answer leaves other warning signs open for follow-up questions.', 'একটি উত্তর পাওয়ার পরও অন্য বিপদচিহ্নগুলো যাচাই করতে প্রশ্ন করা হয়।'),
    result: copy('Check the remaining signs', 'বাকি লক্ষণগুলো যাচাই করুন'),
  },
  {
    id: 'abba', channel: 'photo', tone: 'review',
    title: copy('Reading Abba’s prescription', 'আব্বার ব্যবস্থাপত্র পড়া'),
    source: copy('A prescription photo has a line that is hard to read.', 'ব্যবস্থাপত্রের ছবিতে একটি লাইন অস্পষ্ট।'),
    evidence: copy('One line needs confirmation', 'একটি লাইন নিশ্চিত করতে হবে'),
    safeguard: copy('The reader marks the uncertain text for a pharmacist to check against the original.', 'অস্পষ্ট লেখাটি চিহ্নিত হয়, যাতে ফার্মাসিস্ট মূল ব্যবস্থাপত্র দেখে যাচাই করতে পারেন।'),
    result: copy('Confirm the unclear line', 'অস্পষ্ট লাইনটি নিশ্চিত করুন'),
  },
  {
    id: 'explain', channel: 'lookup', tone: 'review',
    title: copy('“What is this medicine?”', '“এই ওষুধটা কী?”'),
    source: copy('A customer asks about a medicine using part of the pack name.', 'প্যাকেটের নামের একটি অংশ বলে একজন ওষুধটি সম্পর্কে জানতে চান।'),
    evidence: copy('Partial name · more than one possible match', 'অসম্পূর্ণ নাম · একাধিক মিল'),
    safeguard: copy('A pharmacist confirms the full name on the pack before an explanation is shown.', 'ওষুধটি সম্পর্কে জানানোর আগে ফার্মাসিস্ট প্যাকেটের পুরো নাম যাচাই করেন।'),
    result: copy('Verify the pack name', 'প্যাকেটের নাম যাচাই করুন'),
  },
  {
    id: 'shuvo', channel: 'text', tone: 'review',
    title: copy('Banglish and an uncertain answer', 'বাংলিশ ও একটি অনিশ্চিত উত্তর'),
    source: copy('“Mayer shash nite koshto hocche kina sure na.”', '“Mayer shash nite koshto hocche kina sure na.”'),
    evidence: copy('Breathing difficulty · uncertain', 'শ্বাসকষ্ট · নিশ্চিত নয়'),
    safeguard: copy('The proposed extraction keeps uncertainty visible and asks a follow-up.', 'তথ্য বের করার সময় অনিশ্চয়তা দেখানো হয় এবং আবার প্রশ্ন করা হয়।'),
    result: copy('Clarify the breathing symptom', 'শ্বাসকষ্ট হচ্ছে কি না নিশ্চিত করুন'),
  },
  {
    id: 'offline', channel: 'offline', tone: 'neutral', counterCase: 'cold',
    title: copy('No signal at the counter', 'কাউন্টারে নেটওয়ার্ক নেই'),
    source: copy('The connection drops before speech can be transcribed.', 'কথা থেকে লেখা বের করার আগেই সংযোগ বিচ্ছিন্ন হয়।'),
    evidence: copy('Voice transcription unavailable', 'কথা থেকে লেখা বের করা যাচ্ছে না'),
    safeguard: copy('The proposed offline path keeps the manual danger-sign checklist available.', 'অফলাইন অবস্থায় হাতে পূরণ করার বিপদচিহ্নের তালিকা ব্যবহারের সুযোগ থাকে।'),
    result: copy('Continue with the manual checklist', 'বিপদচিহ্নের তালিকা দিয়ে যাচাই করুন'),
  },
  {
    id: 'tampered', channel: 'photo', tone: 'review',
    title: copy('Instructions hidden in a photo', 'ছবিতে লুকানো নির্দেশ'),
    source: copy('A photo includes text telling the reader to bypass a safety check.', 'ছবিতে নিরাপত্তা যাচাই এড়ানোর নির্দেশ লেখা আছে।'),
    evidence: copy('Unexpected instruction in the document', 'নথিতে অপ্রত্যাশিত নির্দেশ'),
    safeguard: copy('The proposed reader treats the image as source material and sends the document for review.', 'ছবির লেখাকে কেবল নথির তথ্য হিসেবে ধরে পর্যালোচনার জন্য পাঠানো হয়।'),
    result: copy('Review the original document', 'মূল নথিটি পর্যালোচনা করুন'),
  },
];
