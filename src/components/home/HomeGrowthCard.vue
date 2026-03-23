<template>
    <router-link to="/growth"
        class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 hover:border-secondary hover:shadow-secondary/20 transition-shadow cursor-pointer">
        <div class="card-body">
            <h2 class="card-title text-secondary flex items-center gap-2">
                <span class="material-symbols-outlined">child_care</span> Growth
            </h2>
            <div v-if="loading" class="skeleton h-32 w-full"></div>
            <div v-else-if="data">
                <div class="stat px-0">
                    <div class="stat-title font-bold text-lg">{{ data.name }}</div>
                    <div class="text-sm text-base-content/60 mb-3">生後 {{ data.daysOld }} 日</div>
                    <div class="text-xs text-gray-500 mb-2">{{ formatDate(data.date) }} 時点</div>
                    <div class="flex gap-8">
                        <div>
                            <div class="text-xs text-gray-500 uppercase">Height</div>
                            <div class="text-2xl font-bold">{{ data.height }} <span
                                    class="text-sm font-normal">cm</span></div>
                        </div>
                        <div>
                            <div class="text-xs text-gray-500 uppercase">Weight</div>
                            <div class="text-2xl font-bold">{{ formatWeight(data.weight).value }} <span
                                    class="text-sm font-normal">{{ formatWeight(data.weight).unit }}</span></div>
                        </div>
                    </div>
                </div>
            </div>
            <div v-else class="text-center py-4">
                <p class="text-gray-500">No growth records found.</p>
                <router-link to="/growth" class="btn btn-sm btn-outline mt-2" @click.stop>Record Growth</router-link>
            </div>
        </div>
    </router-link>
</template>

<script setup lang="ts">
export type GrowthCardData = {
    name: string;
    /** 誕生日から今日までの日数 */
    daysOld: number;
    height: number;
    weight: number;
    date: Date;
};

defineProps<{
    /** ローディング中フラグ */
    loading: boolean;
    /** 成長記録データ */
    data: GrowthCardData | null;
}>();

const formatDate = (dateStr: string | Date | null | undefined) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString("ja-JP");
};

// kg値を適切な単位にフォーマット（10kg未満はg表示）
const formatWeight = (kg: number | null | undefined): { value: string; unit: string } => {
    if (kg == null) return { value: '-', unit: '' };
    if (kg < 10) {
        return { value: String(Math.round(kg * 1000)), unit: 'g' };
    }
    return { value: String(kg), unit: 'kg' };
};
</script>
