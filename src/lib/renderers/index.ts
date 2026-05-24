import type { VisualizationMode, VisualizerRenderer } from '@/types';
import { BarsRenderer } from './BarsRenderer';
import { WaveformRenderer } from './WaveformRenderer';
import { CircleRenderer } from './CircleRenderer';
import { CombinedRenderer } from './CombinedRenderer';

export function createRenderer(mode: VisualizationMode): VisualizerRenderer {
  switch (mode) {
    case 'bars':     return new BarsRenderer();
    case 'waveform': return new WaveformRenderer();
    case 'circle':   return new CircleRenderer();
    case 'combined': return new CombinedRenderer();
  }
}
