import { useCallback, useEffect, useRef, useState } from "react";
import {
  ApiResponseError,
  ensureApiSuccess,
  getUserMessage
} from "../http.js";
import { encodeWav } from "../audio.js";
import { USER_MESSAGES } from "../messages.js";
import type { AssistantState } from "../types.js";

const SILENCE_DURATION = 600;
const SPEECH_TIMEOUT = 10000;
const MAX_RECORDING_DURATION = 20000;
const SPEECH_THRESHOLD = 0.015;

export function useVoiceAssistant() {
  const [assistantState, setAssistantState] = useState<AssistantState>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const activeRef = useRef(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const chunksRef = useRef<Float32Array[]>([]);
  const recordingRef = useRef(false);
  const speechDetectedRef = useRef(false);
  const speechStartRef = useRef(0);
  const silenceStartRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopCapture = useCallback(() => {
    recordingRef.current = false;
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    sourceRef.current?.disconnect();
    sourceRef.current = null;
  }, []);

  const closeMicrophone = useCallback(() => {
    stopCapture();
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    if (audioContextRef.current) {
      void audioContextRef.current.close();
      audioContextRef.current = null;
    }
  }, [stopCapture]);

  const startListening = useCallback(async () => {
    if (!activeRef.current) return;
    try {
      setErrorMessage("");
      setAssistantState("listening");
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      if (!activeRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      streamRef.current = stream;
      const context = new AudioContext();
      audioContextRef.current = context;
      if (context.state === "suspended") await context.resume();

      const source = context.createMediaStreamSource(stream);
      const processor = context.createScriptProcessor(4096, 1, 1);
      sourceRef.current = source;
      processorRef.current = processor;
      chunksRef.current = [];
      recordingRef.current = true;
      speechDetectedRef.current = false;
      speechStartRef.current = Date.now();
      silenceStartRef.current = null;

      processor.onaudioprocess = event => {
        if (!recordingRef.current) return;
        const input = event.inputBuffer.getChannelData(0);
        chunksRef.current.push(new Float32Array(input));
        let energy = 0;
        for (let i = 0; i < input.length; i++) energy += input[i] * input[i];
        const rms = Math.sqrt(energy / input.length);
        const now = Date.now();

        if (rms > SPEECH_THRESHOLD) {
          speechDetectedRef.current = true;
          silenceStartRef.current = null;
        } else if (speechDetectedRef.current) {
          if (silenceStartRef.current === null) silenceStartRef.current = now;
          if (now - silenceStartRef.current >= SILENCE_DURATION) {
            void finishRecording();
          }
        }

        if (
          !speechDetectedRef.current &&
          now - speechStartRef.current >= SPEECH_TIMEOUT
        ) {
          void finishRecording();
        }
        if (now - speechStartRef.current >= MAX_RECORDING_DURATION) {
          void finishRecording();
        }
      };
      source.connect(processor);
      processor.connect(context.destination);
    } catch {
      closeMicrophone();
      setAssistantState("idle");
      setErrorMessage(USER_MESSAGES.microphoneAccessFailed);
    }
  }, [closeMicrophone]);

  const processAudio = useCallback(async (blob: Blob) => {
    try {
      setAssistantState("thinking");
      const recognitionResponse = await fetch("/api/speech/recognize", {
        method: "POST",
        headers: { "Content-Type": "audio/wav" },
        body: blob
      });
      await ensureApiSuccess(
        recognitionResponse,
        USER_MESSAGES.speechRecognitionFailed
      );
      const recognitionData = await recognitionResponse.json();
      const prompt = recognitionData.text?.trim();

      if (!prompt) {
        if (activeRef.current) await startListening();
        return;
      }

      const copilotResponse = await fetch("/api/copilot/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt })
      });
      await ensureApiSuccess(
        copilotResponse,
        USER_MESSAGES.copilotRequestFailed
      );
      const copilotData = await copilotResponse.json();
      if (!copilotData.audio) {
        throw new ApiResponseError(USER_MESSAGES.audioResponseMissing);
      }

      setAssistantState("speaking");
      const audio = new Audio(`data:audio/mpeg;base64,${copilotData.audio}`);
      audioRef.current = audio;
      audio.onended = () => {
        audioRef.current = null;
        if (activeRef.current) void startListening();
        else setAssistantState("idle");
      };
      audio.onerror = () => {
        audioRef.current = null;
        setErrorMessage(USER_MESSAGES.audioPlaybackFailed);
        if (activeRef.current) void startListening();
      };
      await audio.play();
    } catch (error) {
      setErrorMessage(getUserMessage(error, USER_MESSAGES.voiceProcessingFailed));
      if (activeRef.current) await startListening();
      else setAssistantState("idle");
    }
  }, [startListening]);

  const finishRecording = useCallback(async () => {
    if (!recordingRef.current) return;
    recordingRef.current = false;
    const context = audioContextRef.current;
    const chunks = chunksRef.current;
    stopCapture();

    if (!speechDetectedRef.current || !context || chunks.length === 0) {
      closeMicrophone();
      if (activeRef.current) await startListening();
      else setAssistantState("idle");
      return;
    }

    const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const samples = new Float32Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      samples.set(chunk, offset);
      offset += chunk.length;
    }
    const wav = encodeWav(samples, context.sampleRate);
    closeMicrophone();
    await processAudio(wav);
  }, [closeMicrophone, processAudio, startListening, stopCapture]);

  const toggleAssistant = useCallback(async () => {
    if (activeRef.current) {
      activeRef.current = false;
      closeMicrophone();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setAssistantState("idle");
      return;
    }
    activeRef.current = true;
    await startListening();
  }, [closeMicrophone, startListening]);

  useEffect(() => {
    return () => {
      activeRef.current = false;
      closeMicrophone();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [closeMicrophone]);

  return { assistantState, errorMessage, toggleAssistant };
}
