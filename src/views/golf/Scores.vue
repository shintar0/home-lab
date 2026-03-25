<template>
    <div class="space-y-6 pb-20">
        <!-- Header -->
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/golf" class="btn btn-ghost btn-circle btn-sm">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined">sports_score</span> Score List
            </h1>
            <router-link to="/golf/input" class="btn btn-primary btn-sm">
                <span class="material-symbols-outlined text-sm">add</span> New
            </router-link>
        </div>

        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <div v-else>
            <div v-if="rounds.length === 0" class="text-center py-8 text-gray-500">
                No rounds recorded.
            </div>

            <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div v-for="round in rounds" :key="round.id"
                    class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 cursor-pointer hover:shadow-2xl transition-shadow"
                    @click="goToDetail(round.id)">
                    <div class="card-body p-4">
                        <h2 class="card-title text-base flex justify-between">
                            <span>{{ formatDate(round.played_at) }}</span>
                            <!-- スコア / パット数（順位バッジ付き） -->
                            <span v-if="round.total_score !== null"
                                class="badge badge-outline text-xs font-mono tabular-nums"
                                :class="getRank(round.id) ? rankBadgeClass[getRank(round.id)!] : ''">
                                <span v-if="getRank(round.id)" class="mr-0.5">{{ rankLabel[getRank(round.id)!] }}</span>
                                {{ round.total_score }} / {{ round.total_putters }}P
                            </span>
                            <span v-else class="badge badge-warning badge-outline text-xs">未プレー</span>
                        </h2>
                        <div class="text-sm text-gray-600 dark:text-gray-400 mt-2">
                            <div class="font-bold mb-1">{{ getClubName(round) }}</div>
                            <div class="text-xs truncate">
                                {{ getCourseNames(round) }}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useRouter } from 'vue-router';
import * as golfApi from "../../api/golf";
import type { RoundWithCourses, Clubs, Courses } from "../../../types/golf";

const router = useRouter(); // Keeping router for goToDetail implementation later, or navigation.
// Actually linter said it is unused. But goToDetail uses window.alert for now.
// I'll keep it but use it in goToDetail just to satisfy linter or remove it.
// Wait, I can just use it to navigate!
const loading = ref(true);
const rounds = ref<RoundWithCourses[]>([]);
const clubs = ref<Clubs[]>([]);
const courses = ref<Courses[]>([]);

// 日付フォーマット
const formatDate = (d: string | Date) => new Date(d).toLocaleDateString();

// スコア入力済みラウンドをスコア昇順（低いほど良い）でソートして上位3件のIDを保持
const topRoundIds = computed(() => {
    return rounds.value
        .filter((r) => r.total_score !== null)
        .sort((a, b) => (a.total_score as number) - (b.total_score as number))
        .slice(0, 3)
        .map((r) => r.id);
});

/** ラウンドの順位（1〜3、対象外は null） */
const getRank = (roundId: number): 1 | 2 | 3 | null => {
    const idx = topRoundIds.value.indexOf(roundId);
    if (idx === -1) return null;
    return (idx + 1) as 1 | 2 | 3;
};

const rankBadgeClass: Record<1 | 2 | 3, string> = {
    1: "border-yellow-400 bg-yellow-400 text-yellow-900",
    2: "border-gray-400 bg-gray-400 text-gray-900",
    3: "border-amber-600 bg-amber-600 text-amber-50",
};

const rankLabel: Record<1 | 2 | 3, string> = {
    1: "🥇",
    2: "🥈",
    3: "🥉",
};

// クラブ名取得ヘルパー
const getClubName = (round: RoundWithCourses) => {
    if (!round.course_ids || round.course_ids.length === 0) return "Unknown Club";
    // Assume courses belong to same club
    const course = courses.value.find((c) => c.id === round.course_ids[0]);
    if (!course) return "Unknown Club";
    const club = clubs.value.find((c) => c.id === course.club_id);
    return club ? club.name : "Unknown Club";
};

// コース名取得ヘルパー
const getCourseNames = (round: RoundWithCourses) => {
    if (!round.course_ids) return "-";
    return round.course_ids
        .map((cid) => {
            const c = courses.value.find((co) => co.id === cid);
            return c ? c.name : "?";
        })
        .join(" / ");
};

// データ取得
const fetchData = async () => {
    loading.value = true;
    try {
        const [r, c, co] = await Promise.all([
            golfApi.getRounds(),
            golfApi.getClubs(),
            golfApi.getCourses()
        ]);
        rounds.value = r;
        clubs.value = c;
        courses.value = co;


    } catch (e) {
        console.error(e);
    } finally {
        loading.value = false;
    }
};

const goToDetail = (id: number) => {
    router.push(`/golf/scores/${id}`);
};


onMounted(() => {
    fetchData();
});
</script>
