<template>
    <div class="space-y-6 pb-20">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">

            <HomeAnniversaryCard :loading="anniversaryLoading" :data="anniversaryData" />

            <HomeCountCard to="/bookmark" card-hover-class="hover:border-orange-400 hover:shadow-orange-200/20"
                color-class="text-orange-500" icon="bookmark" title="Bookmark" :loading="countsLoading"
                :count="counts?.bookmark ?? 0" label="件のブックマーク" />

            <HomeGolfCard :loading="golfLoading" :data="golfData" />

            <HomeGrowthCard :loading="growthLoading" :data="growthData" />

            <HomeMahjongCard :loading="mahjongLoading" :data="mahjongData" />

            <HomeCountCard to="/manga" card-hover-class="hover:border-purple-400 hover:shadow-purple-200/20"
                color-class="text-purple-500" icon="auto_stories" title="Manga" :loading="countsLoading"
                :count="counts?.manga ?? 0" label="件の漫画" />

            <HomeCountCard to="/mail" card-hover-class="hover:border-blue-400 hover:shadow-blue-200/20"
                color-class="text-blue-500" icon="mail" title="Mail" :loading="countsLoading"
                :count="counts?.mailBlacklist ?? 0" label="件のブラックリスト" />

            <HomeMoneyCard :loading="moneyLoading" :data="moneyData" :current-month-str="currentMonthStr" />

            <HomeCountCard to="/movie" card-hover-class="hover:border-red-400 hover:shadow-red-200/20"
                color-class="text-red-500" icon="movie" title="Movie" :loading="countsLoading"
                :count="counts?.movie ?? 0" label="件の動画" />

            <HomeCountCard to="/note" card-hover-class="hover:border-secondary hover:shadow-secondary/20"
                color-class="text-secondary" icon="edit_note" title="Note" :loading="countsLoading"
                :count="counts?.note ?? 0" label="件のノート" />

            <HomeCountCard to="/password" card-hover-class="hover:border-warning hover:shadow-warning/20"
                color-class="text-warning" icon="lock" title="Password" :loading="countsLoading"
                :count="counts?.password ?? 0" label="件のパスワード" />

            <HomeRecipeCard :loading="recipeLoading" :data="recipeData" @reload="fetchRecipe" />

            <HomeCountCard to="/spot" card-hover-class="hover:border-teal-400 hover:shadow-teal-200/20"
                color-class="text-teal-500" icon="map" title="Spot" :loading="countsLoading" :count="counts?.spot ?? 0"
                label="件のスポット" />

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
import HomeAnniversaryCard from "../components/home/HomeAnniversaryCard.vue";
import HomeCountCard from "../components/home/HomeCountCard.vue";
import HomeGolfCard from "../components/home/HomeGolfCard.vue";
import HomeGrowthCard from "../components/home/HomeGrowthCard.vue";
import HomeMahjongCard from "../components/home/HomeMahjongCard.vue";
import HomeMoneyCard from "../components/home/HomeMoneyCard.vue";
import HomeRecipeCard from "../components/home/HomeRecipeCard.vue";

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
    lastMonthIncome: number;
    lastMonthExpense: number;
} | null>(null);
const currentMonthStr = computed(() => {
    const d = new Date();
    // 先月の年月を算出
    const month = d.getMonth(); // getMonth()は0始まりなので、そのまま使うと先月になる
    const year = month === 0 ? d.getFullYear() - 1 : d.getFullYear();
    const lastMonth = month === 0 ? 12 : month;
    return `${year}/${lastMonth}`;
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
    /** 誕生日から今日までの日数 */
    daysOld: number;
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

onMounted(async () => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    // 先月の年月を算出
    const lastMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const lastMonthYear = currentMonth === 1 ? currentYear - 1 : currentYear;

    // 家計簿データの取得（先月分）
    const fetchMoney = async () => {
        try {
            moneyLoading.value = true;
            const [assets, recordsRes, catsRes, groupsRes] = await Promise.all([
                moneyApi.getAssets({
                    start_year: lastMonthYear,
                    start_month: lastMonth,
                    end_year: lastMonthYear,
                    end_month: lastMonth,
                }),
                moneyApi.getRecords({
                    start_year: lastMonthYear,
                    start_month: lastMonth,
                    end_year: lastMonthYear,
                    end_month: lastMonth,
                }),
                moneyApi.getCategories(),
                moneyApi.getCategoryGroups(),
            ]);

            // 先月の収入・支出を集計
            let lastMonthIncome = 0;
            let lastMonthExpense = 0;
            for (const r of recordsRes) {
                const cat = catsRes.find((c) => c.id === r.category_id);
                const grp = cat ? groupsRes.find((g) => g.id === cat.group_id) : null;
                if (grp?.type === "income") lastMonthIncome += r.amount;
                else if (grp?.type === "expense") lastMonthExpense += r.amount;
            }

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
                    lastMonthIncome,
                    lastMonthExpense,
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
                    // 誕生日から今日までの日数を計算
                    const birth = new Date(child.birth_date);
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    birth.setHours(0, 0, 0, 0);
                    const daysOld = Math.floor(
                        (today.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24),
                    );

                    growthData.value = {
                        name: child.name,
                        daysOld,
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

    await Promise.all([
        fetchMoney(),
        fetchGolf(),
        fetchGrowth(),
        fetchRecipe(),
        fetchAnniversary(),
        fetchMahjong(),
        fetchCounts()
    ]);
});
</script>
