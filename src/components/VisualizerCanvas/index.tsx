'use client';

import React, { useEffect, useRef, useCallback } from 'react';
import type { ColorScheme, ThemeMode, VisualizationMode } from '@/types';
import type { UseAudioAnalyzerReturn } from '@/types';
import { createRenderer } from '@/lib/renderers';
import { getSchemeColors } from '@/lib/colors';

interface VisualizerCanvasProps {
  analyzer: UseAudioAnalyzerReturn;
  mode: VisualizationMode;
  colorScheme: ColorScheme;
  theme: ThemeMode;
  className?: string;
}

export function VisualizerCanvas({
  analyzer,
  mode,
  colorScheme,
  theme,
  className = '',
}: VisualizerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const rendererRef = useRef(createRenderer(mode));

  useEffect(() => {
    rendererRef.current = createRenderer(mode);
  }, [mode]);

  const resize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width  = Math.round(parent.clientWidth * dpr);
    canvas.height = Math.round(parent.clientHeight * dpr);
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => resize());
    const parent = canvas.parentElement;
    if (parent) ro.observe(parent);
    resize();
    return () => ro.disconnect();
  }, [resize]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    let lastTimestamp = 0;

    const loop = (timestamp: number) => {
      rafRef.current = requestAnimationFrame(loop);
      if (timestamp - lastTimestamp < 14) return;
      lastTimestamp = timestamp;

      const dpr      = window.devicePixelRatio || 1;
      const displayW = canvas.width  / dpr;
      const displayH = canvas.height / dpr;
      if (displayW < 2 || displayH < 2) return;

      const colors = getSchemeColors(colorScheme, theme);

      // ── TRAIL / PERSISTANCE ────────────────────────────────────────────────
      // Modes avec beaucoup de mouvement (circle, combined) → traîne longue
      // Modes plus statiques (bars, waveform) → effacement quasi-total
      const isCircleMode = mode === 'circle' || mode === 'combined';
      const trailAlpha = analyzer.isActive
        ? (isCircleMode ? 0.18 : 0.75)
        : 1.0; // idle : effacement complet

      ctx2d.fillStyle = colors.bg;
      ctx2d.globalAlpha = trailAlpha;
      ctx2d.fillRect(0, 0, displayW, displayH);
      ctx2d.globalAlpha = 1;

      if (!analyzer.isActive) {
        drawIdleState(ctx2d, displayW, displayH, colors.grid, colors.primary, timestamp);
        return;
      }

      rendererRef.current.draw({
        ctx: ctx2d,
        width: displayW,
        height: displayH,
        frequencyData: analyzer.frequencyData,
        waveformData:  analyzer.waveformData,
        bassLevel:     analyzer.bassLevel,
        midLevel:      analyzer.midLevel,
        highLevel:     analyzer.highLevel,
        colorScheme,
        theme,
        timestamp,
      });
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [analyzer, colorScheme, theme, mode]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ display: 'block', width: '100%', height: '100%' }}
    />
  );
}

function drawIdleState(
  ctx: CanvasRenderingContext2D,
  w: number, h: number,
  gridColor: string, accentColor: string,
  timestamp: number,
) {
  const spacing = 40;
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += spacing) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = 0; y <= h; y += spacing) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  const cx = w / 2;
  const cy = h / 2;
  const pulse = 0.5 + 0.5 * Math.sin(timestamp * 0.002);
  ctx.strokeStyle = accentColor;
  ctx.globalAlpha = 0.15 + pulse * 0.25;
  ctx.lineWidth = 1;
  for (let ring = 1; ring <= 3; ring++) {
    ctx.beginPath();
    ctx.arc(cx, cy, ring * 40 + pulse * 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.3 + pulse * 0.2;
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy); ctx.lineTo(cx + 20, cy);
  ctx.moveTo(cx, cy - 20); ctx.lineTo(cx, cy + 20);
  ctx.stroke();
  ctx.globalAlpha = 1;
}
