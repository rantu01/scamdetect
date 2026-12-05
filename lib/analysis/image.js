// OCR runs as a dynamically imported, optional dependency. When language data
// cannot be downloaded, the API returns OCR_UNAVAILABLE and the UI offers
// manual text entry instead of fabricating extracted text.
// `sharp` is loaded lazily too: text-only requests never pay for the native
// image addon.
import { analyzeText, normalizeText } from './text';

export class OcrUnavailableError extends Error {
  constructor(message = 'OCR is unavailable right now') {
    super(message);
    this.code = 'OCR_UNAVAILABLE';
  }
}

async function sharpModule() {
  return import('sharp');
}

function configuredLanguages() {
  const raw = process.env.OCR_LANGUAGES || 'eng';
  const languages = raw.split(',').map((item) => item.trim()).filter(Boolean).slice(0, 3);
  return languages.length ? languages : ['eng'];
}

export async function normalizeImage(buffer) {
  const sharp = (await sharpModule()).default;
  return sharp(buffer)
    .rotate()
    .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer();
}

export async function extractText(buffer) {
  try {
    const normalized = await normalizeImage(buffer);
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker(configuredLanguages());
    try {
      const result = await worker.recognize(normalized);
      return normalizeText(result?.data?.text || '');
    } finally {
      await worker.terminate();
    }
  } catch (error) {
    throw new OcrUnavailableError(error?.message || 'OCR failed');
  }
}

export async function analyzeImage({ buffer, language = 'en', detail = 'simple' }) {
  const extractedText = await extractText(buffer);
  const result = await analyzeText({ text: extractedText, language, detail, inputType: 'image' });
  const evidence = result.analysis.detectedSignals
    .map((signal) => signal.evidence)
    .filter((value) => value && extractedText.includes(value));

  return {
    inputType: 'image',
    inputHash: result.inputHash,
    extractedText,
    suspiciousPhrases: [...new Set(evidence)].slice(0, 12),
    analysis: result.analysis,
    ocrStatus: 'available',
  };
}
