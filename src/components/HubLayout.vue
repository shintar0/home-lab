<template>
    <div :class="containerClass">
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
                    <div :class="`card-body ${cardPadding} flex flex-row items-center ${cardGap}`">
                        <span :class="`material-symbols-outlined ${iconSize} text-primary`">{{ item.icon }}</span>
                        <div>
                            <p :class="`font-bold ${titleSize}`">{{ item.title }}</p>
                            <p :class="`${descSize} text-base-content/60`">{{ item.description }}</p>
                        </div>
                        <span v-if="showChevron"
                            class="material-symbols-outlined ml-auto text-base-content/30">chevron_right</span>
                    </div>
                </router-link>
                <!-- clickカード -->
                <div v-else
                    class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer"
                    @click="item.onClick">
                    <div :class="`card-body ${cardPadding} flex flex-row items-center ${cardGap}`">
                        <span :class="`material-symbols-outlined ${iconSize} text-primary`">{{ item.icon }}</span>
                        <div>
                            <p :class="`font-bold ${titleSize}`">{{ item.title }}</p>
                            <p :class="`${descSize} text-base-content/60`">{{ item.description }}</p>
                        </div>
                        <span v-if="showChevron"
                            class="material-symbols-outlined ml-auto text-base-content/30">chevron_right</span>
                    </div>
                </div>
            </template>
        </div>

        <!-- 追加コンテンツ用スロット -->
        <slot />
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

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

const props = withDefaults(
    defineProps<{
        title: string;
        icon: string;
        /** アイコンのカラークラス */
        iconColor?: string;
        items: HubCardItem[];
        /** グリッドのカラム数クラス（例: 'md:grid-cols-2'） */
        gridCols?: string;
        /**
         * カードサイズ
         * - 'lg': 大きめ（アイコンtext-4xl、padding p-5）
         * - 'sm': 小さめ（アイコンtext-3xl、padding p-4）
         */
        size?: "sm" | "lg";
    }>(),
    {
        iconColor: "text-primary",
        gridCols: "md:grid-cols-2",
        size: "lg",
    },
);

const isLg = computed(() => props.size === "lg");
const containerClass = computed(() =>
    isLg.value ? "space-y-4 pb-6" : "space-y-6 pb-20",
);
const cardPadding = computed(() => (isLg.value ? "p-5" : "p-4"));
const cardGap = computed(() => (isLg.value ? "gap-4" : "gap-3"));
const iconSize = computed(() => (isLg.value ? "text-4xl" : "text-3xl"));
const titleSize = computed(() => (isLg.value ? "text-lg" : ""));
const descSize = computed(() => (isLg.value ? "text-sm" : "text-xs"));
const showChevron = computed(() => isLg.value);
</script>
