'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AnalyzerState,
  UseAudioAnalyzerReturn,
} from '@/types';

// ─── Constants ────────────────────────────────────────────────────────────────
const FFT_SIZE = 2048;
const SMOOTHING = 0.8;
const TICK_INTERVAL = 1000 / 60; // target 60 fps for state sync (canvas runs its own rAF)

// ─── Helpers ──────────────────────────────────────────────────────────────────
function computeBand(
  data: Uint8Array<ArrayBuffer>,
  startBin: number,
  endBin: number,
): number {
  let sum = 0;
  const count = endBin - startBin;
  for (let i = startBin; i < endBin; i++) sum += data[i];
  return sum / (count * 255);
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useAudioAnalyzer(): UseAudioAnalyzerReturn {
  // ── Audio graph refs (never trigger re-render) ─────────────────────────────
  const ctxRef = useRef<AudioContext | null>(null);
  const analyzerRef = useRef<AnalyserNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sourceRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const startedAtRef = useRef<number>(0); // AudioContext time when last play() was called
  const offsetRef = useRef<number>(0);    // seek offset in seconds
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Data arrays (mutated in place, shared with canvas via ref) ──────────────
  const freqDataRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(FFT_SIZE / 2) as Uint8Array<ArrayBuffer>);
  const waveDataRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(FFT_SIZE) as Uint8Array<ArrayBuffer>);

  // ── React state (UI layer only) ────────────────────────────────────────────
  const [state, setState] = useState<AnalyzerState>({
    isActive: false,
    isPlaying: false,
    audioSource: 'none',
    frequencyData: freqDataRef.current,
    waveformData: waveDataRef.current,
    volume: 0.8,
    bassLevel: 0,
    midLevel: 0,
    highLevel: 0,
    currentTime: 0,
    duration: 0,
  });

  // ─── Tear-down helper ──────────────────────────────────────────────────────
  const tearDownSource = useCallback(() => {
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch { /* already stopped */ }
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  // ─── Init / ensure AudioContext ────────────────────────────────────────────
  const ensureContext = useCallback(() => {
    if (!ctxRef.current || ctxRef.current.state === 'closed') {
      const ctx = new AudioContext();
      const analyzer = ctx.createAnalyser();
      analyzer.fftSize = FFT_SIZE;
      analyzer.smoothingTimeConstant = SMOOTHING;

      const gain = ctx.createGain();
      gain.gain.value = 0.8;

      analyzer.connect(gain);
      gain.connect(ctx.destination);

      ctxRef.current = ctx;
      analyzerRef.current = analyzer;
      gainRef.current = gain;

      freqDataRef.current = new Uint8Array(analyzer.frequencyBinCount) as Uint8Array<ArrayBuffer>;
      waveDataRef.current = new Uint8Array(analyzer.fftSize) as Uint8Array<ArrayBuffer>;
    }
    return {
      ctx: ctxRef.current!,
      analyzer: analyzerRef.current!,
      gain: gainRef.current!,
    };
  }, []);

  // ─── Tick: update state from analyzer data ─────────────────────────────────
  const startTick = useCallback(() => {
    if (tickRef.current) clearInterval(tickRef.current);

    tickRef.current = setInterval(() => {
      const analyzer = analyzerRef.current;
      const ctx = ctxRef.current;
      if (!analyzer || !ctx) return;

      analyzer.getByteFrequencyData(freqDataRef.current);
      analyzer.getByteTimeDomainData(waveDataRef.current);

      const binCount = analyzer.frequencyBinCount;
      // Frequency bands: bass 0–200 Hz, mid 200–4k Hz, high 4k–20k Hz
      // Approximate bin indices (44100 Hz sample rate, FFT 2048)
      const bassEnd = Math.floor((200 / (ctx.sampleRate / 2)) * binCount);
      const midEnd = Math.floor((4000 / (ctx.sampleRate / 2)) * binCount);

      const bassLevel = computeBand(freqDataRef.current, 0, bassEnd);
      const midLevel = computeBand(freqDataRef.current, bassEnd, midEnd);
      const highLevel = computeBand(freqDataRef.current, midEnd, binCount);

      const currentTime =
        audioBufferRef.current && startedAtRef.current > 0
          ? Math.min(
              offsetRef.current + (ctx.currentTime - startedAtRef.current),
              audioBufferRef.current.duration,
            )
          : 0;

      setState((prev) => ({
        ...prev,
        frequencyData: freqDataRef.current,
        waveformData: waveDataRef.current,
        bassLevel,
        midLevel,
        highLevel,
        currentTime,
        duration: audioBufferRef.current?.duration ?? 0,
      }));
    }, TICK_INTERVAL);
  }, []);

  const stopTick = useCallback(() => {
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
  }, []);

  // ─── Load file ────────────────────────────────────────────────────────────
  const loadFile = useCallback(
    async (file: File) => {
      tearDownSource();
      stopTick();
      const { ctx, analyzer } = ensureContext();

      const arrayBuffer = await file.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
      audioBufferRef.current = audioBuffer;
      offsetRef.current = 0;

      setState((prev) => ({
        ...prev,
        isActive: true,
        isPlaying: false,
        audioSource: 'file',
        duration: audioBuffer.duration,
        currentTime: 0,
      }));

      // Auto-play after load
      const bufferSource = ctx.createBufferSource();
      bufferSource.buffer = audioBuffer;
      bufferSource.connect(analyzer);
      bufferSource.start(0);
      startedAtRef.current = ctx.currentTime;
      sourceRef.current = bufferSource;

      bufferSource.onended = () => {
        setState((prev) => ({ ...prev, isPlaying: false }));
        stopTick();
      };

      setState((prev) => ({ ...prev, isPlaying: true }));
      startTick();
    },
    [ensureContext, tearDownSource, startTick, stopTick],
  );

  // ─── Start microphone ──────────────────────────────────────────────────────
  const startMicrophone = useCallback(async () => {
    tearDownSource();
    stopTick();
    const { analyzer } = ensureContext();

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    streamRef.current = stream;

    const micSource = ctxRef.current!.createMediaStreamSource(stream);
    micSource.connect(analyzer);
    sourceRef.current = micSource as unknown as AudioBufferSourceNode;
    audioBufferRef.current = null;

    setState((prev) => ({
      ...prev,
      isActive: true,
      isPlaying: true,
      audioSource: 'microphone',
      duration: 0,
      currentTime: 0,
    }));
    startTick();
  }, [ensureContext, tearDownSource, startTick, stopTick]);

  // ─── Play / Pause ──────────────────────────────────────────────────────────
  const play = useCallback(() => {
    const ctx = ctxRef.current;
    const analyzer = analyzerRef.current;
    const buffer = audioBufferRef.current;
    if (!ctx || !analyzer || !buffer) return;

    if (ctx.state === 'suspended') ctx.resume();

    tearDownSource();

    const bufferSource = ctx.createBufferSource();
    bufferSource.buffer = buffer;
    bufferSource.connect(analyzer);
    bufferSource.start(0, offsetRef.current);
    startedAtRef.current = ctx.currentTime;
    sourceRef.current = bufferSource;

    bufferSource.onended = () => {
      setState((prev) => ({ ...prev, isPlaying: false }));
      stopTick();
    };

    setState((prev) => ({ ...prev, isPlaying: true }));
    startTick();
  }, [tearDownSource, startTick, stopTick]);

  const pause = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;

    // Capture current position before stopping
    if (startedAtRef.current > 0) {
      offsetRef.current += ctx.currentTime - startedAtRef.current;
      startedAtRef.current = 0;
    }

    tearDownSource();
    stopTick();
    setState((prev) => ({ ...prev, isPlaying: false }));
  }, [tearDownSource, stopTick]);

  const stop = useCallback(() => {
    tearDownSource();
    stopTick();
    offsetRef.current = 0;
    startedAtRef.current = 0;
    setState((prev) => ({
      ...prev,
      isPlaying: false,
      currentTime: 0,
      bassLevel: 0,
      midLevel: 0,
      highLevel: 0,
    }));
  }, [tearDownSource, stopTick]);

  // ─── Volume ────────────────────────────────────────────────────────────────
  const setVolume = useCallback((v: number) => {
    if (gainRef.current) gainRef.current.gain.value = v;
    setState((prev) => ({ ...prev, volume: v }));
  }, []);

  // ─── Seek ─────────────────────────────────────────────────────────────────
  const seek = useCallback(
    (time: number) => {
      offsetRef.current = time;
      const wasPlaying = state.isPlaying;
      if (wasPlaying) {
        tearDownSource();
        play();
      }
    },
    [state.isPlaying, tearDownSource, play],
  );

  // ─── Destroy ──────────────────────────────────────────────────────────────
  const destroy = useCallback(() => {
    tearDownSource();
    stopTick();
    ctxRef.current?.close();
    ctxRef.current = null;
    setState((prev) => ({
      ...prev,
      isActive: false,
      isPlaying: false,
      audioSource: 'none',
    }));
  }, [tearDownSource, stopTick]);

  // ─── Cleanup on unmount ───────────────────────────────────────────────────
  useEffect(() => () => { destroy(); }, [destroy]);

  return {
    ...state,
    loadFile,
    startMicrophone,
    play,
    pause,
    stop,
    setVolume,
    seek,
    destroy,
  };
}
