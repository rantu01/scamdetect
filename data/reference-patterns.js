// Educational pattern references, NOT verified incident reports or statistics.
// These are clearly labelled in the UI and never used as fabricated platform data.
export const referencePatterns = [
  {
    title: 'Advance-fee job offer',
    titleBn: 'অগ্রিম ফি চাওয়া চাকরির প্রস্তাব',
    category: 'fake_job_offer',
    summary: 'A job is offered and a registration or processing fee is requested before any verified employment.',
    summaryBn: 'চাকরির প্রস্তাব দিয়ে যাচাইয়ের আগেই রেজিস্ট্রেশন বা প্রক্রিয়া ফি চাওয়া হয়।',
    tags: ['advance fee', 'job', 'registration fee'],
  },
  {
    title: 'OTP or password solicitation',
    titleBn: 'ওটপি বা পাসওয়ার্ড চাওয়া',
    category: 'otp_theft',
    summary: 'A message impersonating a bank or delivery service asks for an OTP, PIN, or password.',
    summaryBn: 'ব্যাংক বা ডেলিভারি পরিষেবার ভূমিকায় বার্তায় ওটপি, পিন বা পাসওয়ার্ড চাওয়া হয়।',
    tags: ['otp', 'password', 'impersonation'],
  },
  {
    title: 'Guaranteed-return investment pitch',
    titleBn: 'নিশ্চিত লাভের বিনিয়োগ প্রস্তাব',
    category: 'investment_scam',
    summary: 'Unusually high, guaranteed short-term returns are promised to encourage an immediate transfer.',
    summaryBn: 'অস্বাভাবিক নিশ্চিত স্বল্পমেয়াদী লাভের প্রতিশ্রুতি দিয়ে অর্থ স্থানান্তরের চাপ দেওয়া হয়।',
    tags: ['investment', 'guaranteed return'],
  },
  {
    title: 'Lookalike login domain',
    titleBn: 'নকল লগইন ডোমেইন',
    category: 'phishing',
    summary: 'A hostname contains a known brand but sits on an unrelated registered domain with credential parameters.',
    summaryBn: 'হোস্টনেমে পরিচিত ব্র্যান্ড থাকে কিন্তু নিবন্ধিত ডোমেইন আলাদা, সঙ্গে থাকে প্রবেশ তথ্যের প্যারামিটার।',
    tags: ['lookalike', 'phishing', 'domain'],
  },
  {
    title: 'Advance delivery-charge shopping offer',
    titleBn: 'অগ্রিম ডেলিভারি চার্জের কেনাকাটা অফার',
    category: 'fake_ecommerce',
    summary: 'A steep discount is advertised on social media and an advance personal-account payment is requested.',
    summaryBn: 'সোশ্যাল মিডিয়ায় বেশি ছাড়ের বিজ্ঞাপন দিয়ে ব্যক্তিগত অ্যাকাউন্টে অগ্রিম টাকা চাওয়া হয়।',
    tags: ['ecommerce', 'delivery charge', 'social media'],
  },
];
