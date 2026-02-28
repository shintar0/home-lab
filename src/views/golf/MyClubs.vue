<template>
    <div class="space-y-6 pb-20">
        <!-- ヘッダー -->
        <div class="flex justify-between items-center">
            <div class="flex items-center gap-2">
                <router-link to="/golf" class="btn btn-ghost btn-circle btn-sm" title="ゴルフトップへ戻る">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <h1 class="text-2xl font-bold flex items-center gap-2">
                    <span class="material-symbols-outlined">sports_golf</span> マイクラブセット
                </h1>
            </div>
            <button class="btn btn-primary btn-sm" @click="openCreateModal">
                <span class="material-symbols-outlined text-sm">add</span> 追加
            </button>
        </div>

        <!-- ローディング -->
        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <!-- クラブ一覧 -->
        <div v-else>
            <div v-if="clubs.length === 0" class="text-center text-gray-500 py-16">
                <span class="material-symbols-outlined text-5xl mb-2 block">sports_golf</span>
                クラブがまだ登録されていません
            </div>

            <div v-else class="overflow-x-auto">
                <table class="table table-zebra w-full">
                    <thead>
                        <tr>
                            <th>番手</th>
                            <th>表示名</th>
                            <th>製品名</th>
                            <th>ロフト角</th>
                            <th class="text-right">操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="club in clubs" :key="club.id">
                            <td class="font-mono font-bold text-primary">{{ club.club_number }}</td>
                            <td>{{ club.name }}</td>
                            <td class="text-gray-500">{{ club.product_name ?? "—" }}</td>
                            <td>{{ club.loft_angle != null ? `${club.loft_angle}°` : "—" }}</td>
                            <td class="text-right">
                                <div class="flex gap-1 justify-end">
                                    <button class="btn btn-ghost btn-xs" @click="openEditModal(club)">
                                        <span class="material-symbols-outlined text-sm">edit</span>
                                    </button>
                                    <button class="btn btn-ghost btn-xs text-error" @click="confirmDelete(club)">
                                        <span class="material-symbols-outlined text-sm">delete</span>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <!-- 登録・編集モーダル -->
        <dialog ref="formModalRef" class="modal">
            <div class="modal-box">
                <h3 class="font-bold text-lg mb-4">
                    {{ editTarget ? "クラブを編集" : "クラブを追加" }}
                </h3>
                <form class="space-y-4" @submit.prevent="submitForm">
                    <!-- 番手 -->
                    <div class="form-control">
                        <label class="label">
                            <span class="label-text">番手 <span class="text-error">*</span></span>
                        </label>
                        <input v-model="form.club_number" type="text" placeholder="例: 1W, 5I, SW, LW"
                            class="input input-bordered w-full" required />
                    </div>
                    <!-- 表示名 -->
                    <div class="form-control">
                        <label class="label">
                            <span class="label-text">表示名 <span class="text-error">*</span></span>
                        </label>
                        <input v-model="form.name" type="text" placeholder="例: ドライバー, 7番アイアン"
                            class="input input-bordered w-full" required />
                    </div>
                    <!-- 製品名 -->
                    <div class="form-control">
                        <label class="label">
                            <span class="label-text">製品名</span>
                        </label>
                        <input v-model="form.product_name" type="text" placeholder="例: AiSmoke, Vokey SM10"
                            class="input input-bordered w-full" />
                    </div>
                    <!-- ロフト角 -->
                    <div class="form-control">
                        <label class="label">
                            <span class="label-text">ロフト角 (°)</span>
                        </label>
                        <input v-model.number="form.loft_angle" type="number" step="0.5" min="0" max="90"
                            placeholder="例: 10.5, 48.0" class="input input-bordered w-full" />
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
                    「<span class="font-bold">{{ deleteTarget?.name }}</span> ({{ deleteTarget?.club_number }})」を削除しますか？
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
import type { MyClubs } from "../../../types/golf";

const loading = ref(true);
const clubs = ref<MyClubs[]>([]);
const submitting = ref(false);
const formError = ref<string | null>(null);

// 登録・編集フォーム
const formModalRef = ref<HTMLDialogElement | null>(null);
const editTarget = ref<MyClubs | null>(null);
const form = ref({
    name: "",
    product_name: "",
    club_number: "",
    loft_angle: null as number | null,
});

// 削除モーダル
const deleteModalRef = ref<HTMLDialogElement | null>(null);
const deleteTarget = ref<MyClubs | null>(null);

// データ取得
const fetchClubs = async () => {
    loading.value = true;
    try {
        clubs.value = await golfApi.getMyClubs();
    } catch (e) {
        console.error(e);
    } finally {
        loading.value = false;
    }
};

// 新規作成モーダルを開く
const openCreateModal = () => {
    editTarget.value = null;
    form.value = { name: "", product_name: "", club_number: "", loft_angle: null };
    formError.value = null;
    formModalRef.value?.showModal();
};

// 編集モーダルを開く
const openEditModal = (club: MyClubs) => {
    editTarget.value = club;
    form.value = {
        name: club.name,
        product_name: club.product_name ?? "",
        club_number: club.club_number,
        loft_angle: club.loft_angle ?? null,
    };
    formError.value = null;
    formModalRef.value?.showModal();
};

const closeModal = () => {
    formModalRef.value?.close();
};

// フォーム送信
const submitForm = async () => {
    submitting.value = true;
    formError.value = null;
    try {
        const payload = {
            name: form.value.name,
            product_name: form.value.product_name || null,
            club_number: form.value.club_number,
            loft_angle: form.value.loft_angle ?? null,
        };
        if (editTarget.value) {
            await golfApi.updateMyClub(editTarget.value.id, payload);
        } else {
            await golfApi.createMyClub(payload);
        }
        closeModal();
        await fetchClubs();
    } catch (e) {
        formError.value = "保存に失敗しました。入力内容を確認してください。";
        console.error(e);
    } finally {
        submitting.value = false;
    }
};

// 削除確認モーダルを開く
const confirmDelete = (club: MyClubs) => {
    deleteTarget.value = club;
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
        await golfApi.deleteMyClub(deleteTarget.value.id);
        closeDeleteModal();
        await fetchClubs();
    } catch (e) {
        console.error(e);
    } finally {
        submitting.value = false;
    }
};

onMounted(() => {
    fetchClubs();
});
</script>
