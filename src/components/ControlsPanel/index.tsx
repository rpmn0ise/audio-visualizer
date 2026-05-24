'use client';

import React, { useRef, useCallback } from 'react';
import type {
  ColorScheme,
  ThemeMode,
  VisualizationMode,
  UseAudioAnalyzerReturn,
} from '@/types';

interface ControlsPanelProps {
  analyzer: UseAudioAnalyzerReturn;
  mode: VisualizationMode;
  setMode: (m: VisualizationMode) => void;
  colorScheme: ColorScheme;
  setColorScheme: (c: ColorScheme) => void;
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  isFullscreen: boolean;
  onFullscreen: () => void;
}

const MODES: { value: VisualizationMode; label: string }[] = [
  { value: 'bars',     label: 'BARS'     },
  { value: 'waveform', label: 'WAVE'     },
  { value: 'circle',   label: 'PULSE'    },
  { value: 'combined', label: 'COMBINED' },
];

const SCHEMES: { value: ColorScheme; color: string }[] = [
  { value: 'cyan',   color: '#00f5ff' },
  { value: 'violet', color: '#c084fc' },
  { value: 'amber',  color: '#fbbf24' },
  { value: 'green',  color: '#4ade80' },
];

function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function ControlsPanel({
  analyzer,
  mode, setMode,
  colorScheme, setColorScheme,
  theme, setTheme,
  isFullscreen, onFullscreen,
}: ControlsPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) analyzer.loadFile(file);
      e.target.value = '';
    },
    [analyzer],
  );

  const handleMic = useCallback(() => {
    analyzer.startMicrophone();
  }, [analyzer]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files?.[0];
      if (file && file.type.startsWith('audio/')) analyzer.loadFile(file);
    },
    [analyzer],
  );

  const progress =
    analyzer.duration > 0 ? (analyzer.currentTime / analyzer.duration) * 100 : 0;

  return (
    <div className="controls-panel" onDrop={handleDrop} onDragOver={(e) => e.preventDefault()}>
      {/* ── Source row ────────────────────────────────────────────────────── */}
      <div className="controls-row">
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          onChange={handleFile}
          style={{ display: 'none' }}
        />
        <button
          className="btn btn-primary"
          onClick={() => fileInputRef.current?.click()}
          title="Load audio file (or drag & drop)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
          </svg>
          FILE
        </button>

        <button
          className={`btn ${analyzer.audioSource === 'microphone' ? 'btn-active' : 'btn-ghost'}`}
          onClick={handleMic}
          title="Use microphone"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/>
            <path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8"/>
          </svg>
          MIC
        </button>
      </div>

      {/* ── Transport row ─────────────────────────────────────────────────── */}
      <div className="controls-row">
        <button
          className="btn btn-ghost btn-icon"
          onClick={analyzer.isPlaying ? analyzer.pause : analyzer.play}
          disabled={!analyzer.isActive || analyzer.audioSource === 'microphone'}
        >
          {analyzer.isPlaying ? (
            <svg viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5,3 19,12 5,21"/>
            </svg>
          )}
        </button>

        <button
          className="btn btn-ghost btn-icon"
          onClick={analyzer.stop}
          disabled={!analyzer.isActive}
        >
          <svg viewBox="0 0 24 24" fill="currentColor">
            <rect x="4" y="4" width="16" height="16"/>
          </svg>
        </button>

        {/* Time display */}
        <span className="time-display">
          {formatTime(analyzer.currentTime)}
          {analyzer.duration > 0 && ` / ${formatTime(analyzer.duration)}`}
        </span>
      </div>

      {/* ── Progress bar ──────────────────────────────────────────────────── */}
      {analyzer.audioSource === 'file' && analyzer.duration > 0 && (
        <div className="progress-row">
          <input
            type="range"
            min={0}
            max={analyzer.duration}
            step={0.1}
            value={analyzer.currentTime}
            onChange={(e) => analyzer.seek(Number(e.target.value))}
            className="progress-slider"
          />
        </div>
      )}

      {/* ── Volume row ────────────────────────────────────────────────────── */}
      <div className="controls-row">
        <svg className="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14"/>
        </svg>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={analyzer.volume}
          onChange={(e) => analyzer.setVolume(Number(e.target.value))}
          className="volume-slider"
        />
        <span className="value-label">{Math.round(analyzer.volume * 100)}</span>
      </div>

      {/* ── Mode selector ─────────────────────────────────────────────────── */}
      <div className="controls-row mode-row">
        {MODES.map((m) => (
          <button
            key={m.value}
            className={`btn btn-mode ${mode === m.value ? 'btn-mode-active' : ''}`}
            onClick={() => setMode(m.value)}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* ── Color schemes ─────────────────────────────────────────────────── */}
      <div className="controls-row">
        <span className="label">COLOR</span>
        {SCHEMES.map((s) => (
          <button
            key={s.value}
            className={`color-dot ${colorScheme === s.value ? 'color-dot-active' : ''}`}
            style={{ '--dot-color': s.color } as React.CSSProperties}
            onClick={() => setColorScheme(s.value)}
            title={s.value}
          />
        ))}
      </div>

      {/* ── Theme + Fullscreen ────────────────────────────────────────────── */}
      <div className="controls-row">
        <button
          className={`btn btn-ghost btn-sm ${theme === 'ultra-dark' ? 'btn-active' : ''}`}
          onClick={() => setTheme(theme === 'dark' ? 'ultra-dark' : 'dark')}
        >
          {theme === 'ultra-dark' ? '⬛ VOID' : '🌑 DARK'}
        </button>

        <button className="btn btn-ghost btn-sm" onClick={onFullscreen}>
          {isFullscreen ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="icon-sm">
              <path d="M8 3v3a2 2 0 01-2 2H3m18 0h-3a2 2 0 01-2-2V3m0 18v-3a2 2 0 012-2h3M3 16h3a2 2 0 012 2v3"/>
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="icon-sm">
              <path d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/>
            </svg>
          )}
          {isFullscreen ? 'EXIT' : 'FULL'}
        </button>
      </div>

      {/* ── Level meters ──────────────────────────────────────────────────── */}
      <div className="level-meters">
        <LevelMeter label="BASS" value={analyzer.bassLevel} />
        <LevelMeter label="MID"  value={analyzer.midLevel}  />
        <LevelMeter label="HIGH" value={analyzer.highLevel} />
      </div>
    </div>
  );
}

function LevelMeter({ label, value }: { label: string; value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div className="level-meter">
      <span className="level-label">{label}</span>
      <div className="level-track">
        <div className="level-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="level-value">{pct}</span>
    </div>
  );
}
