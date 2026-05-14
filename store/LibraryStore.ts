import { Playlist, Track } from '@/types';
import { create } from 'zustand';

/**
 * Estado global da biblioteca de músicas e playlists.
 *
 * @remarks
 * Populado pelo `MediaScanner` ao iniciar o app ou ao escanear manualmente.
 * Separado do `playerStore` para que a biblioteca possa ser atualizada
 * sem interferir na reprodução em andamento.
 */
interface LibraryStore {
  tracks: Track[];
  playlists: Playlist[];
  recentlyAdded: Track[];   // últimas 20 faixas por `addedAt`
  isScanning: boolean;
  lastScannedAt: number | null;

  // Actions
  setTracks: (tracks: Track[]) => void;
  setPlaylists: (playlists: Playlist[]) => void;
  setIsScanning: (scanning: boolean) => void;
  setLastScannedAt: (timestamp: number) => void;
  addPlaylist: (playlist: Playlist) => void;
  removePlaylist: (id: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
}

export const useLibraryStore = create<LibraryStore>((set) => ({
  tracks: [],
  playlists: [],
  recentlyAdded: [],
  isScanning: false,
  lastScannedAt: null,

  setTracks: (tracks) => {
    const sorted = [...tracks].sort((a, b) => b.addedAt - a.addedAt);
    set({ tracks, recentlyAdded: sorted.slice(0, 20) });
  },

  setPlaylists: (playlists) => set({ playlists }),

  setIsScanning: (scanning) => set({ isScanning: scanning }),

  setLastScannedAt: (timestamp) => set({ lastScannedAt: timestamp }),

  addPlaylist: (playlist) =>
    set((s) => ({ playlists: [...s.playlists, playlist] })),

  removePlaylist: (id) =>
    set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) })),

  addTrackToPlaylist: (playlistId, trackId) =>
    set((s) => ({
      playlists: s.playlists.map((p) =>
        p.id === playlistId
          ? { ...p, trackIds: [...p.trackIds, trackId] }
          : p
      ),
    })),

  removeTrackFromPlaylist: (playlistId, trackId) =>
    set((s) => ({
      playlists: s.playlists.map((p) =>
        p.id === playlistId
          ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId) }
          : p
      ),
    })),
}));