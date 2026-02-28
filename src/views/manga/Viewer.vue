<template>
  <div class="flex flex-col h-dvh bg-black">
    <!-- ヘッダー -->
    <div class="flex items-center justify-between px-4 py-2 bg-black/80 text-white z-10">
      <RouterLink to="/manga" class="btn btn-ghost btn-sm text-white gap-1">
        <span class="material-symbols-outlined text-sm">arrow_back</span>
        戻る
      </RouterLink>
      <span class="text-sm font-medium truncate max-w-xs">{{ manga?.title }}</span>
      <span class="text-sm text-white/60 shrink-0">{{ currentPage }} / {{ manga?.page_count }}</span>
    </div>

    <!-- ローディング -->
    <div v-if="loading" class="flex-1 flex justify-center items-center">
      <span class="loading loading-spinner loading-lg text-primary"></span>
    </div>

    <!-- Swiperビューワー -->
    <Swiper
      v-else
      class="flex-1 w-full"
      :modules="swiperModules"
      :keyboard="{ enabled: true }"
      :initial-slide="0"
      direction="horizontal"
      @slide-change="onSlideChange"
    >
      <SwiperSlide
        v-for="(url, index) in pageUrls"
        :key="index"
        class="flex items-center justify-center"
      >
        <img
          :src="url"
          :alt="`${manga?.title} ${index + 1}ページ`"
          class="max-h-full max-w-full object-contain select-none"
          draggable="false"
        />
      </SwiperSlide>
    </Swiper>
  </div>
</template>

<script setup lang="ts">
import { Keyboard } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/vue";
import "swiper/css";
import { onMounted, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import * as mangaApi from "../../api/manga";
import type { MangaDetail } from "../../../types/manga";

const route = useRoute();
const manga = ref<MangaDetail | null>(null);
const pageUrls = ref<string[]>([]);
const currentPage = ref(1);
const loading = ref(true);
/** Swiperに渡すモジュール（キーボード操作を有効化） */
const swiperModules = [Keyboard];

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
</script>
