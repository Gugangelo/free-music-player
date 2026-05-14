import {
  AudioPlayer,
  createAudioPlayer,
  setAudioModeAsync,
} from 'expo-audio';

import { usePlayerStore } from '@/store/PlayerStore';
import { Track } from '@/types';

/**
 * AudioService — camada de abstração sobre o `expo-audio` (SDK 54+).
 *
 * @remarks
 * ## Por que expo-audio e não react-native-track-player?
 * O `react-native-track-player@4.1.1` tem um bug de build no Android com
 * Kotlin 2.x / RN 0.81 (null-safety em MusicModule.kt). O `expo-audio` é
 * a biblioteca oficial da Expo para SDK 54, sem dependências nativas extras,
 * compatível com a New Architecture e com o Managed Workflow.
 *
 * ## Por que classe estática?
 * O `expo-audio` cria players como objetos, mas o estado de reprodução
 * precisa ser um singleton — só pode haver um player ativo de cada vez.
 * Encapsular em métodos estáticos reflete essa realidade e evita múltiplas
 * instâncias acidentais.
 *
 * ## Sincronização de estado
 * Toda mudança de estado (playing, paused, progresso) é espelhada no
 * `usePlayerStore` (Zustand) via listeners, mantendo a UI reativa sem
 * acoplamento direto ao player nativo.
 *
 * ## Background audio
 * Requer `expo-audio` configurado em `app.json`:
 * ```json
 * {
 *   "expo": {
 *     "plugins": [
 *       ["expo-audio", { "microphonePermission": false }]
 *     ],
 *     "ios": { "infoPlist": { "UIBackgroundModes": ["audio"] } },
 *     "android": { "permissions": ["FOREGROUND_SERVICE", "FOREGROUND_SERVICE_MEDIA_PLAYBACK"] }
 *   }
 * }
 * ```
 *
 * @example
 * ```ts
 * await AudioService.setup();
 * await AudioService.playFromQueue(tracks, 0);
 * await AudioService.pause();
 * ```
 */
export class AudioService {
  /** Instância ativa do player nativo. */
  private static player: AudioPlayer | null = null;

  /** Fila de faixas atual. */
  private static queue: Track[] = [];

  /** Índice da faixa atual na fila. */
  private static currentIndex: number = 0;

  /** Intervalo de polling de progresso (substitui eventos contínuos). */
  private static progressInterval: ReturnType<typeof setInterval> | null = null;

  /** Indica se o setup já foi executado. */
  private static initialized = false;

  // ─────────────────────────────────────────────
  // Setup
  // ─────────────────────────────────────────────

  /**
   * Configura o modo de áudio do dispositivo para reprodução em background.
   * Deve ser chamado uma única vez na raiz do app (`app/_layout.tsx`).
   */
  static async setup(): Promise<void> {
    if (AudioService.initialized) return;

    await setAudioModeAsync({
      playsInSilentModeIOS:   true,   // toca mesmo no modo silencioso do iPhone
      staysActiveInBackground: true,   // mantém áudio ao minimizar o app
      shouldDuckAndroid:       true,   // abaixa volume quando há notificação
    });

    AudioService.initialized = true;
  }

  // ─────────────────────────────────────────────
  // Controle de reprodução
  // ─────────────────────────────────────────────

  /**
   * Carrega uma lista de faixas e inicia a reprodução a partir do índice dado.
   * Substitui qualquer reprodução anterior.
   *
   * @param tracks     - Lista completa de faixas.
   * @param startIndex - Índice da faixa que deve tocar primeiro.
   */
  static async playFromQueue(tracks: Track[], startIndex: number): Promise<void> {
    // Limpa o player anterior se existir
    AudioService.destroyPlayer();

    AudioService.queue = tracks;
    AudioService.currentIndex = startIndex;

    const track = tracks[startIndex];
    if (!track) return;

    await AudioService.loadAndPlay(track);
  }

  /**
   * Pausa a reprodução atual.
   */
  static async pause(): Promise<void> {
    AudioService.player?.pause();
    usePlayerStore.getState().setPlayerState('paused');
  }

  /**
   * Retoma a reprodução se estiver pausada.
   */
  static async resume(): Promise<void> {
    AudioService.player?.play();
    usePlayerStore.getState().setPlayerState('playing');
  }

  /**
   * Para a reprodução e libera os recursos nativos.
   */
  static async stop(): Promise<void> {
    AudioService.destroyPlayer();
    usePlayerStore.getState().setPlayerState('stopped');
  }

  /**
   * Avança para a próxima faixa na fila, respeitando o repeatMode.
   */
  static async skipToNext(): Promise<void> {
    const { queue, currentIndex } = AudioService;
    const { repeatMode, isShuffled } = usePlayerStore.getState();

    if (!queue.length) return;

    let next: number;
    if (repeatMode === 'one') {
      next = currentIndex;
    } else if (isShuffled) {
      next = Math.floor(Math.random() * queue.length);
    } else {
      next = (currentIndex + 1) % queue.length;
    }

    AudioService.currentIndex = next;
    usePlayerStore.getState().setCurrentTrack(queue[next]);
    await AudioService.loadAndPlay(queue[next]);
  }

  /**
   * Volta para a faixa anterior.
   * Se o progresso for maior que 3 segundos, reinicia a faixa atual.
   */
  static async skipToPrevious(): Promise<void> {
    const { queue, currentIndex } = AudioService;
    const { progress } = usePlayerStore.getState();

    if (!queue.length) return;

    if (progress > 3) {
      await AudioService.seekTo(0);
      return;
    }

    const prev = currentIndex === 0 ? queue.length - 1 : currentIndex - 1;
    AudioService.currentIndex = prev;
    usePlayerStore.getState().setCurrentTrack(queue[prev]);
    await AudioService.loadAndPlay(queue[prev]);
  }

  /**
   * Busca para uma posição específica na faixa atual.
   *
   * @param seconds - Posição em segundos.
   */
  static async seekTo(seconds: number): Promise<void> {
    if (!AudioService.player) return;
    AudioService.player.seekTo(seconds);
    usePlayerStore.getState().setProgress(seconds);
  }

  /**
   * Define o volume do player.
   *
   * @param volume - Valor entre 0.0 (mudo) e 1.0 (máximo).
   */
  static setVolume(volume: number): void {
    if (!AudioService.player) return;
    AudioService.player.volume = Math.max(0, Math.min(1, volume));
  }

  // ─────────────────────────────────────────────
  // Helpers privados
  // ─────────────────────────────────────────────

  /**
   * Cria um novo player nativo para a faixa fornecida, registra os listeners
   * de estado e inicia a reprodução.
   */
  private static async loadAndPlay(track: Track): Promise<void> {
    const store = usePlayerStore.getState();

    // Destrói o player anterior antes de criar um novo
    AudioService.destroyPlayer();

    store.setPlayerState('loading');
    store.setCurrentTrack(track);
    store.setProgress(0);

    const player = createAudioPlayer({ uri: track.uri });
    AudioService.player = player;

    // ── Listener de mudança de status ──
    player.addListener('playbackStatusUpdate', (status) => {
      if (!status.isLoaded) return;

      // Atualiza duração quando carregada
      if (status.durationMillis) {
        store.setDuration(status.durationMillis / 1000);
      }

      // Estado de reprodução
      if (status.isPlaying) {
        store.setPlayerState('playing');
      } else if (status.isBuffering) {
        store.setPlayerState('loading');
      } else {
        store.setPlayerState('paused');
      }

      // Fim da faixa → avança automaticamente
      if (status.didJustFinish) {
        AudioService.handleTrackEnd();
      }
    });

    // ── Polling de progresso a cada segundo ──
    // expo-audio não emite progresso continuamente; usamos polling leve.
    AudioService.progressInterval = setInterval(() => {
      const currentPlayer = AudioService.player;
      if (currentPlayer && currentPlayer.playing) {
        store.setProgress(currentPlayer.currentTime);
      }
    }, 1000);

    player.play();
  }

  /**
   * Chamado quando uma faixa termina. Decide o que tocar a seguir
   * baseado no `repeatMode` do store.
   */
  private static async handleTrackEnd(): Promise<void> {
    const { repeatMode } = usePlayerStore.getState();
    const { queue, currentIndex } = AudioService;

    if (repeatMode === 'one') {
      await AudioService.loadAndPlay(queue[currentIndex]);
      return;
    }

    const isLast = currentIndex === queue.length - 1;

    if (isLast && repeatMode === 'off') {
      usePlayerStore.getState().setPlayerState('stopped');
      return;
    }

    await AudioService.skipToNext();
  }

  /**
   * Destrói o player nativo atual e limpa o intervalo de progresso.
   * Sempre chamado antes de criar um novo player ou ao parar.
   */
  private static destroyPlayer(): void {
    if (AudioService.progressInterval) {
      clearInterval(AudioService.progressInterval);
      AudioService.progressInterval = null;
    }

    if (AudioService.player) {
      AudioService.player.remove();
      AudioService.player = null;
    }
  }
}