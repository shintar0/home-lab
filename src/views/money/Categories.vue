<template>
    <div class="space-y-6 pb-20">
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/money" class="btn btn-ghost btn-circle btn-sm" title="Back to overview">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined">category</span>
                Category Manager
            </h1>
            <div class="flex gap-2 items-center">
                <!-- サブメニュー（スマホではドロップダウン、PC では横並び） -->
                <div class="hidden sm:flex gap-2">
                    <router-link to="/money/edit" class="btn btn-ghost btn-sm" title="Records">
                        <span class="material-symbols-outlined">edit</span>
                    </router-link>
                    <router-link to="/money/analysis" class="btn btn-ghost btn-sm" title="Analysis">
                        <span class="material-symbols-outlined">pie_chart</span>
                    </router-link>
                </div>
                <!-- スマホ用ドロップダウン -->
                <div class="dropdown dropdown-end sm:hidden">
                    <button tabindex="0" class="btn btn-ghost btn-sm">
                        <span class="material-symbols-outlined">more_vert</span>
                    </button>
                    <ul tabindex="0"
                        class="dropdown-content menu bg-base-100 rounded-box shadow border border-base-200 z-10 w-40 p-2 gap-1">
                        <li>
                            <router-link to="/money/edit" class="flex items-center gap-2">
                                <span class="material-symbols-outlined text-sm">edit</span>Records
                            </router-link>
                        </li>
                        <li>
                            <router-link to="/money/analysis" class="flex items-center gap-2">
                                <span class="material-symbols-outlined text-sm">pie_chart</span>Analysis
                            </router-link>
                        </li>
                    </ul>
                </div>
            </div>
        </div>

        <!-- Teleport で body 直下に配置することで、drawer の transform による fixed ズレを回避 -->
        <Teleport to="body">
            <div v-if="loading" class="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
                <span class="loading loading-spinner loading-lg text-primary"></span>
            </div>
        </Teleport>

        <div class="space-y-6">
            <!-- グループ予算管理セクション -->
            <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
                <div class="card-body space-y-4">
                    <h2 class="card-title text-base">Group Budgets</h2>
                    <div class="overflow-x-auto">
                        <table class="table w-full">
                            <thead>
                                <tr>
                                    <th>Group</th>
                                    <th>Type</th>
                                    <th>Monthly Budget (¥)</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="group in sortedGroupsForBudget" :key="group.id">
                                    <td>
                                        <div class="flex items-center gap-2">
                                            <div class="w-3 h-3 rounded-full" :style="{ backgroundColor: group.color }">
                                            </div>
                                            {{ group.name }}
                                        </div>
                                    </td>
                                    <td>
                                        <span :class="group.type === 'income' ? 'text-success' : 'text-error'">{{
                                            group.type }}</span>
                                    </td>
                                    <td>
                                        <template v-if="groupBudgetEditId === group.id">
                                            <div class="flex items-center gap-1">
                                                <input type="number" class="input input-xs input-bordered w-28" min="0"
                                                    v-model.number="groupBudgetEditValue" placeholder="e.g. 50000" />
                                                <button class="btn btn-xs btn-primary" :disabled="groupBudgetSaving"
                                                    @click="saveGroupBudget(group)">
                                                    <span v-if="groupBudgetSaving"
                                                        class="loading loading-spinner loading-xs"></span>
                                                    Save
                                                </button>
                                                <button class="btn btn-xs btn-ghost"
                                                    @click="groupBudgetEditId = null">Cancel</button>
                                            </div>
                                        </template>
                                        <span v-else class="text-sm">
                                            {{ group.budget != null ? `¥${group.budget.toLocaleString()}` : '-' }}
                                        </span>
                                    </td>
                                    <td class="text-right">
                                        <button class="btn btn-xs btn-ghost"
                                            @click="startEditGroupBudget(group)">Edit</button>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div class="grid gap-6 lg:grid-cols-2">
                <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
                    <div class="card-body space-y-4">
                        <div class="flex justify-between items-center">
                            <h2 class="card-title text-base">Category Management</h2>
                            <select class="select select-sm" v-model.number="categoryFilterGroupId">
                                <option :value="null">All groups</option>
                                <option v-for="group in groups" :key="group.id" :value="group.id">
                                    {{ group.name }}
                                </option>
                            </select>
                        </div>

                        <div v-if="filteredCategories.length > 0" class="overflow-x-auto">
                            <table class="table w-full">
                                <thead>
                                    <tr>
                                        <th>Category</th>
                                        <th>Group</th>
                                        <th>Enabled</th>
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr v-for="cat in filteredCategories" :key="cat.id">
                                        <td class="font-semibold">{{ cat.name }}</td>
                                        <td>{{ getGroupName(cat.group_id) }}</td>
                                        <td>
                                            <span :class="[
                                                'badge',
                                                cat.enabled ? 'badge-success' : 'badge-outline',
                                            ]">
                                                {{ cat.enabled ? 'Enabled' : 'Disabled' }}
                                            </span>
                                        </td>
                                        <td class="text-right space-x-2">
                                            <button class="btn btn-xs btn-ghost" @click="prepareEdit(cat)">Edit</button>
                                            <button class="btn btn-xs btn-ghost" @click="toggleEnabled(cat)">
                                                {{ cat.enabled ? 'Disable' : 'Enable' }}
                                            </button>
                                            <button class="btn btn-xs btn-error"
                                                @click="deleteCategory(cat)">Delete</button>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <div v-else class="text-sm text-gray-500">No categories yet. Create one below.</div>

                        <div class="divider"></div>

                        <form class="space-y-4" @submit.prevent="saveCategory">
                            <div class="form-control">
                                <label class="label"><span class="label-text">Category Name</span></label>
                                <input type="text" class="input input-bordered w-full" v-model="categoryForm.name"
                                    placeholder="e.g. Groceries" required />
                            </div>

                            <div class="form-control">
                                <label class="label"><span class="label-text">Group</span></label>
                                <select class="select select-bordered" v-model.number="categoryForm.group_id" required>
                                    <option v-for="group in groups" :key="group.id" :value="group.id">
                                        {{ group.name }}
                                    </option>
                                </select>
                            </div>

                            <div class="form-control flex items-center gap-2">
                                <input type="checkbox" class="toggle" :true-value="1" :false-value="0"
                                    v-model="categoryForm.enabled" />
                                <span class="text-sm text-gray-500">Enabled</span>
                            </div>

                            <div class="flex flex-wrap gap-2 justify-end">
                                <button class="btn btn-primary btn-sm" :disabled="categorySaving">
                                    <span v-if="categorySaving" class="loading loading-spinner loading-xs"></span>
                                    Create
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
                    <div class="card-body space-y-4">
                        <h2 class="card-title text-base">Item Category Search</h2>
                        <form class="grid gap-4 md:grid-cols-2" @submit.prevent="fetchItemCategories">
                            <div class="form-control">
                                <label class="label"><span class="label-text">Item name</span></label>
                                <input type="text" class="input input-bordered w-full" v-model="itemSearchTerm"
                                    placeholder="Search by item..." />
                            </div>
                            <div class="form-control">
                                <label class="label"><span class="label-text">Category filter</span></label>
                                <select class="select select-bordered" v-model.number="itemSearchCategoryId">
                                    <option :value="null">All categories</option>
                                    <option v-for="cat in categories" :key="cat.id" :value="cat.id">
                                        {{ cat.name }}
                                    </option>
                                </select>
                            </div>
                            <div class="form-control md:col-span-2">
                                <button class="btn btn-primary btn-block" type="submit">Search</button>
                            </div>
                        </form>

                        <div v-if="itemLoading" class="flex justify-center py-6">
                            <span class="loading loading-spinner loading-lg text-primary"></span>
                        </div>
                        <div v-else-if="itemSearchResults.length > 0" class="space-y-3">
                            <div v-for="item in itemSearchResults" :key="item.id"
                                class="border border-gray-200 dark:border-gray-700 rounded-lg p-3 flex items-center justify-between">
                                <div>
                                    <div class="font-semibold">{{ item.name }}</div>
                                    <div class="text-xs text-gray-500">
                                        Category: {{ getCategoryName(item.category_id) }}
                                        <br />
                                        Group: {{ getGroupName(item.category_group_id) }}
                                    </div>
                                </div>
                                <button class="btn btn-xs btn-error"
                                    @click="deleteItemCategory(item.id)">Delete</button>
                            </div>
                        </div>
                        <div v-else class="text-sm text-gray-500">No items matched the search.</div>

                        <div class="divider"></div>

                        <form class="space-y-4" @submit.prevent="saveItemCategory">
                            <div class="form-control">
                                <label class="label"><span class="label-text">Item name</span></label>
                                <input type="text" class="input input-bordered w-full" v-model="itemForm.name"
                                    placeholder="e.g. Milk" required />
                            </div>

                            <div class="form-control">
                                <label class="label"><span class="label-text">Assign to category</span></label>
                                <select class="select select-bordered" v-model.number="itemForm.category_id" required>
                                    <option value="" disabled>Choose category</option>
                                    <option v-for="cat in categories" :key="cat.id" :value="cat.id">
                                        {{ cat.name }}
                                    </option>
                                </select>
                            </div>

                            <div class="flex justify-end">
                                <button class="btn btn-primary btn-sm" :disabled="itemSaving">
                                    <span v-if="itemSaving" class="loading loading-spinner loading-xs"></span>
                                    Add Item
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

            </div>
        </div>

        <!-- カテゴリ編集モーダル -->
        <dialog ref="editDialogRef" class="modal">
            <div class="modal-box">
                <h3 class="font-bold text-lg mb-4">Edit Category</h3>
                <form class="space-y-4" @submit.prevent="saveCategory">
                    <div class="form-control">
                        <label class="label"><span class="label-text">Category Name</span></label>
                        <input type="text" class="input input-bordered w-full" v-model="categoryForm.name"
                            placeholder="e.g. Groceries" required />
                    </div>

                    <div class="form-control">
                        <label class="label"><span class="label-text">Group</span></label>
                        <select class="select select-bordered" v-model.number="categoryForm.group_id" required>
                            <option v-for="group in groups" :key="group.id" :value="group.id">
                                {{ group.name }}
                            </option>
                        </select>
                    </div>

                    <div class="form-control flex items-center gap-2">
                        <input type="checkbox" class="toggle" :true-value="1" :false-value="0"
                            v-model="categoryForm.enabled" />
                        <span class="text-sm text-gray-500">Enabled</span>
                    </div>

                    <div class="modal-action">
                        <button type="button" class="btn btn-ghost btn-sm" @click="closeEditModal">Cancel</button>
                        <button class="btn btn-primary btn-sm" :disabled="categorySaving">
                            <span v-if="categorySaving" class="loading loading-spinner loading-xs"></span>
                            Update
                        </button>
                    </div>
                </form>
            </div>
            <form method="dialog" class="modal-backdrop">
                <button @click="closeEditModal">close</button>
            </form>
        </dialog>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import * as moneyApi from "../../api/money";
import type {
    Categories,
    CategoryGroups,
    ItemCategoryWithDetail,
} from "../../../types/money";

const editDialogRef = ref<HTMLDialogElement | null>(null);
const searchDebounceTimer = ref<ReturnType<typeof setTimeout> | null>(null);
const loading = ref(true);
const categories = ref<Categories[]>([]);
const groups = ref<CategoryGroups[]>([]);
const categoryFilterGroupId = ref<number | null>(null);
const categoryEditMode = ref(false);
const categorySaving = ref(false);
const categoryForm = ref({
    id: null as number | null,
    name: "",
    group_id: null as number | null,
    enabled: 1,
});

const itemSearchTerm = ref("");
const itemSearchCategoryId = ref<number | null>(null);
const itemSearchResults = ref<ItemCategoryWithDetail[]>([]);
const itemLoading = ref(false);
const itemSaving = ref(false);
const itemForm = ref({
    name: "",
    category_id: null as number | null,
});

const groupBudgetEditId = ref<number | null>(null);
const groupBudgetEditValue = ref<number | null>(null);
const groupBudgetSaving = ref(false);

// 収入・支出のタイプ順、その中で予算高い順に並び替える
const sortedGroupsForBudget = computed(() => {
    return [...groups.value].sort((a, b) => {
        if (a.type !== b.type) {
            // expense → income の順にタイプを並べる
            return a.type === 'expense' ? -1 : 1;
        }
        // 同じタイプ内では予算高い順（nullは末尾）
        if (a.budget == null && b.budget == null) return 0;
        if (a.budget == null) return 1;
        if (b.budget == null) return -1;
        return b.budget - a.budget;
    });
});

const filteredCategories = computed(() => {
    if (!categoryFilterGroupId.value) return categories.value;
    return categories.value.filter((cat) => cat.group_id === categoryFilterGroupId.value);
});

const groupMap = computed(() => {
    const map = new Map<number, CategoryGroups>();
    groups.value.forEach((group) => map.set(group.id, group));
    return map;
});

const categoryMap = computed(() => {
    const map = new Map<number, Categories>();
    categories.value.forEach((cat) => map.set(cat.id, cat));
    return map;
});

const getGroupName = (groupId: number | null) => {
    if (!groupId) return "-";
    return groupMap.value.get(groupId)?.name ?? "-";
};

const getCategoryName = (categoryId: number | null) => {
    if (!categoryId) return "-";
    return categoryMap.value.get(categoryId)?.name ?? "-";
};

const populateDefaults = () => {
    categoryForm.value = {
        id: null,
        name: "",
        group_id: groups.value[0]?.id ?? null,
        enabled: 1,
    };
    categoryEditMode.value = false;
};

populateDefaults();

const fetchData = async () => {
    loading.value = true;
    try {
        const [cats, grps] = await Promise.all([
            moneyApi.getCategories(),
            moneyApi.getCategoryGroups(),
        ]);
        categories.value = cats;
        groups.value = grps;
        if (!categoryForm.value.group_id) {
            categoryForm.value.group_id = grps[0]?.id ?? null;
        }
    } catch (error) {
        console.error(error);
    } finally {
        loading.value = false;
    }
};

const refreshData = async () => {
    await fetchData();
    await fetchItemCategories();
};

const saveCategory = async () => {
    if (!categoryForm.value.name.trim() || !categoryForm.value.group_id) return;
    categorySaving.value = true;
    try {
        const payload = {
            name: categoryForm.value.name.trim(),
            group_id: categoryForm.value.group_id,
            enabled: Number(categoryForm.value.enabled),
        };
        if (categoryEditMode.value && categoryForm.value.id) {
            // 編集モードでは更新APIを呼び出してモーダルを閉じる
            await moneyApi.updateCategory(categoryForm.value.id, payload);
            closeEditModal();
        } else {
            await moneyApi.createCategory(payload);
            populateDefaults();
        }
        await refreshData();
    } catch (error) {
        console.error(error);
    } finally {
        categorySaving.value = false;
    }
};

const prepareEdit = (category: Categories) => {
    categoryForm.value = {
        id: category.id,
        name: category.name,
        group_id: category.group_id,
        enabled: category.enabled,
    };
    categoryEditMode.value = true;
    // モーダルを表示してユーザーが変化に気づけるようにする
    nextTick(() => {
        editDialogRef.value?.showModal();
    });
};

const closeEditModal = () => {
    editDialogRef.value?.close();
    populateDefaults();
};

// グループのweightをまとめて保存する処理は廃止（weightカラム削除のため）

const startEditGroupBudget = (group: CategoryGroups) => {
    groupBudgetEditId.value = group.id;
    groupBudgetEditValue.value = group.budget ?? null;
};

const saveGroupBudget = async (group: CategoryGroups) => {
    groupBudgetSaving.value = true;
    try {
        await moneyApi.updateCategoryGroup(group.id, {
            name: group.name,
            type: group.type,
            color: group.color,
            material_icon_name: group.material_icon_name,
            enabled: group.enabled,
            budget: groupBudgetEditValue.value ?? null,
        });
        groupBudgetEditId.value = null;
        await fetchData();
    } catch (error) {
        console.error(error);
    } finally {
        groupBudgetSaving.value = false;
    }
};

const toggleEnabled = async (category: Categories) => {
    try {
        await moneyApi.updateCategory(category.id, {
            name: category.name,
            group_id: category.group_id,
            enabled: category.enabled ? 0 : 1,
        });
        await fetchData();
    } catch (error) {
        console.error(error);
    }
};

const deleteCategory = async (category: Categories) => {
    const ok = window.confirm("カテゴリを削除しますか？");
    if (!ok) return;
    try {
        await moneyApi.deleteCategory(category.id);
        await fetchData();
    } catch (error) {
        console.error(error);
    }
};

const fetchItemCategories = async () => {
    itemLoading.value = true;
    try {
        const results = await moneyApi.getItemCategories({
            search: itemSearchTerm.value ?? undefined,
            category_id: itemSearchCategoryId.value ?? undefined,
            limit: undefined,
        });
        itemSearchResults.value = results;
    } catch (error) {
        console.error(error);
    } finally {
        itemLoading.value = false;
    }
};

const saveItemCategory = async () => {
    if (!itemForm.value.name.trim() || !itemForm.value.category_id) return;
    itemSaving.value = true;
    try {
        await moneyApi.createItemCategory({
            name: itemForm.value.name.trim(),
            category_id: itemForm.value.category_id,
        });
        itemForm.value = { name: "", category_id: null };
        await fetchItemCategories();
    } catch (error) {
        console.error(error);
    } finally {
        itemSaving.value = false;
    }
};

const deleteItemCategory = async (id: number) => {
    const ok = window.confirm("品目カテゴリを削除しますか？");
    if (!ok) return;
    try {
        await moneyApi.deleteItemCategory(id);
        await fetchItemCategories();
    } catch (error) {
        console.error(error);
    }
};

const scheduleSearch = () => {
    if (searchDebounceTimer.value) {
        clearTimeout(searchDebounceTimer.value);
    }
    searchDebounceTimer.value = setTimeout(() => {
        fetchItemCategories();
        searchDebounceTimer.value = null;
    }, 400);
};

watch(
    () => [itemSearchTerm.value, itemSearchCategoryId.value],
    () => {
        scheduleSearch();
    },
    { immediate: true },
);

onMounted(() => {
    refreshData();
});
</script>
