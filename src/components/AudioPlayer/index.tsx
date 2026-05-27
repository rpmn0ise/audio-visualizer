'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useAudioAnalyzer } from '@/hooks/useAudioAnalyzer';
import { useBpmDetector } from '@/hooks/useBpmDetector';
import { VisualizerCanvas } from '@/components/VisualizerCanvas';
import { ControlsPanel } from '@/components/ControlsPanel';
import type { ColorScheme, ThemeMode, VisualizationMode } from '@/types';

export function AudioPlayer() {
  const analyzer = useAudioAnalyzer();
  const { processBass, reset: resetBpm } = useBpmDetector();
  const [mode, setMode] = useState<VisualizationMode>('combined');
  const [colorScheme, setColorScheme] = useState<ColorScheme>('cyan');
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [bpm, setBpm] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // ── BPM tick : on alimente le détecteur à chaque update de bassLevel ────────
  useEffect(() => {
    if (!analyzer.isActive || !analyzer.isPlaying) return;
    const detected = processBass(analyzer.bassLevel);
    if (detected > 0) setBpm(detected);
  }, [analyzer.bassLevel, analyzer.isActive, analyzer.isPlaying, processBass]);

  // Reset BPM quand on change de source
  useEffect(() => {
    resetBpm();
    setBpm(0);
  }, [analyzer.audioSource, resetBpm]);

  const handleFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) {
      await wrapperRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  // ── Raccourcis clavier ────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ignorer si focus dans un input
      if (e.target instanceof HTMLInputElement) return;
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          if (analyzer.isPlaying) analyzer.pause();
          else analyzer.play();
          break;
        case 'KeyF':
          handleFullscreen();
          break;
        case 'Digit1': setMode('bars');     break;
        case 'Digit2': setMode('waveform'); break;
        case 'Digit3': setMode('circle');   break;
        case 'Digit4': setMode('combined'); break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [analyzer, handleFullscreen]);

  return (
    <div
      ref={wrapperRef}
      className={`player-wrapper ${theme}`}
      data-fullscreen={isFullscreen}
    >
      {/* Header */}
      <header className="player-header">
        <div className="logo">
          <span className="logo-bracket">[</span>
          AV
          <span className="logo-bracket">]</span>
        </div>
        <span className="logo-sub">AUDIO VISUALIZER</span>

        {/* ── BPM display ── */}
        <div className={`bpm-display ${bpm > 0 ? 'bpm-active' : ''}`}>
          <span className="bpm-value">{bpm > 0 ? bpm : '---'}</span>
          <span className="bpm-label">BPM</span>
        </div>

        <div className="header-status">
          <span className={`status-dot ${analyzer.isPlaying ? 'status-live' : ''}`} />
          <span className="status-text">
            {analyzer.audioSource === 'none'
              ? 'STANDBY'
              : analyzer.isPlaying
              ? analyzer.audioSource === 'microphone'
                ? 'LIVE · MIC'
                : 'PLAYING'
              : 'PAUSED'}
          </span>
        </div>
      </header>

      {/* Main layout */}
      <main className="player-main">
        <div className="canvas-wrapper">
          <VisualizerCanvas
            analyzer={analyzer}
            mode={mode}
            colorScheme={colorScheme}
            theme={theme}
          />
          {!analyzer.isActive && (
            <div className="canvas-overlay">
              <div className="drop-hint">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                  <path d="M9 19V6l12-3v13M9 19c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm12-3c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2z"/>
                </svg>
                <p>DROP AUDIO FILE</p>
                <p className="drop-hint-sub">or use the controls below</p>
              </div>
            </div>
          )}
        </div>

        <aside className="controls-wrapper">
          <ControlsPanel
            analyzer={analyzer}
            mode={mode}
            setMode={setMode}
            colorScheme={colorScheme}
            setColorScheme={setColorScheme}
            theme={theme}
            setTheme={setTheme}
            isFullscreen={isFullscreen}
            onFullscreen={handleFullscreen}
          />
        </aside>
      </main>
    </div>
  );
}
