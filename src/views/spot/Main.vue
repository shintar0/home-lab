<template>
    <div class="space-y-3 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center justify-between">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined text-primary">map</span>
                Spot
            </h1>
            <div class="flex gap-2">
                <RouterLink to="/spot/coloring" class="btn btn-ghost btn-sm btn-square" title="都道府県マップ">
                    <span class="material-symbols-outlined text-sm">flag</span>
                </RouterLink>
                <button class="btn btn-primary btn-sm gap-1" @click="openAddModal">
                    <span class="material-symbols-outlined text-sm">add</span>
                    Add
                </button>
            </div>
        </div>

        <!-- フィルターバー -->
        <div class="flex flex-wrap gap-2 items-center">
            <!-- カテゴリフィルター -->
            <div class="flex flex-wrap gap-1">
                <button v-for="rule in TAG_STYLE_RULES" :key="rule.key" class="btn btn-xs"
                    :class="categoryFilter === rule.key ? 'btn-primary' : 'btn-ghost btn-outline'"
                    @click="categoryFilter = categoryFilter === rule.key ? null : rule.key">
                    <span class="material-symbols-outlined text-xs">{{ rule.style.icon }}</span>
                    {{ rule.label }}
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
        <div v-show="viewMode === 'map'"
            class="w-full rounded-xl overflow-hidden border border-base-200 shadow relative isolate"
            style="height: 60vh; min-height: 300px;">
            <!-- 位置指定モードの案内（クリックでキャンセル） -->
            <div v-if="pickingLocation"
                class="absolute inset-0 z-1000 flex items-start justify-center pointer-events-none">
                <div
                    class="bg-primary text-primary-content px-4 py-2 rounded-b-xl text-sm font-medium shadow-lg mt-0 flex items-center gap-3 pointer-events-auto">
                    <span class="material-symbols-outlined text-sm">my_location</span>
                    地図をクリックして場所を指定してください
                    <button class="btn btn-xs btn-ghost text-primary-content border border-primary-content/40"
                        @click.stop="togglePickLocation">
                        キャンセル
                    </button>
                </div>
            </div>

            <!-- OpenLayers マップ -->
            <ol-map ref="mapRef" style="width: 100%; height: 100%;" :loadTilesWhileAnimating="true"
                :loadTilesWhileInteracting="true" @singleclick="handleMapSingleClick">
                <ol-view ref="viewRef" :center="initialCenter" :zoom="12" projection="EPSG:3857" />
                <ol-tile-layer>
                    <ol-source-osm />
                </ol-tile-layer>

                <!-- スポットマーカー（座標ありスポット全件を常時レンダリングし v-show でフィルター制御）
                     ol-overlay は OL 内部コンテナへ DOM を移動させるため、v-for リストを変化させると
                     Vue の insertBefore が失敗する。そのため v-for リストは固定し表示のみ切り替える。 -->
                <ol-overlay v-for="spot in allLocatedSpots" :key="spot.id"
                    :position="fromLonLat([spot.lng!, spot.lat!])" :stopEvent="false">
                    <div v-show="visibleSpotIds.has(spot.id)"
                        :style="{ pointerEvents: pickingLocation ? 'none' : 'auto' }" class="cursor-pointer"
                        :title="spot.name" @click.stop="openDetail(spot)">
                        <MapPinIcon :color="tagStyle(spot.tags).color" :icon="tagStyle(spot.tags).icon" />
                    </div>
                </ol-overlay>
            </ol-map>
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
                                    :class="tagStyle(spot.tags).bgClass">
                                    <span class="material-symbols-outlined text-sm">{{ tagStyle(spot.tags).icon
                                        }}</span>
                                </div>
                                <div class="min-w-0">
                                    <div class="font-semibold text-sm truncate">{{ spot.name }}</div>
                                    <div class="text-xs text-base-content/60 truncate">{{ spot.address ?? '-' }}</div>
                                </div>
                            </div>
                            <div class="flex flex-col items-end gap-1 shrink-0">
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
                    :class="tagStyle(selectedSpot.tags).bgClass">
                    <span class="material-symbols-outlined">{{ tagStyle(selectedSpot.tags).icon }}</span>
                </div>
                <div class="min-w-0 flex-1">
                    <h3 class="font-bold text-lg leading-tight">{{ selectedSpot.name }}</h3>
                    <div class="flex flex-wrap gap-1 mt-1">
                        <span v-if="selectedSpot.visited" class="badge badge-sm badge-success">行った</span>
                        <span v-else class="badge badge-sm badge-warning">行きたい</span>
                    </div>
                </div>
            </div>

            <!-- タグ -->
            <div v-if="selectedSpot.tags && selectedSpot.tags.length > 0" class="flex flex-wrap gap-1 mb-3">
                <span v-for="tag in selectedSpot.tags" :key="tag" class="badge badge-outline badge-sm">{{ tag }}</span>
            </div>

            <!-- チェーン店 -->
            <div v-if="selectedSpot.chain_id" class="flex items-center gap-2 text-sm mb-2">
                <span class="material-symbols-outlined text-base text-base-content/60">store</span>
                <span>{{ getChainName(selectedSpot.chain_id) }}</span>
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
                <label class="w-full">
                    <div class="label block mb-1 py-1"><span class="">スポット名 <span class="text-error">*</span></span>
                    </div>
                    <input v-model="form.name" type="text" class="input input-sm w-full" placeholder="例: 銀座 すきやばし次郎" />
                </label>

                <!-- タグ -->
                <div class="w-full">
                    <div class="label block mb-1 py-1"><span class="">タグ</span></div>
                    <AutocompleteSelect :options="allTagOptions" v-model="selectedTagObjects" :multiple="true"
                        placeholder="タグを検索または新規追加（例: グルメ、温泉）..." :onCreate="createSpotTag" />
                </div>

                <!-- チェーン店 -->
                <div class="w-full">
                    <div class="label block mb-1 py-1"><span class="">チェーン店</span></div>
                    <AutocompleteSelect :options="allChainStores" v-model="selectedChainStore"
                        placeholder="チェーン店を検索（例: マクドナルド、丸源ラーメン）..." />
                </div>

                <!-- 住所 -->
                <label class="w-full">
                    <div class="label block mb-1 py-1"><span class="">住所・場所</span></div>
                    <input v-model="form.address" type="text" class="input input-sm w-full"
                        placeholder="例: 東京都中央区銀座4丁目" />
                </label>

                <!-- 位置情報 -->
                <div class="w-full">
                    <div class="label block mb-1 py-1">
                        <span class="">位置情報（緯度・経度）</span>
                        <button type="button" class="btn btn-xs" :class="pickingLocation ? 'btn-error' : 'btn-outline'"
                            @click="togglePickLocation">
                            <span class="material-symbols-outlined text-xs">{{ pickingLocation ? 'close' : 'my_location'
                            }}</span>
                            {{ pickingLocation ? 'キャンセル' : '地図で指定' }}
                        </button>
                    </div>
                    <div class="flex gap-2">
                        <input v-model.number="form.lat" type="number" step="any" class="input input-sm flex-1"
                            placeholder="緯度 (例: 35.6812)" />
                        <input v-model.number="form.lng" type="number" step="any" class="input input-sm flex-1"
                            placeholder="経度 (例: 139.7671)" />
                    </div>
                </div>

                <!-- URL -->
                <label class="w-full">
                    <div class="label block mb-1 py-1"><span class="">URL（食べログ・公式サイトなど）</span></div>
                    <input v-model="form.url" type="url" class="input input-sm w-full"
                        placeholder="https://tabelog.com/..." />
                </label>

                <!-- メモ -->
                <label class="w-full">
                    <div class="label block mb-1 py-1"><span class="">メモ</span></div>
                    <textarea v-model="form.memo" class="textarea textarea-sm w-full" rows="2"
                        placeholder="気になった理由、次回の注文候補など..." />
                </label>

                <!-- 訪問済みチェック -->
                <div class="">
                    <label class="label block mb-1 cursor-pointer justify-start gap-2">
                        <input v-model="form.visited" type="checkbox" class="checkbox checkbox-sm checkbox-success" />
                        <span class="font-medium">訪問済み</span>
                    </label>
                </div>

                <!-- 訪問済みの場合のみ表示 -->
                <template v-if="form.visited">
                    <label class="w-full">
                        <div class="label block mb-1 py-1"><span class="">訪問日</span></div>
                        <input v-model="form.visited_date" type="date" class="input input-sm w-full" />
                    </label>

                    <div class="w-full">
                        <div class="label block mb-1 py-1"><span class="">満足度</span></div>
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
                <button class="btn btn-primary" :disabled="!form.name || saving" @click="handleSave">
                    <span v-if="saving" class="loading loading-spinner loading-xs"></span>
                    {{ editingSpot ? '更新' : '追加' }}
                </button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>
</template>

<script setup lang="ts">
import type MapBrowserEvent from "ol/MapBrowserEvent";
import { fromLonLat, toLonLat } from "ol/proj";
import type { Map as OlMap } from "ol";
import { computed, onMounted, reactive, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import MapPinIcon from "../../components/MapPinIcon.vue";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";
import * as spotApi from "../../api/spot";
import * as chainApi from "../../api/chain";
import type { Spot } from "../../../types/spot";
import type { ChainStoreWithTags } from "../../../types/chain";

// ---- 状態 ----
const loading = ref(true);
const saving = ref(false);
const allSpots = ref<Spot[]>([]);
const allChainStores = ref<ChainStoreWithTags[]>([]);
const viewMode = ref<"map" | "list">("map");
const visitedFilter = ref<boolean | undefined>(undefined);
const categoryFilter = ref<string | null>(null);
const selectedSpot = ref<Spot | null>(null);
const editingSpot = ref<Spot | null>(null);
const pickingLocation = ref(false);
// フォームで選択中のタグオブジェクト（AutocompleteSelect用）
const selectedTagObjects = ref<{ id: number; name: string }[]>([]);
// フォームで選択中のチェーン店
const selectedChainStore = ref<ChainStoreWithTags | null>(null);

// ---- OpenLayers ----
const mapRef = ref<{ map: OlMap } | null>(null);
// 初期中心座標（東京付近）
const initialCenter = fromLonLat([139.487464, 35.727744]);

// ---- モーダル ----
const detailModalRef = ref<HTMLDialogElement | null>(null);
const formModalRef = ref<HTMLDialogElement | null>(null);

// ---- フォーム ----
const initialForm = () => ({
    name: "",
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

// ---- タグキーワードによるアイコン・カラーのマッピング ----
type TagStyleDef = { icon: string; color: string; bgClass: string };

const TAG_STYLE_RULES: { key: string; label: string; keywords: string[]; style: TagStyleDef }[] = [
    {
        key: "fine_dining",
        label: "良いごはん屋さん",
        keywords: ["焼肉", "イタリアン", "海鮮"],
        style: { icon: "restaurant", color: "#ef4444", bgClass: "bg-red-500" },
    },
    {
        key: "casual_dining",
        label: "気楽に行けるごはん屋さん",
        keywords: ["ラーメン", "ファストフード", "ファミレス"],
        style: { icon: "fastfood", color: "#f97316", bgClass: "bg-orange-500" },
    },
    {
        key: "gift",
        label: "おしゃれな手土産",
        keywords: ["パティスリー", "スイーツ", "洋菓子", "和菓子", "ギフト", "手土産"],
        style: { icon: "card_giftcard", color: "#ec4899", bgClass: "bg-pink-500" },
    },
    {
        key: "local_food",
        label: "名物グルメ",
        keywords: ["名物グルメ"],
        style: { icon: "travel", color: "#f59e0b", bgClass: "bg-amber-500" },
    },
    {
        key: "shopping",
        label: "ショッピング",
        keywords: ["ショッピングモール", "駅ビル", "商業施設", "ショッピング"],
        style: { icon: "shopping_bag", color: "#84cc16", bgClass: "bg-lime-500" },
    },
    {
        key: "leisure",
        label: "レジャー",
        keywords: ["アウトドア", "寺社仏閣", "観光地", "テーマパーク", "スーパー銭湯"],
        style: { icon: "attractions", color: "#3b82f6", bgClass: "bg-blue-500" },
    },
    {
        key: "accommodation",
        label: "宿泊地",
        keywords: ["ホテル", "温泉", "旅館"],
        style: { icon: "hotel", color: "#8b5cf6", bgClass: "bg-purple-500" },
    },
];

const DEFAULT_TAG_STYLE: TagStyleDef = { icon: "place", color: "#6b7280", bgClass: "bg-gray-500" };

function tagStyle(tags: string[] | null | undefined): TagStyleDef {
    if (!tags || tags.length === 0) return DEFAULT_TAG_STYLE;
    for (const rule of TAG_STYLE_RULES) {
        if (tags.some((t) => rule.keywords.includes(t))) return rule.style;
    }
    return DEFAULT_TAG_STYLE;
}

function tagCategory(tags: string[] | null | undefined): string {
    if (!tags || tags.length === 0) return "other";
    for (const rule of TAG_STYLE_RULES) {
        if (tags.some((t) => rule.keywords.includes(t))) return rule.key;
    }
    return "other";
}

// ---- タグオプション（既存スポットのタグを収集） ----
const allTagOptions = computed((): { id: number; name: string }[] => {
    const names = new Set<string>();
    allSpots.value.forEach((s) => s.tags?.forEach((t) => names.add(t)));
    return Array.from(names).map((name, i) => ({ id: i + 1, name }));
});

// 新規タグ作成（DBへの保存なし - スポット保存時に tags 配列に含まれる）
const createSpotTag = async (name: string): Promise<{ id: number; name: string }> => {
    return { id: Date.now() * -1, name };
};

// ---- フィルタリング ----
const filteredSpots = computed(() => {
    return allSpots.value.filter((s) => {
        if (categoryFilter.value && tagCategory(s.tags) !== categoryFilter.value) return false;
        if (visitedFilter.value !== undefined && s.visited !== visitedFilter.value) return false;
        return true;
    });
});

// 座標ありスポット全件（v-for リストを固定して ol-overlay の DOM 不整合を防ぐ）
// フィルターは v-show で制御し、v-for リスト自体は変化させない
const allLocatedSpots = computed(() =>
    allSpots.value.filter((s) => s.lat != null && s.lng != null),
);

// フィルター適用後の表示対象 ID セット（ol-overlay の v-show 制御に使用）
const visibleSpotIds = computed(() =>
    new Set(filteredSpots.value.map((s) => s.id)),
);

// ---- マップシングルクリック（位置指定モード時のみ座標を取得） ----
function handleMapSingleClick(event: MapBrowserEvent<PointerEvent>) {
    if (!pickingLocation.value) return;
    const [lng, lat] = toLonLat(event.coordinate);
    form.lat = Math.round(lat * 1e6) / 1e6;
    form.lng = Math.round(lng * 1e6) / 1e6;
    pickingLocation.value = false;
    // 位置指定完了後にフォームモーダルを再表示
    formModalRef.value?.showModal();
}

// ---- 位置指定モードの切り替えに合わせてカーソルを変更 ----
watch(pickingLocation, (picking) => {
    const viewport = mapRef.value?.map.getViewport() as HTMLElement | undefined;
    if (viewport) {
        viewport.style.cursor = picking ? "crosshair" : "";
    }
});

// ---- 表示切り替え ----
function switchToMap() {
    viewMode.value = "map";
}

// ---- データ取得 ----
async function fetchSpots() {
    loading.value = true;
    try {
        [allSpots.value, allChainStores.value] = await Promise.all([
            spotApi.getSpots(),
            chainApi.getChainStores(),
        ]);
    } finally {
        loading.value = false;
    }
}

// チェーン店IDから名前を返す
const getChainName = (id: number | null | undefined): string => {
    if (!id) return "";
    return allChainStores.value.find((c) => c.id === id)?.name ?? "";
};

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
    selectedTagObjects.value = [];
    selectedChainStore.value = null;
    formModalRef.value?.showModal();
    // 地図ビューに切り替えて位置指定できるように
    if (viewMode.value !== "map") switchToMap();
}

function openEditModal(spot: Spot) {
    detailModalRef.value?.close();
    editingSpot.value = spot;
    Object.assign(form, {
        name: spot.name,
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
    // タグオブジェクトを初期化（既存タグを仮想オブジェクトに変換）
    selectedTagObjects.value = (spot.tags ?? []).map((name, i) => ({ id: -(i + 1), name }));
    // チェーン店を初期化
    selectedChainStore.value = allChainStores.value.find((c) => c.id === spot.chain_id) ?? null;
    formModalRef.value?.showModal();
}

// ---- 位置指定モード ----
async function togglePickLocation() {
    pickingLocation.value = !pickingLocation.value;
    if (pickingLocation.value) {
        // フォームモーダルを一時的に閉じて地図クリックを受け取れるようにする
        formModalRef.value?.close();
        switchToMap();
    } else {
        // キャンセル時はフォームモーダルを再表示
        formModalRef.value?.showModal();
    }
}

// ---- 保存 ----
async function handleSave() {
    if (!form.name) return;
    saving.value = true;
    try {
        const body: spotApi.SpotBody = {
            name: form.name,
            tags: selectedTagObjects.value.length > 0 ? selectedTagObjects.value.map((t) => t.name) : null,
            chain_id: selectedChainStore.value?.id ?? null,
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
});
</script>
