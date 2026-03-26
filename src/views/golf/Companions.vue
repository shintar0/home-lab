<template>
    <div class="space-y-6 pb-20">
        <!-- ヘッダー -->
        <div class="flex justify-between items-center">
            <div class="flex items-center gap-2">
                <router-link to="/golf" class="btn btn-ghost btn-circle btn-sm" title="ゴルフトップへ戻る">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <h1 class="text-2xl font-bold flex items-center gap-2">
                    <span class="material-symbols-outlined">group</span> Companions
                </h1>
            </div>
            <button class="btn btn-primary btn-sm" @click="openCreateModal">
                <span class="material-symbols-outlined text-sm">add</span> Add
            </button>
        </div>

        <!-- ローディング -->
        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <!-- 同伴者一覧 -->
        <div v-else>
            <div v-if="companions.length === 0" class="text-center text-gray-500 py-16">
                <span class="material-symbols-outlined text-5xl mb-2 block">group</span>
                同伴者がまだ登録されていません
            </div>

            <div v-else class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div v-for="companion in companions" :key="companion.id"
                    class="card bg-base-100 shadow border border-base-200">
                    <div class="card-body p-4 flex flex-row items-center gap-4">
                        <!-- アイコン -->
                        <div class="avatar">
                            <div
                                class="w-12 h-12 rounded-full bg-base-300 flex items-center justify-center overflow-hidden">
                                <img v-if="companion.icon" :src="companion.icon" :alt="companion.name"
                                    class="w-full h-full object-cover" />
                                <span v-else
                                    class="material-symbols-outlined text-2xl text-base-content/40">person</span>
                            </div>
                        </div>
                        <!-- 名前 -->
                        <div class="flex-1 min-w-0">
                            <p class="font-bold truncate">{{ companion.name }}</p>
                        </div>
                        <!-- 操作ボタン -->
                        <div class="flex gap-1 shrink-0">
                            <button class="btn btn-ghost btn-xs" @click="openEditModal(companion)">
                                <span class="material-symbols-outlined text-sm">edit</span>
                            </button>
                            <button class="btn btn-ghost btn-xs text-error" @click="confirmDelete(companion)">
                                <span class="material-symbols-outlined text-sm">delete</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- 登録・編集モーダル -->
        <dialog ref="formModalRef" class="modal">
            <div class="modal-box">
                <h3 class="font-bold text-lg mb-4">
                    {{ editTarget ? "同伴者を編集" : "同伴者を追加" }}
                </h3>
                <form class="space-y-4" @submit.prevent="submitForm">
                    <!-- 名前 -->
                    <div>
                        <label class="label block mb-1">
                            <span>名前 <span class="text-error">*</span></span>
                        </label>
                        <input v-model="form.name" type="text" placeholder="例: 田中さん" class="input w-full" required />
                    </div>

                    <!-- アイコン画像 -->
                    <div>
                        <label class="label block mb-1">
                            <span>アイコン画像</span>
                        </label>
                        <!-- 現在のアイコンプレビュー -->
                        <div v-if="iconPreview" class="flex items-center gap-3 mb-3">
                            <div class="w-16 h-16 rounded-full overflow-hidden border border-base-300">
                                <img :src="iconPreview" alt="プレビュー" class="w-full h-full object-cover" />
                            </div>
                            <button type="button" class="btn btn-ghost btn-xs text-error" @click="clearIcon">
                                <span class="material-symbols-outlined text-sm">delete</span> 削除
                            </button>
                        </div>
                        <input ref="fileInputRef" type="file" accept="image/*" class="file-input w-full"
                            @change="onIconFileChange" />
                        <p class="text-xs text-base-content/50 mt-1">選択した画像は幅320pxに縮小してWebPで保存されます</p>
                    </div>

                    <div v-if="formError" class="alert alert-error text-sm py-2">
                        {{ formError }}
                    </div>

                    <div class="modal-action mt-4">
                        <button type="button" class="btn btn-ghost" @click="closeModal">キャンセル</button>
                        <button type="submit" class="btn btn-primary" :disabled="submitting">
                            <span v-if="submitting" class="loading loading-spinner loading-xs"></span>
                            {{ editTarget ? "更新" : "追加" }}
                        </button>
                    </div>
                </form>
            </div>
            <form method="dialog" class="modal-backdrop">
                <button>close</button>
            </form>
        </dialog>

        <!-- 削除確認モーダル -->
        <dialog ref="deleteModalRef" class="modal">
            <div class="modal-box">
                <h3 class="font-bold text-lg">削除確認</h3>
                <p class="py-4">
                    「<span class="font-bold">{{ deleteTarget?.name }}</span>」を削除しますか？<br />
                    <span class="text-sm text-base-content/60">紐づくラウンドからも自動的に外れます。</span>
                </p>
                <div class="modal-action">
                    <button class="btn btn-ghost" @click="closeDeleteModal">キャンセル</button>
                    <button class="btn btn-error" :disabled="submitting" @click="executeDelete">
                        <span v-if="submitting" class="loading loading-spinner loading-xs"></span>
                        削除
                    </button>
                </div>
            </div>
            <form method="dialog" class="modal-backdrop">
                <button>close</button>
            </form>
        </dialog>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import * as golfApi from "../../api/golf";
import type { Companion } from "../../../types/golf";

const loading = ref(true);
const companions = ref<Companion[]>([]);
const submitting = ref(false);
const formError = ref<string | null>(null);

// 登録・編集フォーム
const formModalRef = ref<HTMLDialogElement | null>(null);
const editTarget = ref<Companion | null>(null);
const form = ref({ name: "" });
// アイコンはフォームとは別管理（ファイル選択 or 既存base64）
const iconPreview = ref<string | null>(null);
// 送信時のicon値（nullは削除, undefinedは変更なし扱い）
const pendingIcon = ref<string | null | undefined>(undefined);

// 削除モーダル
const deleteModalRef = ref<HTMLDialogElement | null>(null);
const deleteTarget = ref<Companion | null>(null);

// ファイルinput ref（モーダルオープン時・アイコン削除時にリセットするため）
const fileInputRef = ref<HTMLInputElement | null>(null);

// データ取得
const fetchCompanions = async () => {
    loading.value = true;
    try {
        companions.value = await golfApi.getCompanions();
    } catch (e) {
        console.error(e);
    } finally {
        loading.value = false;
    }
};

// 新規作成モーダルを開く
const openCreateModal = () => {
    editTarget.value = null;
    form.value = { name: "" };
    iconPreview.value = null;
    pendingIcon.value = undefined;
    formError.value = null;
    if (fileInputRef.value) fileInputRef.value.value = "";
    formModalRef.value?.showModal();
};

// 編集モーダルを開く
const openEditModal = (companion: Companion) => {
    editTarget.value = companion;
    form.value = { name: companion.name };
    iconPreview.value = companion.icon ?? null;
    pendingIcon.value = undefined;
    formError.value = null;
    if (fileInputRef.value) fileInputRef.value.value = "";
    formModalRef.value?.showModal();
};

const closeModal = () => {
    formModalRef.value?.close();
};

// アイコン画像ファイルが選択されたとき、幅320pxのWebP base64に変換する
const onIconFileChange = (e: Event) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
        const src = ev.target?.result as string;
        // Canvasで320px幅にリサイズしてWebPとして出力
        const img = new Image();
        img.onload = () => {
            const MAX_WIDTH = 320;
            const scale = Math.min(1, MAX_WIDTH / img.width);
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext("2d");
            if (!ctx) return;
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            // quality 0.6 のWebPでbase64化
            const base64 = canvas.toDataURL("image/webp", 0.6);
            iconPreview.value = base64;
            pendingIcon.value = base64;
        };
        img.src = src;
    };
    reader.readAsDataURL(file);
};

// アイコンを削除
const clearIcon = () => {
    iconPreview.value = null;
    pendingIcon.value = null;
    if (fileInputRef.value) fileInputRef.value.value = "";
};

// フォーム送信
const submitForm = async () => {
    submitting.value = true;
    formError.value = null;
    try {
        // pendingIconがundefinedの場合は既存のアイコンを維持する
        const icon = pendingIcon.value !== undefined
            ? pendingIcon.value
            : (editTarget.value?.icon ?? null);

        const payload = { name: form.value.name, icon };
        if (editTarget.value) {
            await golfApi.updateCompanion(editTarget.value.id, payload);
        } else {
            await golfApi.createCompanion(payload);
        }
        closeModal();
        await fetchCompanions();
    } catch (e) {
        formError.value = "保存に失敗しました。入力内容を確認してください。";
        console.error(e);
    } finally {
        submitting.value = false;
    }
};

// 削除確認モーダルを開く
const confirmDelete = (companion: Companion) => {
    deleteTarget.value = companion;
    deleteModalRef.value?.showModal();
};

const closeDeleteModal = () => {
    deleteModalRef.value?.close();
};

// 削除実行
const executeDelete = async () => {
    if (!deleteTarget.value) return;
    submitting.value = true;
    try {
        await golfApi.deleteCompanion(deleteTarget.value.id);
        closeDeleteModal();
        await fetchCompanions();
    } catch (e) {
        console.error(e);
    } finally {
        submitting.value = false;
    }
};

onMounted(() => {
    fetchCompanions();
});
</script>
