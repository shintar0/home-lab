<template>
  <div class="space-y-6 pb-20">
    <div class="flex justify-between items-center">
      <h1 class="text-2xl font-bold flex items-center gap-2">
        <span class="material-symbols-outlined">sports_golf</span> Golf
      </h1>
      <div class="flex gap-2 items-center">
        <!-- サブメニュー（スマホではドロップダウン、PC では横並び） -->
        <div class="hidden sm:flex gap-2">
          <router-link to="/golf/map" class="btn btn-ghost btn-sm" title="コースマップ">
            <span class="material-symbols-outlined">map</span>
          </router-link>
          <router-link to="/golf/my-clubs" class="btn btn-ghost btn-sm" title="My Clubs">
            <span class="material-symbols-outlined">golf_course</span>
          </router-link>
          <router-link to="/golf/practice-notes" class="btn btn-ghost btn-sm" title="練習日記">
            <span class="material-symbols-outlined">edit_note</span>
          </router-link>
          <router-link to="/golf/distance-notes" class="btn btn-ghost btn-sm" title="距離メモ">
            <span class="material-symbols-outlined">straighten</span>
          </router-link>
          <router-link to="/golf/scores" class="btn btn-ghost btn-sm" title="History">
            <span class="material-symbols-outlined">history</span>
          </router-link>
        </div>
        <!-- スマホ用ドロップダウン -->
        <div class="dropdown dropdown-end sm:hidden">
          <button tabindex="0" class="btn btn-ghost btn-sm">
            <span class="material-symbols-outlined">more_vert</span>
          </button>
          <ul tabindex="0"
            class="dropdown-content menu bg-base-100 rounded-box shadow border border-base-200 z-10 w-40 p-2 gap-1">
            <li>
              <router-link to="/golf/map" class="flex items-center gap-2">
                <span class="material-symbols-outlined text-sm">map</span>コースマップ
              </router-link>
            </li>
            <li>
              <router-link to="/golf/my-clubs" class="flex items-center gap-2">
                <span class="material-symbols-outlined text-sm">golf_course</span>My Clubs
              </router-link>
            </li>
            <li>
              <router-link to="/golf/practice-notes" class="flex items-center gap-2">
                <span class="material-symbols-outlined text-sm">edit_note</span>練習日記
              </router-link>
            </li>
            <li>
              <router-link to="/golf/distance-notes" class="flex items-center gap-2">
                <span class="material-symbols-outlined text-sm">straighten</span>距離メモ
              </router-link>
            </li>
            <li>
              <router-link to="/golf/scores" class="flex items-center gap-2">
                <span class="material-symbols-outlined text-sm">history</span>History
              </router-link>
            </li>
          </ul>
        </div>
        <router-link to="/golf/input" class="btn btn-primary btn-sm">
          <span class="material-symbols-outlined text-sm">add</span> New Round
        </router-link>
      </div>
    </div>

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