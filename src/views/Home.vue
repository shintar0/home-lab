<template>
  <div class="space-y-6 pb-20">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      
      <!-- Money Section -->
      <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body">
          <h2 class="card-title text-primary flex items-center gap-2">
            <span class="material-symbols-outlined">payments</span> Money
          </h2>
          <div v-if="moneyLoading" class="skeleton h-32 w-full"></div>
          <div v-else-if="moneyData">
            <div class="stat px-0">
              <div class="stat-title">Total Assets ({{ currentMonthStr }})</div>
              <div class="stat-value text-primary text-3xl">{{ formatCurrency(moneyData.total) }}<span class="text-sm">円</span></div>
              <div class="stat-desc mt-2 space-y-1">
                <div class="flex justify-between text-sm">
                  <span class="text-blue-500 font-medium">Cash: {{ formatCurrency(moneyData.cash) }} ({{ moneyData.cashRate }}%)</span>
                </div>
                <div class="flex justify-between text-sm">
                  <span class="text-amber-500 font-medium">Invest: {{ formatCurrency(moneyData.investment) }} ({{ moneyData.investmentRate }}%)</span>
                </div>
                <div class="flex justify-between text-sm">
                  <span class="text-purple-500 font-medium">Points: {{ formatCurrency(moneyData.points) }} pt ({{ moneyData.pointsRate }}%)</span>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="text-center py-4">
            <p class="text-gray-500">No data for this month.</p>
            <router-link to="/money" class="btn btn-sm btn-outline mt-2">Enter Data</router-link>
          </div>
        </div>
      </div>

      <!-- Golf Section -->
      <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body">
          <h2 class="card-title text-success flex items-center gap-2">
            <span class="material-symbols-outlined">sports_golf</span> Golf
          </h2>
          <div v-if="golfLoading" class="skeleton h-32 w-full"></div>
          <div v-else-if="golfData && golfData.best">
            <div class="stat px-0">
              <div class="stat-title">Best Score</div>
              <div class="flex items-end gap-2">
                <div class="stat-value text-success text-3xl">{{ golfData.best.total_strokes }}</div>
                <div class="text-sm mb-2 text-gray-500">(Putts: {{ golfData.best.total_putters }})</div>
              </div>
              <div class="stat-desc mt-2">
                <div>Date: {{ formatDate(golfData.best.played_at) }}</div>
                <div class="truncate" :title="golfData.best.club_name">Place: {{ golfData.best.club_name }}</div>
              </div>
            </div>
          </div>
          <div v-else class="text-center py-4">
            <p class="text-gray-500">No score records found.</p>
            <router-link to="/golf" class="btn btn-sm btn-outline mt-2">Go to Golf</router-link>
          </div>
        </div>
      </div>

      <!-- Growth Section -->
      <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body">
          <h2 class="card-title text-secondary flex items-center gap-2">
            <span class="material-symbols-outlined">child_care</span> Growth
          </h2>
          <div v-if="growthLoading" class="skeleton h-32 w-full"></div>
          <div v-else-if="growthData">
            <div class="stat px-0">
              <div class="stat-title font-bold text-lg mb-2">{{ growthData.name }} ({{ growthData.age }})</div>
              <div class="flex gap-8 mt-2">
                <div>
                  <div class="text-xs text-gray-500 uppercase">Height</div>
                  <div class="text-2xl font-bold">{{ growthData.height }} <span class="text-sm font-normal">cm</span></div>
                </div>
                <div>
                  <div class="text-xs text-gray-500 uppercase">Weight</div>
                  <div class="text-2xl font-bold">{{ growthData.weight }} <span class="text-sm font-normal">kg</span></div>
                </div>
              </div>
              <div class="text-xs text-gray-400 mt-4 text-right">
                Recorded on {{ formatDate(growthData.date) }}
              </div>
            </div>
          </div>
          <div v-else class="text-center py-4">
            <p class="text-gray-500">No growth records found.</p>
            <router-link to="/growth" class="btn btn-sm btn-outline mt-2">Record Growth</router-link>
          </div>
        </div>
      </div>

      <!-- Recipe Section -->
      <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body">
          <h2 class="card-title text-accent flex items-center gap-2">
            <span class="material-symbols-outlined">restaurant</span> Recipe Recommend
          </h2>
          <div v-if="recipeLoading" class="skeleton h-32 w-full"></div>
          <div v-else-if="recipeData">
            <div class="stat px-0 flex flex-col h-full justify-between">
              <div>
                <div class="stat-title mb-1">How about this?</div>
                <div class="stat-value text-accent text-2xl break-words" :title="recipeData.menu_name">{{ recipeData.menu_name || 'No menu name' }}</div>
              </div>
              <div class="stat-desc mt-4">
                <span v-if="recipeData.last_ate_date">
                  Last ate: {{ formatDate(recipeData.last_ate_date) }}<br/>
                  ({{ recipeData.days_since_last_ate }} days ago)
                </span>
                <span v-else>
                  Not eaten regarding records.
                </span>
              </div>
            </div>
          </div>
          <div v-else class="text-center py-4">
            <p class="text-gray-500">No recommendations available.</p>
            <router-link to="/recipe" class="btn btn-sm btn-outline mt-2">Manage Recipes</router-link>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import * as moneyApi from "../api/money";
import * as golfApi from "../api/golf";
import * as growthApi from "../api/growth";
import * as recipeApi from "../api/recipe";
import type { GolfSummary } from "../../types/golf";
import type { RandomRecommendation } from "../../types/recipe";
import type { Children } from "../../types/growth";

// Util
const formatDate = (dateStr: string | Date | null | undefined) => {
	if (!dateStr) return "";
	return new Date(dateStr).toLocaleDateString("ja-JP");
};
const formatCurrency = (val: number | undefined) => {
	if (val === undefined) return "0";
	return val.toLocaleString();
};

// Money
const moneyLoading = ref(true);
const moneyData = ref<{
	total: number;
	cash: number;
	investment: number;
	points: number;
	cashRate: string;
	investmentRate: string;
	pointsRate: string;
} | null>(null);
const currentMonthStr = computed(() => {
	const d = new Date();
	return `${d.getFullYear()}/${d.getMonth() + 1}`;
});

// Golf
const golfLoading = ref(true);
const golfData = ref<GolfSummary | null>(null);

// Growth
const growthLoading = ref(true);
const growthData = ref<{
	name: string;
	age: string;
	height: number;
	weight: number;
	date: Date;
} | null>(null);

// Recipe
const recipeLoading = ref(true);
const recipeData = ref<RandomRecommendation | null>(null);

onMounted(async () => {
	const now = new Date();
	const currentYear = now.getFullYear();
	const currentMonth = now.getMonth() + 1;

	// Parallel fetch functions
	const fetchMoney = async () => {
		try {
			moneyLoading.value = true;
			const assets = await moneyApi.getAssets({
				start_year: currentYear,
				start_month: currentMonth,
				end_year: currentYear,
				end_month: currentMonth,
			});

			if (assets && assets.length > 0) {
				const asset = assets[0];
				// Ensure numbers
				const cash = Number(asset.cash || 0);
				const investment = Number(asset.investment || 0);
				const points = Number(asset.points || 0);
				const total = cash + investment + points;

				moneyData.value = {
					total,
					cash,
					investment,
					points,
					cashRate: total ? ((cash / total) * 100).toFixed(1) : "0",
					investmentRate: total ? ((investment / total) * 100).toFixed(1) : "0",
					pointsRate: total ? ((points / total) * 100).toFixed(1) : "0",
				};
			}
		} catch (e) {
			console.error("Failed to fetch money data", e);
		} finally {
			moneyLoading.value = false;
		}
	};

	const fetchGolf = async () => {
		try {
			golfLoading.value = true;
			const summary = await golfApi.getSummary();
			golfData.value = summary;
		} catch (e) {
			console.error("Failed to fetch golf data", e);
		} finally {
			golfLoading.value = false;
		}
	};

	const fetchGrowth = async () => {
		try {
			growthLoading.value = true;
			const [children, records] = await Promise.all([
				growthApi.getChildren(),
				growthApi.getRecords(),
			]);

			if (records && records.length > 0 && children && children.length > 0) {
				// Sort by date desc
				const sortedRecords = [...records].sort(
					(a, b) =>
						new Date(b.record_date).getTime() -
						new Date(a.record_date).getTime(),
				);
				const latest = sortedRecords[0];
				const child = children.find((c: Children) => c.id === latest.child_id);

				if (child) {
					// Calculate age
					const birth = new Date(child.birth_date);
					const recordDate = new Date(latest.record_date);

					let years = recordDate.getFullYear() - birth.getFullYear();
					let months = recordDate.getMonth() - birth.getMonth();
					let days = recordDate.getDate() - birth.getDate();

					if (days < 0) {
						months--;
						const prevMonth = new Date(
							recordDate.getFullYear(),
							recordDate.getMonth(),
							0,
						);
						days += prevMonth.getDate();
					}
					if (months < 0) {
						years--;
						months += 12;
					}

					growthData.value = {
						name: child.name,
						age: `${years}歳${months}ヶ月${days}日`,
						height: Number(latest.height),
						weight: Number(latest.weight),
						date: latest.record_date,
					};
				}
			}
		} catch (e) {
			console.error("Failed to fetch growth data", e);
		} finally {
			growthLoading.value = false;
		}
	};

	const fetchRecipe = async () => {
		try {
			recipeLoading.value = true;
			const rec = await recipeApi.getRecommendation();
			recipeData.value = rec;
		} catch (e) {
			console.error("Failed to fetch recipe data", e);
		} finally {
			recipeLoading.value = false;
		}
	};

	await Promise.all([fetchMoney(), fetchGolf(), fetchGrowth(), fetchRecipe()]);
});
</script>
