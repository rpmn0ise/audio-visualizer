import type { DrawContext, VisualizerRenderer } from '@/types';
import { getSchemeColors, hexToRgb } from '@/lib/colors';

// Peak marker state : persiste entre les frames
interface PeakState {
  height: number;   // hauteur du pic en pixels
  velocity: number; // vitesse de chute (px/frame)
  holdTimer: number; // frames restantes avant de commencer à tomber
}

const HOLD_FRAMES  = 28;  // frames pendant lesquelles le pic reste en haut
const FALL_GRAVITY = 0.6; // accélération de la chute (px/frame²)

export class BarsRenderer implements VisualizerRenderer {
  constructor(private readonly scaleFactor = 1) {}

  // Tableau de pics persistant entre les draw()
  private peaks: PeakState[] = [];

  draw({ ctx, width, height, frequencyData, colorScheme, theme }: DrawContext): void {
    const colors = getSchemeColors(colorScheme, theme);
    const [pr, pg, pb] = hexToRgb(colors.primary);
    const [sr, sg, sb] = hexToRgb(colors.secondary);

    const binCount    = frequencyData.length;
    const usableBins  = Math.floor(binCount * 0.6);
    const barCount    = Math.min(128, usableBins);
    const gap         = 3;
    const barWidth    = (width - gap * (barCount - 1)) / barCount;
    const maxBarRatio = 0.85 * this.scaleFactor;

    // Initialiser les pics si nécessaire (premier appel ou changement de barCount)
    if (this.peaks.length !== barCount) {
      this.peaks = Array.from({ length: barCount }, () => ({
        height: 0, velocity: 0, holdTimer: 0,
      }));
    }

    // Grid lines
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const y = height - (height / 4) * i;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }

    for (let i = 0; i < barCount; i++) {
      const srcIndex = Math.floor((i / barCount) * usableBins);
      const raw      = frequencyData[srcIndex] / 255;
      const mapped   = Math.log1p(raw * 9) / Math.log1p(9);
      const barH     = mapped * height * maxBarRatio;
      const x        = i * (barWidth + gap);
      const y        = height - barH;

      // Gradient couleur
      const t = mapped;
      const r = Math.round(sr + (pr - sr) * t);
      const g = Math.round(sg + (pg - sg) * t);
      const b = Math.round(sb + (pb - sb) * t);

      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, barWidth, barH);

      // Cap lumineux
      if (barH > 3) {
        ctx.fillStyle = colors.primary;
        ctx.fillRect(x, y, barWidth, 2);
        const capGrad = ctx.createLinearGradient(x, y, x, y + 24);
        capGrad.addColorStop(0, colors.glowStrong);
        capGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = capGrad;
        ctx.fillRect(x, y, barWidth, 24);
      }

      // ── PEAK MARKER ────────────────────────────────────────────────────────
      const peak = this.peaks[i];

      // Si la barre dépasse le pic actuel → reset le pic
      if (barH > peak.height) {
        peak.height    = barH;
        peak.velocity  = 0;
        peak.holdTimer = HOLD_FRAMES;
      }

      // Mise à jour physique du pic
      if (peak.holdTimer > 0) {
        peak.holdTimer--;
      } else {
        // Gravité : accélération progressive
        peak.velocity  += FALL_GRAVITY;
        peak.height    -= peak.velocity;
        if (peak.height < 0) {
          peak.height   = 0;
          peak.velocity = 0;
        }
      }

      // Dessin du marker seulement si le pic est au-dessus de la barre
      if (peak.height > barH + 2) {
        const peakY = height - peak.height;

        // Ligne principale du marker
        ctx.fillStyle = colors.primary;
        ctx.shadowBlur = 6;
        ctx.shadowColor = colors.primary;
        ctx.fillRect(x, peakY, barWidth, 2);

        // Halo sous le marker
        const peakGrad = ctx.createLinearGradient(x, peakY, x, peakY + 12);
        peakGrad.addColorStop(0, colors.glowStrong);
        peakGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = peakGrad;
        ctx.shadowBlur = 0;
        ctx.fillRect(x, peakY + 2, barWidth, 12);
      }

      ctx.shadowBlur = 0;
    }

    // Reflet
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.scale(1, -1);
    ctx.translate(0, -height * 2);
    for (let i = 0; i < barCount; i++) {
      const srcIndex = Math.floor((i / barCount) * usableBins);
      const raw      = frequencyData[srcIndex] / 255;
      const mapped   = Math.log1p(raw * 9) / Math.log1p(9);
      const barH     = mapped * height * maxBarRatio;
      const x        = i * (barWidth + gap);
      ctx.fillStyle  = colors.secondary;
      ctx.fillRect(x, height - barH, barWidth, barH);
    }
    ctx.restore();
  }
}
