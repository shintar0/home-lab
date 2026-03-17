<template>
    <div class="space-y-6 pb-20">
        <!-- Header -->
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/growth" class="btn btn-ghost btn-circle btn-sm">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined">manage_accounts</span> Children
            </h1>
            <button class="btn btn-primary btn-sm" @click="openAddModal">
                <span class="material-symbols-outlined text-sm">add</span> 追加
            </button>
        </div>

        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <div v-else-if="children.length === 0" class="text-center py-10">
            <p class="text-base-content/60">子供が登録されていません</p>
        </div>

        <!-- 子供リスト -->
        <div v-else class="space-y-3">
            <div v-for="child in children" :key="child.id" class="card bg-base-100 shadow border border-base-200">
                <div class="card-body p-4 flex flex-row items-center gap-3">
                    <div class="flex-1">
                        <div class="font-bold text-base">{{ child.name }}</div>
                        <div class="text-sm text-base-content/60 mt-0.5 space-y-0.5">
                            <div>{{ child.sex === 'male' ? '男の子' : '女の子' }}</div>
                            <div>{{ formatDate(child.birth_date) }} 生まれ</div>
                        </div>
                    </div>
                    <div class="flex gap-1 shrink-0">
                        <button class="btn btn-ghost btn-sm btn-circle" @click="openEditModal(child)">
                            <span class="material-symbols-outlined text-sm">edit</span>
                        </button>
                        <button class="btn btn-ghost btn-sm btn-circle text-error" :disabled="deletingId === child.id"
                            @click="deleteChild(child)">
                            <span v-if="deletingId === child.id" class="loading loading-spinner loading-xs"></span>
                            <span v-else class="material-symbols-outlined text-sm">delete</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- 追加・編集モーダル -->
        <dialog id="child_modal" class="modal">
            <div class="modal-box">
                <h3 class="font-bold text-lg">{{ editMode ? '子供情報を編集' : '子供を追加' }}</h3>
                <div class="form-control w-full mt-4">
                    <label class="label"><span class="label-text">名前</span></label>
                    <input type="text" v-model="form.name" class="input input-bordered w-full" />
                </div>
                <div class="form-control w-full mt-2">
                    <label class="label"><span class="label-text">性別</span></label>
                    <select class="select select-bordered w-full" v-model="form.sex">
                        <option value="male">男の子</option>
                        <option value="female">女の子</option>
                    </select>
                </div>
                <div class="form-control w-full mt-2">
                    <label class="label"><span class="label-text">生年月日</span></label>
                    <input type="date" v-model="form.birth_date" class="input input-bordered w-full" />
                </div>
                <div class="modal-action">
                    <form method="dialog">
                        <button class="btn">キャンセル</button>
                    </form>
                    <button class="btn btn-primary" @click="saveChild" :disabled="saving">
                        <span v-if="saving" class="loading loading-spinner"></span>
                        {{ editMode ? '更新' : '保存' }}
                    </button>
                </div>
            </div>
        </dialog>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import { toJSTDateString } from "../../utils/date";
import * as growthApi from "../../api/growth";
import type { Children } from "../../../types/growth";

const loading = ref(true);
const children = ref<Children[]>([]);
const saving = ref(false);
const deletingId = ref<number | null>(null);
const editMode = ref(false);
const editingId = ref<number | null>(null);
const form = ref({ name: "", birth_date: "", sex: "male" });

const formatDate = (date: string | Date) =>
    new Date(date).toLocaleDateString("ja-JP");

const openAddModal = () => {
    editMode.value = false;
    editingId.value = null;
    form.value = { name: "", birth_date: toJSTDateString(), sex: "male" };
    (document.getElementById("child_modal") as HTMLDialogElement)?.showModal();
};

const openEditModal = (child: Children) => {
    editMode.value = true;
    editingId.value = child.id;
    form.value = {
        name: child.name,
        birth_date: toJSTDateString(new Date(child.birth_date)),
        sex: child.sex,
    };
    (document.getElementById("child_modal") as HTMLDialogElement)?.showModal();
};

const saveChild = async () => {
    if (!form.value.name || !form.value.birth_date) return;
    saving.value = true;
    try {
        if (editMode.value && editingId.value) {
            const updated = await growthApi.updateChild(editingId.value, {
                name: form.value.name,
                birth_date: new Date(form.value.birth_date),
                sex: form.value.sex,
            });
            const idx = children.value.findIndex((c) => c.id === updated.id);
            if (idx >= 0) children.value[idx] = updated;
        } else {
            const created = await growthApi.createChild({
                name: form.value.name,
                birth_date: new Date(form.value.birth_date),
                sex: form.value.sex,
            });
            children.value.push(created);
        }
        (document.getElementById("child_modal") as HTMLDialogElement)?.close();
    } catch (e) {
        console.error(e);
        alert("保存に失敗しました");
    } finally {
        saving.value = false;
    }
};

const deleteChild = async (child: Children) => {
    if (!confirm(`${child.name}を削除しますか？`)) return;
    deletingId.value = child.id;
    try {
        await growthApi.deleteChild(child.id);
        children.value = children.value.filter((c) => c.id !== child.id);
    } catch (e) {
        console.error(e);
        alert("削除に失敗しました");
    } finally {
        deletingId.value = null;
    }
};

onMounted(async () => {
    try {
        children.value = await growthApi.getChildren();
    } catch (e) {
        console.error(e);
    } finally {
        loading.value = false;
    }
});
</script>
