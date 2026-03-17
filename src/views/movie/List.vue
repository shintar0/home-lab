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
      <!-- アイコンのみボタン群（sm以上） -->
      <div class="hidden sm:flex items-center gap-2">
        <button class="btn btn-ghost btn-sm" title="タグ管理" @click="openTagManageModal">
          <span class="material-symbols-outlined text-base">label</span>
        </button>
        <RouterLink :to="showHiddenMode ? '/movie/upload?hidden=true' : '/movie/upload'"
          class="btn btn-primary btn-sm gap-1">
          <span class="material-symbols-outlined text-base">upload</span>
          アップロード
        </RouterLink>
      </div>
      <!-- sm未満はドロップダウン -->
      <div class="dropdown dropdown-end sm:hidden">
        <button tabindex="0" class="btn btn-ghost btn-sm">
          <span class="material-symbols-outlined">more_vert</span>
        </button>
        <ul tabindex="0" class="dropdown-content menu bg-base-100 rounded-box z-50 w-40 p-1 shadow">
          <li><a @click="openTagManageModal">
              <span class="material-symbols-outlined text-sm">label</span>タグ管理
            </a></li>
          <li>
            <RouterLink :to="showHiddenMode ? '/movie/upload?hidden=true' : '/movie/upload'">
              <span class="material-symbols-outlined text-sm">upload</span>アップロード
            </RouterLink>
          </li>
        </ul>
      </div>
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
        <RouterLink :to="`/movie/${movie.id}`">
          <figure class="aspect-video bg-base-200 overflow-hidden rounded-t-2xl">
            <img v-if="thumbnailUrls[movie.id]" :src="thumbnailUrls[movie.id]" :alt="movie.title"
              class="w-full h-full object-cover" />
            <div v-else class="w-full h-full flex items-center justify-center text-base-content/20">
              <ThumbnailPlaceholder class="w-16 h-16" />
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
          <!-- 付けられたタグ一覧 -->
          <div v-if="movie.tags.length > 0" class="flex flex-wrap gap-1 mt-1">
            <span v-for="tag in movie.tags" :key="tag.id" class="badge badge-xs badge-primary badge-outline">
              {{ tag.name }}
            </span>
          </div>
          <!-- 操作ボタン -->
          <div class="flex justify-end gap-1 border-t border-base-200 pt-2 mt-1">
            <button class="btn btn-ghost btn-xs" title="タグを編集" @click="openTagModal(movie)">
              <span class="material-symbols-outlined text-sm">label</span>
            </button>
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

  <!-- タグ付けモーダル -->
  <dialog ref="tagModalRef" class="modal">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-4">タグを編集ﾚ{{ tagTarget?.title }}</h3>
      <div v-if="allTags.length === 0" class="text-sm text-base-content/50">
        タグがありません。「タグ管理」から作成してください。
      </div>
      <div v-else class="flex flex-wrap gap-2">
        <button v-for="tag in allTags" :key="tag.id" class="badge badge-md cursor-pointer transition-colors"
          :class="tagTargetTagIds.has(tag.id) ? 'badge-primary' : 'badge-outline'" :disabled="tagSaving"
          @click="toggleTagOnMovie(tag.id)">
          {{ tag.name }}
        </button>
      </div>
      <div class="modal-action">
        <button class="btn btn-ghost" @click="closeTagModal">閉じる</button>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop"><button @click="closeTagModal">close</button></form>
  </dialog>

  <!-- タグ管理モーダル -->
  <dialog ref="tagManageModalRef" class="modal">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-4">タグ管理</h3>
      <!-- 新規タグ作成 -->
      <div class="flex gap-2 mb-4">
        <input v-model="newTagName" type="text" placeholder="新しいタグ名" class="input input-bordered input-sm flex-1"
          @keydown.enter="executeCreateTag" />
        <button class="btn btn-primary btn-sm" :disabled="!newTagName.trim() || tagSaving" @click="executeCreateTag">
          <span v-if="tagSaving" class="loading loading-spinner loading-xs"></span>
          追加
        </button>
      </div>
      <!-- タグ一覧 -->
      <div v-if="allTags.length === 0" class="text-sm text-base-content/50">タグがありません</div>
      <ul v-else class="space-y-1">
        <li v-for="tag in allTags" :key="tag.id"
          class="flex items-center justify-between py-1 border-b border-base-200">
          <span class="text-sm">{{ tag.name }}</span>
          <button class="btn btn-ghost btn-xs text-error" :disabled="tagSaving" @click="executeDeleteTag(tag.id)">
            <span class="material-symbols-outlined text-sm">delete</span>
          </button>
        </li>
      </ul>
      <div class="modal-action">
        <button class="btn btn-ghost" @click="closeTagManageModal">閉じる</button>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop"><button @click="closeTagManageModal">close</button></form>
  </dialog>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import * as movieApi from "../../api/movie";
import HiddenPasswordModal from "../../components/HiddenPasswordModal.vue";
import ThumbnailPlaceholder from "../../components/ThumbnailPlaceholder.vue";
import type { MovieTag, MovieWithTags } from "../../../types/movie";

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

/** 全タグを取得 */
const fetchTags = async () => {
  allTags.value = await movieApi.getMovieTags();
};

/** タグフィルターをトグル（同じタグを再度クリックすると解除） */
const toggleTagFilter = (tagId: number) => {
  selectedTagId.value = selectedTagId.value === tagId ? null : tagId;
  fetchMovies();
};

// ---- タグ付けモーダル ----
const tagModalRef = ref<HTMLDialogElement | null>(null);
const tagTarget = ref<MovieWithTags | null>(null);
/** タグ付けモーダル内で現在選択中のタグIDセット */
const tagTargetTagIds = ref<Set<number>>(new Set());
const tagSaving = ref(false);

const openTagModal = (movie: MovieWithTags) => {
  tagTarget.value = movie;
  tagTargetTagIds.value = new Set(movie.tags.map((t) => t.id));
  tagModalRef.value?.showModal();
};

const closeTagModal = () => {
  tagModalRef.value?.close();
  tagTarget.value = null;
};

/** タグ付けモーダルでタグをトグル */
const toggleTagOnMovie = async (tagId: number) => {
  if (!tagTarget.value || tagSaving.value) return;
  tagSaving.value = true;
  try {
    if (tagTargetTagIds.value.has(tagId)) {
      // タグを外す
      await movieApi.detachTagFromMovie(tagTarget.value.id, tagId);
      tagTargetTagIds.value.delete(tagId);
    } else {
      // タグを付ける
      await movieApi.attachTagToMovie(tagTarget.value.id, tagId);
      tagTargetTagIds.value.add(tagId);
    }
    // 一覧側のタグも更新する
    const tag = allTags.value.find((t) => t.id === tagId);
    const idx = movies.value.findIndex((m) => m.id === tagTarget.value!.id);
    if (idx !== -1 && tag) {
      const currentTags = movies.value[idx].tags;
      movies.value[idx] = {
        ...movies.value[idx],
        tags: tagTargetTagIds.value.has(tagId)
          ? [...currentTags, tag].sort((a, b) => a.name.localeCompare(b.name))
          : currentTags.filter((t) => t.id !== tagId),
      };
    }
  } finally {
    tagSaving.value = false;
  }
};

// ---- タグ管理モーダル ----
const tagManageModalRef = ref<HTMLDialogElement | null>(null);
const newTagName = ref("");

const openTagManageModal = () => {
  newTagName.value = "";
  tagManageModalRef.value?.showModal();
};

const closeTagManageModal = () => {
  tagManageModalRef.value?.close();
};

/** タグを新規作成 */
const executeCreateTag = async () => {
  if (!newTagName.value.trim() || tagSaving.value) return;
  tagSaving.value = true;
  try {
    const created = await movieApi.createMovieTag(newTagName.value.trim());
    allTags.value = [...allTags.value, created].sort((a, b) => a.name.localeCompare(b.name));
    newTagName.value = "";
  } finally {
    tagSaving.value = false;
  }
};

/** タグを削除 */
const executeDeleteTag = async (tagId: number) => {
  if (tagSaving.value) return;
  tagSaving.value = true;
  try {
    await movieApi.deleteMovieTag(tagId);
    allTags.value = allTags.value.filter((t) => t.id !== tagId);
    // タグ削除後は各動画のタグを更新
    movies.value = movies.value.map((m) => ({
      ...m,
      tags: m.tags.filter((t) => t.id !== tagId),
    }));
    // フィルターが削除タグなら解除
    if (selectedTagId.value === tagId) {
      selectedTagId.value = null;
      await fetchMovies();
    }
  } finally {
    tagSaving.value = false;
  }
};
</script>
