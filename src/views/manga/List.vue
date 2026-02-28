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
        >{{ showHiddenMode ? 'lock_open' : 'auto_stories' }}</span>
        漫画
        <span v-if="showHiddenMode" class="badge badge-warning badge-sm font-normal">SECRET</span>
      </h1>
      <RouterLink
        :to="showHiddenMode ? '/manga/upload?hidden=true' : '/manga/upload'"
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
    <div v-else-if="mangas.length === 0" class="text-center text-base-content/50 py-12">
      <span class="material-symbols-outlined text-5xl block mb-2">{{ showHiddenMode ? 'lock' : 'menu_book' }}</span>
      {{ showHiddenMode ? '隠し漫画がありません' : '漫画がありません' }}
    </div>

    <!-- 一覧グリッド -->
    <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-4">
      <RouterLink
        v-for="manga in mangas"
        :key="manga.id"
        :to="`/manga/${manga.id}`"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md transition-shadow cursor-pointer"
      >
        <!-- サムネイル（未設定の場合はプレースホルダー） -->
        <figure class="aspect-[3/4] bg-base-200 overflow-hidden rounded-t-2xl">
          <img
            v-if="manga.thumbnail_key"
            :src="thumbnailUrls[manga.id]"
            :alt="manga.title"
            class="w-full h-full object-cover"
          />
          <div v-else class="w-full h-full flex items-center justify-center text-base-content/30">
            <span class="material-symbols-outlined text-4xl">menu_book</span>
          </div>
        </figure>
        <div class="card-body p-3">
          <p class="font-semibold text-sm line-clamp-2">{{ manga.title }}</p>
          <p class="text-xs text-base-content/50">{{ manga.page_count }}ページ</p>
        </div>
      </RouterLink>
    </div>
  </div>

  <!-- 隠しモード認証モーダル -->
  <AuthenticationModal
    v-if="showAuthModal"
    feature-name="隠し漫画"
    @success="handleAuthSuccess"
    @cancel="showAuthModal = false"
  />
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import * as mangaApi from "../../api/manga";
import AuthenticationModal from "../../components/AuthenticationModal.vue";
import type { Manga } from "../../../types/manga";

const mangas = ref<Manga[]>([]);
const loading = ref(true);
/** サムネイルの署名付きURL（manga_idをキーとする） */
const thumbnailUrls = ref<Record<number, string>>({});

// ---- 隠しモード ----
const showHiddenMode = ref(false);
const showAuthModal = ref(false);
let longPressTimer: ReturnType<typeof setTimeout> | null = null;

/** ダブルクリック or 長押しで隠しモードのトグル処理を開始 */
function handleIconActivate() {
  if (showHiddenMode.value) {
    // 隠しモード中 → 終了してノーマルモードへ戻す
    showHiddenMode.value = false;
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

/** 認証成功時 → 隠しモードに切り替えてデータ再取得 */
function handleAuthSuccess() {
  showAuthModal.value = false;
  showHiddenMode.value = true;
  fetchMangas();
}

const fetchMangas = async () => {
  loading.value = true;
  thumbnailUrls.value = {};
  try {
    mangas.value = await mangaApi.getMangas(showHiddenMode.value);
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
</script>
