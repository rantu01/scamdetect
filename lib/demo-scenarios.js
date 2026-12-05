// Fixed, clearly labelled sample inputs for the landing page and Demo Mode.
// These are illustrative strings only. They are never presented as real incidents
// or as platform statistics, and they are evaluated by the real analysis engine.

export const demoScenarios = [
  {
    id: 'fake_job',
    title: 'Fake job offer',
    titleBn: 'জাল চাকরির প্রস্তাব',
    type: 'text',
    content:
      'Congratulations! You have been selected for a remote job. Pay 500 BDT registration fee to confirm your position. Send your NID and OTP to HR immediately.',
    category: 'fake_job_offer',
  },
  {
    id: 'otp',
    title: 'Suspicious OTP message',
    titleBn: 'সন্দেহজনক ওটপি বার্তা',
    type: 'text',
    content:
      'অ্যাকাউন্ট সাসপেন্ড হতে যাচ্ছে। আপনার OTP কোড এবং পাসওয়ার্ড এখনই পাঠান অথবা আমার লিংক ক্লিক করে ভেরিফাই করুন: http://bKash-secure-verify.top/login',
    category: 'otp_theft',
  },
  {
    id: 'investment',
    title: 'Fake investment opportunity',
    titleBn: 'জাল বিনিয়োগের প্রস্তাব',
    type: 'text',
    content:
      'Guaranteed 30% return every week. Invest now via bKash and get your profit within 24 hours. Limited slots, transfer immediately to secure your place.',
    category: 'investment_scam',
  },
  {
    id: 'phishing_url',
    title: 'Phishing URL',
    titleBn: 'ফিশিং লিংক',
    type: 'url',
    content: 'https://bank-of-bangladesh-login.verify-account.xyz/session?otp=confirm',
    category: 'phishing',
  },
  {
    id: 'shopping',
    title: 'Suspicious shopping offer',
    titleBn: 'সন্দেহজনক কেনাকাটার অফার',
    type: 'text',
    content:
      'Facebook page: 80% off on all smartphones today only. Pay advance delivery charge to this personal number and DM your address. No COD available.',
    category: 'fake_ecommerce',
  },
];

export const sampleText = demoScenarios[0].content;
