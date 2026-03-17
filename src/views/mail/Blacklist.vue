<template>
    <div class="space-y-4 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center justify-between">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined text-primary">block</span>
                Mail Blacklist
            </h1>
            <button class="btn btn-primary btn-sm gap-1" @click="openAddModal">
                <span class="material-symbols-outlined text-sm">add</span>
                追加
            </button>
        </div>

        <!-- 説明 -->
        <p class="text-sm text-base-content/60">
            登録されたメールアドレスからのメールは通知をスキップします。
        </p>

        <!-- ローディング -->
        <div v-if="loading" class="flex justify-center py-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <!-- 空状態 -->
        <div v-else-if="blacklist.length === 0"
            class="text-center text-base-content/50 py-12">
            <span class="material-symbols-outlined text-5xl block mb-2">inbox</span>
            ブラックリストに登録されたメールアドレスはありません
        </div>

        <!-- リスト -->
        <div v-else class="space-y-2">
            <div v-for="entry in blacklist" :key="entry.id"
                class="card bg-base-100 shadow border border-base-200">
                <div class="card-body p-4 flex flex-row items-center justify-between gap-2">
                    <div class="min-w-0 flex-1">
                        <p class="font-mono font-semibold truncate">{{ entry.email }}</p>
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
                {{ editingEntry ? 'メールアドレスを編集' : 'メールアドレスを追加' }}
            </h3>
            <div class="space-y-3">
                <label class="form-control w-full">
                    <div class="label py-1">
                        <span class="label-text">メールアドレス <span class="text-error">*</span></span>
                    </div>
                    <input v-model="form.email" type="email" class="input input-bordered input-sm w-full"
                        placeholder="example@example.com" />
                </label>
                <label class="form-control w-full">
                    <div class="label py-1">
                        <span class="label-text">メモ</span>
                    </div>
                    <input v-model="form.memo" type="text" class="input input-bordered input-sm w-full"
                        placeholder="任意メモ" />
                </label>
            </div>
            <div class="modal-action">
                <button class="btn btn-ghost btn-sm" @click="closeFormModal">キャンセル</button>
                <button class="btn btn-primary btn-sm" :disabled="saving || !form.email"
                    @click="saveEntry">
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
                <span class="font-mono">{{ deleteTarget?.email }}</span> をブラックリストから削除します。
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
import { ref, onMounted, reactive } from "vue";
import type { MailBlacklist } from "../../../types/mail";
import * as mailApi from "../../api/mail";

const blacklist = ref<MailBlacklist[]>([]);
const loading = ref(false);
const saving = ref(false);
const deleting = ref(false);

const formModalRef = ref<HTMLDialogElement | null>(null);
const deleteModalRef = ref<HTMLDialogElement | null>(null);
const editingEntry = ref<MailBlacklist | null>(null);
const deleteTarget = ref<MailBlacklist | null>(null);

const form = reactive({ email: "", memo: "" });

const fetchBlacklist = async () => {
    loading.value = true;
    try {
        blacklist.value = await mailApi.getMailBlacklist();
    } finally {
        loading.value = false;
    }
};

const openAddModal = () => {
    editingEntry.value = null;
    form.email = "";
    form.memo = "";
    formModalRef.value?.showModal();
};

const openEditModal = (entry: MailBlacklist) => {
    editingEntry.value = entry;
    form.email = entry.email;
    form.memo = entry.memo ?? "";
    formModalRef.value?.showModal();
};

const closeFormModal = () => {
    formModalRef.value?.close();
};

const saveEntry = async () => {
    if (!form.email) return;
    saving.value = true;
    try {
        const payload = { email: form.email, memo: form.memo || null };
        if (editingEntry.value) {
            await mailApi.updateMailBlacklist(editingEntry.value.id, payload);
        } else {
            await mailApi.createMailBlacklist(payload);
        }
        closeFormModal();
        await fetchBlacklist();
    } finally {
        saving.value = false;
    }
};

const confirmDelete = (entry: MailBlacklist) => {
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
        await mailApi.deleteMailBlacklist(deleteTarget.value.id);
        closeDeleteModal();
        await fetchBlacklist();
    } finally {
        deleting.value = false;
    }
};

onMounted(fetchBlacklist);
</script>
