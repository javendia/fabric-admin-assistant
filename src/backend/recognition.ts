
import * as sdk from "microsoft-cognitiveservices-speech-sdk";
import { logger } from "./logger.js";

const speechKey = process.env.AZURE_SPEECH_KEY;
const speechRegion = process.env.AZURE_SPEECH_REGION;

if (!speechKey || !speechRegion) {
  throw new Error("Azure Speech configuration is missing");
}

const speechConfig = sdk.SpeechConfig.fromSubscription(
  speechKey,
  speechRegion
);

speechConfig.speechRecognitionLanguage = "es-ES";

export function recognizeSpeech(audio: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    let recognizer: sdk.SpeechRecognizer | undefined;

    try {
      if (
        audio.length < 44 ||
        audio.toString("ascii", 0, 4) !== "RIFF" ||
        audio.toString("ascii", 8, 12) !== "WAVE"
      ) {
        reject(new Error("Invalid WAV audio format"));
        return;
      }

      const sampleRate = audio.readUInt32LE(24);
      const bitsPerSample = audio.readUInt16LE(34);
      const channels = audio.readUInt16LE(22);

      const pcmAudio = audio.subarray(44);

      logger.info("speech.audio.received", {
        wavBytes: audio.length,
        pcmBytes: pcmAudio.length,
        durationSeconds: Number(
          (pcmAudio.length / (sampleRate * channels * bitsPerSample / 8)).toFixed(2)
        ),
        sampleRate,
        bitsPerSample,
        channels
      });

      const pushStream = sdk.AudioInputStream.createPushStream(
        sdk.AudioStreamFormat.getWaveFormatPCM(
          sampleRate,
          bitsPerSample,
          channels
        )
      );

      pushStream.write(pcmAudio);
      pushStream.close();

      const audioConfig = sdk.AudioConfig.fromStreamInput(pushStream);

      recognizer = new sdk.SpeechRecognizer(
        speechConfig,
        audioConfig
      );

      recognizer.recognizeOnceAsync(
        result => {
          logger.info("speech.azure.result", {
            reason: result.reason
          });

          recognizer?.close();

          if (result.reason === sdk.ResultReason.RecognizedSpeech) {
            resolve(result.text);
            return;
          }

          if (result.reason === sdk.ResultReason.NoMatch) {
            resolve("");
            return;
          }

          reject(
            new Error(
              result.errorDetails || "Speech recognition failed"
            )
          );
        },
        error => {
          recognizer?.close();
          reject(error);
        }
      );
    } catch (error) {
      recognizer?.close();
      reject(error);
    }
  });
}
