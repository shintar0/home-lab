<template>
  <div class="flex flex-col h-dvh bg-black">
    <!-- ヘッダー -->
    <div class="flex items-center justify-between px-4 py-2 bg-black/80 text-white z-10">
      <RouterLink :to="backPath" class="btn btn-ghost btn-sm text-white gap-1">
        <span class="material-symbols-outlined text-sm">arrow_back</span>
        戻る
      </RouterLink>
      <span class="text-sm font-medium truncate max-w-xs">{{ manga?.title }}</span>
      <div class="flex items-center gap-2 shrink-0">
        <!-- サムネイル設定ボタン -->
        <button class="btn btn-ghost btn-xs text-white/60 hover:text-white" :disabled="thumbnailSaving"
          title="このページをサムネイルに設定" @click="setThumbnail">
          <span v-if="thumbnailSaving" class="loading loading-spinner loading-xs"></span>
          <span v-else class="material-symbols-outlined text-sm">photo_camera</span>
        </button>
        <span class="text-sm text-white/60">{{ currentPage }} / {{ manga?.page_count }}</span>
      </div>
    </div>

    <!-- ローディング -->
    <div v-if="loading" class="flex-1 flex justify-center items-center">
      <span class="loading loading-spinner loading-lg text-primary"></span>
    </div>

    <!-- Swiperビューワー -->
    <Swiper v-else class="flex-1 w-full" :modules="swiperModules" :keyboard="{ enabled: true }" :initial-slide="0"
      direction="horizontal" @slide-change="onSlideChange">
      <SwiperSlide v-for="(url, index) in pageUrls" :key="index" class="flex items-center justify-center">
        <img :src="url" :alt="`${manga?.title} ${index + 1}ページ`"
          class="max-h-full max-w-full object-contain select-none" draggable="false" />
      </SwiperSlide>
    </Swiper>
  </div>
</template>

<script setup lang="ts">
import { Keyboard } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/vue";
import "swiper/css";
import { onMounted, ref, computed } from "vue";
import { RouterLink, useRoute } from "vue-router";
import * as mangaApi from "../../api/manga";
import type { MangaDetail } from "../../../types/manga";

const route = useRoute();
const manga = ref<MangaDetail | null>(null);
const pageUrls = ref<string[]>([]);
const currentPage = ref(1);
const loading = ref(true);
/** サムネイル設定中フラグ */
const thumbnailSaving = ref(false);
/** 横断キーに渡すモジュール（キーボード操作を有効化） */
const swiperModules = [Keyboard];

/** DEVELOPER ZONEモードを維持した戻り先URL */
const backPath = computed(() => {
  if (route.query.super_secret === "true") return "/manga/list?super_secret=true";
  if (route.query.hidden === "true") return "/manga/list?hidden=true";
  return "/manga/list";
});

onMounted(async () => {
  const id = Number(route.params.id);
  try {
    const detail = await mangaApi.getMangaById(id);
    manga.value = detail;
    pageUrls.value = detail.page_urls;
  } finally {
    loading.value = false;
  }
});

/** スライド変更時にページ番号を更新 */
const onSlideChange = (swiper: { activeIndex: number }) => {
  currentPage.value = swiper.activeIndex + 1;
};

/** 現在表示中のページをサムネイルとして保存する */
const setThumbnail = async () => {
  if (!manga.value || thumbnailSaving.value) return;
  thumbnailSaving.value = true;
  try {
    await mangaApi.upsertMangaThumbnail(manga.value.id, currentPage.value);
  } finally {
    thumbnailSaving.value = false;
  }
};
</script>
