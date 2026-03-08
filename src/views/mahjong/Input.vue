<template>
    <div class="space-y-6 pb-20 max-w-4xl mx-auto">
        <div class="flex items-center gap-2">
            <router-link to="/mahjong" class="btn btn-ghost btn-sm btn-square">
                <span class="material-symbols-outlined">arrow_back</span>
            </router-link>
            <h1 class="text-2xl font-bold">
                {{ isEdit ? '対局を編集' : '新規対局' }}
            </h1>
        </div>

        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <template v-else>
            <!-- 対局設定 -->
            <div class="card bg-base-100 shadow border border-base-200">
                <div class="card-body gap-4">
                    <h2 class="card-title text-base">対局設定</h2>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label class="form-control">
                            <div class="label"><span class="label-text">対局日時</span></div>
                            <input v-model="matchForm.played_at" type="datetime-local" class="input input-bordered" />
                        </label>

                        <label class="form-control">
                            <div class="label"><span class="label-text">対局名（任意）</span></div>
                            <input v-model="matchForm.name" type="text" placeholder="例: 第1回夜麻雀"
                                class="input input-bordered" />
                        </label>

                        <label class="form-control">
                            <div class="label"><span class="label-text">場所（任意）</span></div>
                            <input v-model="matchForm.location" type="text" placeholder="例: 渋谷"
                                class="input input-bordered" />
                        </label>

                        <label class="form-control">
                            <div class="label"><span class="label-text">種類</span></div>
                            <select v-model.number="matchForm.match_type" class="select select-bordered">
                                <option :value="4">4麻</option>
                                <option :value="3">3麻</option>
                            </select>
                        </label>

                        <label class="form-control">
                            <div class="label"><span class="label-text">ゲーム代（P）</span></div>
                            <input v-model.number="matchForm.game_fee" type="number" min="0"
                                class="input input-bordered" />
                        </label>

                        <label class="form-control">
                            <div class="label"><span class="label-text">レート（P/千点）</span></div>
                            <input v-model.number="matchForm.rate" type="number" min="0" class="input input-bordered" />
                        </label>

                        <label class="form-control">
                            <div class="label"><span class="label-text">チップレート（P/枚）</span></div>
                            <input v-model.number="matchForm.chip_rate" type="number" min="0"
                                class="input input-bordered" />
                        </label>

                        <label class="form-control">
                            <div class="label"><span class="label-text">順位ウマ</span></div>
                            <select v-model="matchForm.uma_type" class="select select-bordered">
                                <option value="none">なし</option>
                                <option value="10-20">10-20</option>
                            </select>
                        </label>

                        <label class="form-control">
                            <div class="label"><span class="label-text">飛び閾値（点）</span></div>
                            <input v-model.number="matchForm.fly_threshold" type="number"
                                class="input input-bordered" />
                        </label>

                        <label class="form-control">
                            <div class="label"><span class="label-text">沈みウマ（点）</span></div>
                            <input v-model.number="matchForm.bottom_uma" type="number" min="0"
                                class="input input-bordered" />
                        </label>
                    </div>

                    <!-- 参加プレーヤー選択 -->
                    <div class="form-control">
                        <div class="label"><span class="label-text">参加プレーヤー（{{ matchForm.match_type === 4 ? '4人' : '3人'
                                }}）</span></div>
                        <div class="flex flex-wrap gap-2">
                            <label v-for="player in allPlayers" :key="player.id"
                                class="flex items-center gap-2 cursor-pointer">
                                <input type="checkbox" :value="player.id" v-model="matchForm.player_ids"
                                    class="checkbox checkbox-sm" :style="{ accentColor: player.color }" />
                                <span class="flex items-center gap-1">
                                    <span class="w-3 h-3 rounded-full"
                                        :style="{ backgroundColor: player.color }"></span>
                                    {{ player.name }}
                                </span>
                            </label>
                        </div>
                        <div v-if="matchForm.player_ids.length !== matchForm.match_type"
                            class="text-error text-sm mt-1">
                            {{ matchForm.match_type }}人のプレーヤーを選択してください
                        </div>
                    </div>

                    <div class="card-actions justify-end">
                        <button class="btn btn-primary" :disabled="!canSaveMatch || savingMatch" @click="saveMatch">
                            <span v-if="savingMatch" class="loading loading-spinner loading-sm"></span>
                            {{ isEdit ? '対局設定を更新' : '対局を作成' }}
                        </button>
                    </div>
                </div>
            </div>

            <!-- ゲーム入力（対局作成後に表示） -->
            <template v-if="matchId">
                <!-- 収支表示 -->
                <div v-if="games.length > 0" class="card bg-base-100 shadow border border-base-200">
                    <div class="card-body">
                        <h2 class="card-title text-base">収支</h2>
                        <BalanceTable :match="matchForm" :games="games" :players="playersWithChip" />
                    </div>
                </div>

                <!-- ゲーム一覧 -->
                <div v-for="(game, gIdx) in games" :key="game.id"
                    class="card bg-base-100 shadow border border-base-200">
                    <div class="card-body gap-3">
                        <div class="flex justify-between items-center">
                            <h2 class="card-title text-base">ゲーム {{ gIdx + 1 }}</h2>
                            <button class="btn btn-ghost btn-xs text-error" @click="removeGame(game.id)">
                                <span class="material-symbols-outlined text-sm">delete</span>
                            </button>
                        </div>
                        <div class="overflow-x-auto">
                            <table class="table table-sm">
                                <thead>
                                    <tr>
                                        <th>プレーヤー</th>
                                        <th class="text-right">点数</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr v-for="scoreRow in gameEditRows[gIdx]" :key="scoreRow.player_id">
                                        <td>
                                            <div class="flex items-center gap-2">
                                                <div class="w-3 h-3 rounded-full"
                                                    :style="{ backgroundColor: getPlayerColor(scoreRow.player_id) }">
                                                </div>
                                                {{ getPlayerName(scoreRow.player_id) }}
                                            </div>
                                        </td>
                                        <td class="text-right">
                                            <div class="flex items-center gap-2 justify-end">
                                                <input v-model.number="scoreRow.score" type="number"
                                                    class="input input-bordered input-sm w-24 text-right"
                                                    @change="saveGameScore(gIdx)" />
                                                <span class="text-xs text-base-content/50 whitespace-nowrap w-16 text-right">
                                                    <template v-if="getKaeshiScore(game, scoreRow.player_id) !== null">
                                                        → {{ getKaeshiScore(game, scoreRow.player_id)!.toLocaleString() }}
                                                    </template>
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <div v-if="getScoreSum(gIdx) !== expectedScoreTotal"
                            class="alert alert-warning py-2 text-sm">
                            <span class="material-symbols-outlined text-sm">warning</span>
                            合計が {{ expectedScoreTotal.toLocaleString() }} 点になっていません（現在: {{ getScoreSum(gIdx).toLocaleString() }} 点）。計算が間違っていませんか？
                        </div>
                    </div>
                </div>

                <!-- ゲーム追加ボタン -->
                <button class="btn btn-outline btn-primary w-full"
                    :disabled="matchForm.player_ids.length !== matchForm.match_type" @click="addGame">
                    <span class="material-symbols-outlined">add</span>
                    ゲームを追加
                </button>

                <!-- チップ入力（対局全体の結果） -->
                <div class="card bg-base-100 shadow border border-base-200">
                    <div class="card-body gap-3">
                        <h2 class="card-title text-base">チップ</h2>
                        <p class="text-sm text-base-content/60">対局終了後に持っているチップ枚数を入力してください（元: {{ BASE_CHIP }}枚）。</p>
                        <table class="table table-sm">
                            <thead>
                                <tr>
                                    <th>プレーヤー</th>
                                    <th class="text-right">現在枚数</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="(pid, i) in matchForm.player_ids" :key="pid">
                                    <td>
                                        <div class="flex items-center gap-2">
                                            <div class="w-3 h-3 rounded-full"
                                                :style="{ backgroundColor: getPlayerColor(pid) }"></div>
                                            {{ getPlayerName(pid) }}
                                        </div>
                                    </td>
                                    <td class="text-right">
                                        <input v-model.number="matchForm.chips[i]" type="number"
                                            :placeholder="String(BASE_CHIP)"
                                            class="input input-bordered input-sm w-24 text-right"
                                            @change="saveMatch" />
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                        <div v-if="matchForm.player_ids.length > 0 && chipSum !== BASE_CHIP * matchForm.player_ids.length"
                            class="alert alert-warning py-2 text-sm">
                            <span class="material-symbols-outlined text-sm">warning</span>
                            合計が {{ (BASE_CHIP * matchForm.player_ids.length).toLocaleString() }} 枚になっていません（現在: {{ chipSum }} 枚）。計算が間違っていませんか？
                        </div>
                    </div>
                </div>

                <div class="flex justify-end">
                    <router-link :to="`/mahjong/${matchId}`" class="btn btn-primary">
                        詳細を見る
                    </router-link>
                </div>
            </template>
        </template>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import * as mahjongApi from "../../api/mahjong.js";
import BalanceTable from "../../components/mahjong/BalanceTable.vue";
import type { GameWithScores, Players } from "../../../types/mahjong.js";

/** チップ基準枚数（サーバー定数と共通） */
const BASE_CHIP = 20;

const route = useRoute();
const router = useRouter();

const isEdit = computed(() => !!route.params.id);
const matchId = ref<number | null>(
    route.params.id ? Number(route.params.id) : null
);

const loading = ref(true);
const savingMatch = ref(false);
const allPlayers = ref<Players[]>([]);
const games = ref<GameWithScores[]>([]);

// 各ゲームの編集用行データ
const gameEditRows = ref<{ player_id: number; score: number }[][]>([]);

const now = new Date();
const localNow = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

const matchForm = ref({
    played_at: localNow,
    name: "",
    location: "",
    match_type: 4,
    game_fee: 0,
    fly_threshold: 0,
    rate: 50,
    chip_rate: 100,
    uma_type: "10-20",
    bottom_uma: 0,
    player_ids: [] as number[],
    chips: [] as number[],
});

const selectedPlayers = computed(() =>
    allPlayers.value.filter((p) => matchForm.value.player_ids.includes(p.id))
);

// BalanceTable用：(chip - BASE_CHIP) × chip_rateでチップ収支をプレビュー計算する
const playersWithChip = computed(() =>
    selectedPlayers.value.map((p) => {
        const idx = matchForm.value.player_ids.indexOf(p.id);
        const chip = matchForm.value.chips[idx] ?? BASE_CHIP;
        return {
            ...p,
            chip,
            chip_profit: (chip - BASE_CHIP) * matchForm.value.chip_rate,
        };
    })
);

// player_ids変更時：新規プレーヤーはBASE_CHIP(基準枚数)で初期化、既存はプレーヤー IDで尊重
watch(() => [...matchForm.value.player_ids], (newIds, oldIds) => {
    matchForm.value.chips = newIds.map((pid) => {
        const oldIdx = (oldIds ?? []).indexOf(pid);
        return oldIdx >= 0 ? (matchForm.value.chips[oldIdx] ?? BASE_CHIP) : BASE_CHIP;
    });
});

const canSaveMatch = computed(
    () => matchForm.value.player_ids.length === matchForm.value.match_type
);

const getPlayerName = (id: number) =>
    allPlayers.value.find((p) => p.id === id)?.name ?? "";

const getPlayerColor = (id: number) =>
    allPlayers.value.find((p) => p.id === id)?.color ?? "#888";

/** API保存後のゲームデータからkaeshi_scoreを取得する（未保存の場合はnull） */
const getKaeshiScore = (game: GameWithScores, playerId: number): number | null =>
    game.scores.find((s) => s.player_id === playerId)?.kaeshi_score ?? null;

/** 対局種別ごとの期待合計点数（4麻: 100000、3麻: 105000） */
const expectedScoreTotal = computed(() =>
    matchForm.value.match_type === 3 ? 35000 * 3 : 25000 * 4
);

/** 編集中のゲームの点数合計を返す */
const getScoreSum = (gIdx: number): number =>
    (gameEditRows.value[gIdx] ?? []).reduce((sum, r) => sum + (r.score ?? 0), 0);

/** 入力中のチップ枚数合計（未入力は BASE_CHIP とみなす） */
const chipSum = computed(() =>
    matchForm.value.player_ids.reduce((sum, _, i) => sum + (matchForm.value.chips[i] ?? BASE_CHIP), 0)
);

// ゲームの編集行を初期化
const initGameEditRows = () => {
    // 持ち点（配給原点）を対局種別で切り替える
    const defaultScore = matchForm.value.match_type === 3 ? 35000 : 25000;
    gameEditRows.value = games.value.map((game) =>
        matchForm.value.player_ids.map((pid) => {
            const existing = game.scores.find((s) => s.player_id === pid);
            return {
                player_id: pid,
                score: existing?.score ?? defaultScore,
            };
        })
    );
};

watch(() => matchForm.value.player_ids, initGameEditRows);
// games配列内部の変化（push等）も検知するためdeepで監視
watch(() => games.value, initGameEditRows, { deep: true });

const saveMatch = async () => {
    savingMatch.value = true;
    try {
        const payload = {
            played_at: new Date(matchForm.value.played_at).toISOString(),
            name: matchForm.value.name || null,
            location: matchForm.value.location || null,
            match_type: matchForm.value.match_type,
            game_fee: matchForm.value.game_fee,
            fly_threshold: matchForm.value.fly_threshold,
            rate: matchForm.value.rate,
            chip_rate: matchForm.value.chip_rate,
            uma_type: matchForm.value.uma_type,
            bottom_uma: matchForm.value.bottom_uma,
            player_ids: matchForm.value.player_ids,
            chips: matchForm.value.chips,
        };

        if (isEdit.value && matchId.value) {
            await mahjongApi.updateMatch(matchId.value, payload);
        } else {
            const created = await mahjongApi.createMatch(payload);
            matchId.value = created.id;
            // 新規作成後はURLを更新
            router.replace(`/mahjong/input/${created.id}`);
        }
    } finally {
        savingMatch.value = false;
    }
};

const addGame = async () => {
    if (!matchId.value) return;
    // 持ち点（配給原点）を対局種別で切り替える
    const defaultScore = matchForm.value.match_type === 3 ? 35000 : 25000;
    const scores = matchForm.value.player_ids.map((pid) => ({
        player_id: pid,
        score: defaultScore,
    }));
    const created = await mahjongApi.createGame({
        match_id: matchId.value,
        scores,
    });
    games.value.push(created);
};

const saveGameScore = async (gIdx: number) => {
    const game = games.value[gIdx];
    if (!game) return;
    const rows = gameEditRows.value[gIdx];
    // APIレスポンスにkaeshi_scoreが含まれるのでそのまま使用する
    const updated = await mahjongApi.updateGame(game.id, { scores: rows });
    games.value[gIdx] = updated;
};

const removeGame = async (gameId: number) => {
    if (!confirm("このゲームを削除しますか？")) return;
    await mahjongApi.deleteGame(gameId);
    games.value = games.value.filter((g) => g.id !== gameId);
};

onMounted(async () => {
    try {
        allPlayers.value = await mahjongApi.getPlayers();

        if (isEdit.value && matchId.value) {
            const detail = await mahjongApi.getMatchById(matchId.value);
            const played = new Date(detail.played_at);
            const localPlayed = new Date(
                played.getTime() - played.getTimezoneOffset() * 60000
            ).toISOString().slice(0, 16);

            matchForm.value = {
                played_at: localPlayed,
                name: detail.name ?? "",
                location: detail.location ?? "",
                match_type: detail.match_type,
                game_fee: detail.game_fee,
                fly_threshold: detail.fly_threshold,
                rate: detail.rate,
                chip_rate: detail.chip_rate,
                uma_type: detail.uma_type,
                bottom_uma: detail.bottom_uma,
                player_ids: detail.players.map((p) => p.id),
                chips: detail.players.map((p) => p.chip),
            };
            games.value = detail.games;
        }
    } finally {
        loading.value = false;
    }
});
</script>
