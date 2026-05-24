// Audio source types
export type AudioSourceType = 'file' | 'microphone' | 'none';

// Visualization modes
export type VisualizationMode = 'bars' | 'waveform' | 'circle' | 'combined';

// Theme modes
export type ThemeMode = 'dark' | 'ultra-dark';

// Color scheme presets
export type ColorScheme = 'cyan' | 'violet' | 'amber' | 'green';

// Analyzer state returned by useAudioAnalyzer
export interface AnalyzerState {
  isActive: boolean;
  isPlaying: boolean;
  audioSource: AudioSourceType;
  frequencyData: Uint8Array<ArrayBuffer>;
  waveformData: Uint8Array<ArrayBuffer>;
  volume: number;         // 0–1 master gain
  bassLevel: number;      // 0–1 normalized bass energy
  midLevel: number;       // 0–1 normalized mid energy
  highLevel: number;      // 0–1 normalized high energy
  currentTime: number;    // seconds
  duration: number;       // seconds (0 if unknown / mic)
}

// Actions exposed by useAudioAnalyzer
export interface AnalyzerActions {
  loadFile: (file: File) => Promise<void>;
  startMicrophone: () => Promise<void>;
  play: () => void;
  pause: () => void;
  stop: () => void;
  setVolume: (v: number) => void;
  seek: (time: number) => void;
  destroy: () => void;
}

// Combined hook return
export type UseAudioAnalyzerReturn = AnalyzerState & AnalyzerActions;

// Canvas draw context passed to renderers
export interface DrawContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  frequencyData: Uint8Array<ArrayBuffer>;
  waveformData: Uint8Array<ArrayBuffer>;
  bassLevel: number;
  midLevel: number;
  highLevel: number;
  colorScheme: ColorScheme;
  theme: ThemeMode;
  timestamp: number;
}

// Visualizer renderer interface (strategy pattern)
export interface VisualizerRenderer {
  draw(context: DrawContext): void;
}
