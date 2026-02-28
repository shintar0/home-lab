<template>
  <div class="space-y-3 pb-6">
    <!-- ヘッダー -->
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold flex items-center gap-2">
        <!-- ダブルクリック or 長押しで隠しモードを起動 -->
        <span
          class="material-symbols-outlined cursor-pointer select-none transition-colors"
          :class="showHiddenMode ? 'text-warning' : 'text-primary'"
          :title="showHiddenMode ? '隠しモード中（もう一度ダブルクリック or 長押しで終了）' : ''"
          @dblclick="handleIconActivate"
          @mousedown="handleLongPressStart"
          @mouseup="handleLongPressEnd"
          @mouseleave="handleLongPressEnd"
          @touchstart.prevent="handleLongPressStart"
          @touchend="handleLongPressEnd"
          @touchcancel="handleLongPressEnd"
        >{{ showHiddenMode ? 'lock_open' : 'movie' }}</span>
        動画
        <span v-if="showHiddenMode" class="badge badge-warning badge-sm font-normal">SECRET</span>
      </h1>
      <RouterLink
        :to="showHiddenMode ? '/movie/upload?hidden=true' : '/movie/upload'"
        class="btn btn-primary btn-sm gap-1"
      >
        <span class="material-symbols-outlined text-base">upload</span>
        アップロード
      </RouterLink>
    </div>

    <!-- ローディング -->
    <div v-if="loading" class="flex justify-center py-8">
      <span class="loading loading-spinner loading-lg text-primary"></span>
    </div>

    <!-- 空状態 -->
    <div v-else-if="movies.length === 0" class="text-center text-base-content/50 py-12">
      <span class="material-symbols-outlined text-5xl block mb-2">{{ showHiddenMode ? 'lock' : 'videocam_off' }}</span>
      {{ showHiddenMode ? '隠し動画がありません' : '動画がありません' }}
    </div>

    <!-- 一覧グリッド -->
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
      <RouterLink
        v-for="movie in movies"
        :key="movie.id"
        :to="`/movie/${movie.id}`"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md transition-shadow cursor-pointer"
      >
        <!-- サムネイル -->
        <figure class="aspect-video bg-base-200 overflow-hidden rounded-t-2xl">
          <div class="w-full h-full flex items-center justify-center text-base-content/30 relative">
            <span class="material-symbols-outlined text-5xl">play_circle</span>
          </div>
        </figure>
        <div class="card-body p-3 gap-1">
          <p class="font-semibold text-sm line-clamp-2">{{ movie.title }}</p>
          <p v-if="movie.duration_sec" class="text-xs text-base-content/50">
            {{ formatDuration(movie.duration_sec) }}
          </p>
        </div>
      </RouterLink>
    </div>
  </div>

  <!-- 隠しモード認証モーダル -->
  <AuthenticationModal
    v-if="showAuthModal"
    feature-name="隠し動画"
    @success="handleAuthSuccess"
    @cancel="showAuthModal = false"
  />
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import * as movieApi from "../../api/movie";
import AuthenticationModal from "../../components/AuthenticationModal.vue";
import type { Movie } from "../../../types/movie";

const movies = ref<Movie[]>([]);
const loading = ref(true);

// ---- 隠しモード ----
const showHiddenMode = ref(false);
const showAuthModal = ref(false);
let longPressTimer: ReturnType<typeof setTimeout> | null = null;

/** ダブルクリック or 長押しで隠しモードのトグル処理を開始 */
function handleIconActivate() {
  if (showHiddenMode.value) {
    // 隠しモード中 → 終了してノーマルモードへ戻す
    showHiddenMode.value = false;
    fetchMovies();
  } else {
    // 認証モーダルを表示
    showAuthModal.value = true;
  }
}

/** 長押し開始（600ms で発火） */
function handleLongPressStart() {
  longPressTimer = setTimeout(() => {
    handleIconActivate();
  }, 600);
}

/** 長押しキャンセル */
function handleLongPressEnd() {
  if (longPressTimer !== null) {
    clearTimeout(longPressTimer);
    longPressTimer = null;
  }
}

/** 認証成功時 → 隠しモードに切り替えてデータ再取得 */
function handleAuthSuccess() {
  showAuthModal.value = false;
  showHiddenMode.value = true;
  fetchMovies();
}

const fetchMovies = async () => {
  loading.value = true;
  try {
    movies.value = await movieApi.getMovies(showHiddenMode.value);
  } finally {
    loading.value = false;
  }
};

/** 秒数を時:分:秒形式にフォーマット */
const formatDuration = (sec: number): string => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
};

onMounted(fetchMovies);
</script>
