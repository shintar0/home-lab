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
            <div ref="mapContainer"
                class="w-full rounded-xl overflow-hidden border border-base-200 shadow relative isolate"
                style="height: 65vh; min-height: 300px;">
                <!-- 位置指定モード中のバナー -->
                <div v-if="pickingClub"
                    class="absolute inset-0 z-[1000] flex items-start justify-center pointer-events-none">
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
                    <button class="btn btn-sm btn-ghost ml-auto" @click="detailModalRef?.close()">閉じる</button>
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
                    <div class="form-control">
                        <label class="label">
                            <span class="label-text">ゴルフ場名 <span class="text-error">*</span></span>
                        </label>
                        <input type="text" class="input input-bordered" placeholder="例: ○○カントリークラブ"
                            v-model="wishlistForm.name" @keydown.enter="saveUnvisitedClub" />
                    </div>
                    <div class="form-control">
                        <label class="label">
                            <span class="label-text">住所（任意）</span>
                        </label>
                        <input type="text" class="input input-bordered" placeholder="例: 神奈川県○○市..."
                            v-model="wishlistForm.address" />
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
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue";
import * as golfApi from "../../api/golf";
import type { Clubs, Courses, RoundWithCourses } from "../../../types/golf";

// ---- 状態 ----
const loading = ref(true);
const allClubs = ref<Clubs[]>([]);
const allCourses = ref<Courses[]>([]);
const allRounds = ref<RoundWithCourses[]>([]);
const selectedClub = ref<Clubs | null>(null);
const pickingClub = ref<Clubs | null>(null);

// ---- モーダル ----
const detailModalRef = ref<HTMLDialogElement | null>(null);

// ---- 地図 ----
const mapContainer = ref<HTMLElement | null>(null);
let map: L.Map | null = null;
const markers = new Map<number, L.Marker>();

// ---- 行きたいリスト追加フォーム ----
const wishlistModalRef = ref<HTMLDialogElement | null>(null);
const wishlistForm = ref({ name: "", address: "" });
const savingWishlist = ref(false);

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

// ---- ピンアイコン（行ったゴルフ場: 緑） ----
function createGolfPinIcon(): L.DivIcon {
    return L.divIcon({
        className: "",
        html: `
      <div style="
        width:36px; height:42px; position:relative;
        filter: drop-shadow(0 2px 4px rgba(0,0,0,0.35));
      ">
        <svg viewBox="0 0 36 42" fill="#16a34a" xmlns="http://www.w3.org/2000/svg">
          <path d="M18 0C8.06 0 0 8.06 0 18c0 13.5 18 24 18 24S36 31.5 36 18C36 8.06 27.94 0 18 0z"/>
          <circle cx="18" cy="18" r="10" fill="white" opacity="0.9"/>
        </svg>
        <span class="material-symbols-outlined" style="
          position:absolute; top:6px; left:50%;
          transform: translateX(-50%);
          font-size:16px; color:#16a34a;
          font-variation-settings: 'FILL' 1;
        ">sports_golf</span>
      </div>
    `,
        iconSize: [36, 42],
        iconAnchor: [18, 42],
        popupAnchor: [0, -42],
    });
}

// ---- ピンアイコン（未訪問ゴルフ場: アンバー） ----
function createUnvisitedPinIcon(): L.DivIcon {
    return L.divIcon({
        className: "",
        html: `
      <div style="
        width:36px; height:42px; position:relative;
        filter: drop-shadow(0 2px 4px rgba(0,0,0,0.35));
      ">
        <svg viewBox="0 0 36 42" fill="#d97706" xmlns="http://www.w3.org/2000/svg">
          <path d="M18 0C8.06 0 0 8.06 0 18c0 13.5 18 24 18 24S36 31.5 36 18C36 8.06 27.94 0 18 0z"/>
          <circle cx="18" cy="18" r="10" fill="white" opacity="0.9"/>
        </svg>
        <span class="material-symbols-outlined" style="
          position:absolute; top:6px; left:50%;
          transform: translateX(-50%);
          font-size:16px; color:#d97706;
          font-variation-settings: 'FILL' 1;
        ">star</span>
      </div>
    `,
        iconSize: [36, 42],
        iconAnchor: [18, 42],
        popupAnchor: [0, -42],
    });
}
function initMap() {
    if (!mapContainer.value || map) return;

    map = L.map(mapContainer.value).setView([36.5, 137.0], 6);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
            "© <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap</a> contributors",
        maxZoom: 19,
    }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
        if (!pickingClub.value) return;
        handleMapClick(e.latlng.lat, e.latlng.lng);
    });

    updateMarkers();
}

// ---- マーカー更新 ----
function updateMarkers() {
    if (!map) return;

    markers.forEach((m) => m.remove());
    markers.clear();

    visitedClubs.value
        .filter((c) => c.latitude != null && c.longitude != null)
        .forEach((club) => {
            const marker = L.marker([club.latitude!, club.longitude!], {
                icon: createGolfPinIcon(),
            })
                .addTo(map!)
                .bindTooltip(club.name, { permanent: false, direction: "top" })
                .on("click", () => openDetail(club));
            markers.set(club.id, marker);
        });

    // 未訪問クラブのマーカーを追加（アンバー色のピン）
    unvisitedClubs.value
        .filter((c) => c.latitude != null && c.longitude != null)
        .forEach((club) => {
            const marker = L.marker([club.latitude!, club.longitude!], {
                icon: createUnvisitedPinIcon(),
            })
                .addTo(map!)
                .bindTooltip(`未訪問: ${club.name}`, { permanent: false, direction: "top" })
                .on("click", () => openDetail(club));
            markers.set(club.id, marker);
        });

    // 座標ありの全クラブ（visited + wishlist）に fitBounds
    const allLocated = allClubs.value.filter(
        (c) => c.latitude != null && c.longitude != null,
    );
    if (allLocated.length > 0 && map) {
        const bounds = L.latLngBounds(
            allLocated.map((c) => [c.latitude!, c.longitude!] as [number, number]),
        );
        map.fitBounds(bounds, { padding: [48, 48], maxZoom: 13 });
    }
}

// ---- 位置指定 ----
function startPicking(club: Clubs) {
    pickingClub.value = club;
    map?.getContainer().classList.add("cursor-crosshair");
}

function startPickingFromModal(club: Clubs) {
    detailModalRef.value?.close();
    pickingClub.value = club;
    map?.getContainer().classList.add("cursor-crosshair");
}

function cancelPicking() {
    pickingClub.value = null;
    map?.getContainer().classList.remove("cursor-crosshair");
}

async function handleMapClick(lat: number, lng: number) {
    const club = pickingClub.value;
    if (!club) return;

    pickingClub.value = null;
    map?.getContainer().classList.remove("cursor-crosshair");

    const updated = await golfApi.updateClub(club.id, {
        name: club.name,
        address: club.address ?? null,
        latitude: Math.round(lat * 1e6) / 1e6,
        longitude: Math.round(lng * 1e6) / 1e6,
    });

    // ローカル状態を更新
    const idx = allClubs.value.findIndex((c) => c.id === updated.id);
    if (idx !== -1) allClubs.value[idx] = updated;

    updateMarkers();
}

// ---- 詳細モーダル ----
function openDetail(club: Clubs) {
    selectedClub.value = club;
    detailModalRef.value?.showModal();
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
        const newClub = await golfApi.createClub({
            name: wishlistForm.value.name.trim(),
            address: wishlistForm.value.address || undefined,
            // visited はデフォルト false（未訪問）なので明示しない
        });
        allClubs.value = [...allClubs.value, newClub];
        wishlistModalRef.value?.close();
        wishlistForm.value = { name: "", address: "" };
        updateMarkers();
        // 追加後すぐに位置設定モードへ
        startPicking(newClub);
    } finally {
        savingWishlist.value = false;
    }
}

async function deleteUnvisitedClub(club: Clubs) {
    await golfApi.deleteClub(club.id);
    allClubs.value = allClubs.value.filter((c) => c.id !== club.id);
    detailModalRef.value?.close();
    updateMarkers();
}

// ---- データ取得 ----
onMounted(async () => {
    try {
        const [clubs, courses, rounds] = await Promise.all([
            golfApi.getClubs(),
            golfApi.getCourses(),
            golfApi.getRounds(),
        ]);
        allClubs.value = clubs;
        allCourses.value = courses;
        allRounds.value = rounds;
    } finally {
        loading.value = false;
    }

    await nextTick();
    initMap();
});

onUnmounted(() => {
    map?.remove();
    map = null;
});
</script>
