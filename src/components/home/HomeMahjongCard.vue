<template>
    <router-link to="/mahjong"
        class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-orange-400 hover:shadow-orange-200/20 transition-shadow cursor-pointer">
        <div class="card-body">
            <h2 class="card-title text-orange-500 flex items-center gap-2">
                <span class="material-symbols-outlined">casino</span> Mahjong
            </h2>
            <div v-if="loading" class="skeleton h-32 w-full"></div>
            <div v-else-if="data">
                <div class="stat px-0">
                    <div class="stat-title font-bold text-base mb-1">
                        {{ data.name ?? '無名の対局' }}
                    </div>
                    <div class="text-xs text-gray-500 mb-2 flex items-center gap-1">
                        <span class="material-symbols-outlined text-xs">calendar_today</span>
                        {{ formatDate(data.played_at) }}
                        <span class="badge badge-outline badge-xs ml-1">{{ data.match_type }}麻雀</span>
                        <span class="ml-1">{{ data.game_count }}ゲーム</span>
                    </div>
                    <div class="flex flex-wrap gap-1">
                        <span v-for="pb in data.player_balances" :key="pb.player_id"
                            class="badge badge-sm badge-ghost gap-1">
                            {{ pb.player_name }}
                            <span
                                :class="pb.final_balance > 0 ? 'text-success' : pb.final_balance < 0 ? 'text-error' : 'text-base-content/60'"
                                class="font-semibold">
                                {{ pb.final_balance > 0 ? '+' : '' }}{{ pb.final_balance }}P
                            </span>
                        </span>
                    </div>
                </div>
            </div>
            <div v-else class="text-center py-4">
                <p class="text-gray-500">対局記録がありません。</p>
                <router-link to="/mahjong/input" class="btn btn-sm btn-outline mt-2" @click.stop>新規対局</router-link>
            </div>
        </div>
    </router-link>
</template>

<script setup lang="ts">
import type { MatchWithPlayers } from "../../../types/mahjong";

defineProps<{
    /** ローディング中フラグ */
    loading: boolean;
    /** 最新対局データ */
    data: MatchWithPlayers | null;
}>();

const formatDate = (dateStr: string | Date | null | undefined) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString("ja-JP");
};
</script>
