<template>
    <div class="space-y-6 pb-20">
        <!-- Header -->
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined">child_care</span> Growth
            </h1>
            <div class="flex gap-2 items-center">
                <!-- サブメニュー（PC では横並び、スマホではドロップダウン） -->
                <div class="hidden sm:flex gap-2">
                    <router-link to="/growth/children" class="btn btn-ghost btn-sm" title="子供を管理">
                        <span class="material-symbols-outlined">manage_accounts</span>
                    </router-link>
                </div>
                <div class="dropdown dropdown-end sm:hidden">
                    <button tabindex="0" class="btn btn-ghost btn-sm">
                        <span class="material-symbols-outlined">more_vert</span>
                    </button>
                    <ul tabindex="0"
                        class="dropdown-content menu bg-base-100 rounded-box shadow border border-base-200 z-10 w-44 p-2 gap-1">
                        <li>
                            <router-link to="/growth/children" class="flex items-center gap-2">
                                <span class="material-symbols-outlined text-sm">manage_accounts</span>子供を管理
                            </router-link>
                        </li>
                    </ul>
                </div>
            </div>
        </div>

        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <!-- 子供がいない場合 -->
        <div v-else-if="children.length === 0" class="text-center py-12 space-y-4">
            <span class="material-symbols-outlined text-5xl text-base-content/30">child_care</span>
            <p class="text-base-content/60">子供が登録されていません</p>
            <router-link to="/growth/children" class="btn btn-primary">
                <span class="material-symbols-outlined text-sm">add</span> 子供を追加
            </router-link>
        </div>

        <!-- 子供カード一覧 -->
        <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <router-link v-for="child in children" :key="child.id" :to="`/growth/${child.id}`"
                class="card bg-base-100 shadow border border-base-200 hover:border-primary/50 hover:shadow-md transition-all cursor-pointer">
                <div class="card-body p-5">
                    <div class="flex justify-between items-start">
                        <h2 class="card-title text-lg">{{ child.name }}</h2>
                        <div class="badge badge-outline">{{ child.sex === 'male' ? '男の子' : '女の子' }}</div>
                    </div>
                    <div class="text-sm text-base-content/60 space-y-1 mt-2">
                        <div class="flex gap-1 items-center">
                            <span class="material-symbols-outlined text-base">cake</span>
                            {{ formatDate(child.birth_date) }} 生まれ
                        </div>
                        <div class="flex gap-1 items-center">
                            <span class="material-symbols-outlined text-base">schedule</span>
                            生後 {{ getDaysOld(child.birth_date) }} 日（{{ getAgeText(child.birth_date) }}）
                        </div>
                    </div>
                    <span class="material-symbols-outlined ml-auto text-base-content/30 mt-1">chevron_right</span>
                </div>
            </router-link>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import * as growthApi from "../../api/growth";
import type { Children } from "../../../types/growth";

const loading = ref(true);
const children = ref<Children[]>([]);

const formatDate = (date: string | Date) =>
    new Date(date).toLocaleDateString("ja-JP");

const getDaysOld = (birthDate: string | Date) => {
    const b = new Date(birthDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    b.setHours(0, 0, 0, 0);
    return Math.floor((today.getTime() - b.getTime()) / (1000 * 60 * 60 * 24));
};

const getAgeText = (birthDate: string | Date) => {
    const b = new Date(birthDate);
    const t = new Date();
    let years = t.getFullYear() - b.getFullYear();
    let months = t.getMonth() - b.getMonth();
    if (months < 0) { years--; months += 12; }
    return `${years}歳 ${months}ヶ月`;
};

onMounted(async () => {
    try {
        children.value = await growthApi.getChildren();
    } catch (e) {
        console.error(e);
    } finally {
        loading.value = false;
    }
});
</script>
