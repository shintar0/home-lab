<template>
  <div class="min-h-screen bg-base-200">
    <div class="navbar bg-base-100 shadow-lg">
      <div class="flex-1">
        <router-link to="/" class="btn btn-ghost text-xl">ReplaceME</router-link>
      </div>
    </div>
    
    <!-- スマホ/タブレット: 最大幅672px, PC（lg以上）: 最大幅1024px, 大画面（xl以上）: 最大幅1280px-->
    <div class="container mx-auto p-4 max-w-2xl lg:max-w-5xl xl:max-w-7xl">
      <router-view />
    </div>

    <div class="btm-nav btm-nav-lg">
      <router-link to="/" class="text-info" active-class="active">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
        <span class="btm-nav-label">HOME</span>
      </router-link>
      
      <router-link to="/settings" class="text-info" active-class="active">
        <span class="material-symbols-outlined">
          settings
        </span>
        <span class="btm-nav-label">設定</span>
      </router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from "vue";

onMounted(async () => {});
</script>
