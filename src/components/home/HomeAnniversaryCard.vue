<template>
    <router-link to="/anniversary"
        class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-pink-400 hover:shadow-pink-200/20 transition-shadow cursor-pointer">
        <div class="card-body">
            <h2 class="card-title text-pink-500 flex items-center gap-2">
                <span class="material-symbols-outlined">celebration</span> Anniversary
            </h2>
            <div v-if="loading" class="skeleton h-32 w-full"></div>
            <div v-else-if="data.length > 0">
                <!-- 近い順に最大3件の記念日を個別表示 -->
                <div class="stat-title mb-2">直近の記念日</div>
                <div v-for="item in data" :key="item.day.id" class="mb-3">
                    <div class="font-semibold text-pink-500">{{ item.day.name }}</div>
                    <div class="text-xs text-base-content/60 mt-0.5">
                        <span v-if="item.days_until === 0" class="text-pink-500 font-bold">今日！🎉</span>
                        <span v-else>{{ formatUpcomingDate(item.upcoming_date) }}（あと{{ item.days_until }}日）</span>
                    </div>
                    <div class="flex gap-1 flex-wrap mt-0.5" v-if="item.genres.length > 0">
                        <span v-for="g in item.genres" :key="g.id" class="badge badge-soft badge-secondary text-xs">{{
                            g.name }}</span>
                    </div>
                </div>
            </div>
            <div v-else class="text-center py-4">
                <p class="text-gray-500">記念日が登録されていません。</p>
                <router-link to="/anniversary" class="btn btn-sm btn-outline mt-2"
                    @click.stop>Anniversaryへ</router-link>
            </div>
        </div>
    </router-link>
</template>

<script setup lang="ts">
import type { NextAnniversary } from "../../../types/anniversary";

defineProps<{
    /** ローディング中フラグ */
    loading: boolean;
    /** 直近の記念日一覧 */
    data: NextAnniversary;
}>();

// upcoming_date（YYYY-MM-DD）を「MM月DD日」形式に変換
const formatUpcomingDate = (dateStr: string): string => {
    const [, mm, dd] = dateStr.split("-");
    return `${Number(mm)}月${Number(dd)}日`;
};
</script>
