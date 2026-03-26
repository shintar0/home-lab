<template>
  <div class="space-y-6 pb-20">
    <!-- ヘッダー -->
    <div class="flex justify-between items-center">
      <h1 class="text-2xl font-bold flex items-center gap-2">
        <span class="material-symbols-outlined">sports_golf</span> Golf
      </h1>
      <router-link to="/golf/input" class="btn btn-primary btn-sm">
        <span class="material-symbols-outlined text-sm">add</span> New Round
      </router-link>
    </div>

    <!-- 機能カード一覧 -->
    <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
      <router-link to="/golf/scores"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
        <div class="card-body p-4 flex flex-row items-center gap-3">
          <span class="material-symbols-outlined text-3xl text-primary">history</span>
          <div>
            <p class="font-bold">History</p>
            <p class="text-xs text-base-content/60">スコア履歴</p>
          </div>
        </div>
      </router-link>
      <router-link to="/golf/map"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
        <div class="card-body p-4 flex flex-row items-center gap-3">
          <span class="material-symbols-outlined text-3xl text-primary">map</span>
          <div>
            <p class="font-bold">Map</p>
            <p class="text-xs text-base-content/60">コースマップ</p>
          </div>
        </div>
      </router-link>
      <router-link to="/golf/my-clubs"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
        <div class="card-body p-4 flex flex-row items-center gap-3">
          <span class="material-symbols-outlined text-3xl text-primary">golf_course</span>
          <div>
            <p class="font-bold">My Clubs</p>
            <p class="text-xs text-base-content/60">クラブ管理</p>
          </div>
        </div>
      </router-link>
      <router-link to="/golf/companions"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
        <div class="card-body p-4 flex flex-row items-center gap-3">
          <span class="material-symbols-outlined text-3xl text-primary">group</span>
          <div>
            <p class="font-bold">Companions</p>
            <p class="text-xs text-base-content/60">同伴者管理</p>
          </div>
        </div>
      </router-link>
      <router-link to="/golf/analytics"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
        <div class="card-body p-4 flex flex-row items-center gap-3">
          <span class="material-symbols-outlined text-3xl text-primary">analytics</span>
          <div>
            <p class="font-bold">Analytics</p>
            <p class="text-xs text-base-content/60">スタッツ分析</p>
          </div>
        </div>
      </router-link>
      <router-link to="/golf/achievements"
        class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
        <div class="card-body p-4 flex flex-row items-center gap-3">
          <span class="material-symbols-outlined text-3xl text-primary">emoji_events</span>
          <div>
            <p class="font-bold">Achievements</p>
            <p class="text-xs text-base-content/60">実績のロードマップ</p>
          </div>
        </div>
      </router-link>
    </div>

  </div>
</template>

<script setup lang="ts">
</script>