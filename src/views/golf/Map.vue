<template>
    <div class="space-y-4 pb-20">
        <!-- ヘッダー -->
        <div class="flex justify-between items-center">
            <div class="flex items-center gap-2">
                <router-link to="/golf" class="btn btn-ghost btn-circle btn-sm" title="Golfトップへ戻る">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <h1 class="text-2xl font-bold flex items-center gap-2">
                    <span class="material-symbols-outlined">sports_golf</span> Golf Map
                </h1>
            </div>
            <div class="flex gap-2 items-center">
                <button class="btn btn-warning btn-sm gap-1" @click="wishlistModalRef?.showModal()" title="未訪問のゴルフ場を追加">
                    <span class="material-symbols-outlined text-sm">add_location_alt</span>
                    <span class="hidden sm:inline">未訪問追加</span>
                </button>
            </div>
        </div>

        <!-- ローディング -->
        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-success"></span>
        </div>

        <div v-else>
            <!-- 地図 -->
            <div class="w-full rounded-xl overflow-hidden border border-base-200 shadow relative isolate"
                style="height: 65vh; min-height: 300px;">
                <!-- 位置指定モード中のバナー -->
                <div v-if="pickingClub"
                    class="absolute inset-0 z-1000 flex items-start justify-center pointer-events-none">
                    <div
                        class="bg-success text-success-content px-4 py-2 rounded-b-xl text-sm font-medium shadow-lg flex items-center gap-3 pointer-events-auto">
                        <span class="material-symbols-outlined text-sm">my_location</span>
                        地図をクリックして <strong>{{ pickingClub.name }}</strong> の位置を指定
                        <button class="btn btn-xs btn-ghost text-success-content border border-success-content/40"
                            @click="cancelPicking">
                            キャンセル
                        </button>
                    </div>
                </div>

                <!-- OpenLayers マップ -->
                <ol-map ref="mapRef" style="width: 100%; height: 100%;" :loadTilesWhileAnimating="true"
                    :loadTilesWhileInteracting="true" @rendercomplete="handleRenderComplete"
                    @singleclick="handleMapSingleClick">
                    <ol-view ref="viewRef" :center="initialCenter" :zoom="6" projection="EPSG:3857" />
                    <ol-tile-layer>
                        <ol-source-osm />
                    </ol-tile-layer>

                    <!-- 行ったゴルフ場のマーカー（緑ピン） -->
                    <ol-overlay v-for="club in locatedVisitedClubs" :key="`v-${club.id}`"
                        :position="fromLonLat([club.longitude!, club.latitude!])" :stopEvent="false">
                        <div :style="{ pointerEvents: pickingClub ? 'none' : 'auto' }" class="cursor-pointer"
                            :title="club.name" @click.stop="openDetail(club)">
                            <MapPinIcon color="#16a34a" icon="sports_golf" />
                        </div>
                    </ol-overlay>

                    <!-- 未訪問ゴルフ場のマーカー（アンバーピン） -->
                    <ol-overlay v-for="club in locatedUnvisitedClubs" :key="`u-${club.id}`"
                        :position="fromLonLat([club.longitude!, club.latitude!])" :stopEvent="false">
                        <div :style="{ pointerEvents: pickingClub ? 'none' : 'auto' }" class="cursor-pointer"
                            :title="`未訪問: ${club.name}`" @click.stop="openDetail(club)">
                            <MapPinIcon color="#d97706" icon="star" />
                        </div>
                    </ol-overlay>
                </ol-map>
            </div>

            <!-- 座標未設定（行ったゴルフ場） -->
            <div v-if="unlocatedClubs.length > 0" class="card bg-base-100 shadow border border-base-200">
                <div class="card-body p-4">
                    <h2 class="card-title text-sm text-base-content/60 mb-2">
                        <span class="material-symbols-outlined text-base">location_off</span>
                        位置未設定のゴルフ場（行った）
                    </h2>
                    <div class="flex flex-wrap gap-2">
                        <button v-for="club in unlocatedClubs" :key="club.id" class="btn btn-outline btn-sm gap-1"
                            @click="startPicking(club)">
                            <span class="material-symbols-outlined text-sm">add_location</span>
                            {{ club.name }}
                        </button>
                    </div>
                </div>
            </div>

            <!-- 座標未設定（未訪問ゴルフ場） -->
            <div v-if="unlocatedUnvisitedClubs.length > 0" class="card bg-base-100 shadow border border-warning/30">
                <div class="card-body p-4">
                    <h2 class="card-title text-sm text-warning mb-2">
                        <span class="material-symbols-outlined text-base">location_off</span>
                        位置未設定のゴルフ場（未訪問）
                    </h2>
                    <div class="flex flex-wrap gap-2">
                        <button v-for="club in unlocatedUnvisitedClubs" :key="club.id"
                            class="btn btn-warning btn-outline btn-sm gap-1" @click="startPicking(club)">
                            <span class="material-symbols-outlined text-sm">add_location</span>
                            {{ club.name }}
                        </button>
                    </div>
                </div>
            </div>
        </div> <!-- v-else -->

        <!-- ラウンド数バッジ付きクラブ詳細モーダル -->
        <dialog ref="detailModalRef" class="modal">
            <div class="modal-box max-w-sm" v-if="selectedClub">
                <h3 class="font-bold text-lg flex items-center gap-2">
                    <span class="material-symbols-outlined text-success">sports_golf</span>
                    {{ selectedClub.name }}
                </h3>
                <div class="mt-2 space-y-1 text-sm">
                    <div v-if="!selectedClub.visited && !visitedClubIds.has(selectedClub.id)"
                        class="badge badge-warning gap-1">
                        <span class="material-symbols-outlined text-xs">location_off</span>
                        未訪問
                    </div>
                    <div v-if="selectedClub.address" class="flex items-start gap-1 text-base-content/70">
                        <span class="material-symbols-outlined text-sm mt-0.5">location_on</span>
                        {{ selectedClub.address }}
                    </div>
                    <div v-if="selectedClub.visited || visitedClubIds.has(selectedClub.id)"
                        class="flex items-center gap-1 text-base-content/70">
                        <span class="material-symbols-outlined text-sm">flag</span>
                        {{ roundCountByClub(selectedClub.id) }} ラウンド
                    </div>
                    <div v-if="selectedClub.latitude && selectedClub.longitude"
                        class="flex items-center gap-1 text-base-content/50 text-xs font-mono">
                        <span class="material-symbols-outlined text-xs">my_location</span>
                        {{ selectedClub.latitude.toFixed(5) }}, {{ selectedClub.longitude.toFixed(5) }}
                    </div>
                </div>

                <!-- タグ表示・編集エリア -->
                <div class="mt-3">
                    <div class="flex items-center gap-1 mb-1">
                        <span class="material-symbols-outlined text-sm text-base-content/60">label</span>
                        <span class="text-xs text-base-content/60">タグ</span>
                    </div>
                    <!-- タグ編集モードでない場合：バッジ表示 + 編集ボタン -->
                    <div v-if="!tagEditMode" class="flex flex-wrap gap-1 items-center min-h-6">
                        <span v-if="selectedClub.tags && selectedClub.tags.length > 0"
                            v-for="tag in selectedClub.tags" :key="tag.id"
                            class="badge badge-outline badge-sm">{{ tag.name }}</span>
                        <span v-else class="text-xs text-base-content/40">タグなし</span>
                        <button class="btn btn-ghost btn-xs ml-1" @click="startTagEdit">
                            <span class="material-symbols-outlined text-xs">edit</span>
                        </button>
                    </div>
                    <!-- タグ編集モード：AutocompleteSelect -->
                    <div v-else class="space-y-2">
                        <AutocompleteSelect
                            :options="allClubTags"
                            v-model="editingTags"
                            :multiple="true"
                            placeholder="タグを検索または新規追加..."
                            :onCreate="createClubTagAndAdd"
                        />
                        <div class="flex gap-1 justify-end">
                            <button class="btn btn-xs btn-ghost" @click="cancelTagEdit">キャンセル</button>
                            <button class="btn btn-xs btn-primary" :disabled="savingTags" @click="saveClubTags">
                                <span class="loading loading-spinner loading-xs" v-if="savingTags"></span>
                                保存
                            </button>
                        </div>
                    </div>
                </div>

                <div class="modal-action flex gap-2 flex-wrap">
                    <button v-if="selectedClub.latitude && selectedClub.longitude" class="btn btn-sm btn-outline gap-1"
                        @click="openGoogleMaps(selectedClub.latitude!, selectedClub.longitude!, selectedClub.name)">
                        <span class="material-symbols-outlined text-sm">open_in_new</span>
                        Google Maps
                    </button>
                    <button class="btn btn-sm btn-outline gap-1" @click="startPickingFromModal(selectedClub)">
                        <span class="material-symbols-outlined text-sm">edit_location</span>
                        位置を{{ selectedClub.latitude ? '修正' : '設定' }}
                    </button>
                    <button v-if="!selectedClub.visited && !visitedClubIds.has(selectedClub.id)"
                        class="btn btn-sm btn-error btn-outline gap-1" @click="deleteUnvisitedClub(selectedClub)">
                        <span class="material-symbols-outlined text-sm">delete</span>
                        削除
                    </button>
                    <button class="btn btn-sm btn-ghost ml-auto" @click="closeDetailModal">閉じる</button>
                </div>
            </div>
            <form method="dialog" class="modal-backdrop"><button>close</button></form>
        </dialog>

        <!-- 行きたいゴルフ場の追加モーダル -->
        <dialog ref="wishlistModalRef" class="modal">
            <div class="modal-box max-w-sm">
                <h3 class="font-bold text-lg flex items-center gap-2">
                    <span class="material-symbols-outlined text-warning">add_location_alt</span>
                    未訪問のゴルフ場を追加
                </h3>
                <div class="mt-4 space-y-3">
                    <div class="">
                        <label class="label block mb-1">
                            <span class="">ゴルフ場名 <span class="text-error">*</span></span>
                        </label>
                        <input type="text" class="input" placeholder="例: ○○カントリークラブ" v-model="wishlistForm.name"
                            @keydown.enter="saveUnvisitedClub" />
                    </div>
                    <div class="">
                        <label class="label block mb-1">
                            <span class="">住所（任意）</span>
                        </label>
                        <input type="text" class="input" placeholder="例: 神奈川県○○市..." v-model="wishlistForm.address" />
                    </div>
                    <div class="">
                        <label class="label block mb-1">
                            <span class="">タグ（任意）</span>
                        </label>
                        <AutocompleteSelect
                            :options="allClubTags"
                            v-model="wishlistForm.tags"
                            :multiple="true"
                            placeholder="タグを検索または新規追加..."
                            :onCreate="createClubTagLocal"
                        />
                    </div>
                    <p class="text-xs text-base-content/50">
                        <span class="material-symbols-outlined text-xs align-middle">info</span>
                        追加後に地図をクリックして位置を設定できます（行ったらラウンド登録で行ったゴルフ場に変わります）
                    </p>
                </div>
                <div class="modal-action">
                    <button class="btn btn-warning gap-1" :disabled="!wishlistForm.name.trim() || savingWishlist"
                        @click="saveUnvisitedClub">
                        <span class="loading loading-spinner loading-xs" v-if="savingWishlist"></span>
                        <span class="material-symbols-outlined text-sm" v-else>add_location_alt</span>
                        追加
                    </button>
                    <button class="btn btn-ghost" @click="wishlistModalRef?.close()">キャンセル</button>
                </div>
            </div>
            <form method="dialog" class="modal-backdrop"><button>close</button></form>
        </dialog>
    </div>
</template>

<script setup lang="ts">
import { boundingExtent } from "ol/extent";
import type MapBrowserEvent from "ol/MapBrowserEvent";
import { fromLonLat, toLonLat } from "ol/proj";
import type View from "ol/View";
import type { Map as OlMap } from "ol";
import { computed, onMounted, ref, watch } from "vue";
import MapPinIcon from "../../components/MapPinIcon.vue";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";
import * as golfApi from "../../api/golf";
import type { ClubTag, ClubWithTags, Courses, RoundWithCourses } from "../../../types/golf";

// ---- 状態 ----
const loading = ref(true);
const allClubs = ref<ClubWithTags[]>([]);
const allClubTags = ref<ClubTag[]>([]);
const allCourses = ref<Courses[]>([]);
const allRounds = ref<RoundWithCourses[]>([]);
const selectedClub = ref<ClubWithTags | null>(null);
const pickingClub = ref<ClubWithTags | null>(null);

// ---- モーダル ----
const detailModalRef = ref<HTMLDialogElement | null>(null);

// ---- OpenLayers ----
const mapRef = ref<{ map: OlMap } | null>(null);
const viewRef = ref<{ view: View } | null>(null);
// 初期中心座標（日本中央付近）
const initialCenter = fromLonLat([137.0, 36.5]);
let initialFitDone = false;

// ---- 行きたいリスト追加フォーム ----
const wishlistModalRef = ref<HTMLDialogElement | null>(null);
const wishlistForm = ref<{
    name: string;
    address: string;
    tags: ClubTag[];
}>({ name: "", address: "", tags: [] });
const savingWishlist = ref(false);

// ---- タグ編集（詳細モーダル） ----
const tagEditMode = ref(false);
const editingTags = ref<ClubTag[]>([]);
const savingTags = ref(false);

// ---- ラウンドを持つクラブIDの集合 ----
const visitedClubIds = computed<Set<number>>(() => {
    const courseIdToClubId = new Map<number, number>(
        allCourses.value.map((c) => [c.id, c.club_id]),
    );
    const ids = new Set<number>();
    for (const round of allRounds.value) {
        for (const courseId of round.course_ids) {
            const clubId = courseIdToClubId.get(courseId);
            if (clubId !== undefined) ids.add(clubId);
        }
    }
    return ids;
});

// 行ったゴルフ場（ラウンド記録あり、または手動で visited=true にしたクラブ）
const visitedClubs = computed(() =>
    allClubs.value.filter((c) => visitedClubIds.value.has(c.id) || c.visited),
);

// 未訪問ゴルフ場（ラウンド記録なし、かつ visited=false）
const unvisitedClubs = computed(() =>
    allClubs.value.filter((c) => !c.visited && !visitedClubIds.value.has(c.id)),
);

// 行ったゴルフ場のうち座標未設定のもの
const unlocatedClubs = computed(() =>
    visitedClubs.value.filter((c) => c.latitude == null || c.longitude == null),
);

// 未訪問ゴルフ場のうち座標未設定のもの
const unlocatedUnvisitedClubs = computed(() =>
    unvisitedClubs.value.filter((c) => c.latitude == null || c.longitude == null),
);

// クラブIDに対するラウンド数
const roundCountByClub = (clubId: number): number => {
    const courseIdToClubId = new Map<number, number>(
        allCourses.value.map((c) => [c.id, c.club_id]),
    );
    return allRounds.value.filter((r) =>
        r.course_ids.some((cid) => courseIdToClubId.get(cid) === clubId),
    ).length;
};

// 座標ありの行ったゴルフ場
const locatedVisitedClubs = computed(() =>
    visitedClubs.value.filter((c) => c.latitude != null && c.longitude != null),
);

// 座標ありの未訪問ゴルフ場
const locatedUnvisitedClubs = computed(() =>
    unvisitedClubs.value.filter((c) => c.latitude != null && c.longitude != null),
);

// ---- 初回描画後に全マーカーが収まるようにフィット ----
function handleRenderComplete() {
    if (initialFitDone) return;
    fitToMarkers();
    initialFitDone = true;
}

// ---- マップの全マーカーが収まる範囲にビューをフィット ----
function fitToMarkers() {
    const allLocated = allClubs.value.filter(
        (c) => c.latitude != null && c.longitude != null,
    );
    if (allLocated.length === 0) return;
    const coords = allLocated.map((c) => fromLonLat([c.longitude!, c.latitude!]));
    const extent = boundingExtent(coords);
    viewRef.value?.view.fit(extent, { padding: [48, 48, 48, 48], maxZoom: 13 });
}

// ---- マップシングルクリック（位置指定モード時のみ座標を取得） ----
function handleMapSingleClick(event: MapBrowserEvent<PointerEvent>) {
    if (!pickingClub.value) return;
    const [lng, lat] = toLonLat(event.coordinate);
    handleMapClick(lat, lng);
}

// ---- 位置指定モードの切り替えに合わせてカーソルを変更 ----
watch(pickingClub, (club) => {
    const viewport = mapRef.value?.map.getViewport() as HTMLElement | undefined;
    if (viewport) {
        viewport.style.cursor = club ? "crosshair" : "";
    }
});

// ---- 位置指定 ----
function startPicking(club: ClubWithTags) {
    pickingClub.value = club;
}

function startPickingFromModal(club: ClubWithTags) {
    detailModalRef.value?.close();
    pickingClub.value = club;
}

function cancelPicking() {
    pickingClub.value = null;
}

async function handleMapClick(lat: number, lng: number) {
    const club = pickingClub.value;
    if (!club) return;

    pickingClub.value = null;

    const updated = await golfApi.updateClub(club.id, {
        name: club.name,
        address: club.address ?? null,
        latitude: Math.round(lat * 1e6) / 1e6,
        longitude: Math.round(lng * 1e6) / 1e6,
    });

    // ローカル状態を更新（タグは引き継ぎ）
    const updatedWithTags: ClubWithTags = { ...updated, tags: club.tags };
    const idx = allClubs.value.findIndex((c) => c.id === updated.id);
    if (idx !== -1) allClubs.value[idx] = updatedWithTags;
}

// ---- 詳細モーダル ----
function openDetail(club: ClubWithTags) {
    selectedClub.value = club;
    tagEditMode.value = false;
    detailModalRef.value?.showModal();
}

// 詳細モーダルを閉じる（タグ編集モードもリセット）
function closeDetailModal() {
    tagEditMode.value = false;
    detailModalRef.value?.close();
}

// ---- Google Maps ----
function openGoogleMaps(lat: number, lng: number, name?: string | null) {
    const query = name ? encodeURIComponent(name) : `${lat},${lng}`;
    window.open(
        `https://www.google.com/maps/search/?api=1&query=${query}&center=${lat},${lng}`,
        "_blank",
        "noopener,noreferrer",
    );
}

// ---- wishlistクラブの追加・削除 ----
async function saveUnvisitedClub() {
    if (!wishlistForm.value.name.trim() || savingWishlist.value) return;
    savingWishlist.value = true;
    try {
        // クラブ作成
        const newClub = await golfApi.createClub({
            name: wishlistForm.value.name.trim(),
            address: wishlistForm.value.address || undefined,
            // visited はデフォルト false（未訪問）なので明示しない
        });

        // 選択されたタグをattach
        const attachedTags: ClubTag[] = [];
        for (const tag of wishlistForm.value.tags) {
            if (tag.id < 0) {
                // 新規タグを作成してからattach
                const newTag = await golfApi.createClubTag({ name: tag.name });
                await golfApi.attachTagToClub(newClub.id, newTag.id);
                allClubTags.value = [...allClubTags.value, newTag].sort((a, b) => a.name.localeCompare(b.name));
                attachedTags.push(newTag);
            } else {
                await golfApi.attachTagToClub(newClub.id, tag.id);
                attachedTags.push(tag);
            }
        }

        const newClubWithTags: ClubWithTags = { ...newClub, tags: attachedTags };
        allClubs.value = [...allClubs.value, newClubWithTags];
        wishlistModalRef.value?.close();
        wishlistForm.value = { name: "", address: "", tags: [] };
        // 追加後すぐに位置設定モードへ
        startPicking(newClubWithTags);
    } finally {
        savingWishlist.value = false;
    }
}

async function deleteUnvisitedClub(club: ClubWithTags) {
    await golfApi.deleteClub(club.id);
    allClubs.value = allClubs.value.filter((c) => c.id !== club.id);
    tagEditMode.value = false;
    detailModalRef.value?.close();
}

// ---- タグ編集 ----

/** 全タグまたはフォーム内タグを新規登録する（wishlistForm用: APIコールなしの仮オブジェクト） */
const createClubTagLocal = async (name: string): Promise<ClubTag> => {
    return { id: Date.now() * -1, name, created_at: new Date(), updated_at: new Date() };
};

/** 詳細モーダルのタグ編集用: 新規タグは即時API又入 */
const createClubTagAndAdd = async (name: string): Promise<ClubTag> => {
    const newTag = await golfApi.createClubTag({ name });
    allClubTags.value = [...allClubTags.value, newTag].sort((a, b) => a.name.localeCompare(b.name));
    return newTag;
};

function startTagEdit() {
    if (!selectedClub.value) return;
    editingTags.value = [...selectedClub.value.tags];
    tagEditMode.value = true;
}

function cancelTagEdit() {
    tagEditMode.value = false;
}

async function saveClubTags() {
    if (!selectedClub.value || savingTags.value) return;
    savingTags.value = true;
    try {
        const club = selectedClub.value;
        const originalTagIds = new Set(club.tags.map((t) => t.id));
        const editingIds = new Set(editingTags.value.filter((t) => t.id > 0).map((t) => t.id));

        // 削除されたタグをdetach
        for (const tag of club.tags) {
            if (!editingIds.has(tag.id)) {
                await golfApi.detachTagFromClub(club.id, tag.id);
            }
        }

        // 追加されたタグをattach（新規タグは作成済み）
        const finalTags: ClubTag[] = [];
        for (const tag of editingTags.value) {
            if (!originalTagIds.has(tag.id)) {
                // 新規タグ（createClubTagAndAddで既に登録済み）または既存タグをattach
                await golfApi.attachTagToClub(club.id, tag.id);
            }
            finalTags.push(tag);
        }

        // ローカルのclubsのtagsUpdating
        const updatedClub: ClubWithTags = { ...club, tags: finalTags };
        const idx = allClubs.value.findIndex((c) => c.id === club.id);
        if (idx !== -1) allClubs.value[idx] = updatedClub;
        selectedClub.value = updatedClub;
        tagEditMode.value = false;
    } finally {
        savingTags.value = false;
    }
}

// ---- データ取得 ----
onMounted(async () => {
    try {
        const [clubs, clubTags, courses, rounds] = await Promise.all([
            golfApi.getClubs(),
            golfApi.getClubTags(),
            golfApi.getCourses(),
            golfApi.getRounds(),
        ]);
        allClubs.value = clubs;
        allClubTags.value = clubTags;
        allCourses.value = courses;
        allRounds.value = rounds;
    } finally {
        loading.value = false;
    }
});
</script>
