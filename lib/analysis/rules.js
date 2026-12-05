// Deterministic, explainable signal definitions. Every matched rule contributes
// a fixed weight; no hidden or fabricated detections are possible.
export const CATEGORY_LABELS = {
  phishing: { en: 'Phishing', bn: 'ফিশিং' },
  fake_job_offer: { en: 'Fake job offer', bn: 'জাল চাকরির প্রস্তাব' },
  investment_scam: { en: 'Investment scam', bn: 'বিনিয়োগ প্রতারণা' },
  financial_fraud: { en: 'Financial fraud', bn: 'আর্থিক প্রতারণা' },
  fake_giveaway: { en: 'Fake giveaway', bn: 'জাল পুরস্কার' },
  impersonation: { en: 'Impersonation', bn: 'পরিচয় গোপন বা জাল পরিচয়' },
  otp_theft: { en: 'OTP / password theft attempt', bn: 'ওটপি / পাসওয়ার্ড চুরির চেষ্টা' },
  suspicious_payment: { en: 'Suspicious payment request', bn: 'সন্দেহজনক অর্থ প্রার্থনা' },
  fake_ecommerce: { en: 'Fake e-commerce offer', bn: 'জাল অনলাইন কেনাকাটা অফার' },
  social_engineering: { en: 'Social engineering', bn: 'সামাজিক প্রকৌশল' },
  suspicious_website: { en: 'Suspicious website behaviour', bn: 'সন্দেহজনক ওয়েবসাইট' },
  other_suspicious_activity: { en: 'Other suspicious activity', bn: 'অন্যান্য সন্দেহজনক কার্যকলাপ' },
  unknown: { en: 'No category identified', bn: 'কোনো শ্রেণি শনাক্ত হয়নি' },
};

export const RULES = [
  {
    id: 'advance_fee',
    weight: 32,
    severity: 'high',
    category: 'fake_job_offer',
    patterns: [
      /registration\s*fee/i, /processing\s*fee/i, /advance\s*(?:payment|fee)/i,
      /pay[^\n]{0,50}to\s+confirm/i, /fee[^\n]{0,30}(?:confirm|secure|activate)/i,
      /রেজিস্ট্রেশন\s*ফি/u, /অগ্রিম\s*(?:টাকা|ফি|পেমেন্ট)/u, /নিশ্চিত\s*করতে[^\n]{0,30}টাকা/u,
    ],
    name: { en: 'Upfront registration fee', bn: 'অগ্রিম রেজিস্ট্রেশন ফি' },
    description: {
      en: 'The message asks for money before employment or a service is confirmed.',
      bn: 'চাকরি বা সেবা নিশ্চিত হওয়ার আগে টাকা চাওয়া হয়েছে।',
    },
    recommendation: {
      en: 'Do not send money to secure a job or offer. Verify the employer through official channels.',
      bn: 'চাকরি বা অফার নিশ্চিত করতে টাকা পাঠাবেন না। অফিসিয়াল চ্যানেলে নিয়োগকর্তা যাচাই করুন।',
    },
  },
  {
    id: 'job_offer',
    weight: 18,
    severity: 'medium',
    category: 'fake_job_offer',
    patterns: [
      /remote\s+job/i, /you\s+(?:have\s+been\s+)?(?:been\s+)?selected/i, /we\s+are\s+hiring/i,
      /job\s+offer/i, /part[- ]time\s+job/i,
      /চাকরি(?:র\s*প্রস্তাব)?/u, /নিয়োগ/u, /কর্মসংস্থান/u, /রিমোট\s*জব/u,
    ],
    name: { en: 'Unverified job offer', bn: 'অযাচাইকৃত চাকরির প্রস্তাব' },
    description: {
      en: 'The message presents a job offer without verifiable employer identity.',
      bn: 'বার্তায় নিয়োগকর্তার যাচাইযোগ্য পরিচয় ছাড়াই চাকরির প্রস্তাব দেওয়া হয়েছে।',
    },
    recommendation: {
      en: 'Check the company website, official email domain, and a known contact before responding.',
      bn: 'সাড়া দেওয়ার আগে কোম্পানির ওয়েবসাইট, অফিসিয়াল ইমেইল ডোমেইন ও পরিচিত যোগাযোগ যাচাই করুন।',
    },
  },
  {
    id: 'otp_request',
    weight: 38,
    severity: 'critical',
    category: 'otp_theft',
    patterns: [
      /\botp\b/i, /one[- ]time\s+password/i, /verification\s+code/i,
      /ওটপি/u, /ওয়ান\s*টাইম/u, /ভেরিফিকেশন\s*কোড/u, /কোড\s*পাঠান/u,
    ],
    name: { en: 'OTP or verification code request', bn: 'ওটপি বা ভেরিফিকেশন কোড চাওয়া' },
    description: {
      en: 'The message asks for a one-time code, which is a common account-takeover technique.',
      bn: 'বার্তায় ওটপি বা একক-ব্যবহারের কোড চাওয়া হয়েছে—এটি অ্যাকাউন্ট দখলের সাধারণ কৌশল।',
    },
    recommendation: {
      en: 'Never share an OTP. Banks and legitimate services never ask for it.',
      bn: 'ওটপি কখনো শেয়ার করবেন না। ব্যাংক বা বৈধ পরিষেবা কখনো ওটপি চায় না।',
    },
  },
  {
    id: 'password_request',
    weight: 40,
    severity: 'critical',
    category: 'otp_theft',
    patterns: [/\bpassword\b/i, /login\s+credentials/i, /পাসওয়ার্ড/u, /পাসওয়ার্ড/u, /লগইন\s*তথ্য/u],
    negation: [/never\s+(?:share|give|ask)/i, /do\s+not\s+share/i, /should\s+not\s+(?:share|give)/i, /কখনো\s*শেয়ার/u, /শেয়ার\s*করবেন\s*না/u],
    name: { en: 'Password request', bn: 'পাসওয়ার্ড চাওয়া' },
    description: {
      en: 'The message refers to a password in a context that may request credential disclosure.',
      bn: 'বার্তায় পাসওয়ার্ডের উল্লেখ আছে, যা তথ্য ফাঁসের অনুরোধ হতে পারে।',
    },
    recommendation: {
      en: 'Never disclose your password. Use a password manager and enable two-factor authentication.',
      bn: 'পাসওয়ার্ড কখনো প্রকাশ করবেন না। পাসওয়ার্ড ম্যানেজার ও দুই-ধাপের প্রবেশ ব্যবহার করুন।',
    },
  },
  {
    id: 'urgency_pressure',
    weight: 16,
    severity: 'medium',
    category: 'social_engineering',
    patterns: [
      /\burgent\b/i, /immediately/i, /within\s*\d+\s*(?:hours|minutes)/i, /limited\s*(?:time|slots)/i,
      /act\s+now/i, /এখনই/u, /জরুরি/u, /শীঘ্রই/u, /সীমিত\s*সময়/u,
    ],
    name: { en: 'Pressure or urgency', bn: 'চাপ বা তাড়াহুড়ো' },
    description: {
      en: 'The message pressures the reader to act quickly without time to verify.',
      bn: 'বার্তায় যাচাইয়ের সুযোগ না দিয়ে দ্রুত কাজ করার চাপ দেওয়া হয়েছে।',
    },
    recommendation: {
      en: 'Pause. Scammers use urgency to stop you from checking the claim.',
      bn: 'থামুন। প্রতারকরা যাচাই বন্ধ করতে তাড়াহুড়ো তৈরি করে।',
    },
  },
  {
    id: 'guaranteed_return',
    weight: 34,
    severity: 'high',
    category: 'investment_scam',
    patterns: [
      /guaranteed[^\n]{0,40}(?:return|profit)/i, /\d{1,3}\s*%\s*(?:return|profit|per\s+week)/i,
      /double\s+your\s+money/i, /risk[- ]free/i,
      /নিশ্চিত\s*লাভ/u, /গ্যারান্টি\s*লাভ/u, /লাভের\s*গ্যারান্টি/u, /দ্বিগুণ\s*টাকা/u,
    ],
    name: { en: 'Guaranteed or unrealistic returns', bn: 'নিশ্চিত বা অবাস্তব লাভের দাবি' },
    description: {
      en: 'The message promises guaranteed or unusually high returns, a common investment-scam pattern.',
      bn: 'বার্তায় নিশ্চিত বা অস্বাভাবিকভাবে বেশি লাভের প্রতিশ্রুতি দেওয়া হয়েছে—বিনিয়োগ প্রতারণার সাধারণ কৌশল।',
    },
    recommendation: {
      en: 'Treat guaranteed returns as a red flag. Verify the firm with the regulator before investing.',
      bn: 'নিশ্চিত লাভের দাবিকে সতর্কতার চিহ্ন হিসেবে দেখুন। বিনিয়োগের আগে নিয়ামকের কাছে প্রতিষ্ঠান যাচাই করুন।',
    },
  },
  {
    id: 'investment_ask',
    weight: 20,
    severity: 'medium',
    category: 'investment_scam',
    patterns: [/invest\s+now/i, /investment\s+(?:plan|opportunity)/i, /বিনিয়োগ/u, /বিনিয়োগ/u, /ইনভেস্ট/u],
    name: { en: 'Investment solicitation', bn: 'বিনিয়োগের আহ্বান' },
    description: {
      en: 'The message solicits an investment.', bn: 'বার্তায় বিনিয়োগের জন্য আহ্বান জানানো হয়েছে।',
    },
    recommendation: {
      en: 'Do not transfer funds based on a message alone. Request a registered prospectus and verify independently.',
      bn: 'শুধু বার্তার ভিত্তিতে টাকা স্থানান্তর করবেন না। নিবন্ধিত তথ্য চান ও স্বাধীনভাবে যাচাই করুন।',
    },
  },
  {
    id: 'payment_request',
    weight: 22,
    severity: 'medium',
    category: 'suspicious_payment',
    patterns: [
      /send\s+money/i, /transfer\s+(?:money|funds|payment)/i, /payment\s+to\s+this/i,
      /bKash|Nagad|rocket\b/i, /টাকা\s*পাঠান/u, /ট্রান্সফার/u, /বিকাশ/u, /নগদ/u,
    ],
    name: { en: 'Money transfer request', bn: 'টাকা স্থানান্তরের অনুরোধ' },
    description: {
      en: 'The message requests a payment or transfer to an individual account.',
      bn: 'বার্তায় ব্যক্তিগত অ্যাকাউন্টে অর্থ প্রদান বা স্থানান্তর চাওয়া হয়েছে।',
    },
    recommendation: {
      en: 'Confirm the payee and purpose through a trusted channel before paying. Never pay an unknown account.',
      bn: 'টাকা দেওয়ার আগে বিশ্বস্ত চ্যানেলে গ্রহীতা ও উদ্দেশ্য নিশ্চিত করুন। অচেনা অ্যাকাউন্টে টাকা পাঠাবেন না।',
    },
  },
  {
    id: 'giveaway_prize',
    weight: 26,
    severity: 'high',
    category: 'fake_giveaway',
    patterns: [
      /congratulations[^\n]{0,60}(?:won|selected|prize)/i, /\b(?:prize|giveaway|lottery)\b/i,
      /you\s+have\s+won/i, /পুরস্কার/u, /লটারি/u, /অভিনন্দন[^\n]{0,40}(?:জিত|পুরস্কার)/u,
    ],
    name: { en: 'Prize or giveaway claim', bn: 'পুরস্কার বা গিফটের দাবি' },
    description: {
      en: 'The message claims a prize or giveaway, which is frequently used to solicit fees or data.',
      bn: 'বার্তায় পুরস্কারের দাবি আছে—এটি প্রায়ই ফি বা তথ্য আদায়ের জন্য ব্যবহৃত হয়।',
    },
    recommendation: {
      en: 'Do not pay a "release fee" or share personal data to claim a prize you did not enter.',
      bn: 'যে পুরস্কারের জন্য আবেদন করেননি, তার "রিলিজ ফি" দেবেন না বা ব্যক্তিগত তথ্য শেয়ার করবেন না।',
    },
  },
  {
    id: 'fake_shopping',
    weight: 24,
    severity: 'high',
    category: 'fake_ecommerce',
    patterns: [
      /\d{1,3}\s*%\s*off/i, /delivery\s+charge/i, /\bCOD\b/i, /no\s+cash\s+on\s+delivery/i,
      /অফার/u, /ডেলিভারি\s*চার্জ/u, /ছাড়/u,
    ],
    name: { en: 'Online shopping lure', bn: 'অনলাইন কেনাকাটার প্রলোভন' },
    description: {
      en: 'The message advertises a steep discount and asks for an advance delivery charge.',
      bn: 'বার্তায় বেশি ছাড়ের বিজ্ঞাপন ও অগ্রিম ডেলিভারি চার্জ চাওয়া হয়েছে।',
    },
    recommendation: {
      en: 'Buy from verified store pages, inspect cash-on-delivery terms, and avoid advance payments to personal accounts.',
      bn: 'যাচাইকৃত স্টোর পেজ থেকে কিনুন, ক্যাশ-অন-ডেলিভারি শর্ত দেখুন এবং ব্যক্তিগত অ্যাকাউন্টে অগ্রিম টাকা দেবেন না।',
    },
  },
  {
    id: 'personal_data_request',
    weight: 28,
    severity: 'high',
    category: 'impersonation',
    patterns: [
      /\bNID\b/i, /national\s+id/i, /date\s+of\s+birth/i, /\baddress\b/i,
      /এনআইডি/u, /জাতীয়\s*পরিচয়/u, /জন্ম\s*তারিখ/u, /ঠিকানা/u,
    ],
    name: { en: 'Personal identity data request', bn: 'ব্যক্তিগত পরিচয় তথ্য চাওয়া' },
    description: {
      en: 'The message asks for identity documents or personal details.',
      bn: 'বার্তায় পরিচয়পত্র বা ব্যক্তিগত তথ্য চাওয়া হয়েছে।',
    },
    recommendation: {
      en: 'Share NID, address, and date of birth only through official, verified processes.',
      bn: 'এনআইডি, ঠিকানা ও জন্মতারিখ শুধু দাপ্তরিক ও যাচাইকৃত প্রক্রিয়ায় শেয়ার করুন।',
    },
  },
  {
    id: 'social_profile_lure',
    weight: 14,
    severity: 'medium',
    category: 'social_engineering',
    patterns: [/dm\s+(?:us|me)/i, /message\s+us\s+on/i, /facebook\s+page/i, /follow\s+this\s+page/i, /মেসেজ\s*করুন/u, /ফেসবুক\s*পেজ/u],
    name: { en: 'Off-platform contact request', bn: 'বাইরের প্ল্যাটফর্মে যোগাযোগের অনুরোধ' },
    description: {
      en: 'The message moves the conversation to an unverified social profile or direct message.',
      bn: 'বার্তায় কথোপকথন অযাচাইকৃত সোশ্যাল প্রোফাইলে সরানো হয়েছে।',
    },
    recommendation: {
      en: 'Keep communication on official channels and verify the account identity.',
      bn: 'অফিসিয়াল চ্যানেলে কথোপকথন রাখুন এবং অ্যাকাউন্টের পরিচয় যাচাই করুন।',
    },
  },
];

export function ruleById(id) {
  return RULES.find((rule) => rule.id === id) || null;
}
