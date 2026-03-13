<template>
    <div class="space-y-6 pb-20">
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/money" class="btn btn-ghost btn-circle btn-sm">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined">pie_chart</span> Analysis
            </h1>
        </div>

        <!-- Month Navigation -->
        <div class="flex justify-center items-center gap-4">
            <button class="btn btn-circle btn-sm btn-ghost" @click="changeMonth(-1)">
                <span class="material-symbols-outlined">chevron_left</span>
            </button>
            <div class="text-xl font-bold">{{ currentYear }} / {{ currentMonth }}</div>
            <button class="btn btn-circle btn-sm btn-ghost" @click="changeMonth(1)">
                <span class="material-symbols-outlined">chevron_right</span>
            </button>
        </div>

        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <div v-else>
            <!-- Charts -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <!-- Expense Chart -->
                <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
                    <div class="card-body items-center">
                        <h2 class="card-title text-error mb-4">Expense</h2>
                        <div class="h-64 w-64 relative">
                            <Pie v-if="expenseChartData" :data="expenseChartData" :options="chartOptions" />
                            <div v-else class="flex h-full items-center justify-center text-gray-500">No expense data
                            </div>
                        </div>
                        <div class="text-xl font-bold mt-4 text-error">-{{ formatCurrency(totalExpense) }}</div>
                    </div>
                </div>

                <!-- Income Chart -->
                <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
                    <div class="card-body items-center">
                        <h2 class="card-title text-success mb-4">Income</h2>
                        <div class="h-64 w-64 relative">
                            <Pie v-if="incomeChartData" :data="incomeChartData" :options="chartOptions" />
                            <div v-else class="flex h-full items-center justify-center text-gray-500">No income data
                            </div>
                        </div>
                        <div class="text-xl font-bold mt-4 text-success">+{{ formatCurrency(totalIncome) }}</div>
                    </div>
                </div>
            </div>

            <!-- Group Budget -->
            <div v-if="groupBudgetData.length > 0"
                class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
                <div class="card-body">
                    <h2 class="card-title text-base">Group Budget (Expense)</h2>
                    <div class="space-y-3">
                        <div v-for="grp in groupBudgetData" :key="grp.id" class="space-y-1">
                            <div class="flex justify-between items-center text-sm">
                                <div class="flex items-center gap-2">
                                    <div class="w-3 h-3 rounded-full" :style="{ backgroundColor: grp.color }"></div>
                                    <span class="font-semibold">{{ grp.name }}</span>
                                </div>
                                <div class="flex items-center gap-3">
                                    <span class="font-mono text-error">-¥{{ formatCurrency(grp.totalAmount) }}</span>
                                    <span class="text-gray-400">/</span>
                                    <span class="font-mono text-gray-500">¥{{ formatCurrency(grp.budget) }}</span>
                                </div>
                            </div>
                            <div class="w-full h-2 bg-base-300 rounded-full overflow-hidden">
                                <div class="h-full rounded-full transition-all"
                                    :class="grp.totalAmount > grp.budget ? 'bg-error' : 'bg-success'"
                                    :style="{ width: `${Math.min((grp.totalAmount / grp.budget) * 100, 100)}%` }">
                                </div>
                            </div>
                            <div class="text-right text-xs"
                                :class="grp.totalAmount > grp.budget ? 'text-error' : 'text-gray-500'">
                                {{ ((grp.totalAmount / grp.budget) * 100).toFixed(0) }}%
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Categories Table -->
            <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
                <div class="card-body">
                    <h2 class="card-title text-base">Category Detail</h2>

                    <!-- 収入/支出タブ -->
                    <div role="tablist" class="tabs tabs-border">
                        <button role="tab" class="tab" :class="categoryTab === 'expense' ? 'tab-active text-error' : ''"
                            @click="categoryTab = 'expense'">
                            Expense
                        </button>
                        <button role="tab" class="tab"
                            :class="categoryTab === 'income' ? 'tab-active text-success' : ''"
                            @click="categoryTab = 'income'">
                            Income
                        </button>
                    </div>

                    <div class="overflow-x-auto">
                        <table class="table table-sm">
                            <thead>
                                <tr>
                                    <th>Category</th>
                                    <th>Group</th>
                                    <th class="text-right">Amount</th>
                                    <th class="text-right">%</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="item in filteredTableData" :key="item.id" class="hover">
                                    <td>
                                        <div class="flex items-center gap-2">
                                            <div class="w-3 h-3 rounded-full" :style="{ backgroundColor: item.color }">
                                            </div>
                                            {{ item.categoryName }}
                                        </div>
                                    </td>
                                    <td>{{ item.groupName }}</td>
                                    <td class="text-right font-mono"
                                        :class="item.type === 'income' ? 'text-success' : ''">
                                        {{ item.type === 'expense' ? '-' : '+' }}{{ formatCurrency(item.amount) }}
                                    </td>
                                    <td class="text-right text-gray-500 text-xs">
                                        {{ item.percentage }}%
                                    </td>
                                </tr>
                                <tr v-if="filteredTableData.length === 0">
                                    <td colspan="4" class="text-center text-gray-500 py-4">No records found.</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Pie } from "vue-chartjs";
import * as moneyApi from "../../api/money";
import type {
    MoneyRecords,
    Categories,
    CategoryGroups,
} from "../../../types/money";

ChartJS.register(ArcElement, Tooltip, Legend);

const loading = ref(true);
const currentYear = ref(new Date().getFullYear());
const currentMonth = ref(new Date().getMonth() + 1);
const categoryTab = ref<"expense" | "income">("expense");

const records = ref<MoneyRecords[]>([]);
const categories = ref<Categories[]>([]);
const groups = ref<CategoryGroups[]>([]);

const formatCurrency = (val: number | undefined) => {
    if (val === undefined) return "0";
    return val.toLocaleString();
};

const changeMonth = (diff: number) => {
    let y = currentYear.value;
    let m = currentMonth.value + diff;
    if (m > 12) {
        y++;
        m = 1;
    } else if (m < 1) {
        y--;
        m = 12;
    }
    currentYear.value = y;
    currentMonth.value = m;
    fetchData();
};

// Processed Data
const processedData = computed(() => {
    return records.value
        .map((r) => {
            const cat = categories.value.find((c) => c.id === r.category_id);
            const grp = cat ? groups.value.find((g) => g.id === cat.group_id) : null;
            return {
                ...r,
                categoryName: cat?.name || "Unknown",
                groupName: grp?.name || "Unknown",
                groupId: grp?.id ?? null,
                type: grp?.type || "expense",
                color: grp?.color || "#ccc",
            };
        })
        .sort((a, b) => b.amount - a.amount);
});

// グループ単位の予算サマリー（支出グループのみ）
const groupBudgetData = computed(() => {
    const expenseGroups = groups.value.filter(
        (g) => g.type === "expense" && g.budget != null,
    );
    const groupTotals = new Map<number, number>();
    processedData.value
        .filter((d) => d.type === "expense")
        .forEach((d) => {
            if (d.groupId != null) {
                groupTotals.set(d.groupId, (groupTotals.get(d.groupId) ?? 0) + d.amount);
            }
        });
    return expenseGroups
        .map((g) => ({
            ...g,
            budget: g.budget as number,
            totalAmount: groupTotals.get(g.id) ?? 0,
        }))
        .sort((a, b) => b.budget - a.budget);
});

const totalIncome = computed(() =>
    processedData.value
        .filter((d) => d.type === "income")
        .reduce((sum, d) => sum + d.amount, 0),
);
const totalExpense = computed(() =>
    processedData.value
        .filter((d) => d.type === "expense")
        .reduce((sum, d) => sum + d.amount, 0),
);

const getChartData = (type: "income" | "expense") => {
    const data = processedData.value.filter((d) => d.type === type);
    if (data.length === 0) return null;

    return {
        labels: data.map((d) => d.categoryName),
        datasets: [
            {
                data: data.map((d) => d.amount),
                backgroundColor: data.map((d) => d.color),
                borderWidth: 1,
            },
        ],
    };
};

const expenseChartData = computed(() => getChartData("expense"));
const incomeChartData = computed(() => getChartData("income"));

const tableData = computed(() => {
    return processedData.value.map((d) => {
        const total = d.type === "income" ? totalIncome.value : totalExpense.value;
        return {
            ...d,
            percentage: total > 0 ? ((d.amount / total) * 100).toFixed(1) : "0.0",
        };
    });
});

const filteredTableData = computed(() =>
    tableData.value.filter((d) => d.type === categoryTab.value),
);

const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
        legend: {
            position: "bottom" as const,
            labels: {
                boxWidth: 12,
                font: { size: 10 },
            },
        },
    },
};

const fetchData = async () => {
    loading.value = true;
    try {
        const [recordsRes, catsRes, groupsRes] = await Promise.all([
            moneyApi.getRecords({
                start_year: currentYear.value,
                start_month: currentMonth.value,
                end_year: currentYear.value,
                end_month: currentMonth.value,
            }),
            moneyApi.getCategories(),
            moneyApi.getCategoryGroups(),
        ]);

        categories.value = catsRes;
        groups.value = groupsRes;
        records.value = recordsRes;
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
