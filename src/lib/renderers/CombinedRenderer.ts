import type { DrawContext, VisualizerRenderer } from '@/types';
import { BarsRenderer } from './BarsRenderer';
import { WaveformRenderer } from './WaveformRenderer';
import { CircleRenderer } from './CircleRenderer';

export class CombinedRenderer implements VisualizerRenderer {
  // ── FIX 3 : vue combinée mieux espacée ────────────────────────────────────
  // Avant : waveform 0→40%, bars 50→100%, circle centré sur tout le canvas
  //         → les 3 éléments se chevauchaient et le circle écrasait bars+wave
  //
  // Après : layout en 3 zones avec padding + le circle est dans sa propre zone
  //
  //   ┌────────────────────────────────┐  0%
  //   │  WAVEFORM  (zone 0→32%)        │
  //   ├────────────────────────────────┤  32%  ← séparateur
  //   │                                │
  //   │  CIRCLE    (zone 30→70%)       │
  //   │                                │
  //   ├────────────────────────────────┤  68%  ← séparateur
  //   │  BARS      (zone 68→100%)      │
  //   └────────────────────────────────┘  100%

  private bars    = new BarsRenderer(0.9);  // 0.9 → barres un peu moins hautes en combined
  private waveform = new WaveformRenderer();
  private circle   = new CircleRenderer();

  draw(context: DrawContext): void {
    const { ctx, width, height } = context;

    const WAVE_H    = 0.28;  // 28% du haut pour la waveform
    const BARS_TOP  = 0.70;  // les barres commencent à 70%
    const BARS_H    = 1 - BARS_TOP;
    const CIRCLE_CY = 0.49;  // centre vertical du cercle (légèrement au-dessus du milieu)

    // ── Waveform (zone haute) ─────────────────────────────────────────────────
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, height * WAVE_H);
    ctx.clip();
    this.waveform.draw({ ...context, height: height * WAVE_H });
    ctx.restore();

    // ── Séparateur horizontal subtil ──────────────────────────────────────────
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.moveTo(0, height * WAVE_H);
    ctx.lineTo(width, height * WAVE_H);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, height * BARS_TOP);
    ctx.lineTo(width, height * BARS_TOP);
    ctx.stroke();
    ctx.setLineDash([]);

    // ── Bars (zone basse) ─────────────────────────────────────────────────────
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, height * BARS_TOP, width, height * BARS_H);
    ctx.clip();
    ctx.translate(0, height * BARS_TOP);
    this.bars.draw({ ...context, height: height * BARS_H });
    ctx.restore();

    // ── Circle (zone centrale, centré verticalement dans la zone médiane) ─────
    ctx.save();
    // On translate le repère pour que le cercle soit centré dans sa zone
    const circleCY = height * CIRCLE_CY;
    const circleCX = width / 2;
    ctx.translate(circleCX - width / 2, circleCY - height / 2);
    this.circle.draw(context);
    ctx.restore();
  }
}
