<template>
    <div class="space-y-3 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center justify-between">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined text-primary">map</span>
                Spot
            </h1>
            <button class="btn btn-primary btn-sm gap-1" @click="openAddModal">
                <span class="material-symbols-outlined text-sm">add</span>
                Add
            </button>
        </div>

        <!-- フィルターバー -->
        <div class="flex flex-wrap gap-2 items-center">
            <!-- ジャンルフィルター -->
            <div class="flex flex-wrap gap-1">
                <button v-for="g in genreOptions" :key="g.value" class="btn btn-xs"
                    :class="genreFilter === g.value ? 'btn-primary' : 'btn-outline'"
                    @click="genreFilter = genreFilter === g.value ? null : g.value">
                    <span class="material-symbols-outlined text-xs">{{ g.icon }}</span>
                    {{ g.label }}
                </button>
            </div>
            <!-- 訪問済みフィルター -->
            <div class="flex gap-1 ml-auto">
                <button class="btn btn-xs"
                    :class="visitedFilter === undefined ? 'btn-neutral' : 'btn-ghost btn-outline'"
                    @click="visitedFilter = undefined">全て</button>
                <button class="btn btn-xs" :class="visitedFilter === false ? 'btn-warning' : 'btn-ghost btn-outline'"
                    @click="visitedFilter = visitedFilter === false ? undefined : false">
                    <span class="material-symbols-outlined text-xs">bookmark</span>行きたい
                </button>
                <button class="btn btn-xs" :class="visitedFilter === true ? 'btn-success' : 'btn-ghost btn-outline'"
                    @click="visitedFilter = visitedFilter === true ? undefined : true">
                    <span class="material-symbols-outlined text-xs">check_circle</span>行った
                </button>
            </div>
        </div>

        <!-- 表示切り替えタブ -->
        <div class="tabs tabs-boxed inline-flex">
            <button class="tab" :class="{ 'tab-active': viewMode === 'map' }" @click="switchToMap">
                <span class="material-symbols-outlined text-sm mr-1">map</span>地図
            </button>
            <button class="tab" :class="{ 'tab-active': viewMode === 'list' }" @click="viewMode = 'list'">
                <span class="material-symbols-outlined text-sm mr-1">list</span>一覧
            </button>
        </div>

        <!-- 地図ビュー -->
        <div v-show="viewMode === 'map'" ref="mapContainer"
            class="w-full rounded-xl overflow-hidden border border-base-200 shadow relative isolate"
            style="height: 60vh; min-height: 300px;">
            <!-- 位置指定モードの案内（クリックでキャンセル） -->
            <div v-if="pickingLocation" class="absolute inset-0 z-[1000] flex items-start justify-center">
                <div
                    class="bg-primary text-primary-content px-4 py-2 rounded-b-xl text-sm font-medium shadow-lg mt-0 flex items-center gap-3">
                    <span class="material-symbols-outlined text-sm">my_location</span>
                    地図をクリックして場所を指定してください
                    <button class="btn btn-xs btn-ghost text-primary-content border border-primary-content/40"
                        @click.stop="togglePickLocation">
                        キャンセル
                    </button>
                </div>
            </div>
        </div>

        <!-- 一覧ビュー -->
        <div v-if="viewMode === 'list'">
            <div v-if="loading" class="flex justify-center py-8">
                <span class="loading loading-spinner loading-lg text-primary"></span>
            </div>
            <div v-else-if="filteredSpots.length === 0" class="text-center text-base-content/50 py-12">
                <span class="material-symbols-outlined text-5xl block mb-2">location_off</span>
                スポットがありません
            </div>
            <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                <div v-for="spot in filteredSpots" :key="spot.id"
                    class="card bg-base-100 shadow border border-base-200 hover:shadow-md transition-shadow cursor-pointer"
                    @click="openDetail(spot)">
                    <div class="card-body p-4 gap-2">
                        <div class="flex items-start justify-between gap-2">
                            <div class="flex items-center gap-2 min-w-0">
                                <div class="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-white"
                                    :class="genreColorBg(spot.genre)">
                                    <span class="material-symbols-outlined text-sm">{{
                                        genreIcon(spot.genre) }}</span>
                                </div>
                                <div class="min-w-0">
                                    <div class="font-semibold text-sm truncate">{{ spot.name }}</div>
                                    <div class="text-xs text-base-content/60 truncate">{{ spot.address ?? '-' }}</div>
                                </div>
                            </div>
                            <div class="flex flex-col items-end gap-1 shrink-0">
                                <span class="badge badge-sm" :class="genreBadge(spot.genre)">{{
                                    genreLabel(spot.genre) }}</span>
                                <span v-if="spot.visited" class="badge badge-sm badge-success">行った</span>
                                <span v-else class="badge badge-sm badge-warning">行きたい</span>
                            </div>
                        </div>
                        <!-- タグ -->
                        <div v-if="spot.tags && spot.tags.length > 0" class="flex flex-wrap gap-1">
                            <span v-for="tag in spot.tags" :key="tag" class="badge badge-outline badge-xs">{{ tag
                                }}</span>
                        </div>
                        <!-- 評価（訪問済みのみ） -->
                        <div v-if="spot.visited && spot.rating" class="flex items-center gap-0.5">
                            <span v-for="n in 5" :key="n" class="material-symbols-outlined text-sm"
                                :class="n <= spot.rating ? 'text-warning' : 'text-base-content/20'"
                                style="font-variation-settings: 'FILL' 1">star</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- 詳細モーダル -->
    <dialog ref="detailModalRef" class="modal">
        <div class="modal-box max-w-lg" v-if="selectedSpot">
            <form method="dialog">
                <button class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">✕</button>
            </form>
            <div class="flex items-start gap-3 mb-4">
                <div class="w-12 h-12 rounded-full flex items-center justify-center shrink-0 text-white"
                    :class="genreColorBg(selectedSpot.genre)">
                    <span class="material-symbols-outlined">{{ genreIcon(selectedSpot.genre) }}</span>
                </div>
                <div class="min-w-0 flex-1">
                    <h3 class="font-bold text-lg leading-tight">{{ selectedSpot.name }}</h3>
                    <div class="flex flex-wrap gap-1 mt-1">
                        <span class="badge badge-sm" :class="genreBadge(selectedSpot.genre)">{{
                            genreLabel(selectedSpot.genre) }}</span>
                        <span v-if="selectedSpot.visited" class="badge badge-sm badge-success">行った</span>
                        <span v-else class="badge badge-sm badge-warning">行きたい</span>
                    </div>
                </div>
            </div>

            <!-- タグ -->
            <div v-if="selectedSpot.tags && selectedSpot.tags.length > 0" class="flex flex-wrap gap-1 mb-3">
                <span v-for="tag in selectedSpot.tags" :key="tag" class="badge badge-outline badge-sm">{{ tag }}</span>
            </div>

            <!-- 住所 -->
            <div v-if="selectedSpot.address || (selectedSpot.lat && selectedSpot.lng)"
                class="flex items-start gap-2 text-sm mb-2">
                <span class="material-symbols-outlined text-base text-base-content/60 mt-0.5">location_on</span>
                <span class="flex-1">{{ selectedSpot.address ?? '' }}</span>
                <!-- Googleマップで開く -->
                <button v-if="selectedSpot.lat && selectedSpot.lng"
                    class="btn btn-xs btn-ghost text-primary px-1 shrink-0 mt-0.5" title="Googleマップで開く"
                    @click.stop="openGoogleMaps(selectedSpot.lat!, selectedSpot.lng!, selectedSpot.name)">
                    <span class="material-symbols-outlined text-base">map</span>
                </button>
            </div>

            <!-- URL（行きたい or 行った） -->
            <div v-if="selectedSpot.url" class="flex items-center gap-2 text-sm mb-2">
                <span class="material-symbols-outlined text-base text-base-content/60">link</span>
                <a :href="selectedSpot.url" target="_blank" rel="noopener noreferrer"
                    class="text-primary hover:underline truncate">{{ selectedSpot.url }}</a>
            </div>

            <!-- 訪問済み情報 -->
            <div v-if="selectedSpot.visited" class="bg-base-200 rounded-lg p-3 mb-3">
                <div v-if="selectedSpot.visited_date" class="flex items-center gap-2 text-sm mb-2">
                    <span class="material-symbols-outlined text-base text-base-content/60">calendar_today</span>
                    <span>訪問日: {{ formatDate(selectedSpot.visited_date) }}</span>
                </div>
                <div v-if="selectedSpot.rating" class="flex items-center gap-1">
                    <span class="text-sm text-base-content/60 mr-1">満足度:</span>
                    <span v-for="n in 5" :key="n" class="material-symbols-outlined text-lg"
                        :class="n <= selectedSpot.rating ? 'text-warning' : 'text-base-content/20'"
                        style="font-variation-settings: 'FILL' 1">star</span>
                </div>
            </div>

            <!-- メモ -->
            <div v-if="selectedSpot.memo" class="flex items-start gap-2 text-sm mb-4">
                <span class="material-symbols-outlined text-base text-base-content/60 mt-0.5">notes</span>
                <span class="whitespace-pre-wrap">{{ selectedSpot.memo }}</span>
            </div>

            <div class="modal-action">
                <button class="btn btn-sm btn-ghost text-error" @click="handleDelete(selectedSpot.id)">
                    <span class="material-symbols-outlined text-sm">delete</span>Delete
                </button>
                <button class="btn btn-sm btn-primary" @click="openEditModal(selectedSpot)">
                    <span class="material-symbols-outlined text-sm">edit</span>Edit
                </button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>

    <!-- 追加・編集フォームモーダル -->
    <dialog ref="formModalRef" class="modal">
        <div class="modal-box max-w-lg max-h-screen overflow-y-auto">
            <form method="dialog">
                <button class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">✕</button>
            </form>
            <h3 class="font-bold text-lg mb-4">{{ editingSpot ? 'スポットを編集' : 'スポットを追加' }}</h3>

            <div class="space-y-3">
                <!-- スポット名 -->
                <label class="form-control w-full">
                    <div class="label py-1"><span class="label-text">スポット名 <span class="text-error">*</span></span>
                    </div>
                    <input v-model="form.name" type="text" class="input input-bordered input-sm w-full"
                        placeholder="例: 銀座 すきやばし次郎" />
                </label>

                <!-- ジャンル -->
                <div class="form-control w-full">
                    <div class="label py-1"><span class="label-text">ジャンル <span class="text-error">*</span></span></div>
                    <div class="flex flex-wrap gap-2">
                        <label v-for="g in genreOptions" :key="g.value" class="flex items-center gap-1 cursor-pointer">
                            <input v-model="form.genre" type="radio" class="radio radio-sm" :value="g.value" />
                            <span class="text-sm">{{ g.label }}</span>
                        </label>
                    </div>
                </div>

                <!-- タグ -->
                <div class="form-control w-full">
                    <div class="label py-1"><span class="label-text">タグ</span></div>
                    <div class="flex flex-wrap gap-1 p-2 border border-base-300 rounded-lg min-h-9">
                        <span v-for="tag in form.tags" :key="tag"
                            class="badge badge-outline badge-sm gap-1 cursor-pointer" @click="removeTag(tag)">{{ tag
                            }}<span class="material-symbols-outlined text-xs">close</span></span>
                        <input v-model="tagInput" type="text"
                            class="input input-xs flex-1 min-w-20 border-none p-0 focus:outline-none"
                            placeholder="タグを入力してEnter" @keydown.enter.prevent="addTag"
                            @keydown.comma.prevent="addTag" />
                    </div>
                    <div class="label py-0.5"><span
                            class="label-text-alt text-base-content/50">Enterまたはカンマで追加・タグをクリックで削除</span></div>
                </div>

                <!-- 住所 -->
                <label class="form-control w-full">
                    <div class="label py-1"><span class="label-text">住所・場所</span></div>
                    <input v-model="form.address" type="text" class="input input-bordered input-sm w-full"
                        placeholder="例: 東京都中央区銀座4丁目" />
                </label>

                <!-- 位置情報 -->
                <div class="form-control w-full">
                    <div class="label py-1">
                        <span class="label-text">位置情報（緯度・経度）</span>
                        <button type="button" class="btn btn-xs" :class="pickingLocation ? 'btn-error' : 'btn-outline'"
                            @click="togglePickLocation">
                            <span class="material-symbols-outlined text-xs">{{ pickingLocation ? 'close' : 'my_location'
                                }}</span>
                            {{ pickingLocation ? 'キャンセル' : '地図で指定' }}
                        </button>
                    </div>
                    <div class="flex gap-2">
                        <input v-model.number="form.lat" type="number" step="any"
                            class="input input-bordered input-sm flex-1" placeholder="緯度 (例: 35.6812)" />
                        <input v-model.number="form.lng" type="number" step="any"
                            class="input input-bordered input-sm flex-1" placeholder="経度 (例: 139.7671)" />
                    </div>
                </div>

                <!-- URL -->
                <label class="form-control w-full">
                    <div class="label py-1"><span class="label-text">URL（食べログ・公式サイトなど）</span></div>
                    <input v-model="form.url" type="url" class="input input-bordered input-sm w-full"
                        placeholder="https://tabelog.com/..." />
                </label>

                <!-- メモ -->
                <label class="form-control w-full">
                    <div class="label py-1"><span class="label-text">メモ</span></div>
                    <textarea v-model="form.memo" class="textarea textarea-bordered textarea-sm w-full" rows="2"
                        placeholder="気になった理由、次回の注文候補など..." />
                </label>

                <!-- 訪問済みチェック -->
                <div class="form-control">
                    <label class="label cursor-pointer justify-start gap-2">
                        <input v-model="form.visited" type="checkbox" class="checkbox checkbox-sm checkbox-success" />
                        <span class="label-text font-medium">訪問済み</span>
                    </label>
                </div>

                <!-- 訪問済みの場合のみ表示 -->
                <template v-if="form.visited">
                    <label class="form-control w-full">
                        <div class="label py-1"><span class="label-text">訪問日</span></div>
                        <input v-model="form.visited_date" type="date" class="input input-bordered input-sm w-full" />
                    </label>

                    <div class="form-control w-full">
                        <div class="label py-1"><span class="label-text">満足度</span></div>
                        <div class="flex gap-1">
                            <button v-for="n in 5" :key="n" type="button"
                                @click="form.rating = form.rating === n ? null : n">
                                <span class="material-symbols-outlined text-2xl transition-colors"
                                    :class="n <= (form.rating ?? 0) ? 'text-warning' : 'text-base-content/30'"
                                    style="font-variation-settings: 'FILL' 1">star</span>
                            </button>
                            <button v-if="form.rating" type="button" class="btn btn-ghost btn-xs ml-2"
                                @click="form.rating = null">クリア</button>
                        </div>
                    </div>
                </template>
            </div>

            <div class="modal-action">
                <button class="btn btn-ghost" @click="formModalRef?.close()">キャンセル</button>
                <button class="btn btn-primary" :disabled="!form.name || !form.genre || saving" @click="handleSave">
                    <span v-if="saving" class="loading loading-spinner loading-xs"></span>
                    {{ editingSpot ? '更新' : '追加' }}
                </button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>
</template>

<script setup lang="ts">
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from "vue";
import * as spotApi from "../../api/spot";
import type { Spot, SpotGenre } from "../../../types/spot";

// ---- 状態 ----
const loading = ref(true);
const saving = ref(false);
const allSpots = ref<Spot[]>([]);
const viewMode = ref<"map" | "list">("map");
const genreFilter = ref<SpotGenre | null>(null);
const visitedFilter = ref<boolean | undefined>(undefined);
const selectedSpot = ref<Spot | null>(null);
const editingSpot = ref<Spot | null>(null);
const pickingLocation = ref(false);
const tagInput = ref("");

// ---- マップ ----
const mapContainer = ref<HTMLElement | null>(null);
let map: L.Map | null = null;
const markers = new Map<number, L.Marker>();

// ---- モーダル ----
const detailModalRef = ref<HTMLDialogElement | null>(null);
const formModalRef = ref<HTMLDialogElement | null>(null);

// ---- フォーム ----
const initialForm = () => ({
    name: "",
    genre: "restaurant" as SpotGenre,
    tags: [] as string[],
    lat: null as number | null,
    lng: null as number | null,
    address: null as string | null,
    url: null as string | null,
    memo: null as string | null,
    visited: false,
    visited_date: null as string | null,
    rating: null as number | null,
});
const form = reactive(initialForm());

// ---- ジャンル定義 ----
const genreOptions = [
    { value: "restaurant" as SpotGenre, label: "グルメ", icon: "restaurant", color: "#ef4444", bgClass: "bg-red-500" },
    { value: "shopping" as SpotGenre, label: "ショッピング", icon: "shopping_bag", color: "#f59e0b", bgClass: "bg-amber-500" },
    { value: "leisure" as SpotGenre, label: "レジャー", icon: "park", color: "#3b82f6", bgClass: "bg-blue-500" },
    { value: "accommodation" as SpotGenre, label: "宿泊", icon: "hotel", color: "#a855f7", bgClass: "bg-purple-500" },
    { value: "other" as SpotGenre, label: "その他", icon: "place", color: "#6b7280", bgClass: "bg-gray-500" },
];

function genreOption(genre: string) {
    return genreOptions.find((g) => g.value === genre) ?? genreOptions[3];
}
function genreIcon(genre: string) { return genreOption(genre).icon; }
function genreLabel(genre: string) { return genreOption(genre).label; }
function genreColorBg(genre: string) { return genreOption(genre).bgClass; }
function genreColor(genre: string) { return genreOption(genre).color; }
function genreBadge(genre: string) {
    const map: Record<string, string> = {
        restaurant: "badge-error",
        shopping: "badge-warning",
        leisure: "badge-info",
        accommodation: "badge-secondary",
        other: "badge-ghost",
    };
    return map[genre] ?? "badge-ghost";
}

// ---- フィルタリング ----
const filteredSpots = computed(() => {
    return allSpots.value.filter((s) => {
        if (genreFilter.value && s.genre !== genreFilter.value) return false;
        if (visitedFilter.value !== undefined && s.visited !== visitedFilter.value) return false;
        return true;
    });
});

// ---- 地図の初期化 ----
function initMap() {
    if (!mapContainer.value || map) return;

    map = L.map(mapContainer.value).setView([35.727744, 139.487464], 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap</a> contributors",
        maxZoom: 19,
    }).addTo(map);

    // 地図クリックで位置を指定
    map.on("click", (e: L.LeafletMouseEvent) => {
        if (!pickingLocation.value) return;
        form.lat = Math.round(e.latlng.lat * 1e6) / 1e6;
        form.lng = Math.round(e.latlng.lng * 1e6) / 1e6;
        pickingLocation.value = false;
        map?.getContainer().classList.remove("cursor-crosshair");
        // 位置指定完了後にフォームモーダルを再表示
        formModalRef.value?.showModal();
    });

    updateMarkers();
}

// ---- マーカー生成 ----
function createPinIcon(genre: string): L.DivIcon {
    const color = genreColor(genre);
    const icon = genreIcon(genre);
    return L.divIcon({
        className: "",
        html: `
            <div style="
                width:36px; height:42px; position:relative;
                filter: drop-shadow(0 2px 4px rgba(0,0,0,0.35));
            ">
                <svg viewBox="0 0 36 42" fill="${color}" xmlns="http://www.w3.org/2000/svg">
                    <path d="M18 0C8.06 0 0 8.06 0 18c0 13.5 18 24 18 24S36 31.5 36 18C36 8.06 27.94 0 18 0z"/>
                    <circle cx="18" cy="18" r="10" fill="white" opacity="0.9"/>
                </svg>
                <span class="material-symbols-outlined" style="
                    position:absolute; top:6px; left:50%;
                    transform: translateX(-50%);
                    font-size:16px; color:${color};
                    font-variation-settings: 'FILL' 1;
                ">${icon}</span>
            </div>
        `,
        iconSize: [36, 42],
        iconAnchor: [18, 42],
        popupAnchor: [0, -42],
    });
}

// ---- マーカー更新 ----
function updateMarkers() {
    if (!map) return;

    // 既存マーカーを削除
    markers.forEach((m) => m.remove());
    markers.clear();

    // フィルタ済みスポットのうち位置情報があるものを表示
    filteredSpots.value
        .filter((s) => s.lat != null && s.lng != null)
        .forEach((spot) => {
            const marker = L.marker([spot.lat!, spot.lng!], {
                icon: createPinIcon(spot.genre),
            })
                .addTo(map!)
                .on("click", () => openDetail(spot));
            markers.set(spot.id, marker);
        });
}

// フィルタ変更時にマーカーを更新
watch(filteredSpots, () => updateMarkers(), { deep: false });

// ---- 表示切り替え ----
async function switchToMap() {
    viewMode.value = "map";
    await nextTick();
    if (!map && mapContainer.value) {
        initMap();
    } else {
        map?.invalidateSize();
    }
}

// ---- データ取得 ----
async function fetchSpots() {
    loading.value = true;
    try {
        allSpots.value = await spotApi.getSpots();
    } finally {
        loading.value = false;
    }
}

// ---- Googleマップ遷移 ----
function openGoogleMaps(lat: number, lng: number, name?: string | null) {
    const ua = navigator.userAgent;
    const query = name ? encodeURIComponent(name) : `${lat},${lng}`;
    if (/Android/i.test(ua)) {
        // Androidはgeo:スキームでネイティブマップアプリを起動（名前付き）
        const label = name ? encodeURIComponent(name) : "";
        location.href = `geo:${lat},${lng}?q=${lat},${lng}(${label})`;
    } else {
        // iOS(Universal Links)やPCはスポット名で検索して遷移
        window.open(`https://www.google.com/maps/search/?api=1&query=${query}&center=${lat},${lng}`, "_blank", "noopener,noreferrer");
    }
}

// ---- 詳細モーダル ----
function openDetail(spot: Spot) {
    selectedSpot.value = spot;
    detailModalRef.value?.showModal();
}

// ---- 追加・編集フォーム ----
function openAddModal() {
    editingSpot.value = null;
    Object.assign(form, initialForm());
    tagInput.value = "";
    formModalRef.value?.showModal();
    // 地図ビューに切り替えて位置指定できるように
    if (viewMode.value !== "map") switchToMap();
}

function openEditModal(spot: Spot) {
    detailModalRef.value?.close();
    editingSpot.value = spot;
    Object.assign(form, {
        name: spot.name,
        genre: spot.genre,
        tags: spot.tags ? [...spot.tags] : [],
        lat: spot.lat ?? null,
        lng: spot.lng ?? null,
        address: spot.address ?? null,
        url: spot.url ?? null,
        memo: spot.memo ?? null,
        visited: spot.visited,
        visited_date: spot.visited_date ?? null,
        rating: spot.rating ?? null,
    });
    tagInput.value = "";
    formModalRef.value?.showModal();
}

// ---- タグ操作 ----
function addTag() {
    const t = tagInput.value.trim().replace(/,$/, "");
    if (t && !form.tags.includes(t)) {
        form.tags.push(t);
    }
    tagInput.value = "";
}
function removeTag(tag: string) {
    form.tags = form.tags.filter((t) => t !== tag);
}

// ---- 位置指定モード ----
async function togglePickLocation() {
    pickingLocation.value = !pickingLocation.value;
    if (pickingLocation.value) {
        // フォームモーダルを一時的に閉じて地図クリックを受け取れるようにする
        formModalRef.value?.close();
        await switchToMap();
        map?.getContainer().classList.add("cursor-crosshair");
    } else {
        map?.getContainer().classList.remove("cursor-crosshair");
        // キャンセル時はフォームモーダルを再表示
        formModalRef.value?.showModal();
    }
}

// ---- 保存 ----
async function handleSave() {
    if (!form.name || !form.genre) return;
    saving.value = true;
    try {
        const body: spotApi.SpotBody = {
            name: form.name,
            genre: form.genre,
            tags: form.tags.length > 0 ? form.tags : null,
            lat: form.lat,
            lng: form.lng,
            address: form.address || null,
            url: form.url || null,
            memo: form.memo || null,
            visited: form.visited,
            visited_date: form.visited ? form.visited_date : null,
            rating: form.visited ? form.rating : null,
        };
        if (editingSpot.value) {
            const updated = await spotApi.updateSpot(editingSpot.value.id, body);
            const idx = allSpots.value.findIndex((s) => s.id === updated.id);
            if (idx !== -1) allSpots.value[idx] = updated;
        } else {
            const created = await spotApi.createSpot(body);
            allSpots.value.push(created);
        }
        formModalRef.value?.close();
        pickingLocation.value = false;
    } finally {
        saving.value = false;
    }
}

// ---- 削除 ----
async function handleDelete(id: number) {
    if (!confirm("このスポットを削除しますか？")) return;
    await spotApi.deleteSpot(id);
    allSpots.value = allSpots.value.filter((s) => s.id !== id);
    detailModalRef.value?.close();
}

// ---- 日付フォーマット ----
function formatDate(d: string | null): string {
    if (!d) return "-";
    return new Date(d).toLocaleDateString("ja-JP");
}

// ---- ライフサイクル ----
onMounted(async () => {
    await fetchSpots();
    await nextTick();
    initMap();
});

onUnmounted(() => {
    map?.remove();
    map = null;
});
</script>
