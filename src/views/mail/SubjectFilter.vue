<template>
    <div class="space-y-4 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center justify-between">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined text-primary">filter_alt</span>
                Mail Subject Filter
            </h1>
            <button class="btn btn-primary btn-sm gap-1" @click="openAddModal">
                <span class="material-symbols-outlined text-sm">add</span>
                追加
            </button>
        </div>

        <!-- 説明 -->
        <p class="text-sm text-base-content/60">
            登録されたキーワードが件名に含まれるメールは通知をスキップします。（大文字小文字区別なし）
        </p>

        <!-- ローディング -->
        <div v-if="loading" class="flex justify-center py-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <!-- 空状態 -->
        <div v-else-if="filters.length === 0" class="text-center text-base-content/50 py-12">
            <span class="material-symbols-outlined text-5xl block mb-2">filter_alt_off</span>
            件名フィルターに登録されたキーワードはありません
        </div>

        <!-- リスト -->
        <div v-else class="space-y-2">
            <div v-for="entry in filters" :key="entry.id"
                class="card bg-base-100 shadow border border-base-200">
                <div class="card-body p-4 flex flex-row items-center justify-between gap-2">
                    <div class="min-w-0 flex-1">
                        <p class="font-mono font-semibold truncate">{{ entry.keyword }}</p>
                        <p v-if="entry.memo" class="text-sm text-base-content/60 mt-0.5">{{ entry.memo }}</p>
                    </div>
                    <div class="flex gap-1 shrink-0">
                        <button class="btn btn-ghost btn-xs" @click="openEditModal(entry)">
                            <span class="material-symbols-outlined text-sm">edit</span>
                        </button>
                        <button class="btn btn-ghost btn-xs text-error" @click="confirmDelete(entry)">
                            <span class="material-symbols-outlined text-sm">delete</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- 追加・編集モーダル -->
    <dialog ref="formModalRef" class="modal">
        <div class="modal-box max-w-md">
            <form method="dialog">
                <button class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">✕</button>
            </form>
            <h3 class="font-bold text-lg mb-4">
                {{ editingEntry ? 'キーワードを編集' : 'キーワードを追加' }}
            </h3>
            <div class="space-y-3">
                <label class="w-full">
                    <div class="label block mb-1 py-1">
                        <span class="">キーワード <span class="text-error">*</span></span>
                    </div>
                    <input v-model="form.keyword" type="text" class="input input-sm w-full"
                        placeholder="例: SSH key, [GitHub]" />
                </label>
                <label class="w-full">
                    <div class="label block mb-1 py-1">
                        <span class="">メモ</span>
                    </div>
                    <input v-model="form.memo" type="text" class="input input-sm w-full" placeholder="任意メモ" />
                </label>
            </div>
            <div class="modal-action">
                <button class="btn btn-ghost btn-sm" @click="closeFormModal">キャンセル</button>
                <button class="btn btn-primary btn-sm" :disabled="saving || !form.keyword" @click="saveEntry">
                    <span v-if="saving" class="loading loading-spinner loading-xs"></span>
                    {{ editingEntry ? '更新' : '追加' }}
                </button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop">
            <button>close</button>
        </form>
    </dialog>

    <!-- 削除確認ダイアログ -->
    <dialog ref="deleteModalRef" class="modal">
        <div class="modal-box">
            <h3 class="font-bold text-lg">削除しますか？</h3>
            <p class="py-4">
                <span class="font-mono">{{ deleteTarget?.keyword }}</span> を件名フィルターから削除します。
            </p>
            <div class="modal-action">
                <button class="btn btn-sm" @click="closeDeleteModal">キャンセル</button>
                <button class="btn btn-error btn-sm" :disabled="deleting" @click="executeDelete">
                    <span v-if="deleting" class="loading loading-spinner loading-xs"></span>
                    削除
                </button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop">
            <button>close</button>
        </form>
    </dialog>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import type { SubjectFilter } from "../../../types/mail";
import * as mailApi from "../../api/mail";

const filters = ref<SubjectFilter[]>([]);
const loading = ref(false);
const saving = ref(false);
const deleting = ref(false);

const formModalRef = ref<HTMLDialogElement | null>(null);
const deleteModalRef = ref<HTMLDialogElement | null>(null);
const editingEntry = ref<SubjectFilter | null>(null);
const deleteTarget = ref<SubjectFilter | null>(null);

const form = reactive({ keyword: "", memo: "" });

const fetchFilters = async () => {
    loading.value = true;
    try {
        filters.value = await mailApi.getSubjectFilters();
    } finally {
        loading.value = false;
    }
};

const openAddModal = () => {
    editingEntry.value = null;
    form.keyword = "";
    form.memo = "";
    formModalRef.value?.showModal();
};

const openEditModal = (entry: SubjectFilter) => {
    editingEntry.value = entry;
    form.keyword = entry.keyword;
    form.memo = entry.memo ?? "";
    formModalRef.value?.showModal();
};

const closeFormModal = () => {
    formModalRef.value?.close();
};

const saveEntry = async () => {
    if (!form.keyword) return;
    saving.value = true;
    try {
        const payload = { keyword: form.keyword, memo: form.memo || null };
        if (editingEntry.value) {
            await mailApi.updateSubjectFilter(editingEntry.value.id, payload);
        } else {
            await mailApi.createSubjectFilter(payload);
        }
        closeFormModal();
        await fetchFilters();
    } finally {
        saving.value = false;
    }
};

const confirmDelete = (entry: SubjectFilter) => {
    deleteTarget.value = entry;
    deleteModalRef.value?.showModal();
};

const closeDeleteModal = () => {
    deleteModalRef.value?.close();
};

const executeDelete = async () => {
    if (!deleteTarget.value) return;
    deleting.value = true;
    try {
        await mailApi.deleteSubjectFilter(deleteTarget.value.id);
        closeDeleteModal();
        await fetchFilters();
    } finally {
        deleting.value = false;
    }
};

onMounted(fetchFilters);
</script>
