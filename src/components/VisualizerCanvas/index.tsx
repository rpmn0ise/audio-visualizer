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

  // Swap renderer when mode changes
  useEffect(() => {
    rendererRef.current = createRenderer(mode);
  }, [mode]);

  // ── Resize: lit les dimensions du parent, pas du canvas lui-même ────────────
  // Le canvas en CSS occupe 100%/100% du parent mais ses attributs width/height
  // valent 300×150 par défaut jusqu'au premier resize.
  // On utilise le wrapper (parentElement) comme référence de taille, et on
  // évite de re-scaler le contexte de manière cumulative en créant un nouveau
  // contexte à chaque resize (via canvas.width = ... qui reset le ctx).
  const resize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = window.devicePixelRatio || 1;
    const w = parent.clientWidth;
    const h = parent.clientHeight;

    // Assigner width/height reset automatiquement le contexte canvas (pas de scale cumulatif)
    canvas.width  = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    // Re-scale une seule fois après le reset
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
  }, []);

  // Premier resize après montage + ResizeObserver pour réagir au layout flex
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // ResizeObserver est plus fiable que window resize pour les layouts flex/grid
    const ro = new ResizeObserver(() => resize());
    const parent = canvas.parentElement;
    if (parent) ro.observe(parent);

    // Fallback initial (nécessaire car rO fire async)
    resize();

    return () => ro.disconnect();
  }, [resize]);

  // ── Animation loop ──────────────────────────────────────────────────────────
  // On relit canvas.width/height à chaque frame pour avoir toujours les vraies
  // dimensions physiques, même après un resize en cours de route.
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

      const dpr   = window.devicePixelRatio || 1;
      // Dimensions logiques (CSS pixels) = dimensions physiques / DPR
      const displayW = canvas.width  / dpr;
      const displayH = canvas.height / dpr;

      // Si le canvas n'est pas encore dimensionné, on attend
      if (displayW < 2 || displayH < 2) return;

      const colors = getSchemeColors(colorScheme, theme);
      ctx2d.fillStyle = colors.bg + 'ee';
      ctx2d.fillRect(0, 0, displayW, displayH);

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
  }, [analyzer, colorScheme, theme]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ display: 'block', width: '100%', height: '100%' }}
    />
  );
}

// ─── Idle state ───────────────────────────────────────────────────────────────
function drawIdleState(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  gridColor: string,
  accentColor: string,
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
