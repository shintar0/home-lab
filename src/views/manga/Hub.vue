<template>
    <div class="space-y-4 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center gap-2">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined text-primary">auto_stories</span>
                漫画
            </h1>
        </div>

        <!-- 機能カード一覧 -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <router-link to="/manga/list"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                <div class="card-body p-5 flex flex-row items-center gap-4">
                    <span class="material-symbols-outlined text-4xl text-primary">library_books</span>
                    <div>
                        <p class="font-bold text-lg">一覧</p>
                        <p class="text-sm text-base-content/60">登録済み漫画を閲覧</p>
                    </div>
                    <span class="material-symbols-outlined ml-auto text-base-content/30">chevron_right</span>
                </div>
            </router-link>
            <router-link to="/manga/upload"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                <div class="card-body p-5 flex flex-row items-center gap-4">
                    <span class="material-symbols-outlined text-4xl text-primary">upload</span>
                    <div>
                        <p class="font-bold text-lg">アップロード</p>
                        <p class="text-sm text-base-content/60">新しい漫画を追加</p>
                    </div>
                    <span class="material-symbols-outlined ml-auto text-base-content/30">chevron_right</span>
                </div>
            </router-link>
        </div>
    </div>
</template>

<script setup lang="ts">
</script>
