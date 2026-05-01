<template>
    <div class="space-y-3 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center justify-between">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/chain" class="btn btn-ghost btn-circle btn-sm">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined text-primary">storefront</span>
                チェーン店一覧
            </h1>
            <router-link to="/chain/add" class="btn btn-primary btn-sm gap-1">
                <span class="material-symbols-outlined text-sm">add</span>
                Add
            </router-link>
        </div>

        <!-- タグフィルター -->
        <div v-if="allTags.length > 0" class="flex flex-wrap gap-1">
            <button v-for="tag in allTags" :key="tag.id" class="badge badge-sm cursor-pointer transition-colors"
                :class="selectedTagId === tag.id ? 'badge-primary' : 'badge-outline'"
                @click="toggleTagFilter(tag.id)">
                {{ tag.name }}
            </button>
        </div>

        <!-- 検索 -->
        <div class="relative">
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40 text-sm">search</span>
            <input v-model="searchQuery" type="text" class="input input-sm w-full pl-9"
                placeholder="チェーン店名で検索..." />
        </div>

        <!-- ローディング -->
        <div v-if="loading" class="flex justify-center py-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <!-- 空状態 -->
        <div v-else-if="filteredStores.length === 0" class="text-center text-base-content/50 py-12">
            <span class="material-symbols-outlined text-5xl block mb-2">store_mall_directory</span>
            チェーン店がありません
        </div>

        <!-- リスト -->
        <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <div v-for="store in filteredStores" :key="store.id"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md transition-shadow cursor-pointer"
                @click="openDetail(store)">
                <div class="card-body p-4 gap-2">
                    <div class="flex items-center gap-3">
                        <!-- アイコン -->
                        <div class="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-base-200 flex items-center justify-center">
                            <img v-if="store.domain && !faviconErrors.has(store.id)" :src="getFaviconUrl(store.domain)" :alt="store.name"
                                class="w-full h-full object-contain" @error="faviconErrors.add(store.id)" />
                            <span v-else class="material-symbols-outlined text-base-content/30">store</span>
                        </div>
                        <div class="min-w-0 flex-1">
                            <div class="font-semibold text-sm truncate">{{ store.name }}</div>
                            <div v-if="store.tags.length > 0" class="flex flex-wrap gap-1 mt-1">
                                <span v-for="tag in store.tags" :key="tag.id"
                                    class="badge badge-outline badge-xs">{{ tag.name }}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- 詳細モーダル -->
    <dialog ref="detailModalRef" class="modal">
        <div class="modal-box max-w-lg" v-if="selectedStore">
            <form method="dialog">
                <button class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">✕</button>
            </form>
            <div class="flex items-center gap-4 mb-4">
                <div class="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-base-200 flex items-center justify-center">
                    <img v-if="selectedStore.domain && !detailFaviconError" :src="getFaviconUrl(selectedStore.domain)" :alt="selectedStore.name"
                        class="w-full h-full object-contain" @error="detailFaviconError = true" />
                    <span v-else class="material-symbols-outlined text-3xl text-base-content/30">store</span>
                </div>
                <div>
                    <h3 class="font-bold text-xl">{{ selectedStore.name }}</h3>
                    <div v-if="selectedStore.tags.length > 0" class="flex flex-wrap gap-1 mt-1">
                        <span v-for="tag in selectedStore.tags" :key="tag.id"
                            class="badge badge-outline badge-sm">{{ tag.name }}</span>
                    </div>
                </div>
            </div>
            <div class="modal-action">
                <button class="btn btn-sm btn-ghost text-error" @click="handleDelete(selectedStore.id)">
                    <span class="material-symbols-outlined text-sm">delete</span>Delete
                </button>
                <button class="btn btn-sm btn-primary" @click="openEditModal(selectedStore)">
                    <span class="material-symbols-outlined text-sm">edit</span>Edit
                </button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>

    <!-- 編集フォームモーダル -->
    <dialog ref="editModalRef" class="modal">
        <div class="modal-box max-w-lg max-h-screen overflow-y-auto">
            <form method="dialog">
                <button class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">✕</button>
            </form>
            <h3 class="font-bold text-lg mb-4">チェーン店を編集</h3>

            <div class="space-y-3">
                <!-- 店名 -->
                <label class="w-full">
                    <div class="label block mb-1 py-1">
                        <span>店名 <span class="text-error">*</span></span>
                    </div>
                    <input v-model="form.name" type="text" class="input input-sm w-full"
                        placeholder="例: マクドナルド" />
                </label>

                <!-- ドメイン（Favicon取得用） -->
                <label class="w-full">
                    <div class="label block mb-1 py-1"><span>ドメイン（Favicon表示用）</span></div>
                    <input v-model="form.domain" type="text" class="input input-sm w-full"
                        placeholder="例: www.mcdonalds.com" />
                    <!-- プレビュー -->
                    <div v-if="editFaviconUrl" class="mt-2 w-10 h-10 rounded-lg overflow-hidden bg-base-200 flex items-center justify-center">
                        <img v-if="!editFaviconError" :src="editFaviconUrl" alt="Faviconプレビュー" class="w-full h-full object-contain"
                            @error="editFaviconError = true" />
                        <span v-else class="material-symbols-outlined text-base-content/30">store</span>
                    </div>
                </label>

                <!-- タグ -->
                <div class="w-full">
                    <div class="label block mb-1 py-1"><span>タグ</span></div>
                    <AutocompleteSelect :options="allTags" v-model="selectedTagObjects" :multiple="true"
                        placeholder="タグを検索または新規追加（例: ラーメン、ファストフード）..."
                        :onCreate="createTag" />
                </div>
            </div>

            <div class="modal-action">
                <button class="btn btn-ghost" @click="editModalRef?.close()">キャンセル</button>
                <button class="btn btn-primary" :disabled="!form.name || saving" @click="handleSave">
                    <span v-if="saving" class="loading loading-spinner loading-xs"></span>
                    更新
                </button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";
import * as chainApi from "../../api/chain";
import { getFaviconUrl } from "../../utils/favicon";
import type { ChainStoreWithTags, ChainTag } from "../../../types/chain";

// ---- 状態 ----
const loading = ref(true);
const saving = ref(false);
const allStores = ref<ChainStoreWithTags[]>([]);
const allTags = ref<ChainTag[]>([]);
const selectedTagId = ref<number | null>(null);
const searchQuery = ref("");
const selectedStore = ref<ChainStoreWithTags | null>(null);
const editingStore = ref<ChainStoreWithTags | null>(null);

// ---- モーダル ----
const detailModalRef = ref<HTMLDialogElement | null>(null);
const editModalRef = ref<HTMLDialogElement | null>(null);

// ---- faviconeエラー管理 ----
// カード一覧：ストアIDごとにエラーを管理（reactive Setで自動検知）
const faviconErrors = reactive(new Set<number>());
// 詳細モーダル・編集フォーム用エラーフラグ
const detailFaviconError = ref(false);
const editFaviconError = ref(false);

// ---- フォーム ----
const selectedTagObjects = ref<ChainTag[]>([]);
const form = reactive({
    name: "",
    domain: null as string | null,
});

// ドメインが変わったら編集フォームのエラー状態をリセット
watch(() => form.domain, () => {
    editFaviconError.value = false;
});

// 編集フォームのFavicon URLプレビュー
const editFaviconUrl = computed(() =>
    form.domain ? getFaviconUrl(form.domain.trim()) : null
);

// ---- フィルタリング ----
const filteredStores = computed(() => {
    return allStores.value.filter((s) => {
        if (selectedTagId.value !== null && !s.tags.some((t) => t.id === selectedTagId.value)) {
            return false;
        }
        if (searchQuery.value.trim() && !s.name.includes(searchQuery.value.trim())) {
            return false;
        }
        return true;
    });
});

// ---- タグフィルタートグル ----
function toggleTagFilter(tagId: number) {
    selectedTagId.value = selectedTagId.value === tagId ? null : tagId;
}

// ---- タグ新規作成コールバック ----
async function createTag(name: string): Promise<ChainTag> {
    const created = await chainApi.createChainTag(name);
    allTags.value = [...allTags.value, created].sort((a, b) => a.name.localeCompare(b.name));
    return created;
}

// ---- データ取得 ----
async function fetchData() {
    loading.value = true;
    try {
        [allStores.value, allTags.value] = await Promise.all([
            chainApi.getChainStores(),
            chainApi.getChainTags(),
        ]);
    } finally {
        loading.value = false;
    }
}

// ---- 詳細モーダル ----
function openDetail(store: ChainStoreWithTags) {
    selectedStore.value = store;
    detailFaviconError.value = false;
    detailModalRef.value?.showModal();
}

// ---- 編集モーダル ----
function openEditModal(store: ChainStoreWithTags) {
    detailModalRef.value?.close();
    editingStore.value = store;
    form.name = store.name;
    form.domain = store.domain ?? null;
    editFaviconError.value = false;
    selectedTagObjects.value = [...store.tags];
    editModalRef.value?.showModal();
}

// ---- 保存 ----
async function handleSave() {
    if (!form.name || !editingStore.value) return;
    saving.value = true;
    try {
        const body: chainApi.ChainStoreBody = {
            name: form.name,
            domain: form.domain || null,
            tag_ids: selectedTagObjects.value.length > 0
                ? selectedTagObjects.value.map((t) => t.id)
                : [],
        };
        const updated = await chainApi.updateChainStore(editingStore.value.id, body);
        const idx = allStores.value.findIndex((s) => s.id === updated.id);
        if (idx !== -1) allStores.value[idx] = updated;
        editModalRef.value?.close();
    } finally {
        saving.value = false;
    }
}

// ---- 削除 ----
async function handleDelete(id: number) {
    if (!confirm("このチェーン店を削除しますか？")) return;
    await chainApi.deleteChainStore(id);
    allStores.value = allStores.value.filter((s) => s.id !== id);
    detailModalRef.value?.close();
}

// ---- ライフサイクル ----
onMounted(async () => {
    await fetchData();
});
</script>
