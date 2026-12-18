
import * as sdk from "microsoft-cognitiveservices-speech-sdk";
import type { SpeechSegment } from "./speech-language.js";

const speechKey = process.env.AZURE_SPEECH_KEY;
const speechRegion = process.env.AZURE_SPEECH_REGION;

if (!speechKey || !speechRegion) {
  throw new Error("Azure Speech configuration is missing");
}

const speechConfig = sdk.SpeechConfig.fromSubscription(
  speechKey,
  speechRegion
);

speechConfig.speechSynthesisOutputFormat =
  sdk.SpeechSynthesisOutputFormat.Audio16Khz32KBitRateMonoMp3;

const JARVIS_VOICE = "es-ES-TristanMultilingualNeural";

function prepareTextForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!?\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/(\*\*|__|~~|\*|_)(.*?)\1/g, "$2")
    .replace(/^\s{0,3}#{1,6}\s*|^\s*>\s?|^\s*[-+*]\s+|^\s*\d+[.)]\s+/gm, "")
    .replace(/^\s*([-*_]\s*){3,}$/gm, "")
    .replace(/\|/g, ", ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildSpeechSsml(segments: SpeechSegment[]): string {
  const spokenText = segments
    .filter(segment => segment.text.length > 0)
    .map(segment => {
      const escapedText = escapeXml(segment.text);

      if (segment.language === "en") {
        return `<lang xml:lang="en-GB">${escapedText}</lang>`;
      }

      return escapedText;
    })
    .join("");

  return `
    <speak version="1.0"
      xmlns="http://www.w3.org/2001/10/synthesis"
      xml:lang="es-ES">
      <voice name="${JARVIS_VOICE}">
        <prosody rate="-10%" pitch="-18%">
          ${spokenText}
        </prosody>
      </voice>
    </speak>
  `;
}

export function synthesizeSpeech(
  segments: SpeechSegment[]
): Promise<Buffer> {
  if (!segments.length) {
    return Promise.reject(
      new Error("No speech segments were provided.")
    );
  }

  return new Promise((resolve, reject) => {
    const synthesizer = new sdk.SpeechSynthesizer(speechConfig);

    synthesizer.speakSsmlAsync(
      buildSpeechSsml(segments),
      result => {
        synthesizer.close();

        if (result.reason === sdk.ResultReason.SynthesizingAudioCompleted) {
          resolve(Buffer.from(result.audioData));
          return;
        }

        reject(
          new Error(
            result.errorDetails || "Speech synthesis failed"
          )
        );
      },
      error => {
        synthesizer.close();
        reject(error);
      }
    );
  });
}

export { prepareTextForSpeech };
