<template>
    <div class="space-y-6 pb-20">
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/anniversary" class="btn btn-ghost btn-circle btn-sm">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined">celebration</span> Input Anniversary
            </h1>
        </div>

        <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
            <div class="card-body space-y-4">

                <!-- 日付 -->
                <div class="w-full">
                    <label class="label block mb-1"><span class="">日付</span></label>
                    <input type="date" v-model="form.date" class="input w-full" />
                </div>

                <!-- 名前 -->
                <div class="w-full">
                    <label class="label block mb-1"><span class="">記念日の名前</span></label>
                    <input type="text" v-model="form.name" class="input w-full" placeholder="例）結婚記念日、出会い記念日" />
                </div>

                <!-- ジャンル選択・追加 -->
                <div class="w-full">
                    <label class="label block mb-1"><span class="">ジャンル</span></label>
                    <AutocompleteSelect :options="allGenres" v-model="selectedGenres" :multiple="true"
                        placeholder="ジャンルを検索または新規追加..." :onCreate="handleCreateGenre" />
                </div>

                <div class="card-actions justify-end mt-4">
                    <button class="btn btn-primary w-full" @click="save" :disabled="loading || !canSave">
                        <span v-if="loading" class="loading loading-spinner"></span>
                        保存
                    </button>
                </div>
            </div>
        </div>

        <!-- 完了ダイアログ -->
        <dialog id="save_dialog" class="modal">
            <div class="modal-box">
                <h3 class="font-bold text-lg">保存しました！</h3>
                <p class="py-4">続けて登録しますか？</p>
                <div class="modal-action">
                    <button class="btn" @click="goToTop">TOPに戻る</button>
                    <button class="btn btn-primary" @click="continueInput">続けて登録</button>
                </div>
            </div>
        </dialog>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";
import * as anniversaryApi from "../../api/anniversary";
import { toJSTDateString } from "../../utils/date";
import type { Genres } from "../../../types/anniversary";

const router = useRouter();
const loading = ref(false);

const form = ref({
    date: toJSTDateString(),
    name: "",
});

// ジャンル関連
const allGenres = ref<Genres[]>([]);
const selectedGenres = ref<Genres[]>([]);

// 新規ジャンルを作成してリストに追加
const handleCreateGenre = async (name: string): Promise<Genres> => {
    const created = await anniversaryApi.createGenre({ name });
    allGenres.value.push(created);
    return created;
};

const canSave = computed(
    () => form.value.date.trim() !== "" && form.value.name.trim() !== "",
);

const save = async () => {
    if (!canSave.value) return;
    loading.value = true;
    try {
        // 記念日を登録
        const created = await anniversaryApi.createDay({
            date: form.value.date,
            name: form.value.name,
        });

        // ジャンルを紐付け
        for (const genre of selectedGenres.value) {
            await anniversaryApi.createDayGenre({
                day_id: created.id,
                genre_id: genre.id,
            });
        }

        const dialog = document.getElementById("save_dialog") as HTMLDialogElement;
        dialog?.showModal();
    } catch (e) {
        console.error(e);
    } finally {
        loading.value = false;
    }
};

const resetForm = () => {
    form.value = {
        date: toJSTDateString(),
        name: "",
    };
    selectedGenres.value = [];
};

const goToTop = () => {
    const dialog = document.getElementById("save_dialog") as HTMLDialogElement;
    dialog?.close();
    router.push("/anniversary");
};

const continueInput = () => {
    const dialog = document.getElementById("save_dialog") as HTMLDialogElement;
    dialog?.close();
    resetForm();
};

onMounted(async () => {
    try {
        allGenres.value = await anniversaryApi.getGenres();
    } catch (e) {
        console.error(e);
    }
});
</script>
