<template>
    <div class="space-y-3 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center justify-between">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/karaoke" class="btn btn-ghost btn-circle btn-sm">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined text-primary">queue_music</span>
                カラオケ
            </h1>
            <RouterLink to="/karaoke/add" class="btn btn-primary btn-sm gap-1">
                <span class="material-symbols-outlined text-base">add</span>
                追加
            </RouterLink>
        </div>

        <!-- ツールバー：並び替え＋絞り込み -->
        <div class="flex items-center gap-2">
            <!-- 並び替え -->
            <select v-model="sortValue" class="select select-xs flex-1">
                <option v-for="opt in sortOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
            </select>
            <!-- 絞り込みボタン -->
            <div class="relative shrink-0">
                <button class="btn btn-ghost btn-sm gap-1" @click="filterModalRef?.showModal()">
                    <span class="material-symbols-outlined text-base">filter_list</span>
                    絞り込み
                </button>
                <span v-if="filterCount > 0"
                    class="badge badge-primary badge-xs absolute -top-1 -right-1 pointer-events-none">
                    {{ filterCount }}
                </span>
            </div>
        </div>

        <!-- 適用中フィルターのサマリー -->
        <div v-if="filterCount > 0" class="flex flex-wrap gap-1 items-center text-xs text-base-content/60">
            <span class="material-symbols-outlined text-xs">filter_alt</span>
            <span v-if="filters.artistIds.length > 0" class="badge badge-xs badge-outline">
                アーティスト: {{ filters.artistIds.length }}件
            </span>
            <span v-if="filters.situationIds.length > 0" class="badge badge-xs badge-outline">
                シーン: {{ filters.situationIds.length }}件
            </span>
            <span v-if="filters.difficulties.length > 0" class="badge badge-xs badge-outline">
                難易度: {{ filters.difficulties.map(difficultyLabel).join("・") }}
            </span>
            <span v-if="filters.proficiencies.length > 0" class="badge badge-xs badge-outline">
                習熟度: {{ filters.proficiencies.map(proficiencyLabel).join("・") }}
            </span>
            <span v-if="filters.hasSung !== null" class="badge badge-xs badge-outline">
                {{ filters.hasSung ? "歌ったことあり" : "歌ったことなし" }}
            </span>
            <span v-if="filters.canSing !== true" class="badge badge-xs badge-outline">
                {{ filters.canSing === false ? "歌えない" : "歌える・歌えない全て" }}
            </span>
            <button class="text-error underline ml-1" @click="clearFilters">クリア</button>
        </div>

        <!-- ローディング -->
        <div v-if="loading" class="flex justify-center py-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <!-- 空状態（データなし） -->
        <div v-else-if="songs.length === 0" class="text-center text-base-content/50 py-12">
            <span class="material-symbols-outlined text-5xl block mb-2">mic_off</span>
            曲がありません
        </div>

        <!-- 空状態（フィルター結果なし） -->
        <div v-else-if="sortedFilteredSongs.length === 0" class="text-center text-base-content/50 py-12">
            <span class="material-symbols-outlined text-5xl block mb-2">search_off</span>
            条件に一致する曲がありません
            <div class="mt-2">
                <button class="btn btn-sm btn-ghost" @click="clearFilters">絞り込みをクリア</button>
            </div>
        </div>

        <!-- 件数表示 + 一覧 -->
        <div v-else class="space-y-2">
            <div v-if="filterCount > 0" class="text-xs text-base-content/50">
                {{ sortedFilteredSongs.length }} / {{ songs.length }} 曲
            </div>
            <div v-for="song in sortedFilteredSongs" :key="song.id"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md transition-shadow">
                <div class="card-body p-3 flex flex-row gap-3 items-start">
                    <!-- サムネイル -->
                    <div
                        class="w-14 h-14 rounded-lg overflow-hidden bg-base-200 shrink-0 flex items-center justify-center">
                        <img v-if="song.thumbnail" :src="song.thumbnail" :alt="song.title"
                            class="w-full h-full object-cover" />
                        <span v-else class="material-symbols-outlined text-base-content/20 text-3xl">music_note</span>
                    </div>

                    <!-- 情報 -->
                    <div class="flex-1 min-w-0">
                        <p class="font-semibold text-sm truncate">{{ song.title }}</p>
                        <p class="text-xs text-base-content/60 truncate">{{ song.artist.name }}</p>
                        <div class="flex flex-wrap gap-1 mt-1">
                            <span class="badge badge-xs" :class="difficultyBadgeClass(song.difficulty)">
                                {{ difficultyLabel(song.difficulty) }}
                            </span>
                            <span class="badge badge-xs" :class="proficiencyBadgeClass(song.proficiency)">
                                {{ proficiencyLabel(song.proficiency) }}
                            </span>
                            <span v-if="song.has_sung" class="badge badge-xs badge-success badge-outline">歌ったことあり</span>
                            <span v-if="!song.can_sing" class="badge badge-xs badge-error badge-outline">歌えない</span>
                        </div>
                        <div v-if="song.situations.length > 0" class="flex flex-wrap gap-1 mt-1">
                            <span v-for="s in song.situations" :key="s.id"
                                class="badge badge-xs badge-primary badge-outline">
                                {{ s.name }}
                            </span>
                        </div>
                    </div>

                    <!-- key_shift表示 -->
                    <div v-if="song.key_shift !== 0" class="shrink-0 flex items-start pt-0.5">
                        <span class="badge badge-xs badge-outline font-mono">
                            {{ song.key_shift === -12 ? '1oct↓' : song.key_shift > 0 ? `Key+${song.key_shift}` : `Key${song.key_shift}` }}
                        </span>
                    </div>

                    <!-- 操作ボタン -->
                    <div class="flex gap-1 shrink-0">
                        <button class="btn btn-ghost btn-xs" title="編集" @click="openEditModal(song)">
                            <span class="material-symbols-outlined text-sm">edit</span>
                        </button>
                        <button class="btn btn-ghost btn-xs text-error" title="削除" @click="openDeleteModal(song)">
                            <span class="material-symbols-outlined text-sm">delete</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- 絞り込みダイアログ -->
    <dialog ref="filterModalRef" class="modal">
        <div class="modal-box max-w-md">
            <div class="flex items-center justify-between mb-4">
                <h3 class="font-bold text-lg">絞り込み</h3>
                <span class="text-sm text-base-content/50">{{ sortedFilteredSongs.length }} 曲</span>
            </div>

            <!-- アーティスト -->
            <div v-if="artistsInSongs.length > 0" class="mb-4">
                <p class="text-sm font-medium mb-2">アーティスト</p>
                <div class="flex flex-wrap gap-1">
                    <button v-for="artist in artistsInSongs" :key="artist.id" class="badge badge-sm cursor-pointer"
                        :class="filters.artistIds.includes(artist.id) ? 'badge-primary' : 'badge-outline'"
                        @click="toggleArrayFilter(filters.artistIds, artist.id)">
                        {{ artist.name }}
                    </button>
                </div>
            </div>

            <!-- シーン -->
            <div v-if="situationsInSongs.length > 0" class="mb-4">
                <p class="text-sm font-medium mb-2">シーン</p>
                <div class="flex flex-wrap gap-1">
                    <button v-for="s in situationsInSongs" :key="s.id" class="badge badge-sm cursor-pointer"
                        :class="filters.situationIds.includes(s.id) ? 'badge-primary' : 'badge-outline'"
                        @click="toggleArrayFilter(filters.situationIds, s.id)">
                        {{ s.name }}
                    </button>
                </div>
            </div>

            <!-- 歌唱難易度 -->
            <div class="mb-4">
                <p class="text-sm font-medium mb-2">歌唱難易度</p>
                <div class="flex gap-2">
                    <button v-for="opt in difficultyOptions" :key="opt.value" class="btn btn-xs"
                        :class="filters.difficulties.includes(opt.value) ? 'btn-primary' : 'btn-outline btn-ghost'"
                        @click="toggleArrayFilter(filters.difficulties, opt.value)">
                        {{ opt.label }}
                    </button>
                </div>
            </div>

            <!-- 習熟度 -->
            <div class="mb-4">
                <p class="text-sm font-medium mb-2">習熟度</p>
                <div class="flex gap-2 flex-wrap">
                    <button v-for="opt in proficiencyOptions" :key="opt.value" class="btn btn-xs"
                        :class="filters.proficiencies.includes(opt.value) ? 'btn-primary' : 'btn-outline btn-ghost'"
                        @click="toggleArrayFilter(filters.proficiencies, opt.value)">
                        {{ opt.label }}
                    </button>
                </div>
            </div>

            <!-- 歌ったことあるか -->
            <div class="mb-4">
                <p class="text-sm font-medium mb-2">歌ったことあるか</p>
                <div class="flex gap-2">
                    <button class="btn btn-xs"
                        :class="filters.hasSung === null ? 'btn-neutral' : 'btn-outline btn-ghost'"
                        @click="filters.hasSung = null">全て</button>
                    <button class="btn btn-xs"
                        :class="filters.hasSung === true ? 'btn-success' : 'btn-outline btn-ghost'"
                        @click="filters.hasSung = filters.hasSung === true ? null : true">あり</button>
                    <button class="btn btn-xs"
                        :class="filters.hasSung === false ? 'btn-warning' : 'btn-outline btn-ghost'"
                        @click="filters.hasSung = filters.hasSung === false ? null : false">なし</button>
                </div>
            </div>

            <!-- 歌えるか -->
            <div class="mb-4">
                <p class="text-sm font-medium mb-2">歌えるか</p>
                <div class="flex gap-2">
                    <button class="btn btn-xs"
                        :class="filters.canSing === null ? 'btn-neutral' : 'btn-outline btn-ghost'"
                        @click="filters.canSing = null">全て</button>
                    <button class="btn btn-xs"
                        :class="filters.canSing === true ? 'btn-success' : 'btn-outline btn-ghost'"
                        @click="filters.canSing = filters.canSing === true ? null : true">歌える</button>
                    <button class="btn btn-xs"
                        :class="filters.canSing === false ? 'btn-error' : 'btn-outline btn-ghost'"
                        @click="filters.canSing = filters.canSing === false ? null : false">歌えない</button>
                </div>
            </div>

            <div class="modal-action">
                <button v-if="filterCount > 0" class="btn btn-ghost btn-sm" @click="clearFilters">
                    クリア
                </button>
                <form method="dialog">
                    <button class="btn btn-primary btn-sm">閉じる</button>
                </form>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>

    <!-- 編集モーダル -->
    <dialog ref="editModalRef" class="modal">
        <div class="modal-box">
            <h3 class="font-bold text-lg mb-4">編集: {{ editTarget?.title }}</h3>

            <!-- 曲名 -->
            <label class="w-full mb-3 block">
                <div class="label block mb-1 py-1"><span>曲名</span></div>
                <input v-model="editForm.title" type="text" class="input input-sm w-full"
                    @keydown.enter="executeEdit" />
            </label>

            <!-- アーティスト（AutoComplete） -->
            <div class="w-full mb-3">
                <div class="label block mb-1 py-1"><span>アーティスト</span></div>
                <AutocompleteSelect :options="allArtists" v-model="editForm.selectedArtist" :multiple="false"
                    placeholder="アーティストを検索または新規作成..." :onCreate="createArtist" />
            </div>

            <!-- 歌唱難易度 -->
            <div class="w-full mb-3">
                <div class="label block mb-1 py-1"><span>歌唱難易度</span></div>
                <div class="flex gap-3">
                    <label v-for="opt in difficultyOptions" :key="opt.value"
                        class="flex items-center gap-1 cursor-pointer">
                        <input type="radio" v-model="editForm.difficulty" :value="opt.value"
                            class="radio radio-sm radio-primary" />
                        <span class="text-sm">{{ opt.label }}</span>
                    </label>
                </div>
            </div>

            <!-- 習熟度 -->
            <div class="w-full mb-3">
                <div class="label block mb-1 py-1"><span>習熟度</span></div>
                <div class="flex gap-3 flex-wrap">
                    <label v-for="opt in proficiencyOptions" :key="opt.value"
                        class="flex items-center gap-1 cursor-pointer">
                        <input type="radio" v-model="editForm.proficiency" :value="opt.value"
                            class="radio radio-sm radio-primary" />
                        <span class="text-sm">{{ opt.label }}</span>
                    </label>
                </div>
            </div>

            <!-- Key -->
            <div class="w-full mb-3">
                <div class="label block mb-1 py-1"><span>Key</span></div>
                <div class="flex items-center gap-2">
                    <button type="button" class="btn btn-sm btn-outline btn-square"
                        :disabled="editForm.key_shift <= -12"
                        @click="editForm.key_shift = Math.max(-12, editForm.key_shift - 1)">-</button>
                    <span class="w-20 text-center text-sm font-mono">
                        {{ editForm.key_shift === 0 ? '原曲キー' : editForm.key_shift === -12 ? '1oct↓' : editForm.key_shift > 0 ? `+${editForm.key_shift}` : String(editForm.key_shift) }}
                    </span>
                    <button type="button" class="btn btn-sm btn-outline btn-square"
                        :disabled="editForm.key_shift >= 12"
                        @click="editForm.key_shift = Math.min(12, editForm.key_shift + 1)">+</button>
                </div>
            </div>

            <!-- 歌ったことがあるか / 歌えるか -->
            <div class="w-full mb-3 space-y-1">
                <label class="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" v-model="editForm.has_sung" class="checkbox checkbox-sm checkbox-primary" />
                    <span class="text-sm">カラオケで歌ったことがある</span>
                </label>
                <!--
                    can_sing は「歌える（true）」がデフォルト。
                    チェックを入れる = 歌えない判定（false）を明示する操作。
                    通常は何もしない → チェックなし = 歌える、という運用を想定。
                -->
                <label class="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" :checked="!editForm.can_sing"
                        @change="editForm.can_sing = !($event.target as HTMLInputElement).checked"
                        class="checkbox checkbox-sm checkbox-error" />
                    <span class="text-sm">歌えない（音域・リズム等の理由で歌えないと判断した場合にチェック）</span>
                </label>
            </div>

            <!-- シチュエーション -->
            <div class="w-full mb-3">
                <div class="label block mb-1 py-1"><span>シーン</span></div>
                <div v-if="editTargetSituations.length > 0" class="flex flex-wrap gap-1 mb-2">
                    <span v-for="s in editTargetSituations" :key="s.id"
                        class="badge badge-primary badge-sm gap-1 cursor-pointer"
                        @click="removeSituationFromSong(s.id)">
                        {{ s.name }}<span class="material-symbols-outlined text-xs">close</span>
                    </span>
                </div>
                <div class="dropdown w-full"
                    :class="{ 'dropdown-open': situationDropdownOpen && (filteredSituationSuggestions.length > 0 || situationInput.trim().length > 0) }">
                    <input type="text" v-model="situationInput" class="input input-sm w-full"
                        placeholder="シーンを検索または新規作成..." @focus="situationDropdownOpen = true"
                        @blur="closeSituationDropdown" @keydown.enter.prevent="selectOrAddSituation" />
                    <ul v-if="situationDropdownOpen && (filteredSituationSuggestions.length > 0 || situationInput.trim().length > 0)"
                        class="dropdown-content z-1 menu p-2 shadow bg-base-100 rounded-box w-full max-h-48 overflow-y-auto">
                        <li v-for="s in filteredSituationSuggestions" :key="s.id">
                            <a @mousedown="attachExistingSituation(s)">{{ s.name }}</a>
                        </li>
                        <li
                            v-if="situationInput.trim().length > 0 && !filteredSituationSuggestions.some(s => s.name === situationInput.trim())">
                            <a @mousedown="createAndAttachSituation" class="text-primary font-bold">NEW: {{
                                situationInput.trim() }}</a>
                        </li>
                    </ul>
                </div>
            </div>

            <!-- サムネイル -->
            <div class="w-full mb-3">
                <div class="label block mb-1 py-1"><span>サムネイル</span></div>
                <label class="btn btn-sm btn-outline w-full">
                    <span class="material-symbols-outlined text-sm">upload</span>
                    画像を選択
                    <input type="file" accept="image/*" class="hidden" @change="onEditThumbnailFileChange" />
                </label>
                <div v-if="editForm.thumbnail" class="mt-2 rounded-lg overflow-hidden h-28 bg-base-200 relative">
                    <img :src="editForm.thumbnail" alt="サムネイル" class="w-full h-full object-contain" />
                    <button type="button" class="btn btn-xs btn-error absolute top-1 right-1" 
                        @click="clearEditThumbnail" title="サムネイルを削除">
                        <span class="material-symbols-outlined text-sm">close</span>
                    </button>
                </div>
            </div>

            <div class="modal-action">
                <button class="btn btn-ghost" @click="closeEditModal">キャンセル</button>
                <button class="btn btn-primary" :disabled="!editForm.title.trim() || !editForm.selectedArtist || saving"
                    @click="executeEdit">
                    <span v-if="saving" class="loading loading-spinner loading-xs"></span>
                    保存
                </button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button @click="closeEditModal">close</button></form>
    </dialog>

    <!-- 削除確認モーダル -->
    <dialog ref="deleteModalRef" class="modal">
        <div class="modal-box">
            <h3 class="font-bold text-lg mb-2">曲を削除</h3>
            <p class="text-sm text-base-content/70">
                <strong>{{ deleteTarget?.title }}</strong> を削除しますか？この操作は元に戻せません。
            </p>
            <div class="modal-action">
                <button class="btn btn-ghost" @click="closeDeleteModal">キャンセル</button>
                <button class="btn btn-error" :disabled="saving" @click="executeDelete">
                    <span v-if="saving" class="loading loading-spinner loading-xs"></span>
                    削除
                </button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button @click="closeDeleteModal">close</button></form>
    </dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { RouterLink } from "vue-router";
import * as karaokeApi from "../../api/karaoke";
import type { KaraokeArtist, KaraokeSituation, KaraokeSongWithDetails } from "../../../types/karaoke";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";
import { compressImage } from "../../utils/image";

const loading = ref(true);
const saving = ref(false);
const songs = ref<KaraokeSongWithDetails[]>([]);
const allSituations = ref<KaraokeSituation[]>([]);
const allArtists = ref<KaraokeArtist[]>([]);

const difficultyOptions = [
    { value: "easy", label: "簡単" },
    { value: "normal", label: "普通" },
    { value: "hard", label: "難しい" },
] as const;

const proficiencyOptions = [
    { value: "owned", label: "持ち歌" },
    { value: "almost", label: "あとちょっと" },
    { value: "vague", label: "あやふや" },
] as const;

const difficultyLabel = (value: string) => {
    const map: Record<string, string> = { easy: "簡単", normal: "普通", hard: "難しい" };
    return map[value] ?? value;
};

const proficiencyLabel = (value: string) => {
    const map: Record<string, string> = { owned: "持ち歌", almost: "あとちょっと", vague: "あやふや" };
    return map[value] ?? value;
};

const difficultyBadgeClass = (value: string) => {
    const map: Record<string, string> = {
        easy: "badge-success badge-outline",
        normal: "badge-warning badge-outline",
        hard: "badge-error badge-outline",
    };
    return map[value] ?? "badge-outline";
};

const proficiencyBadgeClass = (value: string) => {
    const map: Record<string, string> = {
        owned: "badge-primary",
        almost: "badge-secondary badge-outline",
        vague: "badge-ghost",
    };
    return map[value] ?? "badge-ghost";
};

// ---- データ取得 ----
const fetchSongs = async () => {
    loading.value = true;
    try {
        songs.value = await karaokeApi.getKaraokeSongs();
    } finally {
        loading.value = false;
    }
};

// ---- 並び替え ----
const sortOptions = [
    { value: "created_at_desc", label: "登録日（新しい順）", key: "created_at", order: "desc" },
    { value: "created_at_asc", label: "登録日（古い順）", key: "created_at", order: "asc" },
    { value: "title_asc", label: "曲名（昇順）", key: "title", order: "asc" },
    { value: "title_desc", label: "曲名（降順）", key: "title", order: "desc" },
    { value: "artist_asc", label: "アーティスト（昇順）", key: "artist", order: "asc" },
    { value: "artist_desc", label: "アーティスト（降順）", key: "artist", order: "desc" },
] as const;

type SortValue = (typeof sortOptions)[number]["value"];
const sortValue = ref<SortValue>("created_at_desc");

// ---- 絞り込み ----
const filterModalRef = ref<HTMLDialogElement | null>(null);

const filters = reactive({
    artistIds: [] as number[],
    situationIds: [] as number[],
    difficulties: [] as string[],
    proficiencies: [] as string[],
    hasSung: null as boolean | null,
    // デフォルトは「歌えるのみ」表示（can_sing=true の曲だけ絞り込む）
    canSing: true as boolean | null,
});

/** フィルターダイアログに表示するアーティスト（登録済み曲に登場するもののみ） */
const artistsInSongs = computed(() => {
    const ids = new Set(songs.value.map((s) => s.artist.id));
    return allArtists.value.filter((a) => ids.has(a.id));
});

/** フィルターダイアログに表示するシーン（登録済み曲に登場するもののみ） */
const situationsInSongs = computed(() => {
    const ids = new Set(songs.value.flatMap((s) => s.situations.map((sit) => sit.id)));
    return allSituations.value.filter((s) => ids.has(s.id));
});

/** 適用中のフィルター軸の数 */
const filterCount = computed(() => {
    let count = 0;
    if (filters.artistIds.length > 0) count++;
    if (filters.situationIds.length > 0) count++;
    if (filters.difficulties.length > 0) count++;
    if (filters.proficiencies.length > 0) count++;
    if (filters.hasSung !== null) count++;
    // canSing はデフォルトが true なので、true 以外のときだけカウント
    if (filters.canSing !== true) count++;
    return count;
});

/** クライアントサイドでAND絞り込みした曲一覧 */
const filteredSongs = computed(() => {
    return songs.value.filter((song) => {
        // アーティスト（OR）
        if (filters.artistIds.length > 0 && !filters.artistIds.includes(song.artist.id)) return false;
        // シーン（いずれか一つが含まれていればOK）
        if (filters.situationIds.length > 0 && !filters.situationIds.some((id) => song.situations.some((s) => s.id === id))) return false;
        // 歌唱難易度（OR）
        if (filters.difficulties.length > 0 && !filters.difficulties.includes(song.difficulty)) return false;
        // 習熟度（OR）
        if (filters.proficiencies.length > 0 && !filters.proficiencies.includes(song.proficiency)) return false;
        // 歌ったことあるか
        if (filters.hasSung !== null && song.has_sung !== filters.hasSung) return false;
        // 歌えるか
        if (filters.canSing !== null && song.can_sing !== filters.canSing) return false;
        return true;
    });
});

/** フィルター後にソートした曲一覧 */
const sortedFilteredSongs = computed(() => {
    const opt = sortOptions.find((o) => o.value === sortValue.value)!;
    return [...filteredSongs.value].sort((a, b) => {
        let aVal: string | number;
        let bVal: string | number;
        if (opt.key === "created_at") {
            aVal = new Date(a.created_at).getTime();
            bVal = new Date(b.created_at).getTime();
        } else if (opt.key === "artist") {
            aVal = a.artist.name;
            bVal = b.artist.name;
        } else {
            aVal = a.title;
            bVal = b.title;
        }
        if (aVal < bVal) return opt.order === "asc" ? -1 : 1;
        if (aVal > bVal) return opt.order === "asc" ? 1 : -1;
        return 0;
    });
});

/** 配列フィルターのトグル（あれば除去、なければ追加） */
function toggleArrayFilter<T>(arr: T[], value: T) {
    const idx = arr.indexOf(value);
    if (idx === -1) {
        arr.push(value);
    } else {
        arr.splice(idx, 1);
    }
}

function clearFilters() {
    filters.artistIds.splice(0);
    filters.situationIds.splice(0);
    filters.difficulties.splice(0);
    filters.proficiencies.splice(0);
    filters.hasSung = null;
    // デフォルトは「歌えるのみ」表示（can_sing=true の曲だけ絞り込む）
    filters.canSing = true;
}

// ---- 編集 ----
const editModalRef = ref<HTMLDialogElement | null>(null);
const editTarget = ref<KaraokeSongWithDetails | null>(null);
const editForm = reactive({
    title: "",
    selectedArtist: null as KaraokeArtist | null,
    difficulty: "normal" as "easy" | "normal" | "hard",
    proficiency: "vague" as "owned" | "almost" | "vague",
    has_sung: false,
    // true = 歌える（デフォルト）。false = 歌えない判定済み
    can_sing: true,
    key_shift: 0,
    thumbnail: null as string | null,
});

const openEditModal = (song: KaraokeSongWithDetails) => {
    editTarget.value = song;
    editForm.title = song.title;
    editForm.selectedArtist = song.artist;
    editForm.difficulty = song.difficulty as "easy" | "normal" | "hard";
    editForm.proficiency = song.proficiency as "owned" | "almost" | "vague";
    editForm.has_sung = song.has_sung;
    editForm.can_sing = song.can_sing;
    editForm.key_shift = song.key_shift;
    editForm.thumbnail = song.thumbnail;
    editTargetSituations.value = [...song.situations];
    situationInput.value = "";
    situationDropdownOpen.value = false;
    editModalRef.value?.showModal();
};

const closeEditModal = () => {
    editModalRef.value?.close();
    editTarget.value = null;
};

const executeEdit = async () => {
    if (!editTarget.value || !editForm.title.trim() || !editForm.selectedArtist) return;
    saving.value = true;
    try {
        const updated = await karaokeApi.updateKaraokeSong(editTarget.value.id, {
            title: editForm.title.trim(),
            artist_id: editForm.selectedArtist.id,
            difficulty: editForm.difficulty,
            proficiency: editForm.proficiency,
            has_sung: editForm.has_sung,
            can_sing: editForm.can_sing,
            key_shift: editForm.key_shift,
            thumbnail: editForm.thumbnail,
        });
        const idx = songs.value.findIndex((s) => s.id === editTarget.value!.id);
        if (idx !== -1) {
            songs.value[idx] = updated;
        }
        closeEditModal();
    } finally {
        saving.value = false;
    }
};

// ---- 削除 ----
const deleteModalRef = ref<HTMLDialogElement | null>(null);
const deleteTarget = ref<KaraokeSongWithDetails | null>(null);

const openDeleteModal = (song: KaraokeSongWithDetails) => {
    deleteTarget.value = song;
    deleteModalRef.value?.showModal();
};

const closeDeleteModal = () => {
    deleteModalRef.value?.close();
    deleteTarget.value = null;
};

const executeDelete = async () => {
    if (!deleteTarget.value) return;
    saving.value = true;
    try {
        await karaokeApi.deleteKaraokeSong(deleteTarget.value.id);
        songs.value = songs.value.filter((s) => s.id !== deleteTarget.value!.id);
        closeDeleteModal();
    } finally {
        saving.value = false;
    }
};

// ---- アーティスト新規作成コールバック ----
async function createArtist(name: string): Promise<KaraokeArtist> {
    const created = await karaokeApi.createKaraokeArtist(name);
    allArtists.value = [...allArtists.value, created].sort((a, b) =>
        a.name.localeCompare(b.name),
    );
    return created;
}

// ---- シチュエーション（編集モーダル内） ----
const editTargetSituations = ref<KaraokeSituation[]>([]);
const situationInput = ref("");
const situationDropdownOpen = ref(false);

const filteredSituationSuggestions = computed(() => {
    const input = situationInput.value.trim().toLowerCase();
    return allSituations.value.filter(
        (s) =>
            (!input || s.name.toLowerCase().includes(input)) &&
            !editTargetSituations.value.some((es) => es.id === s.id),
    );
});

const closeSituationDropdown = () => {
    setTimeout(() => {
        situationDropdownOpen.value = false;
    }, 150);
};

const selectOrAddSituation = () => {
    const input = situationInput.value.trim();
    if (!input) return;
    const exact = allSituations.value.find(
        (s) =>
            s.name === input &&
            !editTargetSituations.value.some((es) => es.id === s.id),
    );
    if (exact) {
        attachExistingSituation(exact);
    } else {
        createAndAttachSituation();
    }
};

const attachExistingSituation = async (situation: KaraokeSituation) => {
    if (!editTarget.value) return;
    try {
        await karaokeApi.attachSituationToKaraokeSong(editTarget.value.id, situation.id);
        editTargetSituations.value = [
            ...editTargetSituations.value,
            situation,
        ].sort((a, b) => a.name.localeCompare(b.name));
        const idx = songs.value.findIndex((s) => s.id === editTarget.value!.id);
        if (idx !== -1) {
            songs.value[idx] = {
                ...songs.value[idx],
                situations: [...editTargetSituations.value],
            };
        }
    } catch {
        /* 重複などは無視 */
    }
    situationInput.value = "";
    situationDropdownOpen.value = false;
};

const createAndAttachSituation = async () => {
    if (!editTarget.value) return;
    const name = situationInput.value.trim();
    if (!name) return;
    try {
        const created = await karaokeApi.createKaraokeSituation(name);
        allSituations.value = [...allSituations.value, created].sort((a, b) =>
            a.name.localeCompare(b.name),
        );
        await attachExistingSituation(created);
    } catch {
        /* 無視 */
    }
};

const removeSituationFromSong = async (situationId: number) => {
    if (!editTarget.value) return;
    try {
        await karaokeApi.detachSituationFromKaraokeSong(editTarget.value.id, situationId);
        editTargetSituations.value = editTargetSituations.value.filter((s) => s.id !== situationId);
        const idx = songs.value.findIndex((s) => s.id === editTarget.value!.id);
        if (idx !== -1) {
            songs.value[idx] = {
                ...songs.value[idx],
                situations: songs.value[idx].situations.filter((s) => s.id !== situationId),
            };
        }
    } catch {
        /* 無視 */
    }
};

// ---- サムネイル編集 ----
async function onEditThumbnailFileChange(e: Event) {
    const target = e.target as HTMLInputElement;
    const file = target.files?.[0];
    if (!file) return;
    try {
        editForm.thumbnail = await compressImage(file);
    } catch (err) {
        console.error("画像の圧縮に失敗しました:", err);
    } finally {
        target.value = "";
    }
}

function clearEditThumbnail() {
    editForm.thumbnail = null;
}

onMounted(async () => {
    [allArtists.value, allSituations.value] = await Promise.all([
        karaokeApi.getKaraokeArtists(),
        karaokeApi.getKaraokeSituations(),
    ]);
    await fetchSongs();
});
</script>
