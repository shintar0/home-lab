<template>
    <div class="space-y-4 pb-20">
        <!-- ヘッダー -->
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined">sports_golf</span> Golf Map
            </h1>
            <div class="flex gap-2 items-center">
                <router-link to="/golf" class="btn btn-ghost btn-sm" title="Golfトップへ戻る">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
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

            <!-- 座標未設定のゴルフ場 -->
            <div v-if="unlocatedClubs.length > 0" class="card bg-base-100 shadow border border-base-200">
                <div class="card-body p-4">
                    <h2 class="card-title text-sm text-base-content/60 mb-2">
                        <span class="material-symbols-outlined text-base">location_off</span>
                        位置未設定のゴルフ場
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
        </div> <!-- v-else -->

        <!-- ラウンド数バッジ付きクラブ詳細モーダル -->
        <dialog ref="detailModalRef" class="modal">
            <div class="modal-box max-w-sm" v-if="selectedClub">
                <h3 class="font-bold text-lg flex items-center gap-2">
                    <span class="material-symbols-outlined text-success">sports_golf</span>
                    {{ selectedClub.name }}
                </h3>
                <div class="mt-2 space-y-1 text-sm">
                    <div v-if="selectedClub.address" class="flex items-start gap-1 text-base-content/70">
                        <span class="material-symbols-outlined text-sm mt-0.5">location_on</span>
                        {{ selectedClub.address }}
                    </div>
                    <div class="flex items-center gap-1 text-base-content/70">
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
                    <button class="btn btn-sm btn-ghost ml-auto" @click="detailModalRef?.close()">閉じる</button>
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

// 行ったゴルフ場（ラウンド記録あり）
const visitedClubs = computed(() =>
    allClubs.value.filter((c) => visitedClubIds.value.has(c.id)),
);

// 行ったゴルフ場のうち座標未設定のもの
const unlocatedClubs = computed(() =>
    visitedClubs.value.filter((c) => c.latitude == null || c.longitude == null),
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

// ---- ピンアイコン ----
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

// ---- 地図初期化 ----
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

    // 座標ありのクラブが複数あればそこに fitBounds
    const located = visitedClubs.value.filter(
        (c) => c.latitude != null && c.longitude != null,
    );
    if (located.length > 0 && map) {
        const bounds = L.latLngBounds(
            located.map((c) => [c.latitude!, c.longitude!] as [number, number]),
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
