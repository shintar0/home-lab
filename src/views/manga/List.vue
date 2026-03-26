<template>
  <div class="space-y-3 pb-6">
    <!-- ヘッダー -->
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold flex items-center gap-2">
        <!-- 戻る -->
        <router-link to="/manga" class="btn btn-ghost btn-circle btn-sm">
          <span class="material-symbols-outlined">arrow_back</span>
        </router-link>
        <!-- ダブルクリック or 長押しで隠しモードを起動 -->
        <span class="material-symbols-outlined cursor-pointer select-none transition-colors"
          :class="showHiddenMode ? 'text-warning' : 'text-primary'"
          :title="showHiddenMode ? '隠しモード中（もう一度ダブルクリック or 長押しで終了）' : ''" @dblclick="handleIconActivate"
          @mousedown="handleLongPressStart" @mouseup="handleLongPressEnd" @mouseleave="handleLongPressEnd"
          @touchstart.prevent="handleLongPressStart" @touchend="handleLongPressEnd" @touchcancel="handleLongPressEnd">{{
            showHiddenMode ? 'lock_open' : 'auto_stories' }}</span>
        Manga
        <span v-if="showHiddenMode" class="badge badge-warning badge-sm font-normal">SECRET</span>
      </h1>
      <!-- アイコンのみボタン群（sm以上） -->
      <RouterLink :to="showHiddenMode ? '/manga/upload?hidden=true' : '/manga/upload'"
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
        <RouterLink
          :to="showSuperSecretMode ? `/manga/${manga.id}?super_secret=true` : showHiddenMode ? `/manga/${manga.id}?hidden=true` : `/manga/${manga.id}`">
          <figure class="aspect-3/4 bg-base-200 overflow-hidden rounded-t-2xl">
            <img v-if="thumbnailUrls[manga.id]" :src="thumbnailUrls[manga.id]" :alt="manga.title"
              class="w-full h-full object-cover" />
            <div v-else class="w-full h-full flex items-center justify-center text-base-content/20">
              <ThumbnailPlaceholder class="w-16 h-16" />
            </div>
          </figure>
        </RouterLink>
        <div class="card-body p-3">
          <RouterLink
            :to="showSuperSecretMode ? `/manga/${manga.id}?super_secret=true` : showHiddenMode ? `/manga/${manga.id}?hidden=true` : `/manga/${manga.id}`">
            <p class="font-semibold text-sm line-clamp-2">{{ manga.title }}</p>
            <p class="text-xs text-base-content/50">{{ manga.page_count }}ページ</p>
          </RouterLink>
          <!-- 付けられたタグ一覧 -->
          <div v-if="manga.tags.length > 0" class="flex flex-wrap gap-1 mt-1">
            <span v-for="tag in manga.tags" :key="tag.id" class="badge badge-xs badge-primary badge-outline">
              {{ tag.name }}
            </span>
          </div>
          <!-- 操作ボタン -->
          <div class="flex justify-end gap-1 border-t border-base-200 pt-2 mt-1">
            <button class="btn btn-ghost btn-xs" title="編集" @click="openEditModal(manga)">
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

  <!-- 編集モーダル（タイトル + タグ） -->
  <dialog ref="editModalRef" class="modal">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-4">編集: {{ editTarget?.title }}</h3>
      <!-- タイトル -->
      <label class="w-full mb-4">
        <div class="label block mb-1 py-1"><span class="">タイトル</span></div>
        <input v-model="editTitle" type="text" class="input w-full" @keydown.enter="executeEdit" />
      </label>
      <!-- タグ -->
      <div class="w-full">
        <div class="label block mb-1 py-1"><span class="">タグ</span></div>
        <div v-if="tagTargetTags.length > 0" class="flex flex-wrap gap-1 mb-2">
          <span v-for="tag in tagTargetTags" :key="tag.id" class="badge badge-primary badge-sm gap-1 cursor-pointer"
            @click="removeTagFromManga(tag.id)">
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
      <!-- 作者 -->
      <div class="w-full mt-4">
        <div class="label block mb-1 py-1"><span class="">作者</span></div>
        <AutocompleteSelect :options="allAuthors" v-model="editAuthor" :multiple="false" placeholder="作者を検索または新規作成..."
          :onCreate="createEditAuthor" />
      </div>
      <!-- サークル -->
      <div class="w-full mt-4">
        <div class="label block mb-1 py-1"><span class="">サークル</span></div>
        <AutocompleteSelect :options="allCircles" v-model="editCircle" :multiple="false" placeholder="サークルを検索または新規作成..."
          :onCreate="createEditCircle" />
      </div>
      <!-- 単行本 -->
      <div class="w-full mt-4">
        <div class="label block mb-1 py-1"><span class="">単行本</span></div>
        <AutocompleteSelect :options="allBooks" v-model="editBook" :multiple="false" placeholder="単行本を検索または新規作成..."
          :onCreate="createEditBook" />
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
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import * as mangaApi from "../../api/manga";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";
import HiddenPasswordModal from "../../components/HiddenPasswordModal.vue";
import ThumbnailPlaceholder from "../../components/ThumbnailPlaceholder.vue";
import type { MangaAuthor, MangaBook, MangaCircle, MangaTag, MangaWithTags } from "../../../types/manga";

const route = useRoute();
const mangas = ref<MangaWithTags[]>([]);
const loading = ref(true);
const saving = ref(false);
/** サムネイルのbase64データURI（manga_idをキーとする） */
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
  // モード切替後はそのモードのタグを再取得
  fetchTags();
  fetchMangas();
}

const fetchMangas = async () => {
  loading.value = true;
  thumbnailUrls.value = {};
  try {
    mangas.value = await mangaApi.getMangas(showHiddenMode.value, showSuperSecretMode.value, selectedTagId.value ?? undefined);
    await loadThumbnails();
  } finally {
    loading.value = false;
  }
};

/** 全漫画のサムネイルをbase64 APIから並列で取得する（404は無視） */
const loadThumbnails = async () => {
  await Promise.all(
    mangas.value.map(async (manga) => {
      try {
        const data = await mangaApi.getMangaThumbnail(manga.id);
        thumbnailUrls.value[manga.id] = data.thumbnail;
      } catch {
        // サムネイル未設定は無視（プレースホルダーを表示）
      }
    }),
  );
};

onMounted(async () => {
  // Viewer画面から戻ってきたときにクエリパラメータからDEVELOPER ZONEモードを復元する
  if (route.query.super_secret === "true") {
    showSuperSecretMode.value = true;
  } else if (route.query.hidden === "true") {
    showHiddenMode.value = true;
  }
  await fetchTags();
  await fetchAuthorsCirclesBooks();
  await fetchMangas();
});

// ---- author/circle/book ----
const allAuthors = ref<MangaAuthor[]>([]);
const allCircles = ref<MangaCircle[]>([]);
const allBooks = ref<MangaBook[]>([]);

const fetchAuthorsCirclesBooks = async () => {
  const [authors, circles, books] = await Promise.all([
    mangaApi.getMangaAuthors(),
    mangaApi.getMangaCircles(),
    mangaApi.getMangaBooks(),
  ]);
  allAuthors.value = authors;
  allCircles.value = circles;
  allBooks.value = books;
};

/** 編集ダイアログ内の作者新規作成 */
const createEditAuthor = async (name: string): Promise<MangaAuthor> => {
  const created = await mangaApi.createMangaAuthor(name);
  allAuthors.value = [...allAuthors.value, created].sort((a, b) => a.name.localeCompare(b.name));
  return created;
};

/** 編集ダイアログ内のサークル新規作成 */
const createEditCircle = async (name: string): Promise<MangaCircle> => {
  const created = await mangaApi.createMangaCircle(name);
  allCircles.value = [...allCircles.value, created].sort((a, b) => a.name.localeCompare(b.name));
  return created;
};

/** 編集ダイアログ内の単行本新規作成 */
const createEditBook = async (name: string): Promise<MangaBook> => {
  const created = await mangaApi.createMangaBook({ name });
  allBooks.value = [...allBooks.value, created].sort((a, b) => a.name.localeCompare(b.name));
  return created;
};

// ---- 編集 ----
const editModalRef = ref<HTMLDialogElement | null>(null);
const editTarget = ref<MangaWithTags | null>(null);
const editTitle = ref("");
const editAuthor = ref<MangaAuthor | null>(null);
const editCircle = ref<MangaCircle | null>(null);
const editBook = ref<MangaBook | null>(null);

const openEditModal = (manga: MangaWithTags) => {
  editTarget.value = manga;
  editTitle.value = manga.title;
  tagTargetTags.value = [...manga.tags];
  tagInput.value = "";
  tagDropdownOpen.value = false;
  editAuthor.value = allAuthors.value.find((a) => a.id === manga.author_id) ?? null;
  editCircle.value = allCircles.value.find((c) => c.id === manga.circle_id) ?? null;
  editBook.value = allBooks.value.find((b) => b.id === manga.book_id) ?? null;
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
    const updated = await mangaApi.updateManga(editTarget.value.id, {
      title: editTitle.value.trim(),
      author_id: editAuthor.value?.id ?? null,
      circle_id: editCircle.value?.id ?? null,
      book_id: editBook.value?.id ?? null,
    });
    const idx = mangas.value.findIndex((m) => m.id === editTarget.value!.id);
    if (idx !== -1) mangas.value[idx] = { ...mangas.value[idx], ...updated };
    closeEditModal();
  } finally {
    saving.value = false;
  }
};

// ---- 削除 ----
const deleteModalRef = ref<HTMLDialogElement | null>(null);
const deleteTarget = ref<MangaWithTags | null>(null);

const openDeleteModal = (manga: MangaWithTags) => {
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

// ---- タグフィルター ----
const allTags = ref<MangaTag[]>([]);
const selectedTagId = ref<number | null>(null);

/** 全タグを取得（現在の表示モードに基づいてフィルタリング） */
const fetchTags = async () => {
  allTags.value = await mangaApi.getMangaTags(showHiddenMode.value, showSuperSecretMode.value);
};

/** タグフィルターをトグル（同じタグを再度クリックすると解除） */
const toggleTagFilter = (tagId: number) => {
  selectedTagId.value = selectedTagId.value === tagId ? null : tagId;
  fetchMangas();
};

// ---- タグ付け ----
/** タグ付けモーダル内で現在選択中のタグ */
const tagTargetTags = ref<MangaTag[]>([]);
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
const attachExistingTag = async (tag: MangaTag) => {
  if (!editTarget.value) return;
  try {
    await mangaApi.attachTagToManga(editTarget.value.id, tag.id);
    tagTargetTags.value = [...tagTargetTags.value, tag].sort((a, b) => a.name.localeCompare(b.name));
    // 一覧側のタグも更新する
    const idx = mangas.value.findIndex((m) => m.id === editTarget.value!.id);
    if (idx !== -1) {
      mangas.value[idx] = { ...mangas.value[idx], tags: [...tagTargetTags.value] };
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
    const created = await mangaApi.createMangaTag(name);
    allTags.value = [...allTags.value, created].sort((a, b) => a.name.localeCompare(b.name));
    await attachExistingTag(created);
  } catch { /* 重複などは無視 */ } finally {
    tagSaving.value = false;
  }
};

/** タグを外す */
const removeTagFromManga = async (tagId: number) => {
  if (!editTarget.value) return;
  try {
    await mangaApi.detachTagFromManga(editTarget.value.id, tagId);
    tagTargetTags.value = tagTargetTags.value.filter((t) => t.id !== tagId);
    // 一覧側のタグも更新する
    const idx = mangas.value.findIndex((m) => m.id === editTarget.value!.id);
    if (idx !== -1) {
      mangas.value[idx] = {
        ...mangas.value[idx],
        tags: mangas.value[idx].tags.filter((t) => t.id !== tagId),
      };
    }
  } catch { /* 無視 */ }
};
</script>
