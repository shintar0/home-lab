<template>
    <div class="space-y-6 pb-20">
        <div class="flex justify-between items-center">
            <div class="flex items-center gap-2">
                <router-link to="/mahjong" class="btn btn-ghost btn-sm btn-square">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <h1 class="text-2xl font-bold">プレーヤー管理</h1>
            </div>
            <button class="btn btn-primary btn-sm" @click="openAddModal">
                <span class="material-symbols-outlined text-sm">add</span> 追加
            </button>
        </div>

        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <div v-else-if="players.length === 0" class="text-center text-gray-500 py-12">
            プレーヤーが登録されていません
        </div>

        <div v-else class="space-y-2">
            <div v-for="player in players" :key="player.id" class="card bg-base-100 shadow border border-base-200">
                <div class="card-body p-4 flex-row items-center gap-4">
                    <!-- カラーバッジ -->
                    <div class="w-6 h-6 rounded-full flex-shrink-0 border border-base-300"
                        :style="{ backgroundColor: player.color }"></div>
                    <div class="flex-1 font-medium">{{ player.name }}</div>
                    <div class="flex gap-1">
                        <button class="btn btn-ghost btn-xs" @click="openEditModal(player)">
                            <span class="material-symbols-outlined text-sm">edit</span>
                        </button>
                        <button class="btn btn-ghost btn-xs text-error" @click="confirmDelete(player)">
                            <span class="material-symbols-outlined text-sm">delete</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- 追加・編集モーダル -->
        <dialog ref="modalRef" class="modal">
            <div class="modal-box">
                <h3 class="font-bold text-lg mb-4">
                    {{ editingPlayer ? 'プレーヤーを編集' : 'プレーヤーを追加' }}
                </h3>
                <div class="space-y-4">
                    <label class="form-control">
                        <div class="label"><span class="label-text">名前</span></div>
                        <input v-model="form.name" type="text" placeholder="プレーヤー名" class="input input-bordered" />
                    </label>
                    <label class="form-control">
                        <div class="label"><span class="label-text">カラー</span></div>
                        <div class="flex items-center gap-3">
                            <input v-model="form.color" type="color"
                                class="w-12 h-10 rounded border border-base-300 cursor-pointer" />
                            <input v-model="form.color" type="text" placeholder="#FF0000"
                                class="input input-bordered flex-1" />
                        </div>
                    </label>
                </div>
                <div class="modal-action">
                    <button class="btn btn-ghost" @click="closeModal">キャンセル</button>
                    <button class="btn btn-primary" :disabled="saving" @click="savePlayer">
                        <span v-if="saving" class="loading loading-spinner loading-sm"></span>
                        保存
                    </button>
                </div>
            </div>
            <form method="dialog" class="modal-backdrop">
                <button @click="closeModal">close</button>
            </form>
        </dialog>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import * as mahjongApi from "../../api/mahjong.js";
import type { Players } from "../../../types/mahjong.js";

const loading = ref(true);
const saving = ref(false);
const players = ref<Players[]>([]);
const editingPlayer = ref<Players | null>(null);
const modalRef = ref<HTMLDialogElement | null>(null);

const form = ref({ name: "", color: "#3B82F6" });

const openAddModal = () => {
    editingPlayer.value = null;
    form.value = { name: "", color: "#3B82F6" };
    modalRef.value?.showModal();
};

const openEditModal = (player: Players) => {
    editingPlayer.value = player;
    form.value = { name: player.name, color: player.color };
    modalRef.value?.showModal();
};

const closeModal = () => {
    modalRef.value?.close();
};

const savePlayer = async () => {
    if (!form.value.name.trim()) return;
    saving.value = true;
    try {
        if (editingPlayer.value) {
            const updated = await mahjongApi.updatePlayer(editingPlayer.value.id, form.value);
            const idx = players.value.findIndex((p) => p.id === updated.id);
            if (idx !== -1) players.value[idx] = updated;
        } else {
            const created = await mahjongApi.createPlayer(form.value);
            players.value.push(created);
        }
        closeModal();
    } finally {
        saving.value = false;
    }
};

const confirmDelete = async (player: Players) => {
    if (!confirm(`「${player.name}」を削除しますか？`)) return;
    await mahjongApi.deletePlayer(player.id);
    players.value = players.value.filter((p) => p.id !== player.id);
};

onMounted(async () => {
    try {
        players.value = await mahjongApi.getPlayers();
    } finally {
        loading.value = false;
    }
});
</script>
