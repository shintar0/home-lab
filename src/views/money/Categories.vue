<template>
    <div class="space-y-6 pb-24">
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/money" class="btn btn-ghost btn-circle btn-sm" title="Back to overview">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined">category</span>
                Category Manager
            </h1>
            <div class="flex gap-2 items-center">
                <div class="hidden sm:flex gap-2">
                    <router-link to="/money/edit" class="btn btn-ghost btn-sm" title="Records">
                        <span class="material-symbols-outlined">edit</span>
                    </router-link>
                    <router-link to="/money/analysis" class="btn btn-ghost btn-sm" title="Analysis">
                        <span class="material-symbols-outlined">pie_chart</span>
                    </router-link>
                </div>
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

        <Teleport to="body">
            <div v-if="loading" class="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
                <span class="loading loading-spinner loading-lg text-primary"></span>
            </div>
        </Teleport>

        <!-- タブ -->
        <div role="tablist" class="tabs tabs-lifted">
            <button role="tab" class="tab gap-1"
                :class="activeTab === 'categories' ? 'tab-active [--tab-bg:oklch(var(--b1))] font-bold' : ''"
                @click="activeTab = 'categories'">
                <span class="material-symbols-outlined text-sm">category</span>Categories
            </button>
            <button role="tab" class="tab gap-1"
                :class="activeTab === 'budgets' ? 'tab-active [--tab-bg:oklch(var(--b1))] font-bold' : ''"
                @click="activeTab = 'budgets'">
                <span class="material-symbols-outlined text-sm">savings</span>Budgets
            </button>
            <button role="tab" class="tab gap-1"
                :class="activeTab === 'items' ? 'tab-active [--tab-bg:oklch(var(--b1))] font-bold' : ''"
                @click="activeTab = 'items'">
                <span class="material-symbols-outlined text-sm">label</span>Item Tags
            </button>
        </div>

        <!-- ========== Categories タブ ========== -->
        <div v-if="activeTab === 'categories'" class="space-y-4">
            <!-- グループ別セクション -->
            <div v-for="group in groupsWithCategories" :key="group.id"
                class="card bg-base-100 shadow border border-base-200">
                <div class="card-body p-4 space-y-3">
                    <!-- グループヘッダー -->
                    <div class="flex items-center justify-between">
                        <div class="flex items-center gap-2">
                            <div class="w-3 h-3 rounded-full flex-shrink-0" :style="{ backgroundColor: group.color }">
                            </div>
                            <span class="font-bold">{{ group.name }}</span>
                            <span class="badge badge-sm"
                                :class="group.type === 'income' ? 'badge-success' : 'badge-error'">
                                {{ group.type }}
                            </span>
                        </div>
                        <button class="btn btn-xs btn-ghost gap-1" @click="openCreateModal(group.id)">
                            <span class="material-symbols-outlined text-sm">add</span>Add
                        </button>
                    </div>

                    <!-- カテゴリチップ一覧 -->
                    <div v-if="group.categories.length > 0" class="flex flex-wrap gap-2">
                        <div v-for="cat in group.categories" :key="cat.id"
                            class="flex items-center gap-1 px-3 py-1.5 rounded-full text-sm border transition-opacity"
                            :class="cat.enabled ? 'border-base-300 bg-base-200' : 'border-base-300 bg-base-100 opacity-40'">
                            <span>{{ cat.name }}</span>
                            <div class="flex items-center gap-0.5 ml-1">
                                <button class="btn btn-ghost btn-xs btn-circle" @click="prepareEdit(cat)" title="Edit">
                                    <span class="material-symbols-outlined text-xs">edit</span>
                                </button>
                                <button class="btn btn-ghost btn-xs btn-circle" @click="toggleEnabled(cat)"
                                    :title="cat.enabled ? 'Disable' : 'Enable'">
                                    <span class="material-symbols-outlined text-xs">
                                        {{ cat.enabled ? 'toggle_on' : 'toggle_off' }}
                                    </span>
                                </button>
                                <button class="btn btn-ghost btn-xs btn-circle text-error" @click="deleteCategory(cat)"
                                    title="Delete">
                                    <span class="material-symbols-outlined text-xs">delete</span>
                                </button>
                            </div>
                        </div>
                    </div>
                    <p v-else class="text-xs text-gray-400">カテゴリがありません</p>
                </div>
            </div>
        </div>

        <!-- ========== Budgets タブ ========== -->
        <div v-if="activeTab === 'budgets'" class="space-y-3">
            <!-- 合計予算サマリー -->
            <div class="grid grid-cols-2 gap-3">
                <div v-if="hasExpenseBudget" class="card bg-error/10 border border-error/20">
                    <div class="card-body p-3">
                        <p class="text-xs text-error font-semibold">支出 合計予算</p>
                        <p class="text-lg font-bold font-mono text-error">¥{{ totalExpenseBudget.toLocaleString() }}</p>
                    </div>
                </div>
                <div v-if="hasIncomeBudget" class="card bg-success/10 border border-success/20">
                    <div class="card-body p-3">
                        <p class="text-xs text-success font-semibold">収入 合計予算</p>
                        <p class="text-lg font-bold font-mono text-success">¥{{ totalIncomeBudget.toLocaleString() }}
                        </p>
                    </div>
                </div>
            </div>
            <div v-for="group in sortedGroupsForBudget" :key="group.id"
                class="card bg-base-100 shadow border border-base-200">
                <div class="card-body p-4">
                    <div class="flex items-center justify-between gap-4 flex-wrap">
                        <div class="flex items-center gap-2">
                            <div class="w-3 h-3 rounded-full flex-shrink-0" :style="{ backgroundColor: group.color }">
                            </div>
                            <span class="font-bold">{{ group.name }}</span>
                            <span class="badge badge-sm"
                                :class="group.type === 'income' ? 'badge-success' : 'badge-error'">
                                {{ group.type }}
                            </span>
                        </div>
                        <div class="flex items-center gap-2 flex-1 justify-end">
                            <template v-if="groupBudgetEditId === group.id">
                                <input type="number" class="input input-sm input-bordered w-32" min="0"
                                    v-model.number="groupBudgetEditValue" placeholder="e.g. 50000" />
                                <button class="btn btn-sm btn-primary" :disabled="groupBudgetSaving"
                                    @click="saveGroupBudget(group)">
                                    <span v-if="groupBudgetSaving"
                                        class="loading loading-spinner loading-xs"></span>Save
                                </button>
                                <button class="btn btn-sm btn-ghost" @click="groupBudgetEditId = null">Cancel</button>
                            </template>
                            <template v-else>
                                <span class="font-mono text-sm">
                                    {{ group.budget != null ? `¥${group.budget.toLocaleString()}` : '未設定' }}
                                </span>
                                <button class="btn btn-xs btn-ghost" @click="startEditGroupBudget(group)">
                                    <span class="material-symbols-outlined text-sm">edit</span>
                                </button>
                            </template>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- ========== Item Tags タブ ========== -->
        <div v-if="activeTab === 'items'" class="space-y-4">
            <!-- 検索 -->
            <div class="card bg-base-100 shadow border border-base-200">
                <div class="card-body p-4 space-y-3">
                    <h2 class="font-bold text-sm">品目検索</h2>
                    <div class="flex gap-2 flex-wrap">
                        <input type="text" class="input input-sm input-bordered flex-1 min-w-40"
                            v-model="itemSearchTerm" placeholder="品目名で検索..." />
                        <select class="select select-sm select-bordered flex-1 min-w-40"
                            v-model.number="itemSearchCategoryId">
                            <option :value="null">全カテゴリ</option>
                            <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
                        </select>
                    </div>

                    <div v-if="itemLoading" class="flex justify-center py-4">
                        <span class="loading loading-spinner loading-md text-primary"></span>
                    </div>
                    <div v-else-if="itemSearchResults.length > 0" class="flex flex-wrap gap-2">
                        <div v-for="item in itemSearchResults" :key="item.id"
                            class="flex items-center gap-1 px-3 py-1.5 rounded-full text-sm bg-base-200 border border-base-300">
                            <span>{{ item.name }}</span>
                            <span class="text-xs text-gray-400 ml-1">→ {{ getCategoryName(item.category_id) }}</span>
                            <button class="btn btn-ghost btn-xs btn-circle text-error ml-1"
                                @click="deleteItemCategory(item.id)">
                                <span class="material-symbols-outlined text-xs">close</span>
                            </button>
                        </div>
                    </div>
                    <p v-else class="text-xs text-gray-400">該当する品目がありません</p>
                </div>
            </div>

            <!-- 追加フォーム -->
            <div class="card bg-base-100 shadow border border-base-200">
                <div class="card-body p-4 space-y-3">
                    <h2 class="font-bold text-sm">品目タグを追加</h2>
                    <form class="flex gap-2 flex-wrap items-end" @submit.prevent="saveItemCategory">
                        <div class="form-control flex-1 min-w-40">
                            <label class="label py-0.5"><span class="label-text text-xs">品目名</span></label>
                            <input type="text" class="input input-sm input-bordered" v-model="itemForm.name"
                                placeholder="e.g. Milk" required />
                        </div>
                        <div class="form-control flex-1 min-w-40">
                            <label class="label py-0.5"><span class="label-text text-xs">カテゴリ</span></label>
                            <select class="select select-sm select-bordered" v-model.number="itemForm.category_id"
                                required>
                                <option value="" disabled>選択してください</option>
                                <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
                            </select>
                        </div>
                        <button class="btn btn-primary btn-sm" :disabled="itemSaving">
                            <span v-if="itemSaving" class="loading loading-spinner loading-xs"></span>
                            <span class="material-symbols-outlined text-sm">add</span>追加
                        </button>
                    </form>
                </div>
            </div>
        </div>

        <!-- カテゴリ作成・編集モーダル -->
        <dialog ref="editDialogRef" class="modal">
            <div class="modal-box max-w-sm">
                <h3 class="font-bold text-lg mb-4">
                    {{ categoryEditMode ? 'カテゴリを編集' : 'カテゴリを作成' }}
                </h3>
                <form class="space-y-4" @submit.prevent="saveCategory">
                    <div class="form-control">
                        <label class="label"><span class="label-text">カテゴリ名</span></label>
                        <input type="text" class="input input-bordered w-full" v-model="categoryForm.name"
                            placeholder="e.g. Groceries" required />
                    </div>
                    <div class="form-control">
                        <label class="label"><span class="label-text">グループ</span></label>
                        <select class="select select-bordered" v-model.number="categoryForm.group_id" required>
                            <option v-for="group in groups" :key="group.id" :value="group.id">{{ group.name }}</option>
                        </select>
                    </div>
                    <div class="form-control flex flex-row items-center gap-3">
                        <input type="checkbox" class="toggle toggle-sm" :true-value="1" :false-value="0"
                            v-model="categoryForm.enabled" />
                        <span class="label-text">有効</span>
                    </div>
                    <div class="modal-action">
                        <button type="button" class="btn btn-ghost btn-sm" @click="closeEditModal">キャンセル</button>
                        <button class="btn btn-primary btn-sm" :disabled="categorySaving">
                            <span v-if="categorySaving" class="loading loading-spinner loading-xs"></span>
                            {{ categoryEditMode ? '更新' : '作成' }}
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
const activeTab = ref<"categories" | "budgets" | "items">("categories");
const categories = ref<Categories[]>([]);
const groups = ref<CategoryGroups[]>([]);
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

// 支出・収入それぞれの合計予算（budgetが設定されているグループのみ集計）
const totalExpenseBudget = computed(() =>
    groups.value
        .filter((g) => g.type === 'expense' && g.budget != null)
        .reduce((sum, g) => sum + (g.budget as number), 0),
);
const totalIncomeBudget = computed(() =>
    groups.value
        .filter((g) => g.type === 'income' && g.budget != null)
        .reduce((sum, g) => sum + (g.budget as number), 0),
);
const hasExpenseBudget = computed(() =>
    groups.value.some((g) => g.type === 'expense' && g.budget != null),
);
const hasIncomeBudget = computed(() =>
    groups.value.some((g) => g.type === 'income' && g.budget != null),
);

// グループごとにカテゴリをまとめたリスト（expense → income、グループ名昇順）
const groupsWithCategories = computed(() => {
    return [...groups.value]
        .sort((a, b) => {
            if (a.type !== b.type) return a.type === "expense" ? -1 : 1;
            return a.name.localeCompare(b.name);
        })
        .map((g) => ({
            ...g,
            categories: categories.value.filter((c) => c.group_id === g.id),
        }));
});

const categoryMap = computed(() => {
    const map = new Map<number, Categories>();
    categories.value.forEach((cat) => map.set(cat.id, cat));
    return map;
});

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

const openCreateModal = (groupId: number) => {
    categoryForm.value = {
        id: null,
        name: "",
        group_id: groupId,
        enabled: 1,
    };
    categoryEditMode.value = false;
    nextTick(() => {
        editDialogRef.value?.showModal();
    });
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
