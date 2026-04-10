<template>
    <div class="space-y-6 pb-20">
        <!-- ヘッダー -->
        <div class="flex justify-between items-center gap-2">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined" :class="iconColor">{{ icon }}</span>
                {{ title }}
            </h1>
            <slot name="header-actions" />
        </div>

        <!-- 機能カード一覧 -->
        <div :class="`grid grid-cols-1 ${gridCols} gap-4`">
            <template v-for="item in items" :key="item.title">
                <!-- router-linkカード -->
                <router-link v-if="item.to" :to="item.to"
                    class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                    <div class="card-body p-4 flex flex-row items-center gap-3">
                        <span class="material-symbols-outlined text-3xl text-primary">{{ item.icon }}</span>
                        <div>
                            <p class="font-bold">{{ item.title }}</p>
                            <p class="text-xs text-base-content/60">{{ item.description }}</p>
                        </div>
                    </div>
                </router-link>
                <!-- clickカード -->
                <div v-else
                    class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer"
                    @click="item.onClick">
                    <div class="card-body p-4 flex flex-row items-center gap-3">
                        <span class="material-symbols-outlined text-3xl text-primary">{{ item.icon }}</span>
                        <div>
                            <p class="font-bold">{{ item.title }}</p>
                            <p class="text-xs text-base-content/60">{{ item.description }}</p>
                        </div>
                    </div>
                </div>
            </template>
        </div>

        <!-- 追加コンテンツ用スロット -->
        <slot />
    </div>
</template>

<script setup lang="ts">
export type HubCardItem = {
    /** router-linkのto（toかonClickのどちらか必須） */
    to?: string;
    /** クリックハンドラ（toがない場合に使用） */
    onClick?: () => void;
    /** material symbolsのアイコン名 */
    icon: string;
    /** カードタイトル */
    title: string;
    /** カード説明文 */
    description: string;
};

withDefaults(
    defineProps<{
        title: string;
        icon: string;
        /** アイコンのカラークラス */
        iconColor?: string;
        items: HubCardItem[];
        /** グリッドのカラム数クラス（例: 'md:grid-cols-2'） */
        gridCols?: string;
    }>(),
    {
        iconColor: "text-primary",
        gridCols: "md:grid-cols-2",
    },
);
</script>
