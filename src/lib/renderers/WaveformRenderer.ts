import type { DrawContext, VisualizerRenderer } from '@/types';
import { getSchemeColors } from '@/lib/colors';

export class WaveformRenderer implements VisualizerRenderer {
  // smoothedWave : lissage inter-frame pour éviter les sauts brusques
  private smoothed: Float32Array | null = null;
  private readonly SMOOTH = 0.55; // 0 = pas de lissage, 1 = figé

  draw({ ctx, width, height, waveformData, bassLevel, colorScheme, theme }: DrawContext): void {
    const colors = getSchemeColors(colorScheme, theme);
    const midY = height / 2;
    const len = waveformData.length;
    const sliceWidth = width / len;

    // ── Initialisation du buffer de lissage ───────────────────────────────────
    if (!this.smoothed || this.smoothed.length !== len) {
      this.smoothed = new Float32Array(len);
    }

    // ── Lissage temporel (lerp frame-to-frame) + réduction d'amplitude ────────
    // Le signal waveform brut peut atteindre ±1.0 (pleine échelle).
    // On le réduit à ±0.38 de la demi-hauteur pour que la waveform reste propre
    // même sur des sons forts. On lisse aussi spatialement sur 3 échantillons.
    const AMP = 0.38;

    for (let i = 0; i < len; i++) {
      const raw = (waveformData[i] / 128.0) - 1.0;
      this.smoothed[i] = this.smoothed[i] * this.SMOOTH + raw * (1 - this.SMOOTH);
    }

    const buildPath = () => {
      ctx.beginPath();
      for (let i = 0; i < len; i++) {
        // Lissage spatial léger (moyenne sur 3 voisins)
        const prev = this.smoothed![Math.max(0, i - 1)];
        const curr = this.smoothed![i];
        const next = this.smoothed![Math.min(len - 1, i + 1)];
        const v = (prev + curr * 2 + next) / 4;

        const y = midY + v * midY * AMP;
        const x = i * sliceWidth;
        if (i === 0) { ctx.moveTo(x, y); } else { ctx.lineTo(x, y); }
      }
    };

    // ── Passe glow (large, douce) ─────────────────────────────────────────────
    ctx.shadowBlur = 15 + bassLevel * 20;
    ctx.shadowColor = colors.primary;
    ctx.strokeStyle = colors.glow;
    ctx.lineWidth = 4;
    buildPath();
    ctx.stroke();

    // ── Ligne principale ──────────────────────────────────────────────────────
    ctx.shadowBlur = 6;
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 1.5;
    buildPath();
    ctx.stroke();

    // ── Ligne centrale pointillée ─────────────────────────────────────────────
    ctx.shadowBlur = 0;
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 10]);
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(width, midY);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
