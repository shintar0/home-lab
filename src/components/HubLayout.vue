<template>
    <div class="space-y-6 pb-20">
        <!-- ヘッダー -->
        <h1 class="text-2xl font-bold flex items-center gap-2">
            <span class="material-symbols-outlined text-primary">{{ icon }}</span>
            {{ title }}
        </h1>

        <!-- 機能カード一覧 -->
        <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
            <router-link v-for="item in items" :key="item.title" :to="item.to"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                <div class="card-body p-4 flex flex-row items-center gap-3">
                    <span class="material-symbols-outlined text-3xl text-primary">{{ item.icon }}</span>
                    <div>
                        <p class="font-bold">{{ item.title }}</p>
                        <p class="text-xs text-base-content/60">{{ item.description }}</p>
                    </div>
                </div>
            </router-link>
        </div>
    </div>
</template>

<script setup lang="ts">
export type HubCardItem = {
    /** router-linkのto */
    to: string;
    /** material symbolsのアイコン名 */
    icon: string;
    /** カードタイトル */
    title: string;
    /** カード説明文 */
    description: string;
};

defineProps<{
    title: string;
    icon: string;
    items: HubCardItem[];
}>();
</script>
