<template>
    <div class="space-y-6 pb-20">
        <!-- ヘッダー -->
        <div class="flex items-center gap-2">
            <router-link to="/golf" class="btn btn-ghost btn-circle btn-sm" title="ゴルフトップへ戻る">
                <span class="material-symbols-outlined">arrow_back</span>
            </router-link>
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined">emoji_events</span> Archievements
            </h1>
        </div>

        <div
            class="relative overflow-hidden rounded-4xl border border-white/10 bg-linear-to-br from-primary via-secondary to-accent p-6 text-primary-content shadow-[0_30px_80px_rgba(15,23,42,0.8)]">
            <div class="absolute inset-0 opacity-20"
                style="background-image: radial-gradient(circle at 10% 10%, rgba(255,255,255,0.8), transparent 40%), radial-gradient(circle at 90% 90%, rgba(0,0,0,0.5), transparent 40%);">
            </div>
            <div class="relative space-y-4">
                <div class="flex items-end justify-between gap-4">
                    <div>
                        <p class="text-xs uppercase tracking-[0.4em] text-primary-content/60">Achievements</p>
                        <h1 class="text-3xl font-semibold tracking-tight">The Progress Log</h1>
                    </div>
                    <span
                        class="rounded-full border border-primary-content/50 px-3 py-1 text-xs uppercase tracking-[0.4em] text-primary-content/70">
                        check-in
                    </span>
                </div>
                <p class="text-sm text-primary-content/80">
                    初めての体験や悪いスコアを減らした瞬間をビジュアルで振り返り、ストーリーとして記録しておく場所です。
                </p>
                <div class="flex flex-wrap items-center gap-4">
                    <div>
                        <p class="text-4xl font-bold leading-none">{{ unlockedCount }}</p>
                        <p class="text-xs uppercase tracking-[0.3em] text-primary-content/60">アンロック済</p>
                    </div>
                    <div>
                        <p class="text-4xl font-bold leading-none">{{ totalCount }}</p>
                        <p class="text-xs uppercase tracking-[0.3em] text-primary-content/60">項目</p>
                    </div>
                    <div class="flex-1 space-y-1">
                        <div class="h-2 rounded-full bg-primary-content/20">
                            <div class="h-full rounded-full bg-primary-content transition-all"
                                :style="{ width: `${progress}%` }">
                            </div>
                        </div>
                        <p class="text-xs text-primary-content/70">達成率 {{ progress.toFixed(1) }}%</p>
                    </div>
                </div>
            </div>
        </div>

        <div v-if="loading" class="flex justify-center">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <div v-else-if="errorMessage" class="card border border-error/30 bg-error/5 p-4 text-sm text-error">
            {{ errorMessage }}
        </div>

        <div v-else-if="!achievements?.categories?.length"
            class="card border border-base-200 bg-base-100 p-6 text-center">
            <p class="text-base-content/60">まだ実績がありません。スコアを入力すると最初の記録が残せます。</p>
        </div>

        <div v-else class="space-y-5">
            <section v-for="(category, index) in achievements.categories" :key="category.id"
                class="achievement-card relative overflow-hidden rounded-[28px] border border-white/10 bg-white/5 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.5)]"
                :style="categoryLayer(index).style">
                <header class="flex items-end justify-between gap-4">
                    <div>
                        <p class="text-[11px] uppercase tracking-[0.5em] text-base-content/50">{{ category.hint }}</p>
                        <h2 class="text-xl font-semibold text-base-content">{{ category.label }}</h2>
                    </div>
                    <span class="text-xs font-semibold text-base-content/60">
                        {{ unlockedItems(category) }}/{{ category.items.length }} 完了
                    </span>
                </header>

                <div class="mt-4 grid gap-3 sm:grid-cols-2">
                    <article v-for="item in category.items" :key="item.id"
                        class="flex flex-col gap-3 rounded-2xl border p-4 transition" :class="[
                            item.achieved_at
                                ? 'border-primary/30 bg-primary/5 shadow-primary/20'
                                : 'border-base-200/70 bg-base-100',
                        ]">
                        <div class="flex items-center justify-between gap-3">
                            <div>
                                <p class="text-sm font-semibold text-base-content">{{ item.label }}</p>
                                <p class="text-xs text-base-content/40">{{ item.description }}</p>
                            </div>
                            <span v-if="item.detail"
                                class="text-[10px] font-semibold uppercase tracking-[0.4em] text-base-content/60">
                                {{ item.detail }}
                            </span>
                        </div>
                        <div class="text-xs">
                            <template v-if="item.achieved_at">
                                <p class="font-medium text-success">{{ formatDate(item.achieved_at) }}</p>
                                <p class="mt-0.5 text-base-content/50">
                                    {{ item.club_name ?? "-" }}
                                    <span v-if="item.course_names" class="text-base-content/30"> ・ {{ item.course_names
                                        }}</span>
                                </p>
                            </template>
                            <p v-else class="text-base-content/40">未達成</p>
                        </div>
                    </article>
                </div>
            </section>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import * as golfApi from "../../api/golf";
import type { GolfAchievements, GolfAchievementCategory } from "../../../types/golf";

const achievements = ref<GolfAchievements | null>(null);
const loading = ref(true);
const errorMessage = ref<string | null>(null);

const fetchAchievements = async () => {
    loading.value = true;
    errorMessage.value = null;
    try {
        achievements.value = await golfApi.getAchievements();
    } catch (error) {
        console.error(error);
        errorMessage.value = "実績の取得に失敗しました。時間をおいて再度お試しください。";
    } finally {
        loading.value = false;
    }
};

const totalCount = computed(() =>
    achievements.value
        ? achievements.value.categories.reduce((sum, category) => sum + category.items.length, 0)
        : 0,
);

const unlockedItems = (category: GolfAchievementCategory) =>
    category.items.filter((item) => item.achieved_at).length;

const unlockedCount = computed(() =>
    achievements.value
        ? achievements.value.categories.reduce(
            (sum, category) => sum + unlockedItems(category),
            0,
        )
        : 0,
);

const progress = computed(() =>
    totalCount.value > 0 ? (unlockedCount.value / totalCount.value) * 100 : 0,
);

const formatDate = (value: string | null) =>
    value ? new Date(value).toLocaleDateString("ja-JP") : "";

const gradientVariants: { style: Record<string, string> }[] = [
    { style: { "--spot-one": "oklch(var(--primary))", "--spot-two": "oklch(var(--secondary))" } },
    { style: { "--spot-one": "oklch(var(--secondary))", "--spot-two": "oklch(var(--accent))" } },
    { style: { "--spot-one": "oklch(var(--accent))", "--spot-two": "oklch(var(--primary))" } },
    { style: { "--spot-one": "oklch(var(--info))", "--spot-two": "oklch(var(--secondary))" } },
];

const categoryLayer = (index: number) => gradientVariants[index % gradientVariants.length];

onMounted(() => {
    fetchAchievements();
});
</script>

<style scoped>
.achievement-card::before {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    background-image:
        radial-gradient(circle at 20% 10%, var(--spot-one, oklch(var(--primary))), transparent 55%),
        radial-gradient(circle at 80% 70%, var(--spot-two, oklch(var(--secondary))), transparent 50%);
    opacity: 0.25;
    z-index: -1;
}
</style>
