<template>
    <router-link to="/golf"
        class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-success hover:shadow-success/20 transition-shadow cursor-pointer">
        <div class="card-body">
            <h2 class="card-title text-success flex items-center gap-2">
                <span class="material-symbols-outlined">sports_golf</span> Golf
            </h2>
            <div v-if="loading" class="skeleton h-32 w-full"></div>
            <div v-else-if="data && data.best">
                <div class="stat px-0">
                    <div class="stat-title">Best Score</div>
                    <div class="flex items-end gap-2">
                        <div class="stat-value text-success text-3xl">{{ data.best.total_strokes }}</div>
                        <div class="text-sm mb-2 text-gray-500">(Putts: {{ data.best.total_putters }})</div>
                    </div>
                    <div class="stat-desc mt-2">
                        <div>Date: {{ formatDate(data.best.played_at) }}</div>
                        <div class="truncate" :title="data.best.club_name">Place: {{ data.best.club_name }}</div>
                    </div>
                </div>
            </div>
            <div v-else class="text-center py-4">
                <p class="text-gray-500">No score records found.</p>
                <router-link to="/golf" class="btn btn-sm btn-outline mt-2" @click.stop>Go to Golf</router-link>
            </div>
        </div>
    </router-link>
</template>

<script setup lang="ts">
import type { GolfSummary } from "../../../types/golf";

defineProps<{
    /** ローディング中フラグ */
    loading: boolean;
    /** ゴルフサマリーデータ */
    data: GolfSummary | null;
}>();

const formatDate = (dateStr: string | Date | null | undefined) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString("ja-JP");
};
</script>
