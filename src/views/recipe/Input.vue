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
                <div class="form-control w-full">
                    <label class="label"><span class="label-text">Date</span></label>
                    <div class="flex gap-2 items-center">
                        <button type="button" class="btn btn-outline btn-sm" @click="shiftDate(-1)">
                            <span class="material-symbols-outlined text-base">chevron_left</span>
                        </button>
                        <input type="date" v-model="form.date" class="input input-bordered flex-1" />
                        <button type="button" class="btn btn-outline btn-sm" @click="shiftDate(1)">
                            <span class="material-symbols-outlined text-base">chevron_right</span>
                        </button>
                    </div>
                </div>

                <!-- Meal Type -->
                <div class="form-control w-full">
                    <label class="label"><span class="label-text">Meal Type</span></label>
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

                <!-- Menu Input (Autocomplete) -->
                <div class="form-control w-full relative">
                    <label class="label"><span class="label-text">Menu</span></label>
                    <AutocompleteSelect :options="menus" v-model="selectedMenu"
                        placeholder="Search or enter new menu..." :onCreate="createMenuLocally" />
                </div>

                <!-- Store Input (Autocomplete) -->
                <div class="form-control w-full relative">
                    <label class="label"><span class="label-text">Store</span></label>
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
import { ref, onMounted, computed } from "vue";
import { useRouter } from "vue-router";
import * as recipeApi from "../../api/recipe";
import { toJSTDateString } from "../../utils/date";
import type { Menus, Stores } from "../../../types/recipe";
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
