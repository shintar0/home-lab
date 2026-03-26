<template>
    <div class="space-y-6 pb-20">
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined">casino</span> Mahjong
            </h1>
            <router-link to="/mahjong/input" class="btn btn-primary btn-sm">
                <span class="material-symbols-outlined text-sm">add</span> New Match
            </router-link>
        </div>

        <!-- 機能カード一覧 -->
        <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
            <router-link to="/mahjong/players"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                <div class="card-body p-4 flex flex-row items-center gap-3">
                    <span class="material-symbols-outlined text-3xl text-primary">group</span>
                    <div>
                        <p class="font-bold">Players</p>
                        <p class="text-xs text-base-content/60">プレーヤー管理</p>
                    </div>
                </div>
            </router-link>
        </div>

        <!-- 対局一覧 -->
        <h2 class="font-bold text-base text-base-content/70">対局一覧</h2>

        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <div v-else-if="matches.length === 0" class="text-center text-gray-500 py-12">
            対局記録がありません
        </div>

        <div v-else class="space-y-3">
            <router-link v-for="match in sortedMatches" :key="match.id" :to="`/mahjong/${match.id}`"
                class="card bg-base-100 shadow border border-base-200 hover:border-primary hover:shadow-primary/20 transition-shadow cursor-pointer">
                <div class="card-body p-4">
                    <div class="flex justify-between items-start gap-2">
                        <div class="space-y-1">
                            <div class="font-semibold text-base">
                                {{ match.name ?? '無名の対局' }}
                            </div>
                            <div class="text-sm text-gray-500 flex items-center gap-3 flex-wrap">
                                <span class="flex items-center gap-1">
                                    <span class="material-symbols-outlined text-sm">calendar_today</span>
                                    {{ formatDate(match.played_at) }}
                                </span>
                                <span v-if="match.location" class="flex items-center gap-1">
                                    <span class="material-symbols-outlined text-sm">location_on</span>
                                    {{ match.location }}
                                </span>
                                <span class="badge badge-outline badge-sm">{{ match.match_type }} Mahjong</span>
                            </div>
                        </div>
                        <div class="text-right shrink-0">
                            <div class="text-sm text-gray-500">{{ match.game_count }} Games</div>
                        </div>
                    </div>
                    <!-- 参加プレーヤー（収支付き） -->
                    <div class="flex flex-wrap gap-1 mt-2">
                        <span v-for="pb in match.player_balances" :key="pb.player_id"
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
            </router-link>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import * as mahjongApi from "../../api/mahjong.js";
import type { MatchWithPlayers } from "../../../types/mahjong.js";

const loading = ref(true);
const matches = ref<MatchWithPlayers[]>([]);

const sortedMatches = computed(() =>
    [...matches.value].sort(
        (a, b) => new Date(b.played_at).getTime() - new Date(a.played_at).getTime()
    )
);

const formatDate = (date: Date | string) =>
    new Intl.DateTimeFormat("ja-JP", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date(date));

onMounted(async () => {
    try {
        matches.value = await mahjongApi.getMatches();
    } finally {
        loading.value = false;
    }
});
</script>
