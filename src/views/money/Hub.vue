<template>
	<div class="space-y-6 pb-20">
		<!-- ヘッダー -->
		<div class="flex justify-between items-center">
			<h1 class="text-2xl font-bold flex items-center gap-2">
				<span class="material-symbols-outlined">payments</span> Money
			</h1>
			<router-link :to="{ path: '/money/edit', query: { year: currentYear, month: currentMonth } }"
				class="btn btn-primary btn-sm">
				<span class="material-symbols-outlined text-sm">edit</span> Input / Edit
			</router-link>
		</div>

		<!-- 機能カード一覧 -->
		<div class="grid grid-cols-2 md:grid-cols-3 gap-3">
			<router-link to="/money/analysis"
				class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
				<div class="card-body p-4 flex flex-row items-center gap-3">
					<span class="material-symbols-outlined text-3xl text-primary">pie_chart</span>
					<div>
						<p class="font-bold">Analysis</p>
						<p class="text-xs text-base-content/60">収支分析</p>
					</div>
				</div>
			</router-link>
			<router-link to="/money/assets"
				class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
				<div class="card-body p-4 flex flex-row items-center gap-3">
					<span class="material-symbols-outlined text-3xl text-primary">show_chart</span>
					<div>
						<p class="font-bold">Assets</p>
						<p class="text-xs text-base-content/60">資産管理</p>
					</div>
				</div>
			</router-link>
			<router-link to="/money/categories"
				class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
				<div class="card-body p-4 flex flex-row items-center gap-3">
					<span class="material-symbols-outlined text-3xl text-primary">category</span>
					<div>
						<p class="font-bold">Categories</p>
						<p class="text-xs text-base-content/60">カテゴリ管理</p>
					</div>
				</div>
			</router-link>
		</div>

		<!-- Month Navigation -->
		<div class="flex justify-center items-center gap-4">
			<button class="btn btn-circle btn-sm btn-ghost" @click="changeMonth(-1)">
				<span class="material-symbols-outlined">chevron_left</span>
			</button>
			<!-- クリックで showPicker() を呼び出し、年月ピッカーを確実に開く -->
			<button class="text-xl font-bold px-2 hover:opacity-70 transition-opacity"
				@click="monthInputRef?.showPicker()">{{ currentYear }} / {{ String(currentMonth).padStart(2, '0')
				}}</button>
			<input ref="monthInputRef" type="month" class="absolute opacity-0 pointer-events-none w-0 h-0"
				:value="`${currentYear}-${String(currentMonth).padStart(2, '0')}`" @change="onMonthPicked" />
			<button class="btn btn-circle btn-sm btn-ghost" @click="changeMonth(1)">
				<span class="material-symbols-outlined">chevron_right</span>
			</button>
		</div>

		<div v-if="loading" class="flex justify-center p-8">
			<span class="loading loading-spinner loading-lg text-primary"></span>
		</div>

		<div v-else>
			<!-- Assets Summary -->
			<div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 mb-6">
				<div class="card-body">
					<h2 class="card-title text-base">Assets Summary</h2>

					<div v-if="assetsData">
						<div class="stat px-0">
							<div class="stat-value text-primary text-3xl">{{ formatCurrency(assetsData.total) }}<span
									class="text-sm">円</span></div>
							<div class="grid grid-cols-3 gap-2 mt-4 text-center text-xs sm:text-sm">
								<div class="bg-blue-50 dark:bg-blue-900/20 p-2 rounded">
									<div class="font-bold text-blue-600">Cash</div>
									<div>{{ formatCurrency(assetsData.cash) }}</div>
								</div>
								<div class="bg-amber-50 dark:bg-amber-900/20 p-2 rounded">
									<div class="font-bold text-amber-600">Invest</div>
									<div>{{ formatCurrency(assetsData.investment) }}</div>
								</div>
								<div class="bg-purple-50 dark:bg-purple-900/20 p-2 rounded">
									<div class="font-bold text-purple-600">Points</div>
									<div>{{ formatCurrency(assetsData.points) }}</div>
								</div>
							</div>
						</div>
					</div>
					<div v-else class="alert alert-warning text-sm">
						<span class="material-symbols-outlined">warning</span>
						<span>No asset data for this month.</span>
						<router-link :to="{ path: '/money/edit', query: { year: currentYear, month: currentMonth } }"
							class="link">Input now</router-link>
					</div>
				</div>
			</div>

			<!-- Income / Expense Summary -->
			<div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 mb-6">
				<div class="card-body">
					<h2 class="card-title text-base">Income / Expense</h2>

					<div class="grid grid-cols-2 gap-4">
						<div class="stat bg-base-200 rounded-lg p-4">
							<div class="stat-title text-success">Income</div>
							<div class="stat-value text-success text-2xl">+{{ formatCurrency(summary.income) }}</div>
						</div>
						<div class="stat bg-base-200 rounded-lg p-4">
							<div class="stat-title text-error">Expense</div>
							<div class="stat-value text-error text-2xl">-{{ formatCurrency(summary.expense) }}</div>
						</div>
					</div>
					<div class="stat px-0 py-2 text-center">
						<div class="stat-title">Balance</div>
						<div class="stat-value text-3xl" :class="summary.balance >= 0 ? 'text-primary' : 'text-error'">
							{{ summary.balance >= 0 ? '+' : '' }}{{ formatCurrency(summary.balance) }}
						</div>
					</div>
				</div>
			</div>

			<!-- Categories Chart -->
			<div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
				<div class="card-body">
					<h2 class="card-title text-base">Categories Breakdown</h2>
					<!-- 収入/支出タブ -->
					<div role="tablist" class="tabs tabs-border">
						<button role="tab" class="tab"
							:class="breakdownTab === 'expense' ? 'tab-active text-error' : ''"
							@click="breakdownTab = 'expense'">
							Expense
						</button>
						<button role="tab" class="tab"
							:class="breakdownTab === 'income' ? 'tab-active text-success' : ''"
							@click="breakdownTab = 'income'">
							Income
						</button>
					</div>
					<!-- カテゴリ数に応じて高さを可変にすることで全ラベルを表示 -->
					<div class="relative" :style="{ height: breakdownChartHeight + 'px' }">
						<Bar v-if="filteredChartData.labels && filteredChartData.labels.length > 0"
							:data="filteredChartData" :options="chartOptions" />
						<div v-else class="flex h-full items-center justify-center text-gray-500">
							No category records.
						</div>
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
	Title,
	Tooltip,
	Legend,
	BarElement,
	CategoryScale,
	LinearScale,
} from "chart.js";
import { Bar } from "vue-chartjs";
import * as moneyApi from "../../api/money";
import type {
	Assets,
	MoneyRecords,
	Categories,
	CategoryGroups,
} from "../../../types/money";

// ChartJSの登録
ChartJS.register(
	CategoryScale,
	LinearScale,
	BarElement,
	Title,
	Tooltip,
	Legend,
);

const loading = ref(true);
const currentYear = ref(new Date().getFullYear());
const currentMonth = ref(new Date().getMonth() + 1);
const monthInputRef = ref<HTMLInputElement | null>(null);
const breakdownTab = ref<"expense" | "income">("expense");

const assetsData = ref<(Assets & { total: number }) | null>(null);
const summary = ref({ income: 0, expense: 0, balance: 0 });
const records = ref<MoneyRecords[]>([]);
const categories = ref<Categories[]>([]);
const groups = ref<CategoryGroups[]>([]);

// タブに応じてチャートデータを絞り込む
const filteredChartData = computed(() => {
	const merged = records.value
		.map((r) => {
			const cat = categories.value.find((c) => c.id === r.category_id);
			const grp = cat ? groups.value.find((g) => g.id === cat.group_id) : null;
			return {
				...r,
				categoryName: cat?.name || "Unknown",
				type: grp?.type || "expense",
			};
		})
		.filter((item) => item.type === breakdownTab.value)
		.sort((a, b) => b.amount - a.amount);

	const color = breakdownTab.value === "income" ? "#36D399" : "#F87272";
	return {
		labels: merged.map((item) => item.categoryName),
		datasets: [
			{
				label: "Amount",
				data: merged.map((item) => item.amount),
				backgroundColor: color,
				borderRadius: 4,
			},
		],
	};
});

// カテゴリ数に応じてグラフエリアの高さを動的に計算（1件あたり48px、最低240px）
const breakdownChartHeight = computed(() => {
	const count = filteredChartData.value.labels?.length ?? 0;
	return Math.max(240, count * 48 + 64);
});

// チャートオプション
const chartOptions = {
	indexAxis: "y" as const,
	responsive: true,
	maintainAspectRatio: false,
	plugins: {
		legend: {
			display: false,
		},
	},
};

// 通貨フォーマット
const formatCurrency = (val: number | undefined) => {
	if (val === undefined) return "0";
	return val.toLocaleString();
};

// 年月ピッカーで直接選択した際に年月を更新する
const onMonthPicked = (e: Event) => {
	const val = (e.target as HTMLInputElement).value; // "YYYY-MM"
	if (!val) return;
	const [y, m] = val.split("-").map(Number);
	currentYear.value = y;
	currentMonth.value = m;
	fetchData();
};

// 月の変更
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

// データ取得
const fetchData = async () => {
	loading.value = true;
	try {
		const [assetsRes, recordsRes, catsRes, groupsRes] = await Promise.all([
			moneyApi.getAssets({
				start_year: currentYear.value,
				start_month: currentMonth.value,
				end_year: currentYear.value,
				end_month: currentMonth.value,
			}),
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

		// Process Assets
		if (assetsRes.length > 0) {
			const a = assetsRes[0];
			assetsData.value = {
				...a,
				total:
					(Number(a.cash) || 0) +
					(Number(a.investment) || 0) +
					(Number(a.points) || 0),
			};
		} else {
			assetsData.value = null;
		}

		// Process Summary
		let income = 0;
		let expense = 0;
		recordsRes.forEach((r) => {
			const cat = catsRes.find((c) => c.id === r.category_id);
			const grp = cat ? groupsRes.find((g) => g.id === cat.group_id) : null;
			if (grp?.type === "income") {
				income += r.amount;
			} else {
				expense += r.amount;
			}
		});

		summary.value = {
			income,
			expense,
			balance: income - expense,
		};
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
