<template>
    <div class="space-y-4 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center gap-2">
            <RouterLink to="/spot" class="btn btn-ghost btn-sm btn-square">
                <span class="material-symbols-outlined text-sm">arrow_back</span>
            </RouterLink>
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined text-primary">map</span>
                都道府県マップ
            </h1>
        </div>

        <!-- ローディング -->
        <div v-if="loading" class="flex justify-center py-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <template v-else>
            <!-- 統計カード -->
            <div class="card bg-base-100 shadow border border-base-200">
                <div class="card-body p-4">
                    <div class="flex items-center justify-between">
                        <div>
                            <p class="text-3xl font-bold text-primary">
                                {{ visitedPrefCount }}<span class="text-lg text-base-content/60"> / 47</span>
                            </p>
                            <p class="text-sm text-base-content/60">都道府県を訪問済み</p>
                        </div>
                        <span class="material-symbols-outlined text-5xl text-primary/20">flag</span>
                    </div>
                    <progress class="progress progress-primary mt-2" :value="visitedPrefCount" max="47"></progress>
                </div>
            </div>

            <!-- 都道府県グリッド（地域順） -->
            <div class="space-y-3">
                <div v-for="region in REGIONS" :key="region.label">
                    <p class="text-xs text-base-content/50 mb-1">{{ region.label }}</p>
                    <div class="flex flex-wrap gap-1.5">
                        <button v-for="pref in region.prefs" :key="pref"
                            class="btn btn-sm text-xs min-w-[4rem] transition-all"
                            :class="visitedPrefs.has(pref) ? 'btn-primary' : 'btn-ghost btn-outline text-base-content/40'"
                            @click="openPrefModal(pref)">
                            {{ pref.replace(/[都道府県]$/, "") }}
                        </button>
                    </div>
                </div>
            </div>
        </template>
    </div>

    <!-- 都道府県別スポットモーダル -->
    <dialog ref="prefModalRef" class="modal">
        <div class="modal-box max-w-md">
            <form method="dialog">
                <button class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">✕</button>
            </form>
            <h3 class="font-bold text-lg mb-4 flex items-center gap-2">
                <span class="material-symbols-outlined text-primary">location_on</span>
                {{ selectedPref }}
            </h3>
            <div v-if="prefSpots.length === 0" class="text-sm text-base-content/50 text-center py-6">
                スポットが登録されていません
            </div>
            <ul v-else class="space-y-0 divide-y divide-base-200">
                <li v-for="spot in prefSpots" :key="spot.id" class="flex items-center gap-2 py-2">
                    <span v-if="spot.visited" class="badge badge-sm badge-success shrink-0">行った</span>
                    <span v-else class="badge badge-sm badge-warning shrink-0">行きたい</span>
                    <span class="text-sm font-medium truncate">{{ spot.name }}</span>
                </li>
            </ul>
            <div class="modal-action">
                <button class="btn btn-ghost" @click="prefModalRef?.close()">閉じる</button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import * as spotApi from "../../api/spot";
import type { Spot } from "../../../types/spot";

// ---- 都道府県リスト（地域別） ----
const REGIONS = [
    { label: "北海道", prefs: ["北海道"] },
    { label: "東北", prefs: ["青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県"] },
    { label: "関東", prefs: ["茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県"] },
    { label: "中部", prefs: ["新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県", "静岡県", "愛知県"] },
    { label: "近畿", prefs: ["三重県", "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県"] },
    { label: "中国", prefs: ["鳥取県", "島根県", "岡山県", "広島県", "山口県"] },
    { label: "四国", prefs: ["徳島県", "香川県", "愛媛県", "高知県"] },
    { label: "九州・沖縄", prefs: ["福岡県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県"] },
] as const;

// フラットなリスト（マッチ検索用）
const ALL_PREFECTURES = REGIONS.flatMap((r) => r.prefs);

// ---- 状態 ----
const loading = ref(true);
const allSpots = ref<Spot[]>([]);
const selectedPref = ref<string | null>(null);
const prefModalRef = ref<HTMLDialogElement | null>(null);

// ---- 住所から都道府県を抽出 ----
function extractPrefecture(address: string | null | undefined): string | null {
    if (!address) return null;
    for (const pref of ALL_PREFECTURES) {
        if (address.includes(pref)) return pref;
    }
    return null;
}

// ---- 訪問済みスポットのある都道府県セット ----
const visitedPrefs = computed(() => {
    const set = new Set<string>();
    for (const spot of allSpots.value) {
        if (!spot.visited) continue;
        const pref = extractPrefecture(spot.address);
        if (pref) set.add(pref);
    }
    return set;
});

const visitedPrefCount = computed(() => visitedPrefs.value.size);

// ---- モーダル表示する都道府県のスポット一覧 ----
const prefSpots = computed(() => {
    if (!selectedPref.value) return [];
    // 訪問済みを先に表示
    return allSpots.value
        .filter((s) => extractPrefecture(s.address) === selectedPref.value)
        .sort((a, b) => Number(b.visited) - Number(a.visited));
});

function openPrefModal(pref: string) {
    selectedPref.value = pref;
    prefModalRef.value?.showModal();
}

// ---- データ取得 ----
onMounted(async () => {
    try {
        allSpots.value = await spotApi.getSpots();
    } finally {
        loading.value = false;
    }
});
</script>
