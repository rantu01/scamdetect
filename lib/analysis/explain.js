import { CATEGORY_LABELS } from './rules';

const COPY = {
  phishing: {
    en: 'The link shows patterns commonly seen in phishing pages, such as lookalike domains or credential-related parameters.',
    bn: 'লিংকটি ফিশিং পেজে দেখা যায় এমন বৈশিষ্ট্য দেখিয়েছে, যেমন নকল ডোমেইন বা পাসওয়ার্ড-সংক্রান্ত প্যারামিটার।',
  },
  fake_job_offer: {
    en: 'The message resembles a recruitment scam: a job is offered and money or personal data is requested before any verification.',
    bn: 'বার্তাটি চাকরি প্রতারণার মতো: চাকরির প্রস্তাব দিয়ে যাচাইয়ের আগেই টাকা বা ব্যক্তিগত তথ্য চাওয়া হয়েছে।',
  },
  investment_scam: {
    en: 'The message promises unusually high or guaranteed returns and asks for money, which is a common investment-fraud pattern.',
    bn: 'বার্তায় অস্বাভাবিক বা নিশ্চিত লাভের প্রতিশ্রুতি ও টাকার আহ্বান আছে—বিনিয়োগ প্রতারণার সাধারণ ধরণ।',
  },
  otp_theft: {
    en: 'The message refers to an OTP or password. Legitimate services never ask you to share these.',
    bn: 'বার্তায় ওটপি বা পাসওয়ার্ডের উল্লেখ আছে। বৈধ পরিষেবা কখনো এগুলো শেয়ার করতে বলে না।',
  },
  suspicious_payment: {
    en: 'The message asks for a payment or transfer, potentially to an account that cannot be verified.',
    bn: 'বার্তায় অর্থ প্রদান বা স্থানান্তর চাওয়া হয়েছে, সম্ভবত এমন অ্যাকাউন্টে যা যাচাই করা যাবে না।',
  },
  fake_giveaway: {
    en: 'The message claims a prize or giveaway, a frequent pretext for collecting fees or personal data.',
    bn: 'বার্তায় পুরস্কারের দাবি আছে—ফি বা ব্যক্তিগত তথ্য সংগ্রহের জন্য এটি সাধারণ অজুহাত।',
  },
  impersonation: {
    en: 'The message asks for identity details that could be used to impersonate you.',
    bn: 'বার্তায় এমন পরিচয় তথ্য চাওয়া হয়েছে যা আপনার ভূমিকায় অভিনয় করতে ব্যবহৃত হতে পারে।',
  },
  fake_ecommerce: {
    en: 'The message advertises an online shopping deal with advance-payment pressure, a common fake-store tactic.',
    bn: 'বার্তায় অনলাইন কেনাকাটার অফার ও অগ্রিম অর্থের চাপ আছে—জাল দোকানের সাধারণ কৌশল।',
  },
  social_engineering: {
    en: 'The message uses pressure or off-platform contact to bypass careful verification.',
    bn: 'বার্তায় চাপ বা বাইরের প্ল্যাটফর্মে যোগাযোগ ব্যবহার করে যাচাই এড়ানোর চেষ্টা করা হয়েছে।',
  },
  suspicious_website: {
    en: 'The URL structure or network behaviour shows indicators associated with suspicious websites.',
    bn: 'লিংকের গঠন বা নেটওয়ার্ক আচরণে সন্দেহজনক ওয়েবসাইটের ইঙ্গিত দেখা গেছে।',
  },
  financial_fraud: {
    en: 'The message combines financial requests with misleading claims.',
    bn: 'বার্তায় আর্থিক অনুরোধ ও বিভ্রান্তিকর দাবি একসাথে দেখা গেছে।',
  },
  other_suspicious_activity: {
    en: 'Some suspicious indicators were matched, but no single scam category dominates.',
    bn: 'কয়েকটি সন্দেহজনক ইঙ্গিত মেলেছে, তবে কোনো এক শ্রেণি প্রাধান্য পায়নি।',
  },
  unknown: {
    en: 'No known suspicious indicators were matched in the submitted content.',
    bn: 'জমা দেওয়া পাঠ্যে কোনো পরিচিত সন্দেহজনক ইঙ্গিত মেলেনি।',
  },
};

const DISCLAIMER = {
  en: 'This is a heuristic assessment based on matched indicators, not a verified fact or a calibrated probability. A low score does not guarantee safety.',
  bn: 'এটি মিলে যাওয়া ইঙ্গিতের ভিত্তিতে হিউরিস্টিক মূল্যায়ন—যাচাইকৃত তথ্য বা ক্যালিব্রেটেড সম্ভাবনা নয়। কম স্কোর মানে নিরাপত্তার গ্যারান্টি নয়।',
};

const SAFE_RECOMMENDATIONS = {
  en: [
    'Verify the source through an official website, phone number, or known contact.',
    'Never share OTPs, passwords, or identity documents in response to a message.',
  ],
  bn: [
    'অফিসিয়াল ওয়েবসাইট, ফোন নম্বর বা পরিচিত যোগাযোগের মাধ্যমে উৎস যাচাই করুন।',
    'বার্তার জবাবে ওটপি, পাসওয়ার্ড বা পরিচয়পত্র কখনো শেয়ার করবেন না।',
  ],
};

export function buildExplanation({
  category,
  riskScore,
  riskLevel: level,
  confidence,
  matches,
  language = 'en',
  detail = 'simple',
  sources = [],
}) {
  const lang = language === 'bn' ? 'bn' : 'en';
  const copy = COPY[category] || COPY.unknown;
  const label = CATEGORY_LABELS[category] || CATEGORY_LABELS.unknown;
  const recommendations = [];

  for (const match of matches) {
    const text = match.recommendation?.[lang];
    if (text && !recommendations.includes(text)) recommendations.push(text);
  }
  for (const text of SAFE_RECOMMENDATIONS[lang]) {
    if (!recommendations.includes(text)) recommendations.push(text);
  }

  const summary = lang === 'bn'
    ? `${label.bn} — হিউরিস্টিক ঝুঁকি ${riskScore}/100 (${level})`
    : `${label.en} — heuristic risk ${riskScore}/100 (${level})`;

  let explanation = `${copy[lang]} ${DISCLAIMER[lang]}`;
  if (matches.length) {
    const names = matches.map((match) => match.name[lang]).join(', ');
    explanation += lang === 'bn'
      ? ` মিলে যাওয়া ইঙ্গিত: ${names}।`
      : ` Matched indicators: ${names}.`;
  } else {
    explanation += lang === 'bn'
      ? ' কোনো নির্দিষ্ট ইঙ্গিত মেলেনি।'
      : ' No specific indicator was matched.';
  }

  if (sources.length) {
    explanation += lang === 'bn'
      ? ` উৎস: ${sources.join(', ')}।`
      : ` Sources: ${sources.join(', ')}.`;
  }

  if (detail === 'technical') {
    const breakdown = matches.map((match) => `${match.id}(+${match.weight})`).join(' + ') || 'none';
    explanation += lang === 'bn'
      ? ` প্রযুক্তিগত বিবরণ: ${breakdown}। বিশ্বাস: ${confidence}।`
      : ` Technical detail: ${breakdown}. Confidence: ${confidence}.`;
  }

  return { summary, explanation, recommendations: recommendations.slice(0, 8) };
}
