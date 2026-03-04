<template>
    <div class="space-y-6 pb-20">
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/anniversary" class="btn btn-ghost btn-circle btn-sm">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined">celebration</span> 記念日を登録
            </h1>
        </div>

        <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
            <div class="card-body space-y-4">

                <!-- 日付 -->
                <div class="form-control w-full">
                    <label class="label"><span class="label-text">日付</span></label>
                    <input type="date" v-model="form.date" class="input input-bordered w-full" />
                </div>

                <!-- 名前 -->
                <div class="form-control w-full">
                    <label class="label"><span class="label-text">記念日の名前</span></label>
                    <input type="text" v-model="form.name" class="input input-bordered w-full"
                        placeholder="例）結婚記念日、出会い記念日" />
                </div>

                <!-- ジャンル選択・追加 -->
                <div class="form-control w-full">
                    <label class="label"><span class="label-text">ジャンル</span></label>

                    <!-- インクリメンタルサーチ -->
                    <div class="dropdown w-full" :class="{ 'dropdown-open': genreOpen && filteredGenres.length > 0 }">
                        <input type="text" v-model="genreInput" class="input input-bordered w-full"
                            placeholder="ジャンルを検索または新規追加..." @focus="genreOpen = true" @blur="closeGenreDropdown"
                            @keydown.enter.prevent="selectOrAddGenre" />
                        <ul v-if="genreOpen && filteredGenres.length > 0"
                            class="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-full max-h-48 overflow-y-auto">
                            <li v-for="g in filteredGenres" :key="g.id">
                                <a @mousedown="selectGenre(g)">{{ g.name }}</a>
                            </li>
                        </ul>
                    </div>

                    <!-- 選択済みジャンル -->
                    <div class="flex flex-wrap gap-2 mt-2" v-if="selectedGenres.length > 0">
                        <div v-for="g in selectedGenres" :key="g.id" class="badge badge-secondary gap-1 cursor-pointer"
                            @click="removeGenre(g.id)">
                            {{ g.name }}
                            <span class="material-symbols-outlined text-xs">close</span>
                        </div>
                    </div>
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
const genreInput = ref("");
const genreOpen = ref(false);

const filteredGenres = computed(() => {
    const q = genreInput.value.toLowerCase();
    return allGenres.value.filter(
        (g) =>
            g.name.toLowerCase().includes(q) &&
            !selectedGenres.value.some((s) => s.id === g.id),
    );
});

const canSave = computed(
    () => form.value.date.trim() !== "" && form.value.name.trim() !== "",
);

const closeGenreDropdown = () => {
    setTimeout(() => {
        genreOpen.value = false;
    }, 200);
};

const selectGenre = (g: Genres) => {
    if (!selectedGenres.value.some((s) => s.id === g.id)) {
        selectedGenres.value.push(g);
    }
    genreInput.value = "";
    genreOpen.value = false;
};

const selectOrAddGenre = async () => {
    const name = genreInput.value.trim();
    if (!name) return;

    // 既存ジャンルの中から一致するものを探す
    const existing = allGenres.value.find(
        (g) => g.name.toLowerCase() === name.toLowerCase(),
    );
    if (existing) {
        selectGenre(existing);
        return;
    }

    // 新規ジャンルを作成
    try {
        const created = await anniversaryApi.createGenre({ name });
        allGenres.value.push(created);
        selectGenre(created);
    } catch (e) {
        console.error(e);
    }
};

const removeGenre = (id: number) => {
    selectedGenres.value = selectedGenres.value.filter((g) => g.id !== id);
};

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
    genreInput.value = "";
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
