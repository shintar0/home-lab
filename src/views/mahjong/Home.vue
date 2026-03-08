<template>
    <div class="space-y-6 pb-20">
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined">casino</span> Mahjong
            </h1>
            <div class="flex gap-2 items-center">
                <!-- サブメニュー（PC では横並び、スマホではドロップダウン） -->
                <div class="hidden sm:flex gap-2">
                    <router-link to="/mahjong/players" class="btn btn-ghost btn-sm" title="プレーヤー管理">
                        <span class="material-symbols-outlined">group</span>
                    </router-link>
                </div>
                <div class="dropdown dropdown-end sm:hidden">
                    <button tabindex="0" class="btn btn-ghost btn-sm">
                        <span class="material-symbols-outlined">more_vert</span>
                    </button>
                    <ul tabindex="0"
                        class="dropdown-content menu bg-base-100 rounded-box shadow border border-base-200 z-10 w-44 p-2 gap-1">
                        <li>
                            <router-link to="/mahjong/players" class="flex items-center gap-2">
                                <span class="material-symbols-outlined text-sm">group</span>プレーヤー管理
                            </router-link>
                        </li>
                    </ul>
                </div>
                <router-link to="/mahjong/input" class="btn btn-primary btn-sm">
                    <span class="material-symbols-outlined text-sm">add</span> 新規対局
                </router-link>
            </div>
        </div>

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
                                <span class="badge badge-outline badge-sm">{{ match.match_type }}麻雀</span>
                            </div>
                        </div>
                        <div class="text-right flex-shrink-0">
                            <div class="text-sm text-gray-500">{{ match.game_count }}ゲーム</div>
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
