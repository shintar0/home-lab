<template>
    <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body">
            <div class="flex items-center justify-between">
                <h2 class="card-title text-base flex items-center gap-2">
                    <span class="material-symbols-outlined">calendar_today</span> Yesterday's Meals
                </h2>
                <div class="badge badge-outline">{{ yesterdayDateLabel }}</div>
            </div>

            <div v-if="loading" class="skeleton h-20 w-full"></div>

            <div v-else-if="histories.length > 0" class="space-y-2 mt-1">
                <div v-for="h in histories" :key="h.id"
                    class="border border-base-200 rounded-lg p-2 flex items-center justify-between">
                    <div>
                        <div class="text-xs text-base-content/50">{{ getMealLabel(h.meal_type) }}</div>
                        <div class="font-semibold text-sm">{{ getMenuName(h.menu_id) }}</div>
                        <div class="text-xs text-base-content/50">{{ getChainName(h.chain_id) }}</div>
                    </div>
                    <span class="badge badge-sm badge-outline">{{ h.meal_type }}</span>
                </div>
                <div v-if="shouldWarnMissing" class="alert alert-warning py-2 text-sm">
                    <span class="material-symbols-outlined text-base">info</span>
                    <span>
                        {{ missingMealTypes.map(getMealLabel).join(', ') }} が未記録です。
                        <router-link to="/recipe/input" class="link ml-1">Record now</router-link>
                    </span>
                </div>
            </div>

            <div v-else class="text-sm text-base-content/50 py-3 space-y-2">
                <div>昨日の食事が記録されていません。</div>
                <router-link to="/recipe/input" class="btn btn-primary btn-sm w-fit">Record now</router-link>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Histories, Menus } from "../../../types/recipe";
import type { ChainStoreWithTags } from "../../../types/chain";

const props = defineProps<{
    loading: boolean;
    yesterdayDateLabel: string;
    histories: Histories[];
    menus: Menus[];
    chainStores: ChainStoreWithTags[];
}>();

const trackedMealTypes = ["breakfast", "lunch", "dinner"] as const;
type TrackedMealType = (typeof trackedMealTypes)[number];

const missingMealTypes = computed<TrackedMealType[]>(() =>
    trackedMealTypes.filter(
        (meal) => !props.histories.some((h) => h.meal_type === meal),
    ),
);

// 夜ご飯が未登録のときのみ警告を表示する
const shouldWarnMissing = computed(
    () => missingMealTypes.value.includes("dinner"),
);

const getMealLabel = (meal: string | null) => {
    switch (meal) {
        case "breakfast": return "Breakfast";
        case "lunch": return "Lunch";
        case "dinner": return "Dinner";
        default: return meal ?? "Unknown";
    }
};

const getMenuName = (id: number | null) => {
    if (!id) return "-";
    return props.menus.find((m) => m.id === id)?.name ?? "-";
};

const getChainName = (id: number | null | undefined) => {
    if (!id) return "";
    return props.chainStores.find((c) => c.id === id)?.name ?? "";
};
</script>
