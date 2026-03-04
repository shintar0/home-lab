<template>
  <div class="space-y-3 pb-6">
    <!-- ヘッダー -->
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold flex items-center gap-2">
        <!-- ダブルクリック or 長押しで隠しモードを起動 -->
        <span class="material-symbols-outlined cursor-pointer select-none transition-colors"
          :class="showHiddenMode ? 'text-warning' : 'text-primary'"
          :title="showHiddenMode ? '隠しモード中（もう一度ダブルクリック or 長押しで終了）' : ''" @dblclick="handleIconActivate"
          @mousedown="handleLongPressStart" @mouseup="handleLongPressEnd" @mouseleave="handleLongPressEnd"
          @touchstart.prevent="handleLongPressStart" @touchend="handleLongPressEnd" @touchcancel="handleLongPressEnd">{{
            showHiddenMode ? 'lock_open' : 'movie' }}</span>
        動画
        <span v-if="showHiddenMode" class="badge badge-warning badge-sm font-normal">SECRET</span>
      </h1>
      <RouterLink :to="showHiddenMode ? '/movie/upload?hidden=true' : '/movie/upload'"
        class="btn btn-primary btn-sm gap-1">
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
      <span class="material-symbols-outlined text-5xl block mb-2">{{ showSuperSecretMode ? 'lock' : showHiddenMode ?
        'lock' : 'videocam_off' }}</span>
      {{ showSuperSecretMode ? 'TOP SECRETコンテンツがありません' : showHiddenMode ? '隠し動画がありません' : '動画がありません' }}
    </div>

    <!-- 一覧グリッド -->
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
      <div v-for="movie in movies" :key="movie.id"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md transition-shadow">
        <!-- サムネイル（クリックで再生ページへ） -->
        <RouterLink :to="`/movie/${movie.id}`">
          <figure class="aspect-video bg-base-200 overflow-hidden rounded-t-2xl">
            <div class="w-full h-full flex items-center justify-center text-base-content/30 relative">
              <span class="material-symbols-outlined text-5xl">play_circle</span>
            </div>
          </figure>
        </RouterLink>
        <div class="card-body p-3 gap-1">
          <RouterLink :to="`/movie/${movie.id}`">
            <p class="font-semibold text-sm line-clamp-2">{{ movie.title }}</p>
            <p v-if="movie.duration_sec" class="text-xs text-base-content/50">
              {{ formatDuration(movie.duration_sec) }}
            </p>
          </RouterLink>
          <!-- 操作ボタン -->
          <div class="flex justify-end gap-1 border-t border-base-200 pt-2 mt-1">
            <button class="btn btn-ghost btn-xs" title="タイトルを編集" @click="openEditModal(movie)">
              <span class="material-symbols-outlined text-sm">edit</span>
            </button>
            <button class="btn btn-ghost btn-xs text-error" title="削除" @click="openDeleteModal(movie)">
              <span class="material-symbols-outlined text-sm">delete</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 隠しモード PW 認証モーダル -->
  <HiddenPasswordModal v-if="showAuthModal" @success="handleAuthSuccess" @cancel="showAuthModal = false" />

  <!-- タイトル編集モーダル -->
  <dialog ref="editModalRef" class="modal">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-4">タイトルを編集</h3>
      <label class="form-control w-full">
        <div class="label"><span class="label-text">タイトル</span></div>
        <input v-model="editTitle" type="text" class="input input-bordered w-full" @keydown.enter="executeEdit" />
      </label>
      <div class="modal-action">
        <button class="btn btn-ghost" @click="closeEditModal">キャンセル</button>
        <button class="btn btn-primary" :disabled="!editTitle.trim() || saving" @click="executeEdit">
          <span v-if="saving" class="loading loading-spinner loading-xs"></span>
          保存
        </button>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop"><button @click="closeEditModal">close</button></form>
  </dialog>

  <!-- 削除確認モーダル -->
  <dialog ref="deleteModalRef" class="modal">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-2">動画を削除</h3>
      <p class="text-sm text-base-content/70">
        <strong>{{ deleteTarget?.title }}</strong> を削除しますか？この操作は元に戻せません。
      </p>
      <div class="modal-action">
        <button class="btn btn-ghost" @click="closeDeleteModal">キャンセル</button>
        <button class="btn btn-error" :disabled="saving" @click="executeDelete">
          <span v-if="saving" class="loading loading-spinner loading-xs"></span>
          削除
        </button>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop"><button @click="closeDeleteModal">close</button></form>
  </dialog>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import * as movieApi from "../../api/movie";
import HiddenPasswordModal from "../../components/HiddenPasswordModal.vue";
import type { Movie } from "../../../types/movie";

const movies = ref<Movie[]>([]);
const loading = ref(true);
const saving = ref(false);

// ---- 隠しモード / スーパーシークレットモード ----
const showHiddenMode = ref(false);
const showSuperSecretMode = ref(false);
const showAuthModal = ref(false);
let longPressTimer: ReturnType<typeof setTimeout> | null = null;

/** ダブルクリック or 長押しで隠しモードのトグル処理を開始 */
function handleIconActivate() {
  if (showHiddenMode.value || showSuperSecretMode.value) {
    // 認証モード中 → 終了してノーマルモードへ戻す
    showHiddenMode.value = false;
    showSuperSecretMode.value = false;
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

/** 認証成功時 → 認証されたモードに切り替えてデータ再取得 */
function handleAuthSuccess(mode: "hidden" | "super_secret") {
  showAuthModal.value = false;
  showHiddenMode.value = mode === "hidden";
  showSuperSecretMode.value = mode === "super_secret";
  fetchMovies();
}

const fetchMovies = async () => {
  loading.value = true;
  try {
    movies.value = await movieApi.getMovies(showHiddenMode.value, showSuperSecretMode.value);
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

// ---- 編集 ----
const editModalRef = ref<HTMLDialogElement | null>(null);
const editTarget = ref<Movie | null>(null);
const editTitle = ref("");

const openEditModal = (movie: Movie) => {
  editTarget.value = movie;
  editTitle.value = movie.title;
  editModalRef.value?.showModal();
};

const closeEditModal = () => {
  editModalRef.value?.close();
  editTarget.value = null;
};

const executeEdit = async () => {
  if (!editTarget.value || !editTitle.value.trim()) return;
  saving.value = true;
  try {
    const updated = await movieApi.updateMovie(editTarget.value.id, { title: editTitle.value.trim() });
    const idx = movies.value.findIndex((m) => m.id === editTarget.value!.id);
    if (idx !== -1) movies.value[idx] = updated;
    closeEditModal();
  } finally {
    saving.value = false;
  }
};

// ---- 削除 ----
const deleteModalRef = ref<HTMLDialogElement | null>(null);
const deleteTarget = ref<Movie | null>(null);

const openDeleteModal = (movie: Movie) => {
  deleteTarget.value = movie;
  deleteModalRef.value?.showModal();
};

const closeDeleteModal = () => {
  deleteModalRef.value?.close();
  deleteTarget.value = null;
};

const executeDelete = async () => {
  if (!deleteTarget.value) return;
  saving.value = true;
  try {
    await movieApi.deleteMovie(deleteTarget.value.id);
    movies.value = movies.value.filter((m) => m.id !== deleteTarget.value!.id);
    closeDeleteModal();
  } finally {
    saving.value = false;
  }
};
</script>
