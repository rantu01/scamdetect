// AI Document Translator (Bangla↔English) - Public service
// Uses the existing AI provider seam for translation.

import { requestAiAssessment } from '@/lib/analysis/ai-provider';

const LANGUAGE_NAMES = {
  en: 'English',
  bn: 'Bengali (বাংলা)',
};

export function getSupportedLanguages() {
  return [
    { code: 'en', name: 'English', native: 'English' },
    { code: 'bn', name: 'Bengali', native: 'বাংলা' },
  ];
}

export async function translateText(text, sourceLang, targetLang) {
  if (!text || !text.trim()) {
    throw new Error('Text is required for translation');
  }

  const sourceName = LANGUAGE_NAMES[sourceLang] || sourceLang;
  const targetName = LANGUAGE_NAMES[targetLang] || targetLang;

  // Use the existing AI provider for translation
  const aiResult = await requestAiAssessment({
    text: `Translate the following text from ${sourceName} to ${targetName}. 
Return ONLY the translated text, no explanations, no markdown, no quotes:

${text}`,
    language: targetLang,
    context: { inputType: 'text', category: 'translation' },
  });

  if (aiResult.status === 'available' && aiResult.assessment?.summary) {
    return {
      translatedText: aiResult.assessment.summary,
      sourceLang,
      targetLang,
      aiPowered: true,
      model: aiResult.assessment.model,
    };
  }

  // Fallback: simple phrase-based translation for common phrases
  const fallback = simpleTranslate(text, sourceLang, targetLang);
  return {
    translatedText: fallback,
    sourceLang,
    targetLang,
    aiPowered: false,
    note: 'AI translation unavailable. Using basic phrase dictionary.',
  };
}

function simpleTranslate(text, sourceLang, targetLang) {
  const dictionary = {
    en_to_bn: {
      'hello': 'নমস্কার',
      'thank you': 'ধন্যবাদ',
      'yes': 'হ্যাঁ',
      'no': 'না',
      'please': 'দয়া করে',
      'sorry': 'ক্ষমা করুন',
      'good morning': 'শুভ সকাল',
      'good night': 'শুভ রাত্রি',
      'I am fine': 'আমি ভালো আছি',
      'What is your name?': 'আপনার নাম কী?',
      'Where is the bank?': 'ব্যাংকটা কোথায়?',
      'How much?': 'কত টাকা?',
      'Emergency': 'জরুরি',
      'Help': 'সহায়তা',
      'Stop': 'আগুন',
      'Document': 'নথি',
      'Agreement': 'চুক্তি',
    },
    bn_to_en: {
      'নমস্কার': 'Hello',
      'ধন্যবাদ': 'Thank you',
      'হ্যাঁ': 'Yes',
      'না': 'No',
      'দয়া করে': 'Please',
      'क्षमा করুন': 'Sorry',
      'শুভ সকাল': 'Good morning',
      'শুভ রাত্রি': 'Good night',
      'আমি ভালো আছি': 'I am fine',
      'আপনার নাম কী?': 'What is your name?',
      'ব্যাংকটা কোথায়?': 'Where is the bank?',
      'কত টাকা?': 'How much?',
      'জরুরি': 'Emergency',
      'সহায়তা': 'Help',
      'নথি': 'Document',
      'চুক্তি': 'Agreement',
    },
  };

  const dict = sourceLang === 'en' && targetLang === 'bn' ? dictionary.en_to_bn : dictionary.bn_to_en;
  const lower = text.trim().toLowerCase();
  return dict[lower] || text;
}
