/**
 * Tipagens centrais do domínio de música.
 * Use estas interfaces em todos os serviços, stores e componentes.
 *
 * @module types
 */

/** Representa uma faixa de áudio local. */
export interface Track {
  /** ID único — geralmente o URI do arquivo. */
  id: string;
  /** Caminho absoluto ou URI no dispositivo. */
  uri: string;
  /** Título da faixa (extraído do ID3 tag ou nome do arquivo). */
  title: string;
  /** Nome do artista, ou 'Artista desconhecido' se ausente. */
  artist: string;
  /** Nome do álbum, ou 'Álbum desconhecido' se ausente. */
  album: string;
  /** Duração em segundos. */
  duration: number;
  /** URI da capa do álbum (pode ser null se não encontrada). */
  artwork: string | null;
  /** Data de adição à biblioteca (timestamp Unix em ms). */
  addedAt: number;
}

/** Representa uma playlist criada pelo usuário. */
export interface Playlist {
  id: string;
  name: string;
  /** IDs das faixas nesta playlist, em ordem. */
  trackIds: string[];
  createdAt: number;
  /** URI da capa (usa artwork da primeira faixa se null). */
  artwork: string | null;
}

/** Estado do player de áudio. */
export type PlayerState = 'playing' | 'paused' | 'stopped' | 'loading';

/** Modo de repetição. */
export type RepeatMode = 'off' | 'all' | 'one';