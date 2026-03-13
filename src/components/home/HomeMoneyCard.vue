<template>
    <router-link to="/money"
        class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-primary hover:shadow-primary/20 transition-shadow cursor-pointer">
        <div class="card-body">
            <h2 class="card-title text-primary flex items-center gap-2">
                <span class="material-symbols-outlined">payments</span> Money
            </h2>
            <div v-if="loading" class="skeleton h-32 w-full"></div>
            <div v-else-if="data" class="flex items-center gap-4">
                <!-- 左側: 資産情報と先月収支 -->
                <div class="flex-1 min-w-0">
                    <div class="stat px-0 py-0">
                        <div class="stat-title">Total Assets ({{ currentMonthStr }})</div>
                        <div class="stat-value text-primary text-2xl">{{ formatCurrency(data.total) }}<span
                                class="text-sm">円</span></div>
                        <div class="stat-desc mt-1 space-y-0.5">
                            <div class="text-xs">
                                <span class="text-blue-500 font-medium">Cash: {{ formatCurrency(data.cash) }} ({{
                                    data.cashRate }}%)</span>
                            </div>
                            <div class="text-xs">
                                <span class="text-amber-500 font-medium">Invest: {{ formatCurrency(data.investment) }}
                                    ({{
                                        data.investmentRate }}%)</span>
                            </div>
                            <div class="text-xs">
                                <span class="text-purple-500 font-medium">Points: {{ formatCurrency(data.points) }} pt
                                    ({{
                                        data.pointsRate }}%)</span>
                            </div>
                        </div>
                    </div>
                    <!-- 先月の収入・支出 -->
                    <div class="mt-2 pt-2 border-t border-base-200 space-y-0.5">
                        <div class="text-xs text-success font-medium">
                            収入: +{{ formatCurrency(data.lastMonthIncome) }}円
                        </div>
                        <div class="text-xs text-error font-medium">
                            支出: -{{ formatCurrency(data.lastMonthExpense) }}円
                        </div>
                    </div>
                </div>
                <!-- 右側: 資産内訳円グラフ -->
                <div class="w-28 h-28 sm:w-44 sm:h-44 flex-shrink-0">
                    <Pie :data="pieChartData" :options="pieOptions" />
                </div>
            </div>
            <div v-else class="text-center py-4">
                <p class="text-gray-500">No data for this month.</p>
                <router-link to="/money" class="btn btn-sm btn-outline mt-2" @click.stop>Enter Data</router-link>
            </div>
        </div>
    </router-link>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { Pie } from "vue-chartjs";
import { Chart as ChartJS, ArcElement, Tooltip } from "chart.js";

ChartJS.register(ArcElement, Tooltip);

export type MoneyCardData = {
    total: number;
    cash: number;
    investment: number;
    points: number;
    cashRate: string;
    investmentRate: string;
    pointsRate: string;
    lastMonthIncome: number;
    lastMonthExpense: number;
};

const props = defineProps<{
    /** ローディング中フラグ */
    loading: boolean;
    /** 家計簿サマリーデータ */
    data: MoneyCardData | null;
    /** 表示対象の年月文字列（例: 2024/3） */
    currentMonthStr: string;
}>();

const formatCurrency = (val: number | undefined) => {
    if (val === undefined) return "0";
    return val.toLocaleString();
};

/** 資産内訳の円グラフデータ */
const pieChartData = computed(() => ({
    labels: ["Cash", "Invest", "Points"],
    datasets: [
        {
            data: [props.data?.cash ?? 0, props.data?.investment ?? 0, props.data?.points ?? 0],
            backgroundColor: ["#3B82F6", "#F59E0B", "#A855F7"],
            borderWidth: 0,
        },
    ],
}));

const pieOptions = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
        legend: { display: false },
        tooltip: {
            callbacks: {
                label: (ctx: { label: string; raw: unknown }) =>
                    `${ctx.label}: ${Number(ctx.raw).toLocaleString()}円`,
            },
        },
    },
};
</script>
