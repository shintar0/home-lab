<template>
    <router-link to="/money"
        class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-primary hover:shadow-primary/20 transition-shadow cursor-pointer">
        <div class="card-body">
            <h2 class="card-title text-primary flex items-center gap-2">
                <span class="material-symbols-outlined">payments</span> Money
            </h2>
            <div v-if="loading" class="skeleton h-32 w-full"></div>
            <div v-else-if="data">
                <div class="stat px-0">
                    <div class="stat-title">Total Assets ({{ currentMonthStr }})</div>
                    <div class="stat-value text-primary text-3xl">{{ formatCurrency(data.total) }}<span
                            class="text-sm">円</span></div>
                    <div class="stat-desc mt-2 space-y-1">
                        <div class="flex justify-between text-sm">
                            <span class="text-blue-500 font-medium">Cash: {{ formatCurrency(data.cash) }} ({{
                                data.cashRate }}%)</span>
                        </div>
                        <div class="flex justify-between text-sm">
                            <span class="text-amber-500 font-medium">Invest: {{ formatCurrency(data.investment) }} ({{
                                data.investmentRate }}%)</span>
                        </div>
                        <div class="flex justify-between text-sm">
                            <span class="text-purple-500 font-medium">Points: {{ formatCurrency(data.points) }} pt ({{
                                data.pointsRate }}%)</span>
                        </div>
                    </div>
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
export type MoneyCardData = {
    total: number;
    cash: number;
    investment: number;
    points: number;
    cashRate: string;
    investmentRate: string;
    pointsRate: string;
};

defineProps<{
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
</script>
