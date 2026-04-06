<template>
    <div class="space-y-6 pb-20">
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/recipe" class="btn btn-ghost btn-circle btn-sm">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined">restaurant_menu</span> Record Meal
            </h1>
        </div>

        <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
            <div class="card-body space-y-4">

                <!-- Date -->
                <div class="w-full">
                    <label class="label block mb-1"><span class="">Date</span></label>
                    <div class="flex gap-2 items-center">
                        <button type="button" class="btn btn-outline btn-sm" @click="shiftDate(-1)">
                            <span class="material-symbols-outlined text-base">chevron_left</span>
                        </button>
                        <input type="date" v-model="form.date" class="input flex-1" />
                        <button type="button" class="btn btn-outline btn-sm" @click="shiftDate(1)">
                            <span class="material-symbols-outlined text-base">chevron_right</span>
                        </button>
                    </div>
                </div>

                <!-- Meal Type -->
                <div class="w-full">
                    <label class="label block mb-1"><span class="">Meal Type</span></label>
                    <div class="join w-full">
                        <input class="join-item btn flex-1" type="radio" name="options" aria-label="Breakfast"
                            value="breakfast" v-model="form.mealType" />
                        <input class="join-item btn flex-1" type="radio" name="options" aria-label="Lunch" value="lunch"
                            v-model="form.mealType" />
                        <input class="join-item btn flex-1" type="radio" name="options" aria-label="Dinner"
                            value="dinner" v-model="form.mealType" />
                        <input class="join-item btn flex-1" type="radio" name="options" aria-label="Other" value="other"
                            v-model="form.mealType" />
                    </div>
                </div>

                <!-- 登録済み履歴の通知（日付×食事タイプに一致するものがある場合のみ表示） -->
                <div v-if="existingHistories.length > 0" class="flex items-center gap-1.5 text-sm text-base-content/60">
                    <span class="material-symbols-outlined text-base text-warning">info</span>
                    <span>すでに {{ existingHistories.length }} 件の食事が登録されています</span>
                    <button type="button" class="btn btn-xs btn-ghost btn-circle"
                        @click="existingDialogRef?.showModal()" title="登録済みの食事を確認">
                        <span class="material-symbols-outlined text-sm">add_circle</span>
                    </button>
                </div>

                <!-- Menu Input (Autocomplete) -->
                <div class="w-full relative">
                    <label class="label block mb-1"><span class="">Menu</span></label>
                    <AutocompleteSelect :options="menus" v-model="selectedMenu"
                        placeholder="Search or enter new menu..." :onCreate="createMenuLocally" />
                </div>

                <!-- Store Input (Autocomplete) -->
                <div class="w-full relative">
                    <label class="label block mb-1"><span class="">Store</span></label>
                    <AutocompleteSelect :options="stores" v-model="selectedStore"
                        placeholder="Search or enter new store..." :onCreate="createStoreLocally" />
                </div>

                <div class="card-actions justify-end mt-4">
                    <button class="btn btn-primary w-full" @click="save" :disabled="loading || !canSave">
                        <span v-if="loading" class="loading loading-spinner"></span>
                        Save
                    </button>
                </div>
            </div>
        </div>

        <!-- 登録済み食事一覧ダイアログ -->
        <dialog ref="existingDialogRef" class="modal">
            <div class="modal-box">
                <form method="dialog">
                    <button class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">✕</button>
                </form>
                <h3 class="font-bold text-lg mb-3">
                    {{ selectedDateLabel }} の {{ mealTypeLabel(form.mealType) }}
                </h3>
                <ul class="space-y-2">
                    <li v-for="h in existingHistories" :key="h.id"
                        class="flex items-center gap-2 text-sm py-1 border-b border-base-200 last:border-0">
                        <span class="material-symbols-outlined text-base text-primary">restaurant</span>
                        <span class="font-medium">{{ getMenuName(h.menu_id) }}</span>
                        <span v-if="h.store_id" class="text-base-content/50 text-xs">
                            / {{ getStoreName(h.store_id) }}
                        </span>
                    </li>
                </ul>
            </div>
            <form method="dialog" class="modal-backdrop"><button>close</button></form>
        </dialog>

        <!-- Confirm Dialog -->
        <dialog id="save_dialog" class="modal">
            <div class="modal-box">
                <h3 class="font-bold text-lg">Saved!</h3>
                <p class="py-4">Would you like to return to TOP or continue adding records?</p>
                <div class="modal-action">
                    <button class="btn" @click="goToTop">Return to TOP</button>
                    <button class="btn btn-primary" @click="continueInput">Continue</button>
                </div>
            </div>
        </dialog>

    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from "vue";
import { useRouter } from "vue-router";
import * as recipeApi from "../../api/recipe";
import { toJSTDateString } from "../../utils/date";
import type { Histories, Menus, Stores } from "../../../types/recipe";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";

const router = useRouter();
const loading = ref(false);

const form = ref({
    date: toJSTDateString(),
    mealType: "breakfast",
});

// Determine default meal type
const now = new Date();

// 日付を days 日分ずらす
const shiftDate = (days: number) => {
    const d = new Date(form.value.date);
    d.setDate(d.getDate() + days);
    form.value.date = toJSTDateString(d);
};
const hour = now.getHours();
if (hour >= 5 && hour < 11) form.value.mealType = "breakfast";
else if (hour >= 11 && hour < 15) form.value.mealType = "lunch";
else if (hour >= 18 && hour < 22) form.value.mealType = "dinner";
else form.value.mealType = "other";

// Menus
const menus = ref<Menus[]>([]);
const selectedMenu = ref<Menus | null>(null);

// Stores
const stores = ref<Stores[]>([]);
const selectedStore = ref<Stores | null>(null);

// Fetch data
const fetchData = async () => {
    try {
        menus.value = await recipeApi.getMenus();
        stores.value = await recipeApi.getStores();
    } catch (e) {
        console.error(e);
    }
};

/** まだ登録前の仮メニューオブジェクトを作成する（保存時に実際のAPIを呼ぶ） */
const createMenuLocally = async (name: string): Promise<Menus> => ({
    id: -1,
    name,
    created_at: new Date(),
    updated_at: new Date(),
});

/** まだ登録前の仮店オブジェクトを作成する（保存時に実際のAPIを呼ぶ） */
const createStoreLocally = async (name: string): Promise<Stores> => ({
    id: -1,
    name,
    created_at: new Date(),
    updated_at: new Date(),
    address: null,
    latitude: null,
    longitude: null,
});

const canSave = computed(() => !!selectedMenu.value);

// ---- 登録済み履歴 ----
const existingDialogRef = ref<HTMLDialogElement | null>(null);
// 選択中の日付の全履歴（日付変更時に再取得）
const dayHistories = ref<Histories[]>([]);

// 選択中の日付×食事タイプに一致する履歴
const existingHistories = computed(() =>
    dayHistories.value.filter((h) => h.meal_type === form.value.mealType),
);

// 日付ごとの履歴取得（レースコンディション対策: 最後に開始したリクエストの結果のみ反映）
let currentFetchController: AbortController | null = null;
const fetchDayHistories = async (date: string): Promise<void> => {
    currentFetchController?.abort();
    currentFetchController = new AbortController();
    const controller = currentFetchController;
    try {
        const result = await recipeApi.getHistories({ start_date: date, end_date: date });
        // リクエスト開始後に別の取得が始まっていたら結果を捨てる
        if (controller !== currentFetchController) return;
        dayHistories.value = result;
    } catch (e) {
        console.error(e);
    }
};

// 日付が変わったらその日の履歴を取得
watch(() => form.value.date, (date) => fetchDayHistories(date), { immediate: true });

// ダイアログのタイトル用
const selectedDateLabel = computed(() => {
    const [, m, d] = form.value.date.split("-");
    return `${parseInt(m)}月${parseInt(d)}日`;
});

// 食事タイプの日本語ラベル（静的定義なので定数として管理）
const MEAL_TYPE_LABELS: Record<string, string> = {
    breakfast: "朝食",
    lunch: "昼食",
    dinner: "夕食",
    other: "その他",
};
const mealTypeLabel = (type: string): string => MEAL_TYPE_LABELS[type] ?? type;

// メニュー・店舗の ID→名前変換（O(1) アクセスのため Map を使用）
const menuMap = computed(() => new Map(menus.value.map((m) => [m.id, m.name])));
const storeMap = computed(() => new Map(stores.value.map((s) => [s.id, s.name])));

const getMenuName = (id: number | null): string => (id ? (menuMap.value.get(id) ?? "?") : "-");
const getStoreName = (id: number | null | undefined): string => (id ? (storeMap.value.get(id) ?? "?") : "-");

const save = async () => {
    if (!selectedMenu.value) return;
    loading.value = true;
    try {
        let menuId = selectedMenu.value.id;
        if (menuId === -1) {
            const newMenu = await recipeApi.createMenu({ name: selectedMenu.value.name });
            menuId = newMenu.id;
            menus.value.push(newMenu);
        }

        let storeId: number | null = null;
        if (selectedStore.value) {
            storeId = selectedStore.value.id;
            if (storeId === -1) {
                const newStore = await recipeApi.createStore({
                    name: selectedStore.value.name,
                    address: null,
                    latitude: null,
                    longitude: null
                });
                storeId = newStore.id;
                stores.value.push(newStore);
            }
        }

        await recipeApi.createHistory({
            ate_date: form.value.date,
            meal_type: form.value.mealType,
            menu_id: menuId,
            store_id: storeId ?? null,
            note: null,
        });

        (document.getElementById("save_dialog") as HTMLDialogElement)?.showModal();

        // 登録後に当日の履歴を再取得して登録済み件数を最新化（失敗しても保存成功は確定）
        fetchDayHistories(form.value.date).catch(console.error);
    } catch (e) {
        console.error(e);
        alert("Failed to save.");
    } finally {
        loading.value = false;
    }
};

const goToTop = () => {
    (document.getElementById("save_dialog") as HTMLDialogElement)?.close();
    router.push("/recipe");
};

const continueInput = () => {
    (document.getElementById("save_dialog") as HTMLDialogElement)?.close();
    // フォームをリセット
    selectedMenu.value = null;
    selectedStore.value = null;
};


onMounted(() => {
    fetchData();
});
</script>
