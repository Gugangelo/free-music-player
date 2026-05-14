import { PlayerState, RepeatMode, Track } from '@/types';
import { create } from 'zustand';

/**
 * Estado global do player de áudio.
 *
 * @remarks
 * Gerenciado com Zustand. Este store é a fonte de verdade para:
 * - Faixa atualmente em reprodução
 * - Estado do player (tocando, pausado, etc.)
 * - Fila de reprodução
 * - Modos de shuffle e repetição
 *
 * A lógica de áudio real (play/pause/seek) fica em `AudioService`,
 * que chama as actions deste store para sincronizar o estado.
 *
 * @example
 * ```tsx
 * const { currentTrack, playerState } = usePlayerStore();
 * ```
 */
interface PlayerStore {
  currentTrack: Track | null;
  playerState: PlayerState;
  queue: Track[];
  queueIndex: number;
  progress: number;       // segundos decorridos
  duration: number;       // duração total em segundos
  isShuffled: boolean;
  repeatMode: RepeatMode;

  // Actions
  setCurrentTrack: (track: Track) => void;
  setPlayerState: (state: PlayerState) => void;
  setQueue: (tracks: Track[], startIndex?: number) => void;
  setProgress: (progress: number) => void;
  setDuration: (duration: number) => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  skipToNext: () => void;
  skipToPrevious: () => void;
}

export const usePlayerStore = create<PlayerStore>((set, get) => ({
  currentTrack: null,
  playerState: 'stopped',
  queue: [],
  queueIndex: 0,
  progress: 0,
  duration: 0,
  isShuffled: false,
  repeatMode: 'off',

  setCurrentTrack: (track) => set({ currentTrack: track }),

  setPlayerState: (state) => set({ playerState: state }),

  setQueue: (tracks, startIndex = 0) =>
    set({ queue: tracks, queueIndex: startIndex, currentTrack: tracks[startIndex] ?? null }),

  setProgress: (progress) => set({ progress }),

  setDuration: (duration) => set({ duration }),

  toggleShuffle: () => set((s) => ({ isShuffled: !s.isShuffled })),

  cycleRepeatMode: () =>
    set((s) => {
      const order: RepeatMode[] = ['off', 'all', 'one'];
      const next = order[(order.indexOf(s.repeatMode) + 1) % order.length];
      return { repeatMode: next };
    }),

  skipToNext: () => {
    const { queue, queueIndex, isShuffled, repeatMode } = get();
    if (!queue.length) return;

    let next: number;
    if (isShuffled) {
      next = Math.floor(Math.random() * queue.length);
    } else if (repeatMode === 'one') {
      next = queueIndex;
    } else {
      next = (queueIndex + 1) % queue.length;
    }

    set({ queueIndex: next, currentTrack: queue[next], progress: 0 });
  },

  skipToPrevious: () => {
    const { queue, queueIndex, progress } = get();
    if (!queue.length) return;

    // Se passou mais de 3s, reinicia a faixa atual; senão vai para a anterior
    if (progress > 3) {
      set({ progress: 0 });
      return;
    }

    const prev = queueIndex === 0 ? queue.length - 1 : queueIndex - 1;
    set({ queueIndex: prev, currentTrack: queue[prev], progress: 0 });
  },
}));