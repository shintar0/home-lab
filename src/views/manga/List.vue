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
            showHiddenMode ? 'lock_open' : 'auto_stories' }}</span>
        漫画
        <span v-if="showHiddenMode" class="badge badge-warning badge-sm font-normal">SECRET</span>
      </h1>
      <RouterLink :to="showHiddenMode ? '/manga/upload?hidden=true' : '/manga/upload'"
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
    <div v-else-if="mangas.length === 0" class="text-center text-base-content/50 py-12">
      <span class="material-symbols-outlined text-5xl block mb-2">{{ showSuperSecretMode ? 'lock' : showHiddenMode ?
        'lock' : 'menu_book' }}</span>
      {{ showSuperSecretMode ? 'TOP SECRETコンテンツがありません' : showHiddenMode ? '隠し漫画がありません' : '漫画がありません' }}
    </div>

    <!-- 一覧グリッド -->
    <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-4">
      <div v-for="manga in mangas" :key="manga.id"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md transition-shadow">
        <!-- サムネイル（未設定の場合はプレースホルダー） -->
        <RouterLink :to="`/manga/${manga.id}`">
          <figure class="aspect-[3/4] bg-base-200 overflow-hidden rounded-t-2xl">
            <img v-if="manga.thumbnail_key" :src="thumbnailUrls[manga.id]" :alt="manga.title"
              class="w-full h-full object-cover" />
            <div v-else class="w-full h-full flex items-center justify-center text-base-content/30">
              <span class="material-symbols-outlined text-4xl">menu_book</span>
            </div>
          </figure>
        </RouterLink>
        <div class="card-body p-3">
          <RouterLink :to="`/manga/${manga.id}`">
            <p class="font-semibold text-sm line-clamp-2">{{ manga.title }}</p>
            <p class="text-xs text-base-content/50">{{ manga.page_count }}ページ</p>
          </RouterLink>
          <!-- 操作ボタン -->
          <div class="flex justify-end gap-1 border-t border-base-200 pt-2 mt-1">
            <button class="btn btn-ghost btn-xs" title="タイトルを編集" @click="openEditModal(manga)">
              <span class="material-symbols-outlined text-sm">edit</span>
            </button>
            <button class="btn btn-ghost btn-xs text-error" title="削除" @click="openDeleteModal(manga)">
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
      <h3 class="font-bold text-lg mb-2">漫画を削除</h3>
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
import * as mangaApi from "../../api/manga";
import HiddenPasswordModal from "../../components/HiddenPasswordModal.vue";
import type { Manga } from "../../../types/manga";

const mangas = ref<Manga[]>([]);
const loading = ref(true);
const saving = ref(false);
/** サムネイルの署名付きURL（manga_idをキーとする） */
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
    fetchMangas();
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
  fetchMangas();
}

const fetchMangas = async () => {
  loading.value = true;
  thumbnailUrls.value = {};
  try {
    mangas.value = await mangaApi.getMangas(showHiddenMode.value, showSuperSecretMode.value);
    await loadThumbnails();
  } finally {
    loading.value = false;
  }
};

/** サムネイル付きの漫画について詳細APIから1ページ目URLを取得する */
const loadThumbnails = async () => {
  const targets = mangas.value.filter((m) => m.thumbnail_key);
  // 並列リクエストして取得
  await Promise.all(
    targets.map(async (manga) => {
      try {
        const detail = await mangaApi.getMangaById(manga.id);
        if (detail.page_urls.length > 0) {
          thumbnailUrls.value[manga.id] = detail.page_urls[0];
        }
      } catch {
        // サムネイル取得失敗は無視（プレースホルダーを表示）
      }
    }),
  );
};

onMounted(fetchMangas);

// ---- 編集 ----
const editModalRef = ref<HTMLDialogElement | null>(null);
const editTarget = ref<Manga | null>(null);
const editTitle = ref("");

const openEditModal = (manga: Manga) => {
  editTarget.value = manga;
  editTitle.value = manga.title;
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
    const updated = await mangaApi.updateManga(editTarget.value.id, { title: editTitle.value.trim() });
    const idx = mangas.value.findIndex((m) => m.id === editTarget.value!.id);
    if (idx !== -1) mangas.value[idx] = updated;
    closeEditModal();
  } finally {
    saving.value = false;
  }
};

// ---- 削除 ----
const deleteModalRef = ref<HTMLDialogElement | null>(null);
const deleteTarget = ref<Manga | null>(null);

const openDeleteModal = (manga: Manga) => {
  deleteTarget.value = manga;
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
    await mangaApi.deleteManga(deleteTarget.value.id);
    mangas.value = mangas.value.filter((m) => m.id !== deleteTarget.value!.id);
    closeDeleteModal();
  } finally {
    saving.value = false;
  }
};
</script>
