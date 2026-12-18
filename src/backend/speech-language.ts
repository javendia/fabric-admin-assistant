
import nspell from "nspell";
import englishDictionary from "dictionary-en";
import spanishDictionary from "dictionary-es";
import { logger } from "./logger.js";

export interface SpeechSegment {
  language: "es" | "en";
  text: string;
}

const englishSpell = nspell(englishDictionary);
const spanishSpell = nspell(spanishDictionary);

function classifyWord(word: string): "es" | "en" {
  const normalized = word.normalize("NFC");
  const lowerCase = normalized.toLocaleLowerCase("es-ES");

  // Acronyms and camel-case identifiers are treated as English.
  if (
    (normalized.length > 1 && normalized === normalized.toUpperCase()) ||
    /[a-záéíóúñ][A-Z]/.test(normalized)
  ) {
    return "en";
  }

  const isSpanish = spanishSpell.correct(lowerCase);
  const isEnglish = englishSpell.correct(lowerCase);

  // Prefer Spanish when a word exists in both dictionaries.
  if (isSpanish) {
    return "es";
  }

  if (isEnglish) {
    return "en";
  }

  // Unknown technical terms are treated as English.
  return "en";
}

function appendSegment(
  segments: SpeechSegment[],
  language: "es" | "en",
  text: string
): void {
  if (!text) {
    return;
  }

  const previous = segments[segments.length - 1];

  if (previous && previous.language === language) {
    previous.text += text;
    return;
  }

  segments.push({ language, text });
}

export async function classifySpeechLanguage(
  text: string
): Promise<SpeechSegment[]> {
  if (!text) {
    return [];
  }

  const segments: SpeechSegment[] = [];
  const tokens = text.match(
    /[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*|[^\p{L}\p{M}]+/gu
  ) ?? [];

  let currentLanguage: "es" | "en" = "es";

  for (const token of tokens) {
    if (/^[\p{L}\p{M}]/u.test(token)) {
      currentLanguage = classifyWord(token);
    }

    appendSegment(segments, currentLanguage, token);
  }

  logger.info("speech.language.classified", {
    segments: segments.length,
    languages: [...new Set(
      segments.map(segment => segment.language)
    )]
  });

  return segments;
}
