import type { DrawContext, VisualizerRenderer } from '@/types';
import { getSchemeColors, glowAt } from '@/lib/colors';

const TWO_PI = Math.PI * 2;

export class CircleRenderer implements VisualizerRenderer {
  private phase = 0;

  draw({ ctx, width, height, frequencyData, bassLevel, midLevel, highLevel, colorScheme, theme, timestamp }: DrawContext): void {
    const colors = getSchemeColors(colorScheme, theme);
    const cx = width / 2;
    const cy = height / 2;

    // ── FIX DÉBORDEMENT ───────────────────────────────────────────────────────
    // Le rayon de base + l'amplitude max ne doit jamais dépasser 46% du min(W,H)
    // pour rester dans le canvas quelle que soit la proportion de la fenêtre.
    //
    // baseRadius + amplitude_max ≤ 0.46 * min(W,H)
    //   baseRadius * (1 + 1.4) ≤ 0.46 * min(W,H)
    //   baseRadius ≤ 0.46 / 2.4 * min(W,H) = 0.192 * min(W,H)
    //
    // On prend 0.18 pour avoir une marge confortable.
    const safeMax = Math.min(width, height) * 0.46;
    const baseRadius = Math.min(width, height) * 0.18;
    // L'amplitude est plafonnée pour que baseRadius + amp ≤ safeMax
    const maxAmp = safeMax - baseRadius;

    this.phase = (timestamp * 0.0008) % TWO_PI;

    const binCount = frequencyData.length;
    const usableBins = Math.floor(binCount * 0.7);
    const points = 360;

    // ── Ring réactive ─────────────────────────────────────────────────────────
    ctx.beginPath();
    for (let i = 0; i <= points; i++) {
      const angle = (i / points) * TWO_PI - Math.PI / 2;
      const idx = Math.floor((i / points) * usableBins);
      const v0 = frequencyData[Math.max(0, idx - 1)] / 255;
      const v1 = frequencyData[idx] / 255;
      const v2 = frequencyData[Math.min(usableBins - 1, idx + 1)] / 255;
      const raw = (v0 + v1 * 2 + v2) / 4;
      // pow(0.7) pour que les petites valeurs restent visibles
      // on multiplie par maxAmp au lieu d'une fraction fixe du baseRadius
      const amp = Math.pow(raw, 0.7) * maxAmp;
      const r = baseRadius + amp;
      ctx.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
    }
    ctx.closePath();
    ctx.shadowBlur = 20 + bassLevel * 40;
    ctx.shadowColor = colors.primary;
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // ── Rings concentriques bass-réactives ────────────────────────────────────
    const numRings = 4;
    for (let ri = 0; ri < numRings; ri++) {
      const fraction = 0.3 + ri * 0.16;
      // Pulse limité à baseRadius * fraction * 1.3 max pour éviter tout débordement
      const pulseRadius = Math.min(baseRadius * fraction * (1 + bassLevel * 0.5), safeMax * 0.85);
      const alpha = (0.15 + (1 - ri / numRings) * 0.45) * (0.4 + bassLevel * 0.6);

      ctx.beginPath();
      ctx.arc(cx, cy, pulseRadius, 0, TWO_PI);
      ctx.strokeStyle = glowAt(colors, alpha);
      ctx.shadowBlur = 10 + bassLevel * 18;
      ctx.shadowColor = colors.primary;
      ctx.lineWidth = 1 + (1 - ri / numRings) * 0.5;
      ctx.stroke();
    }

    // ── Spokes ────────────────────────────────────────────────────────────────
    const spokeCount = 8;
    for (let s = 0; s < spokeCount; s++) {
      const angle = (s / spokeCount) * TWO_PI + this.phase;
      const innerR = baseRadius * 0.18;
      const outerR = Math.min(baseRadius * (0.5 + midLevel * 0.25), baseRadius * 0.75);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
      ctx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR);
      ctx.strokeStyle = colors.secondary;
      ctx.globalAlpha = 0.5 + highLevel * 0.5;
      ctx.lineWidth = 1;
      ctx.shadowBlur = 5;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // ── Core dot ──────────────────────────────────────────────────────────────
    const coreSize = 4 + bassLevel * 14;
    const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreSize);
    coreGrad.addColorStop(0, colors.primary);
    coreGrad.addColorStop(0.5, glowAt(colors, 0.8));
    coreGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = coreGrad;
    ctx.shadowBlur = 35;
    ctx.shadowColor = colors.primary;
    ctx.beginPath();
    ctx.arc(cx, cy, coreSize, 0, TWO_PI);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}
