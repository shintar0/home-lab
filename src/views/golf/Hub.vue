<template>
  <div class="space-y-6 pb-20">
    <!-- ヘッダー -->
    <div class="flex justify-between items-center">
      <h1 class="text-2xl font-bold flex items-center gap-2">
        <span class="material-symbols-outlined">sports_golf</span> Golf
      </h1>
      <router-link to="/golf/input" class="btn btn-primary btn-sm">
        <span class="material-symbols-outlined text-sm">add</span> New Round
      </router-link>
    </div>

    <!-- 機能カード一覧 -->
    <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
      <router-link to="/golf/scores"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
        <div class="card-body p-4 flex flex-row items-center gap-3">
          <span class="material-symbols-outlined text-3xl text-primary">history</span>
          <div>
            <p class="font-bold">History</p>
            <p class="text-xs text-base-content/60">スコア履歴</p>
          </div>
        </div>
      </router-link>
      <router-link to="/golf/map"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
        <div class="card-body p-4 flex flex-row items-center gap-3">
          <span class="material-symbols-outlined text-3xl text-primary">map</span>
          <div>
            <p class="font-bold">Map</p>
            <p class="text-xs text-base-content/60">コースマップ</p>
          </div>
        </div>
      </router-link>
      <router-link to="/golf/my-clubs"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
        <div class="card-body p-4 flex flex-row items-center gap-3">
          <span class="material-symbols-outlined text-3xl text-primary">golf_course</span>
          <div>
            <p class="font-bold">My Clubs</p>
            <p class="text-xs text-base-content/60">クラブ管理</p>
          </div>
        </div>
      </router-link>
      <router-link to="/golf/companions"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
        <div class="card-body p-4 flex flex-row items-center gap-3">
          <span class="material-symbols-outlined text-3xl text-primary">group</span>
          <div>
            <p class="font-bold">Companions</p>
            <p class="text-xs text-base-content/60">同伴者管理</p>
          </div>
        </div>
      </router-link>
      <router-link to="/golf/analytics"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
        <div class="card-body p-4 flex flex-row items-center gap-3">
          <span class="material-symbols-outlined text-3xl text-primary">analytics</span>
          <div>
            <p class="font-bold">Analytics</p>
            <p class="text-xs text-base-content/60">スタッツ分析</p>
          </div>
        </div>
      </router-link>
      <router-link to="/golf/achievements"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
        <div class="card-body p-4 flex flex-row items-center gap-3">
          <span class="material-symbols-outlined text-3xl text-primary">emoji_events</span>
          <div>
            <p class="font-bold">Achievements</p>
            <p class="text-xs text-base-content/60">実績のロードマップ</p>
          </div>
        </div>
      </router-link>
    </div>

    <!-- ローディング -->
    <div v-if="loading" class="flex justify-center p-8">
      <span class="loading loading-spinner loading-lg text-primary"></span>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-6">

      <!-- Best Score -->
      <router-link v-if="summary && summary.best" :to="`/golf/scores/${summary.best.round_id}`"
        class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-success hover:shadow-success/20 transition-shadow cursor-pointer">
        <div class="card-body">
          <h2 class="card-title text-success flex items-center gap-2">
            <span class="material-symbols-outlined">emoji_events</span> Best Score
          </h2>
          <div class="stat p-0">
            <div class="stat-value text-4xl text-success">{{ summary.best.total_strokes }}</div>
            <div class="stat-desc text-sm mt-1">
              Putts: {{ summary.best.total_putters }}<br />
              {{ formatDate(summary.best.played_at) }}<br />
              {{ summary.best.club_name }}
            </div>
          </div>
        </div>
      </router-link>
      <div v-else class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body">
          <h2 class="card-title text-success flex items-center gap-2">
            <span class="material-symbols-outlined">emoji_events</span> Best Score
          </h2>
          <div class="text-gray-500 py-4">No rounds recorded yet.</div>
        </div>
      </div>

      <!-- Latest Score -->
      <router-link v-if="summary && summary.latest" :to="`/golf/scores/${summary.latest.round_id}`"
        class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-primary hover:shadow-primary/20 transition-shadow cursor-pointer">
        <div class="card-body">
          <h2 class="card-title flex items-center gap-2">
            <span class="material-symbols-outlined">schedule</span> Latest Score
          </h2>
          <div class="stat p-0">
            <div class="stat-value text-4xl">{{ summary.latest.total_strokes }}</div>
            <div class="stat-desc text-sm mt-1">
              Putts: {{ summary.latest.total_putters }}<br />
              {{ formatDate(summary.latest.played_at) }}<br />
              {{ summary.latest.club_name }}
            </div>
          </div>
        </div>
      </router-link>
      <div v-else class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body">
          <h2 class="card-title flex items-center gap-2">
            <span class="material-symbols-outlined">schedule</span> Latest Score
          </h2>
          <div class="text-gray-500 py-4">No rounds recorded yet.</div>
        </div>
      </div>

      <!-- Averages -->
      <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body">
          <h2 class="card-title text-base flex items-center gap-2">
            <span class="material-symbols-outlined">analytics</span> Averages
          </h2>
          <div v-if="summary" class="stats stats-horizontal shadow w-full">
            <div class="stat place-items-center">
              <div class="stat-title text-xs uppercase">Score</div>
              <div class="stat-value text-2xl">{{ formatNumber(summary.average_strokes) }}</div>
            </div>
            <div class="stat place-items-center">
              <div class="stat-title text-xs uppercase">Putts</div>
              <div class="stat-value text-2xl">{{ formatNumber(summary.average_putters) }}</div>
            </div>
            <div class="stat place-items-center">
              <div class="stat-title text-xs uppercase">Rounds</div>
              <div class="stat-value text-2xl">{{ summary.round_count || 0 }}</div>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import * as golfApi from "../../api/golf";
import type { GolfSummary } from "../../../types/golf";

const loading = ref(true);
const summary = ref<GolfSummary | null>(null);

// 日付フォーマット
const formatDate = (d: string | Date) => new Date(d).toLocaleDateString();
// 数値フォーマット
const formatNumber = (n: number | string | null | undefined) =>
  n ? Number(n).toFixed(1) : "-";

// データの取得
const fetchData = async () => {
  loading.value = true;
  try {
    const res = await golfApi.getSummary();
    summary.value = res;
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchData();
});
</script>