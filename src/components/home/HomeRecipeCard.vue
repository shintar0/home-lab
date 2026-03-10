<template>
    <router-link to="/recipe"
        class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-accent hover:shadow-accent/20 transition-shadow cursor-pointer">
        <div class="card-body">
            <h2 class="card-title text-accent flex items-center gap-2">
                <span class="material-symbols-outlined">restaurant</span> Recipe Recommend
                <button class="btn btn-ghost btn-xs ml-auto" :disabled="loading" @click.stop="emit('reload')"
                    title="Reload">
                    <span class="material-symbols-outlined text-base"
                        :class="{ 'animate-spin': loading }">refresh</span>
                </button>
            </h2>
            <div v-if="loading" class="skeleton h-32 w-full"></div>
            <div v-else-if="data">
                <div class="stat px-0 flex flex-col h-full justify-between">
                    <div>
                        <div class="stat-title mb-1">How about this?</div>
                        <div class="stat-value text-accent text-2xl break-words" :title="data.menu_name">
                            {{ data.menu_name || 'No menu name' }}</div>
                    </div>
                    <div class="stat-desc mt-4">
                        <span v-if="data.last_ate_date">
                            Last ate: {{ formatDate(data.last_ate_date) }}<br />
                            ({{ data.days_since_last_ate }} days ago)
                        </span>
                        <span v-else>
                            Not eaten regarding records.
                        </span>
                    </div>
                </div>
            </div>
            <div v-else class="text-center py-4">
                <p class="text-gray-500">No recommendations available.</p>
                <router-link to="/recipe" class="btn btn-sm btn-outline mt-2" @click.stop>Manage Recipes</router-link>
            </div>
        </div>
    </router-link>
</template>

<script setup lang="ts">
import type { RandomRecommendation } from "../../../types/recipe";

defineProps<{
    /** ローディング中フラグ */
    loading: boolean;
    /** レシピおすすめデータ */
    data: RandomRecommendation;
}>();

const emit = defineEmits<{
    /** リロードボタン押下時 */
    reload: [];
}>();

const formatDate = (dateStr: string | Date | null | undefined) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString("ja-JP");
};
</script>
