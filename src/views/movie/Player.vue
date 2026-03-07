<template>
  <div class="flex flex-col min-h-dvh bg-black">
    <!-- ヘッダー -->
    <div class="flex items-center justify-between px-4 py-2 bg-black/80 text-white">
      <RouterLink to="/movie" class="btn btn-ghost btn-sm text-white gap-1">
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
        <!-- 秒数スライダー -->
        <label class="form-control w-full">
          <div class="label">
            <span class="label-text">フレーム位置（秒）</span>
            <span class="label-text-alt text-base-content/60">
              {{ movie?.duration_sec ? `最大 ${movie.duration_sec}秒` : '' }}
            </span>
          </div>
          <input v-model.number="thumbnailSourceSec" type="range" class="range range-primary range-sm" :min="0"
            :max="movie?.duration_sec ?? 600" step="0.5" />
        </label>
        <!-- 秒数直接入力 -->
        <label class="form-control w-full">
          <div class="label"><span class="label-text">秒数を直接入力</span></div>
          <div class="flex items-center gap-2">
            <input v-model.number="thumbnailSourceSec" type="number" class="input input-bordered input-sm w-28" :min="0"
              :max="movie?.duration_sec ?? undefined" step="0.5" />
            <span class="text-sm text-base-content/60">秒</span>
          </div>
        </label>
        <!-- 余白の入れ方向 -->
        <div class="form-control w-full">
          <div class="label"><span class="label-text">余白の入れ方向</span></div>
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
import { onBeforeUnmount, onMounted, ref } from "vue";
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
