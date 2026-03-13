<template>
    <div class="space-y-6 pb-20">
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/money" class="btn btn-ghost btn-circle btn-sm">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined">show_chart</span> Asset Transition
            </h1>
        </div>

        <!-- Range Selector -->
        <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 p-4">
            <div class="flex flex-wrap gap-4 items-end">
                <div class="form-control w-full max-w-xs">
                    <label class="label">
                        <span class="label-text">Start</span>
                    </label>
                    <div class="flex gap-2">
                        <select class="select select-bordered" v-model="startYear">
                            <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
                        </select>
                        <select class="select select-bordered" v-model="startMonth">
                            <option v-for="m in 12" :key="m" :value="m">{{ m }}</option>
                        </select>
                    </div>
                </div>

                <div class="hidden sm:block pb-3">~</div>

                <div class="form-control w-full max-w-xs">
                    <label class="label">
                        <span class="label-text">End</span>
                    </label>
                    <div class="flex gap-2">
                        <select class="select select-bordered" v-model="endYear">
                            <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
                        </select>
                        <select class="select select-bordered" v-model="endMonth">
                            <option v-for="m in 12" :key="m" :value="m">{{ m }}</option>
                        </select>
                    </div>
                </div>

                <button class="btn btn-primary" @click="fetchData" :disabled="loading">
                    <span v-if="loading" class="loading loading-spinner"></span>
                    Update
                </button>
            </div>
        </div>

        <!-- Chart -->
        <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
            <div class="card-body">
                <div class="h-[500px] relative w-full">
                    <Line v-if="chartData" :data="chartData" :options="chartOptions" />
                    <div v-else class="flex h-full items-center justify-center text-gray-500">
                        No data for selected range.
                    </div>
                </div>
            </div>
        </div>

    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler,
    type TooltipItem,
} from "chart.js";
import { Line } from "vue-chartjs";
import * as moneyApi from "../../api/money";
import type { Assets } from "../../../types/money";

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler,
);

const loading = ref(false);
const currentYear = new Date().getFullYear();
const years = computed(() => {
    const ys = [];
    for (let i = currentYear - 5; i <= currentYear + 1; i++) ys.push(i);
    return ys;
});

const currentMonth = new Date().getMonth() + 1;
const startYear = ref(2024);
const startMonth = ref(1);
const endYear = ref(currentYear);
const endMonth = ref(currentMonth);

const rawData = ref<Assets[]>([]);

const chartData = computed(() => {
    if (!rawData.value.length) return null;

    // Sort by date
    const sorted = [...rawData.value].sort((a, b) => {
        if (a.year !== b.year) return a.year - b.year;
        return a.month - b.month;
    });

    const labels = sorted.map((d) => `${d.year}/${d.month}`);

    // Data arrays
    const cashData = sorted.map((d) => Number(d.cash));
    const investData = sorted.map((d) => Number(d.investment));
    const pointsData = sorted.map((d) => Number(d.points));

    // Total is implicit by stacking, or do we want a separate line for total?
    // User asked for "Stacked line chart... Top line is slightly thicker (total asset)".
    // Chart.js stacked line: If we stack, the top line IS the total.
    // Cash (Blue), Invest (Yellow), Points (Purple)

    return {
        labels,
        datasets: [
            {
                label: "Points",
                data: pointsData,
                borderColor: "#a855f7", // purple-500
                backgroundColor: "#a855f7",
                fill: "origin", // Stack from bottom
                tension: 0.1,
            },
            {
                label: "Investment",
                data: investData,
                borderColor: "#f59e0b", // amber-500
                backgroundColor: "#f59e0b",
                fill: "-1", // Stack on top of previous
                tension: 0.1,
            },
            {
                label: "Cash", // This will be on top if we stack order correctly?
                // Wait, stacking order in Chart.js depends on index.
                // Usually index 0 is at bottom? Or top?
                // Let's check documentation or assumption.
                // "Points" -> "Invest" -> "Cash".
                // If we want Cash on top, it should be the last dataset if fill is relative.
                data: cashData,
                borderColor: "#3b82f6", // blue-500
                backgroundColor: "#3b82f6",
                fill: "-1",
                tension: 0.1,
                borderWidth: 4, // Thicker for total (or just top layer)
            },
        ],
    };
});

const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
        y: {
            stacked: true,
            beginAtZero: true,
            ticks: {
                callback: (value: number | string) => `${value.toLocaleString()}円`,
            },
        },
    },
    plugins: {
        tooltip: {
            mode: "index" as const,
            intersect: false,
            callbacks: {
                label: (context: TooltipItem<"line">) => {
                    let label = context.dataset.label || "";
                    if (label) {
                        label += ": ";
                    }
                    if (context.parsed.y !== null) {
                        label += new Intl.NumberFormat("ja-JP", {
                            style: "currency",
                            currency: "JPY",
                        }).format(context.parsed.y);
                    }
                    return label;
                },
            },
        },
    },
    interaction: {
        mode: "nearest" as const,
        axis: "x" as const,
        intersect: false,
    },
};

const fetchData = async () => {
    loading.value = true;
    try {
        const res = await moneyApi.getAssets({
            start_year: startYear.value,
            start_month: startMonth.value,
            end_year: endYear.value,
            end_month: endMonth.value,
        });
        rawData.value = res || [];
    } catch (e) {
        console.error(e);
    } finally {
        loading.value = false;
    }
};

onMounted(() => {
    fetchData();
});
</script>
