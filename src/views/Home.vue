<template>
	<div class="space-y-6 pb-20">
		<div class="grid grid-cols-1 md:grid-cols-2 gap-6">

			<!-- Anniversary Section -->
			<router-link to="/anniversary"
				class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-pink-400 hover:shadow-pink-200/20 transition-shadow cursor-pointer">
				<div class="card-body">
					<h2 class="card-title text-pink-500 flex items-center gap-2">
						<span class="material-symbols-outlined">celebration</span> Anniversary
					</h2>
					<div v-if="anniversaryLoading" class="skeleton h-32 w-full"></div>
					<div v-else-if="anniversaryData.length > 0">
						<!-- 近い順に最大3件の記念日を個別表示 -->
						<div class="stat-title mb-2">直近の記念日</div>
						<div v-for="item in anniversaryData" :key="item.day.id" class="mb-3">
							<div class="font-semibold text-pink-500">{{ item.day.name }}</div>
							<div class="text-xs text-base-content/60 mt-0.5">
								<span v-if="item.days_until === 0" class="text-pink-500 font-bold">今日！🎉</span>
								<span v-else>{{ formatUpcomingDate(item.upcoming_date) }}（あと{{ item.days_until
								}}日）</span>
							</div>
							<div class="flex gap-1 flex-wrap mt-0.5" v-if="item.genres.length > 0">
								<span v-for="g in item.genres" :key="g.id"
									class="badge badge-soft badge-secondary text-xs">{{ g.name }}</span>
							</div>
						</div>
					</div>
					<div v-else class="text-center py-4">
						<p class="text-gray-500">記念日が登録されていません。</p>
						<router-link to="/anniversary" class="btn btn-sm btn-outline mt-2"
							@click.stop>Anniversaryへ</router-link>
					</div>
				</div>
			</router-link>

			<!-- Bookmark Section -->
			<router-link to="/bookmark"
				class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-orange-400 hover:shadow-orange-200/20 transition-shadow cursor-pointer">
				<div class="card-body">
					<h2 class="card-title text-orange-500 flex items-center gap-2">
						<span class="material-symbols-outlined">bookmark</span> Bookmark
					</h2>
					<div v-if="countsLoading" class="skeleton h-8 w-24"></div>
					<div v-else class="stat px-0 py-1">
						<div class="stat-value text-orange-500 text-3xl">{{ counts?.bookmark ?? 0 }}</div>
						<div class="stat-desc">件のブックマーク</div>
					</div>
				</div>
			</router-link>

			<!-- Golf Section -->
			<router-link to="/golf"
				class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-success hover:shadow-success/20 transition-shadow cursor-pointer">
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
								<div class="truncate" :title="golfData.best.club_name">Place: {{ golfData.best.club_name
								}}</div>
							</div>
						</div>
					</div>
					<div v-else class="text-center py-4">
						<p class="text-gray-500">No score records found.</p>
						<router-link to="/golf" class="btn btn-sm btn-outline mt-2" @click.stop>Go to Golf</router-link>
					</div>
				</div>
			</router-link>

			<!-- Growth Section -->
			<router-link to="/growth"
				class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-secondary hover:shadow-secondary/20 transition-shadow cursor-pointer">
				<div class="card-body">
					<h2 class="card-title text-secondary flex items-center gap-2">
						<span class="material-symbols-outlined">child_care</span> Growth
					</h2>
					<div v-if="growthLoading" class="skeleton h-32 w-full"></div>
					<div v-else-if="growthData">
						<div class="stat px-0">
							<div class="stat-title font-bold text-lg mb-2">{{ growthData.name }} ({{ growthData.age }})
							</div>
							<div class="flex gap-8 mt-2">
								<div>
									<div class="text-xs text-gray-500 uppercase">Height</div>
									<div class="text-2xl font-bold">{{ growthData.height }} <span
											class="text-sm font-normal">cm</span></div>
								</div>
								<div>
									<div class="text-xs text-gray-500 uppercase">Weight</div>
									<div class="text-2xl font-bold">{{ growthData.weight }} <span
											class="text-sm font-normal">kg</span></div>
								</div>
							</div>
							<div class="text-xs text-gray-400 mt-4 text-right">
								Recorded on {{ formatDate(growthData.date) }}
							</div>
						</div>
					</div>
					<div v-else class="text-center py-4">
						<p class="text-gray-500">No growth records found.</p>
						<router-link to="/growth" class="btn btn-sm btn-outline mt-2" @click.stop>Record
							Growth</router-link>
					</div>
				</div>
			</router-link>

			<!-- Mahjong Section -->
			<router-link to="/mahjong"
				class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-orange-400 hover:shadow-orange-200/20 transition-shadow cursor-pointer">
				<div class="card-body">
					<h2 class="card-title text-orange-500 flex items-center gap-2">
						<span class="material-symbols-outlined">casino</span> Mahjong
					</h2>
					<div v-if="mahjongLoading" class="skeleton h-32 w-full"></div>
					<div v-else-if="mahjongData">
						<div class="stat px-0">
							<div class="stat-title font-bold text-base mb-1">
								{{ mahjongData.name ?? '無名の対局' }}
							</div>
							<div class="text-xs text-gray-500 mb-2 flex items-center gap-1">
								<span class="material-symbols-outlined text-xs">calendar_today</span>
								{{ formatDate(mahjongData.played_at) }}
								<span class="badge badge-outline badge-xs ml-1">{{ mahjongData.match_type }}麻雀</span>
								<span class="ml-1">{{ mahjongData.game_count }}ゲーム</span>
							</div>
							<div class="flex flex-wrap gap-1">
								<span v-for="pb in mahjongData.player_balances" :key="pb.player_id"
									class="badge badge-sm badge-ghost gap-1">
									{{ pb.player_name }}
									<span
										:class="pb.final_balance > 0 ? 'text-success' : pb.final_balance < 0 ? 'text-error' : 'text-base-content/60'"
										class="font-semibold">
										{{ pb.final_balance > 0 ? '+' : '' }}{{ pb.final_balance }}P
									</span>
								</span>
							</div>
						</div>
					</div>
					<div v-else class="text-center py-4">
						<p class="text-gray-500">対局記録がありません。</p>
						<router-link to="/mahjong/input" class="btn btn-sm btn-outline mt-2"
							@click.stop>新規対局</router-link>
					</div>
				</div>
			</router-link>

			<!-- Manga Section -->
			<router-link to="/manga"
				class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-purple-400 hover:shadow-purple-200/20 transition-shadow cursor-pointer">
				<div class="card-body">
					<h2 class="card-title text-purple-500 flex items-center gap-2">
						<span class="material-symbols-outlined">auto_stories</span> Manga
					</h2>
					<div v-if="countsLoading" class="skeleton h-8 w-24"></div>
					<div v-else class="stat px-0 py-1">
						<div class="stat-value text-purple-500 text-3xl">{{ counts?.manga ?? 0 }}</div>
						<div class="stat-desc">件の漫画</div>
					</div>
				</div>
			</router-link>

			<!-- Money Section -->
			<router-link to="/money"
				class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-primary hover:shadow-primary/20 transition-shadow cursor-pointer">
				<div class="card-body">
					<h2 class="card-title text-primary flex items-center gap-2">
						<span class="material-symbols-outlined">payments</span> Money
					</h2>
					<div v-if="moneyLoading" class="skeleton h-32 w-full"></div>
					<div v-else-if="moneyData">
						<div class="stat px-0">
							<div class="stat-title">Total Assets ({{ currentMonthStr }})</div>
							<div class="stat-value text-primary text-3xl">{{ formatCurrency(moneyData.total) }}<span
									class="text-sm">円</span></div>
							<div class="stat-desc mt-2 space-y-1">
								<div class="flex justify-between text-sm">
									<span class="text-blue-500 font-medium">Cash: {{ formatCurrency(moneyData.cash) }}
										({{ moneyData.cashRate }}%)</span>
								</div>
								<div class="flex justify-between text-sm">
									<span class="text-amber-500 font-medium">Invest: {{
										formatCurrency(moneyData.investment) }} ({{ moneyData.investmentRate }}%)</span>
								</div>
								<div class="flex justify-between text-sm">
									<span class="text-purple-500 font-medium">Points: {{
										formatCurrency(moneyData.points) }} pt ({{ moneyData.pointsRate }}%)</span>
								</div>
							</div>
						</div>
					</div>
					<div v-else class="text-center py-4">
						<p class="text-gray-500">No data for this month.</p>
						<router-link to="/money" class="btn btn-sm btn-outline mt-2" @click.stop>Enter
							Data</router-link>
					</div>
				</div>
			</router-link>

			<!-- Movie Section -->
			<router-link to="/movie"
				class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-red-400 hover:shadow-red-200/20 transition-shadow cursor-pointer">
				<div class="card-body">
					<h2 class="card-title text-red-500 flex items-center gap-2">
						<span class="material-symbols-outlined">movie</span> Movie
					</h2>
					<div v-if="countsLoading" class="skeleton h-8 w-24"></div>
					<div v-else class="stat px-0 py-1">
						<div class="stat-value text-red-500 text-3xl">{{ counts?.movie ?? 0 }}</div>
						<div class="stat-desc">件の動画</div>
					</div>
				</div>
			</router-link>

			<!-- Note Section -->
			<router-link to="/note"
				class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-secondary hover:shadow-secondary/20 transition-shadow cursor-pointer">
				<div class="card-body">
					<h2 class="card-title text-secondary flex items-center gap-2">
						<span class="material-symbols-outlined">edit_note</span> Note
					</h2>
					<div v-if="countsLoading" class="skeleton h-8 w-24"></div>
					<div v-else class="stat px-0 py-1">
						<div class="stat-value text-secondary text-3xl">{{ counts?.note ?? 0 }}</div>
						<div class="stat-desc">件のノート</div>
					</div>
				</div>
			</router-link>

			<!-- Password Section -->
			<router-link to="/password"
				class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-warning hover:shadow-warning/20 transition-shadow cursor-pointer">
				<div class="card-body">
					<h2 class="card-title text-warning flex items-center gap-2">
						<span class="material-symbols-outlined">lock</span> Password
					</h2>
					<div v-if="countsLoading" class="skeleton h-8 w-24"></div>
					<div v-else class="stat px-0 py-1">
						<div class="stat-value text-warning text-3xl">{{ counts?.password ?? 0 }}</div>
						<div class="stat-desc">件のパスワード</div>
					</div>
				</div>
			</router-link>

			<!-- Recipe Section -->
			<router-link to="/recipe"
				class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-accent hover:shadow-accent/20 transition-shadow cursor-pointer">
				<div class="card-body">
					<h2 class="card-title text-accent flex items-center gap-2">
						<span class="material-symbols-outlined">restaurant</span> Recipe Recommend
						<button class="btn btn-ghost btn-xs ml-auto" :disabled="recipeLoading" @click.stop="fetchRecipe"
							title="Reload">
							<span class="material-symbols-outlined text-base"
								:class="{ 'animate-spin': recipeLoading }">refresh</span>
						</button>
					</h2>
					<div v-if="recipeLoading" class="skeleton h-32 w-full"></div>
					<div v-else-if="recipeData">
						<div class="stat px-0 flex flex-col h-full justify-between">
							<div>
								<div class="stat-title mb-1">How about this?</div>
								<div class="stat-value text-accent text-2xl break-words" :title="recipeData.menu_name">
									{{ recipeData.menu_name || 'No menu name' }}</div>
							</div>
							<div class="stat-desc mt-4">
								<span v-if="recipeData.last_ate_date">
									Last ate: {{ formatDate(recipeData.last_ate_date) }}<br />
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
						<router-link to="/recipe" class="btn btn-sm btn-outline mt-2" @click.stop>Manage
							Recipes</router-link>
					</div>
				</div>
			</router-link>

			<!-- Spot Section -->
			<router-link to="/spot"
				class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-teal-400 hover:shadow-teal-200/20 transition-shadow cursor-pointer">
				<div class="card-body">
					<h2 class="card-title text-teal-500 flex items-center gap-2">
						<span class="material-symbols-outlined">map</span> Spot
					</h2>
					<div v-if="countsLoading" class="skeleton h-8 w-24"></div>
					<div v-else class="stat px-0 py-1">
						<div class="stat-value text-teal-500 text-3xl">{{ counts?.spot ?? 0 }}</div>
						<div class="stat-desc">件のスポット</div>
					</div>
				</div>
			</router-link>

		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import * as moneyApi from "../api/money";
import * as golfApi from "../api/golf";
import * as growthApi from "../api/growth";
import * as recipeApi from "../api/recipe";
import * as anniversaryApi from "../api/anniversary";
import * as mahjongApi from "../api/mahjong";
import { getHomeCounts } from "../api/home";
import type { HomeCounts } from "../../types/home";
import type { GolfSummary } from "../../types/golf";
import type { RandomRecommendation } from "../../types/recipe";
import type { Children } from "../../types/growth";
import type { NextAnniversary } from "../../types/anniversary";
import type { MatchWithPlayers } from "../../types/mahjong";

/**
 * ユーティリティ関数
 */
// 日付のフォーマット (例: 2023/1/1)
const formatDate = (dateStr: string | Date | null | undefined) => {
	if (!dateStr) return "";
	return new Date(dateStr).toLocaleDateString("ja-JP");
};
// 通貨のフォーマット (例: 1,000)
const formatCurrency = (val: number | undefined) => {
	if (val === undefined) return "0";
	return val.toLocaleString();
};

/**
 * 家計簿データ
 */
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

/**
 * ゴルフデータ
 */
const golfLoading = ref(true);
const golfData = ref<GolfSummary | null>(null);

/**
 * 成長記録データ
 */
const growthLoading = ref(true);
const growthData = ref<{
	name: string;
	age: string;
	height: number;
	weight: number;
	date: Date;
} | null>(null);

/**
 * レシピデータ
 */
const recipeLoading = ref(true);
const recipeData = ref<RandomRecommendation | null>(null);

// レシピおすすめデータの取得（リロードボタンからも呼び出せるよう外部に定義）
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

/**
 * 記念日データ
 */
const anniversaryLoading = ref(true);
const anniversaryData = ref<NextAnniversary>([]);

/**
 * 麻雀データ
 */
const mahjongLoading = ref(true);
const mahjongData = ref<MatchWithPlayers | null>(null);

/**
 * HOMEカード件数データ（BOOKMARK/MANGA/MOVIE/PASSWORD/NOTE/SPOT）
 */
const countsLoading = ref(true);
const counts = ref<HomeCounts | null>(null);

// upcoming_date（YYYY-MM-DD）を「MM月DD日」形式に変換
const formatUpcomingDate = (dateStr: string): string => {
	const [, mm, dd] = dateStr.split("-");
	return `${Number(mm)}月${Number(dd)}日`;
};

onMounted(async () => {
	const now = new Date();
	const currentYear = now.getFullYear();
	const currentMonth = now.getMonth() + 1;

	// 家計簿データの取得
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
				// 数値型に変換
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

	// ゴルフデータの取得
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

	// 成長記録データの取得
	const fetchGrowth = async () => {
		try {
			growthLoading.value = true;
			const [children, records] = await Promise.all([
				growthApi.getChildren(),
				growthApi.getRecords(),
			]);

			if (records && records.length > 0 && children && children.length > 0) {
				// 新しい順にソート
				const sortedRecords = [...records].sort(
					(a, b) =>
						new Date(b.record_date).getTime() -
						new Date(a.record_date).getTime(),
				);
				const latest = sortedRecords[0];
				const child = children.find((c: Children) => c.id === latest.child_id);

				if (child) {
					// 年齢の計算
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

	// 記念日データの取得
	const fetchAnniversary = async () => {
		try {
			anniversaryLoading.value = true;
			anniversaryData.value = await anniversaryApi.getNextAnniversary();
		} catch (e) {
			console.error("Failed to fetch anniversary data", e);
		} finally {
			anniversaryLoading.value = false;
		}
	};

	// 麻雀データの取得（最新の対局1件）
	const fetchMahjong = async () => {
		try {
			mahjongLoading.value = true;
			const list = await mahjongApi.getMatches();
			// played_at降順で最新1件を取得
			const sorted = [...list].sort(
				(a, b) =>
					new Date(b.played_at).getTime() - new Date(a.played_at).getTime(),
			);
			mahjongData.value = sorted[0] ?? null;
		} catch (e) {
			console.error("Failed to fetch mahjong data", e);
		} finally {
			mahjongLoading.value = false;
		}
	};

	// HOMEカード件数データの取得
	const fetchCounts = async () => {
		try {
			countsLoading.value = true;
			counts.value = await getHomeCounts();
		} catch (e) {
			console.error("Failed to fetch home counts", e);
		} finally {
			countsLoading.value = false;
		}
	};

	await Promise.all([fetchMoney(), fetchGolf(), fetchGrowth(), fetchRecipe(), fetchAnniversary(), fetchMahjong(), fetchCounts()]);
});
</script>
