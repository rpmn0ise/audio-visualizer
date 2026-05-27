'use client';

import { useRef, useCallback } from 'react';

// ── Algorithme : détection d'énergie bass par fenêtre glissante ──────────────
// On compare l'énergie instantanée de la bande bass à la moyenne des N
// dernières fenêtres. Si elle est significativement supérieure → beat.
// On mesure ensuite l'intervalle entre beats consécutifs → BPM.

const HISTORY_SIZE   = 43;   // ~1 seconde à 60fps (nb de fenêtres en mémoire)
const BEAT_THRESHOLD = 1.35; // facteur : énergie > 1.35× la moyenne = beat
const MIN_BEAT_GAP   = 300;  // ms minimum entre deux beats (limite à ~200 BPM)
const BPM_SMOOTH     = 0.15; // lissage exponentiel du BPM affiché
const INTERVAL_POOL  = 8;    // nb d'intervalles conservés pour la médiane

export function useBpmDetector() {
  const energyHistory = useRef<number[]>([]);
  const lastBeatTime  = useRef<number>(0);
  const beatIntervals = useRef<number[]>([]);
  const smoothedBpm   = useRef<number>(0);

  const processBass = useCallback((bassLevel: number): number => {
    const now = performance.now();

    // Accumuler l'historique d'énergie
    energyHistory.current.push(bassLevel);
    if (energyHistory.current.length > HISTORY_SIZE) {
      energyHistory.current.shift();
    }

    // Pas assez de données encore
    if (energyHistory.current.length < HISTORY_SIZE) return 0;

    // Energie moyenne sur la fenêtre
    const avgEnergy = energyHistory.current.reduce((a, b) => a + b, 0) / HISTORY_SIZE;

    // Détection de beat
    const isBeat =
      bassLevel > avgEnergy * BEAT_THRESHOLD &&
      bassLevel > 0.1 && // pas de beat sur silence
      now - lastBeatTime.current > MIN_BEAT_GAP;

    if (isBeat) {
      const interval = now - lastBeatTime.current;

      if (lastBeatTime.current > 0 && interval < 2000) {
        // Ajouter l'intervalle au pool
        beatIntervals.current.push(interval);
        if (beatIntervals.current.length > INTERVAL_POOL) {
          beatIntervals.current.shift();
        }

        // BPM = médiane des intervalles récents (plus stable que la moyenne)
        if (beatIntervals.current.length >= 3) {
          const sorted  = [...beatIntervals.current].sort((a, b) => a - b);
          const median  = sorted[Math.floor(sorted.length / 2)];
          const rawBpm  = 60000 / median;

          // Lissage exponentiel
          if (smoothedBpm.current === 0) {
            smoothedBpm.current = rawBpm;
          } else {
            smoothedBpm.current =
              smoothedBpm.current * (1 - BPM_SMOOTH) + rawBpm * BPM_SMOOTH;
          }
        }
      }

      lastBeatTime.current = now;
    }

    // Reset si silence prolongé (>3s sans beat)
    if (now - lastBeatTime.current > 3000 && lastBeatTime.current > 0) {
      smoothedBpm.current  = 0;
      beatIntervals.current = [];
    }

    return smoothedBpm.current > 0
      ? Math.round(smoothedBpm.current)
      : 0;
  }, []);

  const reset = useCallback(() => {
    energyHistory.current  = [];
    beatIntervals.current  = [];
    smoothedBpm.current    = 0;
    lastBeatTime.current   = 0;
  }, []);

  return { processBass, reset };
}
