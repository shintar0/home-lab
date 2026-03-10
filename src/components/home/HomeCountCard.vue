<template>
    <router-link :to="to"
        :class="['card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 transition-shadow cursor-pointer', cardHoverClass]">
        <div class="card-body">
            <h2 :class="['card-title flex items-center gap-2', colorClass]">
                <span class="material-symbols-outlined">{{ icon }}</span> {{ title }}
            </h2>
            <div v-if="loading" class="skeleton h-8 w-24"></div>
            <div v-else class="stat px-0 py-1">
                <div :class="['stat-value text-3xl', colorClass]">{{ count }}</div>
                <div class="stat-desc">{{ label }}</div>
            </div>
        </div>
    </router-link>
</template>

<script setup lang="ts">
defineProps<{
    /** リンク先パス */
    to: string;
    /** ホバー時のボーダー色・シャドウクラス */
    cardHoverClass: string;
    /** タイトル・値のテキストカラークラス */
    colorClass: string;
    /** Material Symbolsのアイコン名 */
    icon: string;
    /** カードタイトル */
    title: string;
    /** ローディング中フラグ */
    loading: boolean;
    /** 表示する件数 */
    count: number;
    /** 件数の単位ラベル（例: 件のブックマーク） */
    label: string;
}>();
</script>
