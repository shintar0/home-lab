<template>
  <div class="flex flex-col min-h-dvh bg-black">
    <!-- ヘッダー -->
    <div class="flex items-center justify-between px-4 py-2 bg-black/80 text-white">
      <RouterLink :to="backPath" class="btn btn-ghost btn-sm text-white gap-1">
        <span class="material-symbols-outlined text-sm">arrow_back</span>
        戻る
      </RouterLink>
      <span class="text-sm font-medium truncate max-w-xs">{{ movie?.title }}</span>
      <!-- サムネイル設定ボタン -->
      <button v-if="!loading" class="btn btn-ghost btn-sm text-white/60 hover:text-white w-16" title="サムネイルを設定"
        @click="openThumbnailModal">
        <span class="material-symbols-outlined text-sm">photo_camera</span>
      </button>
      <div v-else class="w-16"></div>
    </div>

    <!-- ローディング -->
    <div v-if="loading" class="flex-1 flex justify-center items-center">
      <span class="loading loading-spinner loading-lg text-primary"></span>
    </div>

    <!-- Video.jsプレイヤー -->
    <div v-else class="flex-1 flex flex-col items-center justify-center p-4">
      <div class="w-full max-w-4xl">
        <video ref="videoRef" class="video-js vjs-default-skin vjs-big-play-centered w-full" controls
          preload="auto"></video>
      </div>
    </div>
  </div>

  <!-- サムネイル設定モーダル -->
  <dialog ref="thumbnailModalRef" class="modal">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-4">サムネイルを設定</h3>
      <div class="space-y-4">
        <!-- 秒数直接入力 -->
        <label class="w-full">
          <div class="label block mb-1"><span class="">秒数を直接入力</span></div>
          <div class="flex items-center gap-2">
            <input v-model.number="thumbnailSourceSec" type="number" class="input input-sm w-28" :min="0"
              :max="movie?.duration_sec ?? undefined" step="0.5" />
            <span class="text-sm text-base-content/60">秒</span>
          </div>
        </label>
        <!-- 余白の入れ方向 -->
        <div class="w-full">
          <div class="label block mb-1"><span class="">余白の入れ方向</span></div>
          <div class="join w-full">
            <button type="button" class="join-item btn btn-sm flex-1"
              :class="thumbnailCropPosition === 'pillarbox' ? 'btn-primary' : 'btn-outline'"
              @click="thumbnailCropPosition = 'pillarbox'">左右余白</button>
            <button type="button" class="join-item btn btn-sm flex-1"
              :class="thumbnailCropPosition === 'letterbox' ? 'btn-primary' : 'btn-outline'"
              @click="thumbnailCropPosition = 'letterbox'">上下余白</button>
          </div>
        </div>
      </div>
      <div class="modal-action">
        <button class="btn btn-ghost" :disabled="thumbnailSaving" @click="closeThumbnailModal">キャンセル</button>
        <button class="btn btn-primary" :disabled="thumbnailSaving" @click="executeThumbnail">
          <span v-if="thumbnailSaving" class="loading loading-spinner loading-xs"></span>
          このフレームをサムネイルに設定
        </button>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop"><button @click="closeThumbnailModal">close</button></form>
  </dialog>
</template>

<script setup lang="ts">
import videojs from "video.js";
import type Player from "video.js/dist/types/player";
import "video.js/dist/video-js.css";
import { onBeforeUnmount, onMounted, ref, computed } from "vue";
import { RouterLink, useRoute } from "vue-router";
import * as movieApi from "../../api/movie";
import type { MovieDetail } from "../../../types/movie";

const route = useRoute();
const movie = ref<MovieDetail | null>(null);
const loading = ref(true);
const videoRef = ref<HTMLVideoElement | null>(null);
/** Video.jsプレイヤーインスタンス（アンマウント時に破棄） */
let player: Player | null = null;

// ---- サムネイル設定モーダル ----
const thumbnailModalRef = ref<HTMLDialogElement | null>(null);
const thumbnailSourceSec = ref(0);
const thumbnailCropPosition = ref<"pillarbox" | "letterbox">("pillarbox");
const thumbnailSaving = ref(false);

/** DEVELOPER ZONEモードを維持した戻り先URL */
const backPath = computed(() => {
  if (route.query.super_secret === "true") return "/movie/list?super_secret=true";
  if (route.query.hidden === "true") return "/movie/list?hidden=true";
  return "/movie/list";
});

onMounted(async () => {
  const id = Number(route.params.id);
  try {
    const detail = await movieApi.getMovieById(id);
    movie.value = detail;
  } finally {
    loading.value = false;
  }

  // DOM更新後にVideo.jsを初期化して署名付きURLをセット
  if (!movie.value) return;
  // nextTickは不要（loadingがfalseになった後videoRefが参照できない場合があるためsetTimeoutで待機）
  setTimeout(() => {
    if (!videoRef.value || !movie.value) return;
    player = videojs(videoRef.value, {
      fluid: true,
      playbackRates: [0.5, 1, 1.5, 2],
    });
    player.src({ src: movie.value.play_url, type: "video/mp4" });

    // iOS Safari / PWA では Fullscreen API が利用できないため、
    // video要素の webkitEnterFullscreen を使ってフルスクリーンを実現する
    const isIOS =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (isIOS) {
      const iosPlayer = player as Player & { requestFullscreen: () => Promise<void> };
      iosPlayer.requestFullscreen = () => {
        const videoEl = player!.el().querySelector("video") as HTMLVideoElement & {
          webkitEnterFullscreen?: () => void;
        };
        videoEl?.webkitEnterFullscreen?.();
        return Promise.resolve();
      };
    }
  }, 0);
});

onBeforeUnmount(() => {
  // Video.jsのリソースを解放してメモリリークを防ぐ
  if (player) {
    player.dispose();
    player = null;
  }
});

/** サムネイル設定モーダルを開く（現在の再生位置をデフォルト値にセット） */
const openThumbnailModal = () => {
  // Video.js プレイヤーの現在位置を取得できる場合はそれをデフォルト値にする
  const currentTime = player?.currentTime() ?? 0;
  thumbnailSourceSec.value = Math.round(currentTime * 10) / 10;
  thumbnailCropPosition.value = "pillarbox";
  thumbnailModalRef.value?.showModal();
};

const closeThumbnailModal = () => {
  thumbnailModalRef.value?.close();
};

/** 指定秒のフレームをサムネイルとして保存する */
const executeThumbnail = async () => {
  if (!movie.value || thumbnailSaving.value) return;
  thumbnailSaving.value = true;
  try {
    await movieApi.upsertMovieThumbnail(movie.value.id, thumbnailSourceSec.value, thumbnailCropPosition.value);
    closeThumbnailModal();
  } finally {
    thumbnailSaving.value = false;
  }
};
</script>
