<template>
    <div class="space-y-6 pb-20">
        <!-- ヘッダー -->
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/golf" class="btn btn-ghost btn-circle btn-sm" title="ゴルフトップへ戻る">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined">analytics</span> Analytics
            </h1>
            <button class="btn btn-ghost btn-sm gap-1" @click="helpDialogRef?.showModal()">
                <span class="material-symbols-outlined text-base">help_outline</span>
                <span class="hidden sm:inline text-xs">説明</span>
            </button>
        </div>

        <!-- 期間フィルター -->
        <div class="flex flex-wrap gap-2">
            <button v-for="p in PERIODS" :key="p.value" class="btn btn-sm"
                :class="period === p.value ? 'btn-primary' : 'btn-ghost border border-base-300'"
                @click="selectPeriod(p.value)">
                {{ p.label }}
            </button>
        </div>

        <!-- ローディング -->
        <div v-if="loading" class="space-y-4">
            <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div v-for="i in 6" :key="i" class="card bg-base-100 shadow-sm border border-base-200">
                    <div class="card-body p-4">
                        <div class="skeleton h-3 w-20 mb-3"></div>
                        <div class="skeleton h-8 w-16"></div>
                    </div>
                </div>
            </div>
        </div>

        <!-- データなし -->
        <div v-else-if="!analytics || analytics.round_count === 0"
            class="card bg-base-100 shadow border border-base-200">
            <div class="card-body text-center py-16">
                <span class="material-symbols-outlined text-5xl text-base-content/30 mb-2">sports_golf</span>
                <p class="text-base-content/50">この期間にスコアデータがありません</p>
            </div>
        </div>

        <template v-else>
            <!-- サマリーバッジ -->
            <div class="flex items-center gap-4 text-sm text-base-content/50 px-1">
                <span class="flex items-center gap-1">
                    <span class="material-symbols-outlined text-sm">flag</span>
                    {{ analytics.round_count }} ラウンド
                </span>
                <span class="flex items-center gap-1">
                    <span class="material-symbols-outlined text-sm">sports_golf</span>
                    {{ analytics.hole_count }} ホール集計
                </span>
            </div>

            <!-- ===== 主要な分析 ===== -->
            <section>
                <h2 class="font-bold text-base mb-3 flex items-center gap-2 text-base-content/70">
                    <span class="material-symbols-outlined text-primary">star</span> 主要な分析
                </h2>
                <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
                    <!-- 平均スコア -->
                    <div class="card bg-base-100 shadow-sm border border-base-200 border-t-2 border-t-primary">
                        <div class="card-body p-4">
                            <div class="flex items-start justify-between">
                                <span class="material-symbols-outlined text-primary text-2xl">scoreboard</span>
                                <div class="tooltip tooltip-left" :data-tip="HELP.avg_score">
                                    <span
                                        class="material-symbols-outlined text-sm text-base-content/25 cursor-help">help_outline</span>
                                </div>
                            </div>
                            <p class="text-xs text-base-content/50 mt-1 uppercase tracking-wide">平均スコア</p>
                            <p class="text-3xl font-bold mt-1">{{ analytics.primary.avg_score ?? '—' }}</p>
                            <p class="text-xs text-base-content/40">打 / ラウンド</p>
                        </div>
                    </div>

                    <!-- 平均パット数 -->
                    <div class="card bg-base-100 shadow-sm border border-base-200 border-t-2 border-t-primary">
                        <div class="card-body p-4">
                            <div class="flex items-start justify-between">
                                <span class="material-symbols-outlined text-primary text-2xl">sports_golf</span>
                                <div class="tooltip tooltip-left" :data-tip="HELP.avg_putts">
                                    <span
                                        class="material-symbols-outlined text-sm text-base-content/25 cursor-help">help_outline</span>
                                </div>
                            </div>
                            <p class="text-xs text-base-content/50 mt-1 uppercase tracking-wide">平均パット数</p>
                            <p class="text-3xl font-bold mt-1">{{ analytics.primary.avg_putts ?? '—' }}</p>
                            <p class="text-xs text-base-content/40">パット / ラウンド</p>
                        </div>
                    </div>

                    <!-- パーオン率 -->
                    <div class="card bg-base-100 shadow-sm border border-base-200 border-t-2 border-t-success">
                        <div class="card-body p-4">
                            <div class="flex items-start justify-between">
                                <span class="material-symbols-outlined text-success text-2xl">check_circle</span>
                                <div class="tooltip tooltip-left" :data-tip="HELP.par_on_rate">
                                    <span
                                        class="material-symbols-outlined text-sm text-base-content/25 cursor-help">help_outline</span>
                                </div>
                            </div>
                            <p class="text-xs text-base-content/50 mt-1 uppercase tracking-wide">パーオン率</p>
                            <p class="text-3xl font-bold mt-1">{{ fmtRate(analytics.primary.par_on_rate) }}</p>
                            <div class="w-full bg-base-200 rounded-full h-1.5 mt-2">
                                <div class="bg-success h-1.5 rounded-full transition-all duration-700"
                                    :style="{ width: `${analytics.primary.par_on_rate ?? 0}%` }"></div>
                            </div>
                        </div>
                    </div>

                    <!-- ボギーオン率 -->
                    <div class="card bg-base-100 shadow-sm border border-base-200 border-t-2 border-t-info">
                        <div class="card-body p-4">
                            <div class="flex items-start justify-between">
                                <span class="material-symbols-outlined text-info text-2xl">radio_button_checked</span>
                                <div class="tooltip tooltip-left" :data-tip="HELP.bogey_on_rate">
                                    <span
                                        class="material-symbols-outlined text-sm text-base-content/25 cursor-help">help_outline</span>
                                </div>
                            </div>
                            <p class="text-xs text-base-content/50 mt-1 uppercase tracking-wide">ボギーオン率</p>
                            <p class="text-3xl font-bold mt-1">{{ fmtRate(analytics.primary.bogey_on_rate) }}</p>
                            <div class="w-full bg-base-200 rounded-full h-1.5 mt-2">
                                <div class="bg-info h-1.5 rounded-full transition-all duration-700"
                                    :style="{ width: `${analytics.primary.bogey_on_rate ?? 0}%` }"></div>
                            </div>
                        </div>
                    </div>

                    <!-- ダボオン率 -->
                    <div class="card bg-base-100 shadow-sm border border-base-200 border-t-2 border-t-warning">
                        <div class="card-body p-4">
                            <div class="flex items-start justify-between">
                                <span
                                    class="material-symbols-outlined text-warning text-2xl">radio_button_unchecked</span>
                                <div class="tooltip tooltip-left" :data-tip="HELP.double_bogey_on_rate">
                                    <span
                                        class="material-symbols-outlined text-sm text-base-content/25 cursor-help">help_outline</span>
                                </div>
                            </div>
                            <p class="text-xs text-base-content/50 mt-1 uppercase tracking-wide">ダボオン率</p>
                            <p class="text-3xl font-bold mt-1">{{ fmtRate(analytics.primary.double_bogey_on_rate) }}</p>
                            <div class="w-full bg-base-200 rounded-full h-1.5 mt-2">
                                <div class="bg-warning h-1.5 rounded-full transition-all duration-700"
                                    :style="{ width: `${analytics.primary.double_bogey_on_rate ?? 0}%` }"></div>
                            </div>
                        </div>
                    </div>

                    <!-- 1・2パット率 -->
                    <div class="card bg-base-100 shadow-sm border border-base-200 border-t-2 border-t-secondary">
                        <div class="card-body p-4">
                            <div class="flex items-start justify-between">
                                <span class="material-symbols-outlined text-secondary text-2xl">grid_4x4</span>
                                <div class="tooltip tooltip-left" :data-tip="HELP.one_two_putt_rate">
                                    <span
                                        class="material-symbols-outlined text-sm text-base-content/25 cursor-help">help_outline</span>
                                </div>
                            </div>
                            <p class="text-xs text-base-content/50 mt-1 uppercase tracking-wide">1・2パット率</p>
                            <p class="text-3xl font-bold mt-1">{{ fmtRate(analytics.primary.one_two_putt_rate) }}</p>
                            <div class="w-full bg-base-200 rounded-full h-1.5 mt-2">
                                <div class="bg-secondary h-1.5 rounded-full transition-all duration-700"
                                    :style="{ width: `${analytics.primary.one_two_putt_rate ?? 0}%` }"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <!-- ===== 詳細な分析 ===== -->
            <section>
                <h2 class="font-bold text-base mb-3 flex items-center gap-2 text-base-content/70">
                    <span class="material-symbols-outlined text-secondary">manage_search</span> 詳細な分析
                    <span class="badge badge-xs badge-ghost">任意入力項目</span>
                </h2>

                <!-- OB / ペナルティ / バンカー -->
                <div class="grid grid-cols-3 gap-3 mb-3">
                    <div v-for="item in avgItems" :key="item.key"
                        class="card bg-base-100 shadow-sm border border-base-200">
                        <div class="card-body p-3">
                            <div class="flex items-center gap-1 mb-1">
                                <span class="text-xs text-base-content/50 font-semibold">{{ item.label }}</span>
                                <div class="tooltip tooltip-bottom" :data-tip="item.help">
                                    <span
                                        class="material-symbols-outlined text-xs text-base-content/25 cursor-help">help_outline</span>
                                </div>
                            </div>
                            <p class="text-xl font-bold">
                                {{ fmtAvgShort(getDetailValue(item.key)) }}
                                <span class="text-xs font-normal text-base-content/40">回/R</span>
                            </p>
                        </div>
                    </div>
                </div>

                <!-- フェアウェイ率 / クリーンヒット率 / ワンオン率 -->
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                    <div v-for="item in rateItems" :key="item.key"
                        class="card bg-base-100 shadow-sm border border-base-200">
                        <div class="card-body p-4">
                            <div class="flex items-center justify-between mb-1">
                                <div class="flex items-center gap-1">
                                    <span class="text-xs text-base-content/50 font-semibold uppercase tracking-wide">{{
                                        item.label }}</span>
                                    <div class="tooltip tooltip-bottom" :data-tip="item.help">
                                        <span
                                            class="material-symbols-outlined text-xs text-base-content/25 cursor-help">help_outline</span>
                                    </div>
                                </div>
                                <span v-if="getDetailCount(item.countKey) < 10 && getDetailCount(item.countKey) > 0"
                                    class="badge badge-xs badge-warning">
                                    {{ getDetailCount(item.countKey) }}件
                                </span>
                            </div>
                            <template v-if="getDetailRate(item.rateKey) !== null">
                                <p class="text-2xl font-bold">
                                    {{ getDetailRate(item.rateKey)?.toFixed(1) }}<span
                                        class="text-sm font-normal">%</span>
                                </p>
                                <div class="w-full bg-base-200 rounded-full h-1.5 mt-2">
                                    <div class="bg-primary h-1.5 rounded-full transition-all duration-700"
                                        :style="{ width: `${getDetailRate(item.rateKey)}%` }"></div>
                                </div>
                                <p class="text-xs text-base-content/40 mt-1">{{ getDetailCount(item.countKey) }} ホール集計
                                </p>
                            </template>
                            <div v-else class="text-sm text-base-content/40 mt-2">
                                データなし
                                <p class="text-xs mt-0.5">スコア入力時に「{{ item.inputHint }}」を入力してください</p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 打球方向 / 当たり 分布チャート -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <!-- 打球方向分布 -->
                    <div class="card bg-base-100 shadow-sm border border-base-200">
                        <div class="card-body p-4">
                            <div class="flex items-center justify-between mb-3">
                                <div class="flex items-center gap-1">
                                    <h3 class="font-bold text-sm">打球方向</h3>
                                    <div class="tooltip tooltip-bottom" :data-tip="HELP.direction">
                                        <span
                                            class="material-symbols-outlined text-xs text-base-content/25 cursor-help">help_outline</span>
                                    </div>
                                </div>
                                <span class="text-xs text-base-content/40">{{ directionTotal }} ホール</span>
                            </div>
                            <div v-if="directionTotal === 0" class="text-sm text-base-content/40 py-4 text-center">
                                データなし
                            </div>
                            <div v-else class="space-y-2">
                                <div v-for="[key, count] in sortedDirection" :key="key" class="flex items-center gap-2">
                                    <span class="text-xs w-16 text-right font-medium"
                                        :class="directionColorClass(key)">{{ key }}</span>
                                    <div class="flex-1 bg-base-200 rounded-full h-2 overflow-hidden">
                                        <div class="h-full rounded-full transition-all duration-700"
                                            :class="directionBarClass(key)"
                                            :style="{ width: `${(count / directionTotal * 100).toFixed(0)}%` }"></div>
                                    </div>
                                    <span class="text-xs w-10 text-right text-base-content/50">
                                        {{ (count / directionTotal * 100).toFixed(0) }}%
                                    </span>
                                    <span class="text-xs w-5 text-right text-base-content/30">{{ count }}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- 当たり分布 -->
                    <div class="card bg-base-100 shadow-sm border border-base-200">
                        <div class="card-body p-4">
                            <div class="flex items-center justify-between mb-3">
                                <div class="flex items-center gap-1">
                                    <h3 class="font-bold text-sm">当たり</h3>
                                    <div class="tooltip tooltip-bottom" :data-tip="HELP.result">
                                        <span
                                            class="material-symbols-outlined text-xs text-base-content/25 cursor-help">help_outline</span>
                                    </div>
                                </div>
                                <span class="text-xs text-base-content/40">{{ resultTotal }} ホール</span>
                            </div>
                            <div v-if="resultTotal === 0" class="text-sm text-base-content/40 py-4 text-center">
                                データなし
                            </div>
                            <div v-else class="space-y-2">
                                <div v-for="[key, count] in sortedResult" :key="key" class="flex items-center gap-2">
                                    <span class="text-xs w-20 text-right font-medium" :class="resultColorClass(key)">{{
                                        key }}</span>
                                    <div class="flex-1 bg-base-200 rounded-full h-2 overflow-hidden">
                                        <div class="h-full rounded-full transition-all duration-700"
                                            :class="resultBarClass(key)"
                                            :style="{ width: `${(count / resultTotal * 100).toFixed(0)}%` }"></div>
                                    </div>
                                    <span class="text-xs w-10 text-right text-base-content/50">
                                        {{ (count / resultTotal * 100).toFixed(0) }}%
                                    </span>
                                    <span class="text-xs w-5 text-right text-base-content/30">{{ count }}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </template>

        <!-- ===== 全項目説明ダイアログ ===== -->
        <dialog ref="helpDialogRef" class="modal">
            <div class="modal-box max-w-lg max-h-screen overflow-y-auto">
                <h3 class="font-bold text-lg mb-4 flex items-center gap-2">
                    <span class="material-symbols-outlined text-primary">help_outline</span>
                    分析項目の説明
                </h3>

                <div class="space-y-1">
                    <div class="divider text-xs text-base-content/50 my-1">主要な分析</div>
                    <div v-for="item in helpItems.primary" :key="item.label"
                        class="flex gap-3 py-2 border-b border-base-200 last:border-0">
                        <span class="font-semibold text-sm min-w-28 text-primary">{{ item.label }}</span>
                        <span class="text-sm text-base-content/70">{{ item.desc }}</span>
                    </div>

                    <div class="divider text-xs text-base-content/50 my-1">詳細な分析</div>
                    <div v-for="item in helpItems.detail" :key="item.label"
                        class="flex gap-3 py-2 border-b border-base-200 last:border-0">
                        <span class="font-semibold text-sm min-w-28 text-secondary">{{ item.label }}</span>
                        <span class="text-sm text-base-content/70">{{ item.desc }}</span>
                    </div>
                </div>

                <div class="modal-action mt-4">
                    <button class="btn" @click="helpDialogRef?.close()">閉じる</button>
                </div>
            </div>
            <form method="dialog" class="modal-backdrop">
                <button>close</button>
            </form>
        </dialog>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import * as golfApi from "../../api/golf";
import type { AnalyticsPeriod, GolfAnalytics } from "../../../types/golf";

// ===== 期間定義 =====
const PERIODS: { value: AnalyticsPeriod; label: string }[] = [
    { value: "last_5_rounds", label: "直近5R" },
    { value: "last_10_rounds", label: "直近10R" },
    { value: "last_6_months", label: "直近半年" },
    { value: "last_1_year", label: "直近一年" },
    { value: "all", label: "全期間" },
];

// ===== ヘルプ説明文 =====
const HELP = {
    avg_score: "1ラウンドあたりの平均スコア（打数）。低いほど良い。",
    avg_putts: "1ラウンドあたりの平均パット数。低いほど良い。",
    par_on_rate:
        "グリーンを『打数 − パター数 ≤ par − 2』の条件で捉えた割合（パーオン率・GIR）。par4なら2打以内でグリーンオン。",
    bogey_on_rate:
        "グリーンを『打数 − パター数 ≤ par − 1』の条件で捉えた割合。par4なら3打以内でグリーンオン。",
    double_bogey_on_rate:
        "グリーンを『打数 − パター数 ≤ par』の条件で捉えた割合。par4なら4打以内でグリーンオン。",
    one_two_putt_rate:
        "1ホールのパット数が2以下（1パットまたは2パット）で終えたホールの割合。高いほど良い。",
    avg_ob: "1ラウンドあたりの平均OB数（未入力は0扱い）。",
    avg_penalty: "1ラウンドあたりの平均ペナルティ数（未入力は0扱い）。",
    avg_bunker: "1ラウンドあたりの平均バンカー入数（未入力は0扱い）。",
    fairway_hit_rate:
        "par4/5のティーショットでフェアウェイをキープした割合。打球方向を入力したホールのみ集計。",
    clean_hit_rate:
        "ティーショットの当たりが「ストレート・ドロー・フェード」だった割合。当たりを入力したホールのみ集計。",
    par3_on_rate:
        "par3（ショートホール）でワンオン（1打でグリーンオン）できた割合。打球方向を入力したpar3ホールのみ集計。",
    direction: "ティーショットの打球方向の分布（打球方向を入力したホールが対象）。",
    result: "ティーショットの当たり種別の分布（当たりを入力したホールが対象）。",
};

const helpItems = {
    primary: [
        { label: "平均スコア", desc: HELP.avg_score },
        { label: "平均パット数", desc: HELP.avg_putts },
        { label: "パーオン率", desc: HELP.par_on_rate },
        { label: "ボギーオン率", desc: HELP.bogey_on_rate },
        { label: "ダボオン率", desc: HELP.double_bogey_on_rate },
        { label: "1・2パット率", desc: HELP.one_two_putt_rate },
    ],
    detail: [
        { label: "平均OB数", desc: HELP.avg_ob },
        { label: "平均ペナルティ", desc: HELP.avg_penalty },
        { label: "平均バンカー", desc: HELP.avg_bunker },
        { label: "FW率", desc: HELP.fairway_hit_rate },
        { label: "クリーンヒット率", desc: HELP.clean_hit_rate },
        { label: "ワンオン率", desc: HELP.par3_on_rate },
        { label: "打球方向", desc: HELP.direction },
        { label: "当たり", desc: HELP.result },
    ],
};

// OB/ペナ/バンカーカード定義
const avgItems: { key: keyof GolfAnalytics["detail"]; label: string; help: string }[] = [
    { key: "avg_ob", label: "平均OB", help: HELP.avg_ob },
    { key: "avg_penalty", label: "平均ペナルティ", help: HELP.avg_penalty },
    { key: "avg_bunker", label: "平均バンカー", help: HELP.avg_bunker },
];

// 率カード定義
const rateItems: {
    key: string;
    rateKey: keyof GolfAnalytics["detail"];
    countKey: keyof GolfAnalytics["detail"];
    label: string;
    help: string;
    inputHint: string;
}[] = [
        {
            key: "fairway",
            rateKey: "fairway_hit_rate",
            countKey: "fairway_data_count",
            label: "FW率",
            help: HELP.fairway_hit_rate,
            inputHint: "打球方向（par4/5）",
        },
        {
            key: "clean",
            rateKey: "clean_hit_rate",
            countKey: "clean_hit_data_count",
            label: "クリーンヒット率",
            help: HELP.clean_hit_rate,
            inputHint: "当たり",
        },
        {
            key: "par3",
            rateKey: "par3_on_rate",
            countKey: "par3_data_count",
            label: "ワンオン率",
            help: HELP.par3_on_rate,
            inputHint: "打球方向（par3）",
        },
    ];

// ===== ステート =====
const period = ref<AnalyticsPeriod>("all");
const analytics = ref<GolfAnalytics | null>(null);
const loading = ref(true);
const helpDialogRef = ref<HTMLDialogElement | null>(null);

const loadAnalytics = async () => {
    loading.value = true;
    try {
        analytics.value = await golfApi.getAnalytics(period.value);
    } catch (e) {
        console.error(e);
    } finally {
        loading.value = false;
    }
};

const selectPeriod = (p: AnalyticsPeriod) => {
    period.value = p;
    loadAnalytics();
};

// ===== ヘルパー =====
const fmtRate = (v: number | null | undefined) =>
    v !== null && v !== undefined ? `${v.toFixed(1)}%` : "—";

const fmtAvgShort = (v: number | null | undefined) =>
    v !== null && v !== undefined ? v.toFixed(2) : "—";

const getDetailValue = (key: keyof GolfAnalytics["detail"]) =>
    analytics.value ? (analytics.value.detail[key] as number | null) : null;

const getDetailRate = (key: keyof GolfAnalytics["detail"]) =>
    analytics.value ? (analytics.value.detail[key] as number | null) : null;

const getDetailCount = (key: keyof GolfAnalytics["detail"]) =>
    analytics.value ? (analytics.value.detail[key] as number) : 0;

// ===== 打球方向チャート =====
const sortedDirection = computed(() => {
    if (!analytics.value) return [];
    return Object.entries(analytics.value.detail.direction_distribution).sort(
        (a, b) => b[1] - a[1],
    );
});
const directionTotal = computed(() =>
    sortedDirection.value.reduce((s, [, c]) => s + c, 0),
);

const directionColorClass = (key: string) => {
    if (key === "FW" || key === "ワンオン") return "text-green-600";
    if (key === "左" || key === "右") return "text-orange-400";
    if (key === "オーバー" || key === "ショート") return "text-blue-400";
    return "text-base-content/60";
};

const directionBarClass = (key: string) => {
    if (key === "FW" || key === "ワンオン") return "bg-green-500";
    if (key === "左" || key === "右") return "bg-orange-400";
    return "bg-blue-400";
};

// ===== 当たりチャート =====
const sortedResult = computed(() => {
    if (!analytics.value) return [];
    return Object.entries(analytics.value.detail.result_distribution).sort(
        (a, b) => b[1] - a[1],
    );
});
const resultTotal = computed(() =>
    sortedResult.value.reduce((s, [, c]) => s + c, 0),
);

const resultColorClass = (key: string) => {
    if (key === "ストレート") return "text-green-600";
    if (key === "ドロー" || key === "フェード") return "text-blue-500";
    if (
        ["フック", "スライス", "引っ掛け", "プッシュアウト", "チーピン", "プッシュスライス"].includes(key)
    )
        return "text-orange-400";
    return "text-red-500";
};

const resultBarClass = (key: string) => {
    if (key === "ストレート") return "bg-green-500";
    if (key === "ドロー" || key === "フェード") return "bg-blue-400";
    if (
        ["フック", "スライス", "引っ掛け", "プッシュアウト", "チーピン", "プッシュスライス"].includes(key)
    )
        return "bg-orange-400";
    return "bg-red-500";
};

onMounted(() => {
    loadAnalytics();
});
</script>
