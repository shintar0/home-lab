<template>
    <div class="space-y-6 pb-20">
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/recipe" class="btn btn-ghost btn-circle btn-sm">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined">history</span> Meal History
            </h1>
        </div>

        <!-- Month Navigation -->
        <div class="flex justify-center items-center gap-4">
            <button class="btn btn-circle btn-sm btn-ghost" @click="changeMonth(-1)">
                <span class="material-symbols-outlined">chevron_left</span>
            </button>
            <div class="text-xl font-bold">{{ currentYear }} / {{ currentMonth }}</div>
            <button class="btn btn-circle btn-sm btn-ghost" @click="changeMonth(1)">
                <span class="material-symbols-outlined">chevron_right</span>
            </button>
        </div>

        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <div v-else>
            <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 overflow-x-auto">
                <table class="table md:table-sm">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Type</th>
                            <th>Store</th>
                            <th>Menu</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="h in histories" :key="h.id" class="hover">
                            <td>{{ formatDate(h.ate_date) }}</td>
                            <td>
                                <span class="badge badge-sm" :class="getBadgeClass(h.meal_type)">{{ h.meal_type
                                    }}</span>
                            </td>
                            <td>
                                <div class="font-bold">{{ getChainName(h.chain_id) }}</div>
                            </td>
                            <td>{{ getMenuName(h.menu_id) }}</td>
                            <td>
                                <button class="btn btn-ghost btn-xs text-error" @click="confirmDelete(h)">
                                    <span class="material-symbols-outlined text-sm">delete</span>
                                </button>
                            </td>
                        </tr>
                        <tr v-if="histories.length === 0">
                            <td colspan="5" class="text-center text-gray-500 py-4">No history for this month.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>

    <!-- 削除確認モーダル -->
    <dialog ref="deleteModalRef" class="modal">
        <div class="modal-box">
            <h3 class="font-bold text-lg mb-2">履歴を削除</h3>
            <p class="text-sm text-base-content/70">
                {{ formatDate(deleteTarget?.ate_date ?? null) }}（{{ deleteTarget?.meal_type }}）<strong>{{
                    getMenuName(deleteTarget?.menu_id ?? null) }}</strong> を削除しますか？この操作は元に戻せません。
            </p>
            <div class="modal-action">
                <button class="btn btn-ghost" @click="closeDeleteModal">キャンセル</button>
                <button class="btn btn-error" :disabled="deleting" @click="executeDelete">
                    <span v-if="deleting" class="loading loading-spinner loading-xs"></span>
                    削除
                </button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button @click="closeDeleteModal">close</button></form>
    </dialog>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import * as recipeApi from "../../api/recipe";
import * as chainApi from "../../api/chain";
import type { Histories, Menus } from "../../../types/recipe";
import type { ChainStoreWithTags } from "../../../types/chain";

const loading = ref(true);
const currentYear = ref(new Date().getFullYear());
const currentMonth = ref(new Date().getMonth() + 1);

const histories = ref<Histories[]>([]);
const menus = ref<Menus[]>([]);
const chainStores = ref<ChainStoreWithTags[]>([]);

const deleteModalRef = ref<HTMLDialogElement | null>(null);
const deleteTarget = ref<Histories | null>(null);
const deleting = ref(false);

const confirmDelete = (h: Histories) => {
    deleteTarget.value = h;
    deleteModalRef.value?.showModal();
};

const closeDeleteModal = () => {
    deleteModalRef.value?.close();
    deleteTarget.value = null;
};

const executeDelete = async () => {
    if (!deleteTarget.value) return;
    deleting.value = true;
    try {
        await recipeApi.deleteHistory(deleteTarget.value.id);
        histories.value = histories.value.filter((h) => h.id !== deleteTarget.value!.id);
        closeDeleteModal();
    } catch (e) {
        console.error(e);
    } finally {
        deleting.value = false;
    }
};

const formatDate = (d: string | Date | null) =>
    d ? new Date(d).toLocaleDateString() : "";

const changeMonth = (diff: number) => {
    let y = currentYear.value;
    let m = currentMonth.value + diff;
    if (m > 12) {
        y++;
        m = 1;
    } else if (m < 1) {
        y--;
        m = 12;
    }
    currentYear.value = y;
    currentMonth.value = m;
    fetchData();
};

const getBadgeClass = (type: string | null) => {
    if (!type) return "badge-ghost";
    switch (type) {
        case "breakfast":
            return "badge-info"; // blue
        case "lunch":
            return "badge-warning"; // yellow
        case "dinner":
            return "badge-primary"; // purple often primary in daisy? no, primary is purple usually? It depends.
        // user said: Assets: Cash=Blue, Invest=Yellow, Points=Purple.
        // This is meal type, not assets.
        // Breakfast (5-11), Lunch (11-15), Dinner (18-22).
        default:
            return "badge-ghost";
    }
};

const getMenuName = (id: number | null) => {
    if (!id) return "-";
    const m = menus.value.find((m) => m.id === id);
    return m ? m.name : "?";
};

const getChainName = (id: number | null | undefined) => {
    if (!id) return "-";
    const c = chainStores.value.find((c) => c.id === id);
    return c ? c.name : "?";
};

const fetchData = async () => {
    loading.value = true;
    try {
        const start = `${currentYear.value}-${String(currentMonth.value).padStart(2, "0")}-01`;
        const lastDay = new Date(currentYear.value, currentMonth.value, 0).getDate();
        const end = `${currentYear.value}-${String(currentMonth.value).padStart(2, "0")}-${lastDay}`;

        const [h, m, c] = await Promise.all([
            recipeApi.getHistories({ start_date: start, end_date: end }),
            recipeApi.getMenus(),
            chainApi.getChainStores(),
        ]);

        histories.value = h;
        menus.value = m;
        chainStores.value = c;
    } catch (e) {
        console.error(e);
    } finally {
        loading.value = false;
    }
};


onMounted(() => {
    fetchData();
});
</script>
