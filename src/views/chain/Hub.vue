<template>
    <div class="space-y-4 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center gap-2">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined text-primary">store</span>
                チェーン店
            </h1>
        </div>

        <!-- 機能カード一覧 -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <!-- 一覧 -->
            <router-link to="/chain/list"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                <div class="card-body p-5 flex flex-row items-center gap-4">
                    <span class="material-symbols-outlined text-4xl text-primary">storefront</span>
                    <div>
                        <p class="font-bold text-lg">一覧</p>
                        <p class="text-sm text-base-content/60">登録済みチェーン店を閲覧</p>
                    </div>
                    <span class="material-symbols-outlined ml-auto text-base-content/30">chevron_right</span>
                </div>
            </router-link>

            <!-- 追加 -->
            <router-link to="/chain/add"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                <div class="card-body p-5 flex flex-row items-center gap-4">
                    <span class="material-symbols-outlined text-4xl text-primary">add_business</span>
                    <div>
                        <p class="font-bold text-lg">追加</p>
                        <p class="text-sm text-base-content/60">新しいチェーン店を登録</p>
                    </div>
                    <span class="material-symbols-outlined ml-auto text-base-content/30">chevron_right</span>
                </div>
            </router-link>
        </div>
    </div>
</template>

<script setup lang="ts">
</script>
