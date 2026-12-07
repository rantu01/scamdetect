// Fake Product & Barcode Authenticity Verifier - Public service
// Users enter barcodes to check against known counterfeit patterns.

// Known counterfeit barcode prefixes/patterns (educational reference)
const SUSPICIOUS_PREFIXES = new Set([
  '000000', '111111', '222222', '999999', '123456',
]);

// Known authentic brand prefixes (examples)
const AUTHENTIC_BRANDS = {
  '890': { name: 'Bangladesh (GS1)', region: 'South Asia' },
  '893': { name: 'Vietnam (GS1)', region: 'Southeast Asia' },
  '8900': { name: 'India (GS1)', region: 'South Asia' },
};

export function validateBarcode(barcode) {
  const cleaned = barcode.replace(/\s/g, '');
  if (!/^\d{8,14}$/.test(cleaned)) {
    return { valid: false, error: 'Barcode must be 8-14 digits' };
  }
  return { valid: true, barcode: cleaned };
}

export function verifyBarcode(barcode) {
  const cleaned = barcode.replace(/\s/g, '');
  const validation = validateBarcode(cleaned);
  if (!validation.valid) return validation;

  const prefix = cleaned.slice(0, 3);
  const firstSix = cleaned.slice(0, 6);

  // Check for obviously fake patterns
  if (SUSPICIOUS_PREFIXES.has(firstSix)) {
    return {
      authentic: false,
      status: 'suspicious',
      reason: 'This barcode pattern matches known counterfeit or test sequences',
      prefix,
      brand: null,
      recommendation: 'Do not purchase. Verify the product through the official manufacturer.',
    };
  }

  // Check for valid GS1 country prefix
  const brandInfo = AUTHENTIC_BRANDS[prefix] || AUTHENTIC_BRANDS[firstSix.slice(0, 4)];

  if (brandInfo) {
    return {
      authentic: true,
      status: 'likely_authentic',
      reason: `Barcode prefix ${prefix} is registered to ${brandInfo.name} (${brandInfo.region})`,
      prefix,
      brand: brandInfo.name,
      recommendation: 'The barcode prefix appears valid. Still verify packaging quality and seller reputation.',
    };
  }

  return {
    authentic: null,
    status: 'unknown',
    reason: 'Barcode prefix not found in reference database',
    prefix,
    brand: null,
    recommendation: 'Unable to verify. Check the manufacturer website or contact customer support.',
  };
}

export function getBarcodeTips() {
  return [
    'Check that the barcode matches the product packaging',
    'Look for tampering around the barcode sticker',
    'Compare with the official product on the manufacturer website',
    'Be wary of prices that are too good to be true',
    'Buy from authorized retailers only',
  ];
}
