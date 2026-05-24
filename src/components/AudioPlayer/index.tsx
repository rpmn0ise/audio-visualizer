'use client';

import React, { useState, useCallback, useRef } from 'react';
import { useAudioAnalyzer } from '@/hooks/useAudioAnalyzer';
import { VisualizerCanvas } from '@/components/VisualizerCanvas';
import { ControlsPanel } from '@/components/ControlsPanel';
import type { ColorScheme, ThemeMode, VisualizationMode } from '@/types';

export function AudioPlayer() {
  const analyzer = useAudioAnalyzer();
  const [mode, setMode] = useState<VisualizationMode>('combined');
  const [colorScheme, setColorScheme] = useState<ColorScheme>('cyan');
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const handleFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) {
      await wrapperRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  React.useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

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
        {/* Canvas */}
        <div className="canvas-wrapper">
          <VisualizerCanvas
            analyzer={analyzer}
            mode={mode}
            colorScheme={colorScheme}
            theme={theme}
          />
          {/* Overlay: drop hint */}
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

        {/* Controls */}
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
