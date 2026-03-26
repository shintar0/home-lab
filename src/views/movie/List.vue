<template>
  <div class="space-y-3 pb-6">
    <!-- ヘッダー -->
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold flex items-center gap-2">
        <!-- 戻る -->
        <router-link to="/movie" class="btn btn-ghost btn-circle btn-sm">
          <span class="material-symbols-outlined">arrow_back</span>
        </router-link>
        <!-- ダブルクリック or 長押しで隠しモードを起動 -->
        <span class="material-symbols-outlined cursor-pointer select-none transition-colors"
          :class="showSuperSecretMode ? 'text-error' : showHiddenMode ? 'text-warning' : 'text-primary'"
          :title="showSuperSecretMode ? 'TOP SECRETモード中（もう一度ダブルクリック or 長押しで終了）' : showHiddenMode ? '隠しモード中（もう一度ダブルクリック or 長押しで終了）' : ''"
          @dblclick="handleIconActivate" @mousedown="handleLongPressStart" @mouseup="handleLongPressEnd"
          @mouseleave="handleLongPressEnd" @touchstart.prevent="handleLongPressStart" @touchend="handleLongPressEnd"
          @touchcancel="handleLongPressEnd">{{
            showSuperSecretMode ? 'enhanced_encryption' : showHiddenMode ? 'lock_open' : 'movie' }}</span>
        動画
        <span v-if="showSuperSecretMode" class="badge badge-error badge-sm font-normal">SUPER SECRET</span>
        <span v-else-if="showHiddenMode" class="badge badge-warning badge-sm font-normal">SECRET</span>
      </h1>
      <RouterLink :to="showHiddenMode ? '/movie/upload?hidden=true' : '/movie/upload'"
        class="btn btn-primary btn-sm gap-1">
        <span class="material-symbols-outlined text-base">upload</span>
        アップロード
      </RouterLink>
    </div>

    <!-- タグフィルター -->
    <div v-if="allTags.length > 0" class="flex flex-wrap gap-1">
      <button v-for="tag in allTags" :key="tag.id" class="badge badge-sm cursor-pointer transition-colors"
        :class="selectedTagId === tag.id ? 'badge-primary' : 'badge-outline'" @click="toggleTagFilter(tag.id)">
        {{ tag.name }}
      </button>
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
        <RouterLink
          :to="showSuperSecretMode ? `/movie/${movie.id}?super_secret=true` : showHiddenMode ? `/movie/${movie.id}?hidden=true` : `/movie/${movie.id}`">
          <figure class="aspect-video bg-base-200 overflow-hidden rounded-t-2xl">
            <img v-if="thumbnailUrls[movie.id]" :src="thumbnailUrls[movie.id]" :alt="movie.title"
              class="w-full h-full object-cover" />
            <div v-else class="w-full h-full flex items-center justify-center text-base-content/20">
              <ThumbnailPlaceholder class="w-16 h-16" />
            </div>
          </figure>
        </RouterLink>
        <div class="card-body p-3 gap-1">
          <RouterLink
            :to="showSuperSecretMode ? `/movie/${movie.id}?super_secret=true` : showHiddenMode ? `/movie/${movie.id}?hidden=true` : `/movie/${movie.id}`">
            <p class="font-semibold text-sm line-clamp-2">{{ movie.title }}</p>
            <p v-if="movie.duration_sec" class="text-xs text-base-content/50">
              {{ formatDuration(movie.duration_sec) }}
            </p>
          </RouterLink>
          <!-- 付けられたタグ一覧 -->
          <div v-if="movie.tags.length > 0" class="flex flex-wrap gap-1 mt-1">
            <span v-for="tag in movie.tags" :key="tag.id" class="badge badge-xs badge-primary badge-outline">
              {{ tag.name }}
            </span>
          </div>
          <!-- 操作ボタン -->
          <div class="flex justify-end gap-1 border-t border-base-200 pt-2 mt-1">
            <button class="btn btn-ghost btn-xs" title="編集" @click="openEditModal(movie)">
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

  <!-- 編集モーダル（タイトル＋タグ） -->
  <dialog ref="editModalRef" class="modal">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-4">編集: {{ editTarget?.title }}</h3>
      <!-- タイトル -->
      <label class="w-full mb-4">
        <div class="label block mb-1 py-1"><span class="">タイトル</span></div>
        <input v-model="editTitle" type="text" class="input input-sm w-full" @keydown.enter="executeEdit" />
      </label>
      <!-- タグ -->
      <div class="w-full">
        <div class="label block mb-1 py-1"><span class="">タグ</span></div>
        <div v-if="tagTargetTags.length > 0" class="flex flex-wrap gap-1 mb-2">
          <span v-for="tag in tagTargetTags" :key="tag.id" class="badge badge-primary badge-sm gap-1 cursor-pointer"
            @click="removeTagFromMovie(tag.id)">
            {{ tag.name }}<span class="material-symbols-outlined text-xs">close</span>
          </span>
        </div>
        <div class="dropdown w-full"
          :class="{ 'dropdown-open': tagDropdownOpen && (filteredTagSuggestions.length > 0 || tagInput.trim().length > 0) }">
          <input type="text" v-model="tagInput" class="input input-sm w-full" placeholder="タグを検索または新規作成..."
            @focus="tagDropdownOpen = true" @blur="closeTagDropdown" @keydown.enter.prevent="selectOrAddTag" />
          <ul v-if="tagDropdownOpen && (filteredTagSuggestions.length > 0 || tagInput.trim().length > 0)"
            class="dropdown-content z-1 menu p-2 shadow bg-base-100 rounded-box w-full max-h-48 overflow-y-auto">
            <li v-for="tag in filteredTagSuggestions" :key="tag.id">
              <a @mousedown="attachExistingTag(tag)">{{ tag.name }}</a>
            </li>
            <li v-if="tagInput.trim().length > 0 && !filteredTagSuggestions.some(t => t.name === tagInput.trim())">
              <a @mousedown="createAndAttachTag" class="text-primary font-bold">NEW: {{ tagInput.trim() }}</a>
            </li>
          </ul>
        </div>
      </div>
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
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import * as movieApi from "../../api/movie";
import HiddenPasswordModal from "../../components/HiddenPasswordModal.vue";
import ThumbnailPlaceholder from "../../components/ThumbnailPlaceholder.vue";
import type { MovieTag, MovieWithTags } from "../../../types/movie";

const route = useRoute();
const movies = ref<MovieWithTags[]>([]);
const loading = ref(true);
const saving = ref(false);
/** サムネイルのbase64データURI（movie_idをキーとする） */
const thumbnailUrls = ref<Record<number, string>>({});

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
    // ノーマルモードのタグを再取得
    fetchTags();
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
  // モード切替後はそのモードのタグを再取得
  fetchTags();
  fetchMovies();
}

const fetchMovies = async () => {
  loading.value = true;
  thumbnailUrls.value = {};
  try {
    movies.value = await movieApi.getMovies(showHiddenMode.value, showSuperSecretMode.value, selectedTagId.value ?? undefined);
    await loadThumbnails();
  } finally {
    loading.value = false;
  }
};

/** 全動画のサムネイルをbase64 APIから並列で取得する（404は無視） */
const loadThumbnails = async () => {
  await Promise.all(
    movies.value.map(async (movie) => {
      try {
        const data = await movieApi.getMovieThumbnail(movie.id);
        thumbnailUrls.value[movie.id] = data.thumbnail;
      } catch {
        // サムネイル未設定は無視（プレースホルダーを表示）
      }
    }),
  );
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

onMounted(async () => {
  // Player画面から戻ってきたときにクエリパラメータからDEVELOPER ZONEモードを復元する
  if (route.query.super_secret === "true") {
    showSuperSecretMode.value = true;
  } else if (route.query.hidden === "true") {
    showHiddenMode.value = true;
  }
  await fetchTags();
  await fetchMovies();
});

// ---- 編集 ----
const editModalRef = ref<HTMLDialogElement | null>(null);
const editTarget = ref<MovieWithTags | null>(null);
const editTitle = ref("");

const openEditModal = (movie: MovieWithTags) => {
  editTarget.value = movie;
  editTitle.value = movie.title;
  tagTargetTags.value = [...movie.tags];
  tagInput.value = "";
  tagDropdownOpen.value = false;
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
const deleteTarget = ref<MovieWithTags | null>(null);

const openDeleteModal = (movie: MovieWithTags) => {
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

// ---- タグフィルター ----
const allTags = ref<MovieTag[]>([]);
const selectedTagId = ref<number | null>(null);

/** 全タグを取得（現在の表示モードに基づいてフィルタリング） */
const fetchTags = async () => {
  allTags.value = await movieApi.getMovieTags(showHiddenMode.value, showSuperSecretMode.value);
};

/** タグフィルターをトグル（同じタグを再度クリックすると解除） */
const toggleTagFilter = (tagId: number) => {
  selectedTagId.value = selectedTagId.value === tagId ? null : tagId;
  fetchMovies();
};

// ---- タグ ----
const tagTargetTags = ref<MovieTag[]>([]);
const tagSaving = ref(false);
const tagInput = ref("");
const tagDropdownOpen = ref(false);

/** タグ入力に基づいてフィルタリングされた候補（未選択のもののみ） */
const filteredTagSuggestions = computed(() => {
  const input = tagInput.value.trim().toLowerCase();
  return allTags.value.filter(
    (t) =>
      (!input || t.name.toLowerCase().includes(input)) &&
      !tagTargetTags.value.some((s) => s.id === t.id),
  );
});

/** ドロップダウンを安全に閉じる（blurイベントのタイミングずれを考慮） */
function closeTagDropdown() {
  setTimeout(() => { tagDropdownOpen.value = false; }, 150);
}

/** Enterキーで選択 or 新規作成 */
function selectOrAddTag() {
  const input = tagInput.value.trim();
  if (!input) return;
  const exact = allTags.value.find((t) => t.name === input && !tagTargetTags.value.some((s) => s.id === t.id));
  if (exact) {
    attachExistingTag(exact);
  } else {
    createAndAttachTag();
  }
}

/** タグを付ける（既存タグ選択） */
const attachExistingTag = async (tag: MovieTag) => {
  if (!editTarget.value) return;
  try {
    await movieApi.attachTagToMovie(editTarget.value.id, tag.id);
    tagTargetTags.value = [...tagTargetTags.value, tag].sort((a, b) => a.name.localeCompare(b.name));
    // 一覧側のタグも更新する
    const idx = movies.value.findIndex((m) => m.id === editTarget.value!.id);
    if (idx !== -1) {
      movies.value[idx] = { ...movies.value[idx], tags: [...tagTargetTags.value] };
    }
  } catch { /* 重複などは無視 */ }
  tagInput.value = "";
  tagDropdownOpen.value = false;
};

/** 新規タグを作成してそのまま付ける */
const createAndAttachTag = async () => {
  if (!editTarget.value) return;
  const name = tagInput.value.trim();
  if (!name) return;
  tagSaving.value = true;
  try {
    const created = await movieApi.createMovieTag(name);
    allTags.value = [...allTags.value, created].sort((a, b) => a.name.localeCompare(b.name));
    await attachExistingTag(created);
  } catch { /* 重複などは無視 */ } finally {
    tagSaving.value = false;
  }
};

/** タグを外す */
const removeTagFromMovie = async (tagId: number) => {
  if (!editTarget.value) return;
  try {
    await movieApi.detachTagFromMovie(editTarget.value.id, tagId);
    tagTargetTags.value = tagTargetTags.value.filter((t) => t.id !== tagId);
    // 一覧側のタグも更新する
    const idx = movies.value.findIndex((m) => m.id === editTarget.value!.id);
    if (idx !== -1) {
      movies.value[idx] = {
        ...movies.value[idx],
        tags: movies.value[idx].tags.filter((t) => t.id !== tagId),
      };
    }
  } catch { /* 無視 */ }
};
</script>
