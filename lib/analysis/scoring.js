export const TIERS = [
  { level: 'low', max: 29 },
  { level: 'medium', max: 59 },
  { level: 'high', max: 79 },
  { level: 'critical', max: 100 },
];

export function riskLevel(score) {
  const value = Math.max(0, Math.min(100, Math.round(score)));
  return TIERS.find((tier) => value <= tier.max)?.level || 'critical';
}

export function confidenceFor(matches) {
  const strong = matches.filter((match) => match.severity === 'high' || match.severity === 'critical').length;
  if (matches.length >= 4 || strong >= 2) return 'high';
  if (matches.length >= 2 || strong >= 1) return 'medium';
  return 'low';
}

export function categoryFor(matches) {
  if (!matches.length) return 'unknown';
  const weights = new Map();
  for (const match of matches) {
    weights.set(match.category, (weights.get(match.category) || 0) + match.weight);
  }
  return [...weights.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

// Transparent score: sum of matched rule weights plus any verified-intel
// adjustment. Every point is traceable to a named signal.
export function combineSignals(matches, intelAdjustment = 0) {
  const matchedWeight = matches.reduce((total, match) => total + match.weight, 0);
  const adjustment = Math.max(0, Math.min(40, intelAdjustment));
  const riskScore = Math.max(0, Math.min(100, Math.round(matchedWeight + adjustment)));
  return {
    riskScore,
    riskLevel: riskLevel(riskScore),
    confidence: confidenceFor(matches),
    category: categoryFor(matches),
    matchedWeight,
    intelAdjustment: adjustment,
  };
}
