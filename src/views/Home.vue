<template>
    <div class="space-y-6 pb-20">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">

            <HomeAnniversaryCard :loading="anniversaryLoading" :data="anniversaryData" />

            <HomeGrowthCard :loading="growthLoading" :data="growthData" />

            <HomeMahjongCard :loading="mahjongLoading" :data="mahjongData" />

        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import * as growthApi from "../api/growth";
import * as anniversaryApi from "../api/anniversary";
import * as mahjongApi from "../api/mahjong";
import type { Children } from "../../types/growth";
import type { NextAnniversary } from "../../types/anniversary";
import type { MatchWithPlayers } from "../../types/mahjong";
import HomeAnniversaryCard from "../components/home/HomeAnniversaryCard.vue";
import HomeGrowthCard from "../components/home/HomeGrowthCard.vue";
import HomeMahjongCard from "../components/home/HomeMahjongCard.vue";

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
 * 記念日データ
 */
const anniversaryLoading = ref(true);
const anniversaryData = ref<NextAnniversary>([]);

/**
 * 麻雀データ
 */
const mahjongLoading = ref(true);
const mahjongData = ref<MatchWithPlayers | null>(null);

onMounted(async () => {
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

    await Promise.all([
        fetchGrowth(),
        fetchAnniversary(),
        fetchMahjong(),
    ]);
});
</script>
