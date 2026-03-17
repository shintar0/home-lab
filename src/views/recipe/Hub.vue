<template>
    <div class="space-y-4 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center gap-2">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined text-accent">restaurant</span>
                Recipe
            </h1>
        </div>

        <!-- 機能カード一覧 -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <!-- 食事記録 -->
            <router-link to="/recipe/input"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                <div class="card-body p-5 flex flex-row items-center gap-4">
                    <span class="material-symbols-outlined text-4xl text-primary">add_circle</span>
                    <div>
                        <p class="font-bold text-lg">食事を記録</p>
                        <p class="text-sm text-base-content/60">今日の食事を記録する</p>
                    </div>
                    <span class="material-symbols-outlined ml-auto text-base-content/30">chevron_right</span>
                </div>
            </router-link>

            <!-- 食事履歴 -->
            <router-link to="/recipe/history"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                <div class="card-body p-5 flex flex-row items-center gap-4">
                    <span class="material-symbols-outlined text-4xl text-primary">history</span>
                    <div>
                        <p class="font-bold text-lg">食事履歴</p>
                        <p class="text-sm text-base-content/60">過去の食事記録を確認</p>
                    </div>
                    <span class="material-symbols-outlined ml-auto text-base-content/30">chevron_right</span>
                </div>
            </router-link>
        </div>
    </div>
</template>

<script setup lang="ts">
</script>
