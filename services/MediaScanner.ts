import { useLibraryStore } from '@/store/LibraryStore';
import { Track } from '@/types';
import * as MediaLibrary from 'expo-media-library';
import * as SQLite from 'expo-sqlite';

export class MediaScanner {
  private static readonly BATCH_SIZE = 50;
  private static db: SQLite.SQLiteDatabase | null = null;

  /**
   * Inicializa o banco de dados. Deve ser chamado no Root Layout.
   */
  static async init(): Promise<void> {
    MediaScanner.db = await SQLite.openDatabaseAsync('music_cache.db');

    await MediaScanner.db.execAsync(`
      CREATE TABLE IF NOT EXISTS tracks (
        id        TEXT PRIMARY KEY,
        uri       TEXT NOT NULL,
        title     TEXT NOT NULL,
        artist    TEXT NOT NULL,
        album     TEXT NOT NULL,
        duration  REAL NOT NULL,
        artwork   TEXT,
        added_at  INTEGER NOT NULL
      );
    `);

    await MediaScanner.loadFromCache();
  }

  /**
   * Escaneia o dispositivo de forma ultra-rápida.
   */
  static async scan(): Promise<void> {
    const store = useLibraryStore.getState();
    if (store.isScanning) return;
    store.setIsScanning(true);

    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        console.warn('[MediaScanner] Permissão de mídia negada.');
        return;
      }

      const audioAssets = await MediaScanner.fetchAllAudioAssets();
      
      const cachedIds = new Set(store.tracks.map((t) => t.id));
      const newAssets = audioAssets.filter((a) => !cachedIds.has(a.id));

      if (newAssets.length === 0) {
        store.setLastScannedAt(Date.now());
        return;
      }

      const allTracks = [...store.tracks];

      for (let i = 0; i < newAssets.length; i += MediaScanner.BATCH_SIZE) {
        const batch = newAssets.slice(i, i + MediaScanner.BATCH_SIZE);
        
        const parsedBatch = await Promise.all(
          batch.map(async (asset) => {
            // 1. Remove a extensão do arquivo (.mp3, .flac, etc)
            const cleanFilename = asset.filename.replace(/\.[^/.]+$/, "");
            
            let title = cleanFilename;
            let artist = 'Artista desconhecido';

            // 2. Extração Inteligente: Se o arquivo contiver " - ", divide em Artista e Título
            if (cleanFilename.includes(' - ')) {
              const parts = cleanFilename.split(' - ');
              artist = parts[0].trim();
              title = parts.slice(1).join(' - ').trim(); // Garante consistência caso haja múltiplos hífens
            }

            return {
              id: asset.id,
              uri: asset.uri,
              title: title || 'Música desconhecida',
              artist: artist,
              album: 'Álbum desconhecido',
              duration: asset.duration || 0,
              artwork: null, // Evita estouro de memória no mapeamento inicial
              addedAt: asset.creationTime,
            };
          })
        );

        // Persiste o lote no SQLite de forma instantânea
        await MediaScanner.cacheTracksBatch(parsedBatch);

        // Atualização incremental do estado do Zustand
        allTracks.push(...parsedBatch);
        store.setTracks([...allTracks]);

        // Cede espaço para o event loop atualizar a tela do celular
        await new Promise((resolve) => setTimeout(resolve, 0));
      }

      store.setLastScannedAt(Date.now());
    } catch (error) {
      console.error('[MediaScanner] Erro crítico no scan:', error);
    } finally {
      store.setIsScanning(false);
    }
  }

  private static async fetchAllAudioAssets(): Promise<MediaLibrary.Asset[]> {
    const assets: MediaLibrary.Asset[] = [];
    let cursor: string | undefined;

    do {
      const page = await MediaLibrary.getAssetsAsync({
        mediaType: MediaLibrary.MediaType.audio,
        first: 100,
        after: cursor,
      });

      assets.push(...page.assets);
      cursor = page.hasNextPage ? page.endCursor : undefined;
    } while (cursor);

    return assets;
  }

  private static async cacheTracksBatch(tracks: Track[]): Promise<void> {
    if (!MediaScanner.db || tracks.length === 0) return;

    await MediaScanner.db.withTransactionAsync(async () => {
      for (const track of tracks) {
        await MediaScanner.db!.runAsync(
          `INSERT OR REPLACE INTO tracks (id, uri, title, artist, album, duration, artwork, added_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
          [track.id, track.uri, track.title, track.artist, track.album, track.duration, track.artwork, track.addedAt]
        );
      }
    });
  }

  private static async loadFromCache(): Promise<void> {
    if (!MediaScanner.db) return;
    const store = useLibraryStore.getState();

    const rows = await MediaScanner.db.getAllAsync<any>('SELECT * FROM tracks ORDER BY added_at DESC;');
    
    // Mapeamento corrigido: converte adicionado_at (SQLite) para addedAt (TypeScript interface)
    const tracks: Track[] = rows.map((row) => ({
      id: row.id,
      uri: row.uri,
      title: row.title,
      artist: row.artist,
      album: row.album,
      duration: row.duration,
      artwork: row.artwork,
      addedAt: row.added_at, 
    }));

    store.setTracks(tracks);
  }
}
