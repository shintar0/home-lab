<template>
    <div class="space-y-4 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center gap-2">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined text-primary">mail</span>
                Mail
            </h1>
        </div>

        <!-- 機能カード一覧 -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <!-- ブラックリスト管理 -->
            <router-link to="/mail/blacklist"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                <div class="card-body p-5 flex flex-row items-center gap-4">
                    <span class="material-symbols-outlined text-4xl text-primary">block</span>
                    <div>
                        <p class="font-bold text-lg">Blacklist</p>
                        <p class="text-sm text-base-content/60">通知をスキップするメールアドレスを管理</p>
                    </div>
                    <span class="material-symbols-outlined ml-auto text-base-content/30">chevron_right</span>
                </div>
            </router-link>
            <!-- 件名フィルター管理 -->
            <router-link to="/mail/subject-filter"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                <div class="card-body p-5 flex flex-row items-center gap-4">
                    <span class="material-symbols-outlined text-4xl text-primary">filter_alt</span>
                    <div>
                        <p class="font-bold text-lg">Subject Filter</p>
                        <p class="text-sm text-base-content/60">通知をスキップする件名キーワードを管理</p>
                    </div>
                    <span class="material-symbols-outlined ml-auto text-base-content/30">chevron_right</span>
                </div>
            </router-link>
        </div>
    </div>
</template>

<script setup lang="ts">
</script>
