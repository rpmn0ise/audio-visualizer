import type { DrawContext, VisualizerRenderer } from '@/types';
import { getSchemeColors, hexToRgb } from '@/lib/colors';

export class BarsRenderer implements VisualizerRenderer {
  // scaleFactor permet au CombinedRenderer de réduire l'amplitude des barres
  constructor(private readonly scaleFactor = 1) {}

  draw({ ctx, width, height, frequencyData, bassLevel, colorScheme, theme }: DrawContext): void {
    const colors = getSchemeColors(colorScheme, theme);
    const [pr, pg, pb] = hexToRgb(colors.primary);
    const [sr, sg, sb] = hexToRgb(colors.secondary);

    const binCount = frequencyData.length;
    const usableBins = Math.floor(binCount * 0.6);
    const barCount = Math.min(128, usableBins);
    const gap = 3;
    const totalGap = gap * (barCount - 1);
    const barWidth = (width - totalGap) / barCount;

    // ── FIX 1 : plafonnement ─────────────────────────────────────────────────
    // On n'amplifie plus avec bassBoost. On applique une courbe logarithmique
    // pour que les valeurs élevées ne saturent pas 100% de la hauteur.
    // maxBarRatio : les barres montent au maximum à 85% de la hauteur dispo.
    const maxBarRatio = 0.85 * this.scaleFactor;

    // Grid lines subtiles
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const y = height - (height / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    for (let i = 0; i < barCount; i++) {
      const srcIndex = Math.floor((i / barCount) * usableBins);
      const raw = frequencyData[srcIndex] / 255;

      // Courbe logarithmique douce : évite la saturation des hautes valeurs
      // log1p(raw * 9) / log1p(9) mappe [0,1] → [0,1] mais compresse le haut
      const mapped = Math.log1p(raw * 9) / Math.log1p(9);
      const barHeight = mapped * height * maxBarRatio;
      const x = i * (barWidth + gap);
      const y = height - barHeight;

      // Gradient de couleur secondary (bas) → primary (haut)
      const t = mapped;
      const r = Math.round(sr + (pr - sr) * t);
      const g = Math.round(sg + (pg - sg) * t);
      const b = Math.round(sb + (pb - sb) * t);

      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, barWidth, barHeight);

      // Cap lumineux au sommet
      if (barHeight > 3) {
        ctx.fillStyle = colors.primary;
        ctx.fillRect(x, y, barWidth, 2);

        const capGrad = ctx.createLinearGradient(x, y, x, y + 24);
        capGrad.addColorStop(0, colors.glowStrong);
        capGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = capGrad;
        ctx.fillRect(x, y, barWidth, 24);
      }
    }

    // Reflet symétrique en bas
    ctx.save();
    ctx.globalAlpha = 0.1;
    ctx.scale(1, -1);
    ctx.translate(0, -height * 2);
    for (let i = 0; i < barCount; i++) {
      const srcIndex = Math.floor((i / barCount) * usableBins);
      const raw = frequencyData[srcIndex] / 255;
      const mapped = Math.log1p(raw * 9) / Math.log1p(9);
      const barHeight = mapped * height * maxBarRatio;
      const x = i * (barWidth + gap);
      const y = height - barHeight;
      ctx.fillStyle = colors.secondary;
      ctx.fillRect(x, y, barWidth, barHeight);
    }
    ctx.restore();
  }
}
