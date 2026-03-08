<template>
    <div class="overflow-x-auto">
        <table class="table table-sm text-sm w-full min-w-max">
            <thead>
                <tr class="border-b border-base-300">
                    <th class="text-left min-w-24">プレーヤー</th>
                    <th v-for="(_, i) in games" :key="i" class="text-right min-w-20">
                        G{{ i + 1 }}
                    </th>
                    <th class="text-right min-w-20">ウマ計</th>
                    <th class="text-right min-w-20">得点計</th>
                    <th class="text-right min-w-20">チップ</th>
                    <th class="text-right min-w-24 font-bold">収支</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="balance in balances" :key="balance.player_id" class="border-b border-base-200">
                    <!-- プレーヤー名（カラードット付き） -->
                    <td class="py-2">
                        <div class="flex items-center gap-2">
                            <div class="w-3 h-3 rounded-full flex-shrink-0"
                                :style="{ backgroundColor: balance.player_color }"></div>
                            <span class="font-medium">{{ balance.player_name }}</span>
                        </div>
                    </td>
                    <!-- 各ゲームの点数収支 -->
                    <td v-for="(result, i) in balance.game_results" :key="i" class="text-right py-2">
                        <span v-if="result" :class="profitClass(result.rate_profit)">{{ formatP(result.rate_profit)
                            }}</span>
                        <span v-else class="text-gray-400">-</span>
                    </td>
                    <!-- ウマ合計 -->
                    <td class="text-right py-2" :class="profitClass(balance.total_uma)">
                        {{ formatP(balance.total_uma) }}
                    </td>
                    <!-- 得点収支合計（ゲーム代前） -->
                    <td class="text-right py-2" :class="profitClass(balance.total_rate_profit)">
                        {{ formatP(balance.total_rate_profit) }}
                    </td>
                    <!-- チップ収支 -->
                    <td class="text-right py-2" :class="profitClass(balance.chip_profit)">
                        {{ formatP(balance.chip_profit) }}
                    </td>
                    <!-- 最終収支 -->
                    <td class="text-right py-2 font-bold" :class="profitClass(balance.final_balance)">
                        {{ formatP(balance.final_balance) }}
                    </td>
                </tr>
            </tbody>
            <tfoot v-if="match.game_fee > 0 && games.length > 0">
                <tr>
                    <td :colspan="2 + games.length" class="text-right text-xs text-gray-500 pt-2">
                        ※ゲーム代 {{ match.game_fee }}P × {{ games.length }}ゲームを含む
                    </td>
                </tr>
            </tfoot>
        </table>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { GameWithScores, Matches, Players } from "../../../types/mahjong.js";
import { calcMatchBalance } from "../../utils/mahjongScore.js";

const props = defineProps<{
    match: Pick<Matches, "match_type" | "rate" | "uma_type" | "game_fee" | "fly_threshold" | "bottom_uma">;
    games: GameWithScores[];
    players: (Players & { chip_profit?: number })[];
}>();

const balances = computed(() =>
    calcMatchBalance(props.match, props.games, props.players)
);

const formatP = (value: number) => {
    if (value === 0) return "±0";
    return value > 0 ? `+${value}` : `${value}`;
};

const profitClass = (value: number) => {
    if (value > 0) return "text-success";
    if (value < 0) return "text-error";
    return "text-gray-500";
};
</script>
