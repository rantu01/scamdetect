import { createHash } from 'node:crypto';
import { RULES } from './rules';
import { combineSignals } from './scoring';
import { buildExplanation } from './explain';
import { inspectUrlString } from './url';

export const MAX_TEXT_LENGTH = Number.parseInt(process.env.MAX_TEXT_LENGTH, 10) || 20000;

export function normalizeText(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .trim()
    .slice(0, MAX_TEXT_LENGTH);
}

export function inputHash(value) {
  return createHash('sha256').update(normalizeText(value)).digest('hex');
}

export function extractUrls(text) {
  const matches = text.match(/https?:\/\/[^\s<>"]+|www\.[^\s<>"]+/giu) || [];
  return [...new Set(matches)].slice(0, 3);
}

function matchRules(text) {
  const matches = [];
  for (const rule of RULES) {
    const found = rule.patterns.map((pattern) => text.match(pattern)).find(Boolean);
    if (!found) continue;
    const context = text.slice(Math.max(0, found.index - 70), found.index + found[0].length + 70);
    if (rule.negation?.some((pattern) => pattern.test(context))) continue;
    matches.push({
      ...rule,
      evidence: found[0].slice(0, 160),
      provenance: 'rule_indicator',
    });
  }
  return matches;
}

export function toSignal(match) {
  return {
    ruleId: match.id,
    name: match.name.en,
    nameBn: match.name.bn,
    severity: match.severity,
    description: match.description.en,
    descriptionBn: match.description.bn,
    weight: match.weight,
    evidence: match.evidence || null,
    provenance: match.provenance || 'rule_indicator',
  };
}

export async function analyzeText({
  text,
  language = 'en',
  detail = 'simple',
  inputType = 'text',
  intelLookup = null,
} = {}) {
  const normalized = normalizeText(text);
  if (!normalized) throw new Error('EMPTY_INPUT');

  const matches = matchRules(normalized);
  const sources = [];

  for (const candidate of extractUrls(normalized)) {
    const urlIndicators = inspectUrlString(candidate);
    for (const indicator of urlIndicators) {
      matches.push({ ...indicator, evidence: candidate.slice(0, 160) });
    }
  }

  let intelAdjustment = 0;
  if (intelLookup) {
    const intel = await intelLookup(normalized, matches);
    if (intel?.weight) {
      intelAdjustment = intel.weight;
      matches.push({ ...intel, provenance: 'verified_intel' });
      sources.push(intel.source || 'threat intelligence');
    }
  }

  const scored = combineSignals(matches, intelAdjustment);
  const copy = buildExplanation({
    category: scored.category,
    riskScore: scored.riskScore,
    riskLevel: scored.riskLevel,
    confidence: scored.confidence,
    matches,
    language,
    detail,
    sources,
  });

  return {
    inputType,
    inputHash: inputHash(normalized),
    analysis: {
      riskScore: scored.riskScore,
      riskLevel: scored.riskLevel,
      category: scored.category,
      confidence: scored.confidence,
      summary: copy.summary,
      detectedSignals: matches.map(toSignal),
      recommendations: copy.recommendations,
      language: language === 'bn' ? 'bn' : 'en',
      explanation: copy.explanation,
      provenance: {
        verifiedIntel: sources,
        ruleIndicators: matches.filter((match) => match.provenance === 'rule_indicator').length,
        aiAssessment: null,
        communityAllegations: [],
      },
      aiStatus: 'disabled',
      scoring: { matchedWeight: scored.matchedWeight, intelAdjustment: scored.intelAdjustment, method: 'heuristic' },
      generatedAt: new Date().toISOString(),
    },
    matchedRuleIds: matches.map((match) => match.id),
  };
}
