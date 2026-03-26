<template>
    <div class="space-y-6 pb-20 max-w-4xl mx-auto">
        <div class="flex justify-between items-center">
            <div class="flex items-center gap-2">
                <router-link to="/mahjong" class="btn btn-ghost btn-sm btn-square">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <h1 class="text-2xl font-bold">Match Details</h1>
            </div>
            <div class="flex gap-2">
                <router-link v-if="match" :to="`/mahjong/input/${match.id}`" class="btn btn-outline btn-sm">
                    <span class="material-symbols-outlined text-sm">edit</span>
                    Edit
                </router-link>
                <button v-if="match" class="btn btn-outline btn-error btn-sm" @click="confirmDelete">
                    <span class="material-symbols-outlined text-sm">delete</span>
                    Delete
                </button>
            </div>
        </div>

        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <template v-else-if="match">
            <!-- 対局情報 -->
            <div class="card bg-base-100 shadow border border-base-200">
                <div class="card-body p-4">
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                        <div>
                            <div class="text-gray-500 text-xs">日時</div>
                            <div class="font-medium">{{ formatDate(match.played_at) }}</div>
                        </div>
                        <div v-if="match.name">
                            <div class="text-gray-500 text-xs">対局名</div>
                            <div class="font-medium">{{ match.name }}</div>
                        </div>
                        <div v-if="match.location">
                            <div class="text-gray-500 text-xs">場所</div>
                            <div class="font-medium">{{ match.location }}</div>
                        </div>
                        <div>
                            <div class="text-gray-500 text-xs">種類</div>
                            <div class="font-medium">{{ match.match_type }}麻雀</div>
                        </div>
                        <div>
                            <div class="text-gray-500 text-xs">レート</div>
                            <div class="font-medium">{{ match.rate }}P/千点</div>
                        </div>
                        <div>
                            <div class="text-gray-500 text-xs">ウマ</div>
                            <div class="font-medium">{{ match.uma_type === 'none' ? 'なし' : match.uma_type }}</div>
                        </div>
                        <div v-if="match.game_fee > 0">
                            <div class="text-gray-500 text-xs">ゲーム代</div>
                            <div class="font-medium">{{ match.game_fee }}P</div>
                        </div>
                    </div>
                    <!-- 参加プレーヤー -->
                    <div class="flex flex-wrap gap-2 mt-3">
                        <span v-for="player in match.players" :key="player.id" class="badge badge-ghost gap-1">
                            <span class="w-2 h-2 rounded-full" :style="{ backgroundColor: player.color }"></span>
                            {{ player.name }}
                        </span>
                    </div>
                </div>
            </div>

            <!-- 収支表 -->
            <div v-if="match.games.length > 0" class="card bg-base-100 shadow border border-base-200">
                <div class="card-body">
                    <h2 class="card-title text-base">収支</h2>
                    <BalanceTable :match="match" :games="match.games" :players="match.players" />
                </div>
            </div>

            <!-- ゲーム一覧（点数の確認用） -->
            <div v-for="(game, gIdx) in match.games" :key="game.id"
                class="card bg-base-100 shadow border border-base-200">
                <div class="card-body gap-3">
                    <h2 class="card-title text-base">ゲーム {{ gIdx + 1 }}</h2>
                    <div class="overflow-x-auto">
                        <table class="table table-sm">
                            <thead>
                                <tr>
                                    <th>プレーヤー</th>
                                    <th class="text-right">点数</th>
                                    <th class="text-right">収支（P）</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="scoreRow in sortedScores(game)" :key="scoreRow.player_id">
                                    <td>
                                        <div class="flex items-center gap-2">
                                            <div class="w-3 h-3 rounded-full"
                                                :style="{ backgroundColor: scoreRow.player_color }"></div>
                                            {{ scoreRow.player_name }}
                                        </div>
                                    </td>
                                    <td class="text-right font-mono">{{ scoreRow.score.toLocaleString() }}</td>
                                    <td class="text-right font-mono"
                                        :class="profitClass(getGameRateProfit(game, scoreRow.player_id))">
                                        {{ formatP(getGameRateProfit(game, scoreRow.player_id)) }}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div v-if="match.games.length === 0" class="text-center text-gray-500 py-8">
                ゲームがまだ登録されていません
            </div>
        </template>

        <div v-else class="text-center text-gray-500 py-8">
            対局が見つかりません
        </div>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import * as mahjongApi from "../../api/mahjong.js";
import BalanceTable from "../../components/mahjong/BalanceTable.vue";
import type { GameWithScores, MatchDetail } from "../../../types/mahjong.js";
import { calcGameResults } from "../../utils/mahjongScore.js";

const route = useRoute();
const router = useRouter();

const loading = ref(true);
const match = ref<MatchDetail | null>(null);

const id = Number(route.params.id);

const formatDate = (date: Date | string) =>
    new Intl.DateTimeFormat("ja-JP", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(date));

const sortedScores = (game: GameWithScores) =>
    [...game.scores].sort((a, b) => b.score - a.score);

/** オカ・ウマを除いた素点ベースのP収支（ゲーム表内の個別表示用） */
const getGameRateProfit = (game: GameWithScores, playerId: number): number => {
    if (!match.value) return 0;
    const results = calcGameResults(game, match.value);
    return results.find((r) => r.player_id === playerId)?.rate_profit ?? 0;
};

const formatP = (value: number) => {
    if (value === 0) return "±0";
    return value > 0 ? `+${value}` : `${value}`;
};

const profitClass = (value: number) => {
    if (value > 0) return "text-success";
    if (value < 0) return "text-error";
    return "text-gray-500";
};

const confirmDelete = async () => {
    if (!match.value) return;
    if (!confirm("この対局を削除しますか？（ゲームとスコアも削除されます）")) return;
    await mahjongApi.deleteMatch(match.value.id);
    router.push("/mahjong");
};

onMounted(async () => {
    try {
        match.value = await mahjongApi.getMatchById(id);
    } finally {
        loading.value = false;
    }
});
</script>
