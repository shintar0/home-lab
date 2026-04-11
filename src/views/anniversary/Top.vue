<template>
    <div class="space-y-6 pb-20">
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined">celebration</span> Anniversary
            </h1>
            <router-link to="/anniversary/input" class="btn btn-primary btn-sm">
                <span class="material-symbols-outlined">add</span> 追加
            </router-link>
        </div>

        <!-- カレンダーナビゲーション -->
        <div class="flex items-center justify-between">
            <button class="btn btn-ghost btn-sm" @click="shiftMonth(-1)">
                <span class="material-symbols-outlined">chevron_left</span>
            </button>
            <span class="text-lg font-semibold">{{ currentYear }}年 {{ currentMonth }}月</span>
            <button class="btn btn-ghost btn-sm" @click="shiftMonth(1)">
                <span class="material-symbols-outlined">chevron_right</span>
            </button>
        </div>

        <!-- カレンダー -->
        <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
            <div class="card-body p-3">
                <!-- 曜日ヘッダー -->
                <div class="grid grid-cols-7 mb-1 text-center">
                    <div v-for="dow in ['日', '月', '火', '水', '木', '金', '土']" :key="dow"
                        class="text-xs font-semibold py-1"
                        :class="{ 'text-red-500': dow === '日', 'text-blue-500': dow === '土' }">
                        {{ dow }}
                    </div>
                </div>
                <!-- 日付グリッド -->
                <div class="grid grid-cols-7 gap-1">
                    <!-- 月初の空白 -->
                    <div v-for="_ in firstDayOfWeek" :key="'empty-' + _"></div>
                    <!-- 各日 -->
                    <div v-for="day in daysInMonth" :key="day"
                        class="aspect-square flex flex-col items-center justify-center rounded-lg text-sm cursor-pointer transition-colors"
                        :class="[
                            isToday(day) ? 'bg-primary text-primary-content font-bold' : 'hover:bg-base-200',
                            hasAnniversary(day) ? 'ring-2 ring-pink-400' : '',
                        ]" @click="selectDay(day)">
                        <span>{{ day }}</span>
                        <!-- 記念日マーカー -->
                        <span v-if="hasAnniversary(day)" class="w-1.5 h-1.5 bg-pink-400 rounded-full mt-0.5"></span>
                    </div>
                </div>
            </div>
        </div>

        <!-- 選択日の記念日 -->
        <div v-if="selectedDay" class="space-y-2">
            <h2 class="text-lg font-semibold">
                {{ currentMonth }}月{{ selectedDay }}日の記念日
            </h2>
            <div v-if="selectedDayAnniversaries.length === 0" class="text-base-content/50 text-sm">
                この日に記念日はありません
            </div>
            <div v-for="item in selectedDayAnniversaries" :key="item.day.id"
                class="card bg-base-100 shadow border border-gray-200 dark:border-gray-700">
                <div class="card-body p-3 flex flex-row items-start justify-between gap-2">
                    <div class="flex gap-2 items-start min-w-0">
                        <!-- event_type アイコン -->
                        <span class="material-symbols-outlined text-lg mt-0.5 shrink-0"
                            :class="item.day.event_type === 'memory' ? 'text-blue-400' : 'text-pink-400'">
                            {{ item.day.event_type === 'memory' ? 'photo_album' : 'celebration' }}
                        </span>
                        <div class="min-w-0">
                            <div class="flex items-center gap-1 flex-wrap">
                                <p class="font-semibold">{{ item.day.name }}</p>
                                <!-- 繰り返しアイコン -->
                                <span v-if="(item.day.repeat_type ?? 'yearly') !== 'none'"
                                    class="material-symbols-outlined text-sm text-base-content/40">autorenew</span>
                            </div>
                            <!-- 何年目表示 -->
                            <p class="text-xs text-base-content/50">
                                {{ yearsLabel(item.day.date, item.day.event_type) }}
                            </p>
                            <div class="flex gap-1 mt-1 flex-wrap">
                                <span v-for="g in item.genres" :key="g.id"
                                    class="badge badge-soft badge-secondary text-xs">{{ g.name }}</span>
                            </div>
                            <p v-if="item.day.memo" class="text-xs text-base-content/60 mt-1 truncate">{{ item.day.memo }}</p>
                        </div>
                    </div>
                    <div class="flex gap-1 shrink-0">
                        <button class="btn btn-ghost btn-xs" @click="openEditModal(item)">
                            <span class="material-symbols-outlined text-sm">edit</span>
                        </button>
                        <button class="btn btn-ghost btn-xs text-error" @click="confirmDelete(item)">
                            <span class="material-symbols-outlined text-sm">delete</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- 今月の記念日リスト -->
        <div class="space-y-2">
            <h2 class="text-lg font-semibold">{{ currentMonth }}月の記念日</h2>
            <div v-if="loading" class="space-y-2">
                <div class="skeleton h-14 w-full" v-for="i in 3" :key="i"></div>
            </div>
            <div v-else-if="monthAnniversaries.length === 0" class="text-base-content/50 text-sm">
                今月は記念日の登録がありません
            </div>
            <div v-for="item in monthAnniversaries" :key="item.day.id"
                class="card bg-base-100 shadow border border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-base-200 transition-colors"
                @click="selectDay(new Date(item.day.date).getDate())">
                <div class="card-body p-3 flex flex-row items-start justify-between gap-2">
                    <div class="flex gap-2 items-start min-w-0">
                        <!-- event_type アイコン -->
                        <span class="material-symbols-outlined text-lg mt-0.5 shrink-0"
                            :class="item.day.event_type === 'memory' ? 'text-blue-400' : 'text-pink-400'">
                            {{ item.day.event_type === 'memory' ? 'photo_album' : 'celebration' }}
                        </span>
                        <div class="min-w-0">
                            <p class="text-sm text-base-content/60">
                                {{ formatDateLabel(item.day.date) }}
                            </p>
                            <div class="flex items-center gap-1 flex-wrap">
                                <p class="font-semibold">{{ item.day.name }}</p>
                                <span v-if="(item.day.repeat_type ?? 'yearly') !== 'none'"
                                    class="material-symbols-outlined text-sm text-base-content/40">autorenew</span>
                            </div>
                            <p class="text-xs text-base-content/50">
                                {{ yearsLabel(item.day.date, item.day.event_type) }}
                            </p>
                            <div class="flex gap-1 mt-1 flex-wrap">
                                <span v-for="g in item.genres" :key="g.id"
                                    class="badge badge-soft badge-secondary text-xs">{{ g.name }}</span>
                            </div>
                            <p v-if="item.day.memo" class="text-xs text-base-content/60 mt-1 truncate">{{ item.day.memo }}</p>
                        </div>
                    </div>
                    <button class="btn btn-ghost btn-xs shrink-0" @click.stop="openEditModal(item)">
                        <span class="material-symbols-outlined text-sm">edit</span>
                    </button>
                </div>
            </div>
        </div>

        <!-- 削除確認ダイアログ -->
        <dialog id="delete_dialog" class="modal">
            <div class="modal-box">
                <h3 class="font-bold text-lg">削除しますか？</h3>
                <p class="py-4">「{{ deleteTarget?.day.name }}」を削除します。</p>
                <div class="modal-action">
                    <button class="btn" @click="closeDeleteDialog">キャンセル</button>
                    <button class="btn btn-error" @click="executeDelete" :disabled="deleting">
                        <span v-if="deleting" class="loading loading-spinner loading-xs"></span>
                        削除
                    </button>
                </div>
            </div>
            <form method="dialog" class="modal-backdrop">
                <button>close</button>
            </form>
        </dialog>
        <!-- 編集モーダル -->
        <dialog ref="editModalRef" class="modal">
            <div class="modal-box max-w-md">
                <h3 class="font-bold text-lg mb-4">記念日を編集</h3>

                <!-- 種別 -->
                <div class="w-full mb-3">
                    <label class="label block mb-1"><span>種別</span></label>
                    <div class="flex gap-2">
                        <button type="button" class="btn btn-sm flex-1"
                            :class="editForm.event_type === 'anniversary' ? 'btn-primary' : 'btn-ghost btn-outline'"
                            @click="editForm.event_type = 'anniversary'">
                            <span class="material-symbols-outlined text-base">celebration</span>
                            記念日
                        </button>
                        <button type="button" class="btn btn-sm flex-1"
                            :class="editForm.event_type === 'memory' ? 'btn-secondary' : 'btn-ghost btn-outline'"
                            @click="editForm.event_type = 'memory'">
                            <span class="material-symbols-outlined text-base">photo_album</span>
                            思い出
                        </button>
                    </div>
                </div>

                <!-- 繰り返し -->
                <div class="w-full mb-3">
                    <label class="label block mb-1"><span>繰り返し</span></label>
                    <select v-model="editForm.repeat_type" class="select select-sm w-full">
                        <option value="yearly">毎年</option>
                        <option value="monthly">毎月</option>
                        <option value="none">繰り返しなし</option>
                    </select>
                </div>

                <!-- 開始日 -->
                <div class="w-full mb-3">
                    <label class="label block mb-1"><span>開始日</span></label>
                    <input type="date" v-model="editForm.date" class="input input-sm w-full" />
                </div>

                <!-- 終了日 -->
                <div class="w-full mb-3">
                    <label class="label block mb-1">
                        <span>終了日</span>
                        <span class="text-xs text-base-content/50 ml-1">（任意）</span>
                    </label>
                    <input type="date" v-model="editForm.end_date" class="input input-sm w-full"
                        :min="editForm.date" />
                </div>

                <!-- 名前 -->
                <div class="w-full mb-3">
                    <label class="label block mb-1"><span>名前</span></label>
                    <input type="text" v-model="editForm.name" class="input input-sm w-full"
                        placeholder="例）結婚記念日、鹿児島旅行" @keydown.enter="executeEdit" />
                </div>

                <!-- メモ -->
                <div class="w-full mb-3">
                    <label class="label block mb-1">
                        <span>メモ</span>
                        <span class="text-xs text-base-content/50 ml-1">（任意）</span>
                    </label>
                    <textarea v-model="editForm.memo" class="textarea textarea-sm w-full" rows="2" />
                </div>

                <!-- ジャンル -->
                <div class="w-full mb-3">
                    <label class="label block mb-1"><span>ジャンル</span></label>
                    <AutocompleteSelect :options="allGenres" v-model="editForm.selectedGenres" :multiple="true"
                        placeholder="ジャンルを検索または新規追加..." :onCreate="handleCreateGenre" />
                </div>

                <div class="modal-action">
                    <button class="btn btn-ghost" @click="closeEditModal">キャンセル</button>
                    <button class="btn btn-primary" :disabled="!editForm.name.trim() || !editForm.date || saving"
                        @click="executeEdit">
                        <span v-if="saving" class="loading loading-spinner loading-xs"></span>
                        保存
                    </button>
                </div>
            </div>
            <form method="dialog" class="modal-backdrop"><button @click="closeEditModal">close</button></form>
        </dialog>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import * as anniversaryApi from "../../api/anniversary";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";
import type { DayGenres, DayWithGenres, Genres } from "../../../types/anniversary";

const loading = ref(true);
const saving = ref(false);
const monthAnniversaries = ref<DayWithGenres[]>([]);
const allGenres = ref<Genres[]>([]);
const today = new Date();
const currentYear = ref(today.getFullYear());
const currentMonth = ref(today.getMonth() + 1);
const selectedDay = ref<number | null>(null);
const deleteTarget = ref<DayWithGenres | null>(null);
const deleting = ref(false);

// 月の最初の曜日（0=日曜, 1=月曜...）
const firstDayOfWeek = computed(() => {
    const d = new Date(currentYear.value, currentMonth.value - 1, 1);
    return d.getDay();
});

// 月の日数
const daysInMonth = computed(() => {
    return new Date(currentYear.value, currentMonth.value, 0).getDate();
});

// 今日かどうかの判定
const isToday = (day: number) => {
    return (
        today.getFullYear() === currentYear.value &&
        today.getMonth() + 1 === currentMonth.value &&
        today.getDate() === day
    );
};

// 記念日がある日かどうかの判定
const hasAnniversary = (day: number) => {
    return monthAnniversaries.value.some(
        (item) => new Date(item.day.date).getDate() === day,
    );
};

// 選択日の記念日
const selectedDayAnniversaries = computed(() => {
    if (!selectedDay.value) return [];
    return monthAnniversaries.value.filter(
        (item) => new Date(item.day.date).getDate() === selectedDay.value,
    );
});

// 日付ラベルのフォーマット（MM月DD日）
const formatDateLabel = (dateStr: string): string => {
    const d = new Date(dateStr);
    const m = d.getMonth() + 1;
    const day = d.getDate();
    return `${m}月${day}日`;
};

// 「何年目」ラベルを返す（表示中の年と元の年の差分から算出）
const yearsLabel = (dateStr: string, eventType: string | null | undefined): string => {
    const originalYear = new Date(dateStr).getFullYear();
    const elapsed = currentYear.value - originalYear;
    if (elapsed <= 0) return "";
    if (eventType === "memory") return `${elapsed}年前の出来事`;
    return `${elapsed}周年`;
};

const selectDay = (day: number) => {
    if (selectedDay.value === day) {
        selectedDay.value = null;
    } else {
        selectedDay.value = day;
    }
};

const shiftMonth = (delta: number) => {
    const date = new Date(currentYear.value, currentMonth.value - 1 + delta, 1);
    currentYear.value = date.getFullYear();
    currentMonth.value = date.getMonth() + 1;
    selectedDay.value = null;
    fetchData();
};

const fetchData = async () => {
    loading.value = true;
    try {
        monthAnniversaries.value = await anniversaryApi.getDaysByMonth(
            currentMonth.value,
            currentYear.value,
        );
    } catch (e) {
        console.error(e);
    } finally {
        loading.value = false;
    }
};

// ---- ジャンル新規作成コールバック ----
const handleCreateGenre = async (name: string): Promise<Genres> => {
    const created = await anniversaryApi.createGenre({ name });
    allGenres.value = [...allGenres.value, created].sort((a, b) => a.name.localeCompare(b.name));
    return created;
};

// ---- 編集 ----
const editModalRef = ref<HTMLDialogElement | null>(null);
const editTarget = ref<DayWithGenres | null>(null);
// 編集前のジャンル紐付け（差分更新のために junction table の id を保持）
const originalDayGenres = ref<DayGenres[]>([]);

const editForm = reactive({
    date: "",
    end_date: "" as string,
    name: "",
    event_type: "anniversary" as "anniversary" | "memory",
    repeat_type: "yearly" as "yearly" | "monthly" | "none",
    memo: "" as string,
    selectedGenres: [] as Genres[],
});

const openEditModal = async (item: DayWithGenres) => {
    editTarget.value = item;
    editForm.date = item.day.date;
    editForm.end_date = item.day.end_date ?? "";
    editForm.name = item.day.name;
    editForm.event_type = (item.day.event_type ?? "anniversary") as "anniversary" | "memory";
    editForm.repeat_type = (item.day.repeat_type ?? "yearly") as "yearly" | "monthly" | "none";
    editForm.memo = item.day.memo ?? "";
    editForm.selectedGenres = [...item.genres];
    // ジャンル差分更新のために junction table の id を取得しておく
    originalDayGenres.value = await anniversaryApi.getDayGenres(item.day.id);
    editModalRef.value?.showModal();
};

const closeEditModal = () => {
    editModalRef.value?.close();
    editTarget.value = null;
    originalDayGenres.value = [];
};

const executeEdit = async () => {
    if (!editTarget.value || !editForm.name.trim() || !editForm.date) return;
    saving.value = true;
    try {
        // 記念日本体を更新
        await anniversaryApi.updateDay(editTarget.value.day.id, {
            date: editForm.date,
            end_date: editForm.end_date || null,
            name: editForm.name.trim(),
            event_type: editForm.event_type,
            repeat_type: editForm.repeat_type,
            memo: editForm.memo || null,
        });

        // ジャンル差分更新: 削除されたものを remove、追加されたものを attach
        const originalGenreIds = new Set(originalDayGenres.value.map((dg) => dg.genre_id));
        const newGenreIds = new Set(editForm.selectedGenres.map((g) => g.id));

        // 削除: もともとあって今はないジャンル
        for (const dg of originalDayGenres.value) {
            if (!newGenreIds.has(dg.genre_id)) {
                await anniversaryApi.deleteDayGenre(dg.id);
            }
        }
        // 追加: 今あってもともとなかったジャンル
        for (const genre of editForm.selectedGenres) {
            if (!originalGenreIds.has(genre.id)) {
                await anniversaryApi.createDayGenre({
                    day_id: editTarget.value.day.id,
                    genre_id: genre.id,
                });
            }
        }

        closeEditModal();
        await fetchData();
    } catch (e) {
        console.error(e);
    } finally {
        saving.value = false;
    }
};

const confirmDelete = (item: DayWithGenres) => {
    deleteTarget.value = item;
    const dialog = document.getElementById("delete_dialog") as HTMLDialogElement;
    dialog?.showModal();
};

const closeDeleteDialog = () => {
    const dialog = document.getElementById("delete_dialog") as HTMLDialogElement;
    dialog?.close();
    deleteTarget.value = null;
};

const executeDelete = async () => {
    if (!deleteTarget.value) return;
    deleting.value = true;
    try {
        await anniversaryApi.deleteDay(deleteTarget.value.day.id);
        closeDeleteDialog();
        await fetchData();
    } catch (e) {
        console.error(e);
    } finally {
        deleting.value = false;
    }
};

onMounted(async () => {
    [allGenres.value] = await Promise.all([
        anniversaryApi.getGenres(),
    ]);
    await fetchData();
});
</script>
