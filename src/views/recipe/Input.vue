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
                    <div class="dropdown w-full" :class="{ 'dropdown-open': menuOpen && filteredMenus.length > 0 }">
                        <input type="text" v-model="menuInput" class="input input-bordered w-full"
                            placeholder="Search or enter new menu..." @focus="menuOpen = true" @blur="closeMenuDropdown"
                            @keydown.enter.prevent="selectOrAddMenu" />
                        <ul v-if="menuOpen && (filteredMenus.length > 0 || menuInput.trim().length > 0)"
                            class="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-full max-h-48 overflow-y-auto">
                            <li v-for="m in filteredMenus" :key="m.id">
                                <a @mousedown="selectMenu(m)">{{ m.name }}</a>
                            </li>
                            <!-- 完全一致する既存メニューがない場合のみ新規作成候補を表示 -->
                            <li
                                v-if="menuInput.trim().length > 0 && !filteredMenus.some(m => m.name === menuInput.trim())">
                                <a @mousedown="addNewMenu" class="text-primary font-bold">NEW: {{ menuInput.trim()
                                }}</a>
                            </li>
                        </ul>
                    </div>
                    <div class="label" v-if="selectedMenu">
                        <span class="label-text-alt text-success">Selected: {{ selectedMenu.name }}</span>
                        <button class="btn btn-ghost btn-xs text-error" @click="clearMenu">Change</button>
                    </div>
                </div>

                <!-- Store Input (Autocomplete) -->
                <div class="form-control w-full relative">
                    <label class="label"><span class="label-text">Store</span></label>
                    <div class="dropdown w-full" :class="{ 'dropdown-open': storeOpen && filteredStores.length > 0 }">
                        <input type="text" v-model="storeInput" class="input input-bordered w-full"
                            placeholder="Search or enter new store..." @focus="storeOpen = true"
                            @blur="closeStoreDropdown" @keydown.enter.prevent="selectOrAddStore" />
                        <ul v-if="storeOpen && (filteredStores.length > 0 || storeInput.trim().length > 0)"
                            class="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-full max-h-48 overflow-y-auto">
                            <li v-for="s in filteredStores" :key="s.id">
                                <a @mousedown="selectStore(s)">{{ s.name }}</a>
                            </li>
                            <!-- 完全一致する既存ストアがない場合のみ新規作成候補を表示 -->
                            <li
                                v-if="storeInput.trim().length > 0 && !filteredStores.some(s => s.name === storeInput.trim())">
                                <a @mousedown="addNewStore" class="text-primary font-bold">NEW: {{ storeInput.trim()
                                }}</a>
                            </li>
                        </ul>
                    </div>
                    <div class="label" v-if="selectedStore">
                        <span class="label-text-alt text-success">Selected: {{ selectedStore.name }}</span>
                        <button class="btn btn-ghost btn-xs text-error" @click="clearStore">Change</button>
                    </div>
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
const menuInput = ref("");
const selectedMenu = ref<Menus | null>(null);
const menuOpen = ref(false);

// Stores
const stores = ref<Stores[]>([]);
const storeInput = ref("");
const selectedStore = ref<Stores | null>(null);
const storeOpen = ref(false);

// Fetch data (Mock)
const fetchData = async () => {
    try {
        menus.value = await recipeApi.getMenus();
        stores.value = await recipeApi.getStores();
    } catch (e) {
        console.error(e);
    }
};


// Menu Logic
const filteredMenus = computed(() => {
    if (!menuInput.value) return [];
    return menus.value.filter((m) =>
        m.name.toLowerCase().includes(menuInput.value.toLowerCase()),
    );
});

const selectMenu = (m: Menus) => {
    selectedMenu.value = m;
    menuInput.value = m.name;
    menuOpen.value = false;
};

const addNewMenu = () => {
    selectedMenu.value = {
        id: -1,
        name: menuInput.value.trim(),
        created_at: new Date(),
        updated_at: new Date(),
    };
    menuOpen.value = false;
};

const selectOrAddMenu = () => {
    const trimmed = menuInput.value.trim();
    if (!trimmed) return;
    // 完全一致する既存メニューがあればそちらを選択
    const exact = filteredMenus.value.find((m) => m.name === trimmed);
    if (exact) {
        selectMenu(exact);
    } else {
        // 完全一致がなければ新規メニューとして扱う
        addNewMenu();
    }
};


const clearMenu = () => {
    selectedMenu.value = null;
    menuInput.value = "";
    // menuOpen.value = true;
};

const closeMenuDropdown = () => {
    // Delay to allow click
    setTimeout(() => {
        menuOpen.value = false;
    }, 200);
};

// Store Logic
const filteredStores = computed(() => {
    if (!storeInput.value) return [];
    return stores.value.filter((s) =>
        s.name.toLowerCase().includes(storeInput.value.toLowerCase()),
    );
});

const selectStore = (s: Stores) => {
    selectedStore.value = s;
    storeInput.value = s.name;
    storeOpen.value = false;
};

const addNewStore = () => {
    selectedStore.value = {
        id: -1,
        name: storeInput.value.trim(),
        created_at: new Date(),
        updated_at: new Date(),
        address: null,
        latitude: null,
        longitude: null,
    };
    storeOpen.value = false;
};

const selectOrAddStore = () => {
    const trimmed = storeInput.value.trim();
    if (!trimmed) return;
    // 完全一致する既存ストアがあればそちらを選択
    const exact = filteredStores.value.find((s) => s.name === trimmed);
    if (exact) {
        selectStore(exact);
    } else {
        // 完全一致がなければ新規ストアとして扱う
        addNewStore();
    }
};


const clearStore = () => {
    selectedStore.value = null;
    storeInput.value = "";
};

const closeStoreDropdown = () => {
    setTimeout(() => {
        storeOpen.value = false;
    }, 200);
};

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
    menuInput.value = "";
    selectedStore.value = null;
    storeInput.value = "";
};


onMounted(() => {
    fetchData();
});
</script>
