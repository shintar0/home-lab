<template>
  <div class="space-y-3 pb-6">
    <!-- ヘッダー -->
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold flex items-center gap-2">
        <span class="material-symbols-outlined text-primary">movie</span>
        動画
      </h1>
      <RouterLink to="/movie/upload" class="btn btn-primary btn-sm gap-1">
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
      <span class="material-symbols-outlined text-5xl block mb-2">videocam_off</span>
      動画がありません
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
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import * as movieApi from "../../api/movie";
import type { Movie } from "../../../types/movie";

const movies = ref<Movie[]>([]);
const loading = ref(true);

onMounted(async () => {
  try {
    movies.value = await movieApi.getMovies();
  } finally {
    loading.value = false;
  }
});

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
</script>
