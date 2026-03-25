<template>
    <div class="space-y-6 pb-20">
        <!-- Header -->
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/growth" class="btn btn-ghost btn-circle btn-sm">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined">child_care</span>
                {{ child?.name ?? 'Growth' }}
            </h1>
        </div>

        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <div v-else-if="!child" class="text-center py-10">
            <p class="text-gray-500 mb-4">子供が見つかりませんでした。</p>
            <router-link to="/growth" class="btn btn-primary">戻る</router-link>
        </div>

        <div v-else class="space-y-6">
            <!-- Child Info Card -->
            <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
                <div class="card-body">
                    <h2 class="card-title justify-between">
                        {{ child.name }}
                        <div class="badge badge-outline">{{ child.sex === 'male' ? '男の子' : '女の子' }}</div>
                    </h2>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                        <div>
                            <div class="text-sm text-gray-500">Age</div>
                            <div class="text-lg font-bold">{{ ageText }}</div>
                            <div class="text-xs text-gray-400">({{ totalDays }} days)</div>
                        </div>
                        <div>
                            <div class="text-sm text-gray-500">Birth Date</div>
                            <div class="text-lg">{{ formatDate(child.birth_date) }}</div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Last Record Card -->
            <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
                <div class="card-body">
                    <div class="flex justify-between items-start">
                        <h2 class="card-title text-base">Latest Record</h2>
                        <button class="btn btn-sm btn-primary" @click="openRecordModal">
                            <span class="material-symbols-outlined text-sm">edit</span> Record
                        </button>
                    </div>

                    <div v-if="lastRecord" class="grid grid-cols-2 gap-4 mt-2">
                        <div class="stats shadow stats-vertical lg:stats-horizontal bg-base-200">
                            <div class="stat p-2 place-items-center">
                                <div class="stat-title text-xs">Height</div>
                                <div class="stat-value text-xl">{{ lastRecord.height ?? '-' }} <span
                                        class="text-xs font-normal">cm</span>
                                </div>
                            </div>
                        </div>
                        <div class="stats shadow stats-vertical lg:stats-horizontal bg-base-200">
                            <div class="stat p-2 place-items-center">
                                <div class="stat-title text-xs">Weight</div>
                                <div class="stat-value text-xl">{{ formatWeight(lastRecord.weight).value }} <span
                                        class="text-xs font-normal">{{ formatWeight(lastRecord.weight).unit }}</span>
                                </div>
                            </div>
                        </div>
                        <div class="col-span-2 text-right text-xs text-gray-400 mt-1">
                            Recorded at: {{ formatDate(lastRecord.record_date) }}
                            ({{ getAgeAt(lastRecord.record_date) }})
                        </div>
                    </div>
                    <div v-else class="text-center py-4 text-gray-500 text-sm">
                        No records yet.
                    </div>
                </div>
            </div>

            <!-- Growth Curve Chart -->
            <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
                <div class="card-body p-4">
                    <!-- タブ & 表示範囲 -->
                    <div class="flex flex-wrap justify-between items-center gap-2 mb-3">
                        <div class="tabs tabs-boxed">
                            <button class="tab" :class="{ 'tab-active': chartType === 'height' }"
                                @click="chartType = 'height'">Height</button>
                            <button class="tab" :class="{ 'tab-active': chartType === 'weight' }"
                                @click="chartType = 'weight'">Weight</button>
                        </div>
                        <div class="join">
                            <button v-for="r in rangeOptions" :key="r.value" class="join-item btn btn-xs"
                                :class="chartRange === r.value ? 'btn-primary' : 'btn-ghost border border-base-300'"
                                @click="chartRange = r.value">{{ r.label }}</button>
                        </div>
                    </div>
                    <p class="text-xs text-gray-400 mb-3">Yellow band = mean ± 1SD</p>
                    <div class="h-80 relative w-full">
                        <Line v-if="chartType === 'height'" :data="heightChartData"
                            :options="activeChartOptions('Height (cm)')" />
                        <Line v-else :data="weightChartData" :options="activeChartOptions(`Weight (${weightDisplayUnit})`)" />
                    </div>
                </div>
            </div>
        <!-- 記録一覧 -->
            <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
                <div class="card-body p-4">
                    <h2 class="card-title text-base mb-2">Records</h2>
                    <div v-if="sortedRecords.length === 0" class="text-center py-4 text-gray-500 text-sm">
                        No records yet.
                    </div>
                    <div v-else class="overflow-x-auto">
                        <table class="table table-xs w-full">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Age</th>
                                    <th>Height</th>
                                    <th>Weight</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="record in [...sortedRecords].reverse()" :key="record.id">
                                    <td>{{ formatDate(record.record_date) }}</td>
                                    <td class="text-gray-500">{{ getAgeAt(record.record_date) }}</td>
                                    <td>{{ record.height != null ? `${record.height} cm` : '-' }}</td>
                                    <td>{{ record.weight != null ? `${formatWeight(record.weight).value} ${formatWeight(record.weight).unit}` : '-' }}</td>
                                    <td class="flex gap-1 justify-end">
                                        <button class="btn btn-xs btn-ghost" @click="openEditModal(record)">
                                            <span class="material-symbols-outlined text-sm">edit</span>
                                        </button>
                                        <button class="btn btn-xs btn-ghost text-error" @click="confirmDeleteRecord(record)">
                                            <span class="material-symbols-outlined text-sm">delete</span>
                                        </button>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>

        <!-- 成長記録追加・編集モーダル -->
        <dialog id="record_modal" class="modal">
            <div class="modal-box">
                <h3 class="font-bold text-lg">{{ editingRecordId ? 'Edit Growth Record' : 'Add Growth Record' }}</h3>
                <div class="w-full mt-4">
                    <label class="label block mb-1"><span class="">Date</span></label>
                    <input type="date" v-model="recordForm.record_date" class="input w-full" />
                </div>
                <div class="grid grid-cols-2 gap-4 mt-2">
                    <div class="w-full">
                        <label class="label block mb-1"><span class="">Height (cm)</span></label>
                        <input type="number" step="0.1" v-model.number="recordForm.height" class="input w-full" />
                    </div>
                    <div class="w-full">
                        <label class="label block mb-1"><span class="">Weight (kg)</span></label>
                        <input type="number" step="0.1" v-model.number="recordForm.weight" class="input w-full" />
                    </div>
                </div>
                <div class="modal-action">
                    <form method="dialog">
                        <button class="btn">Cancel</button>
                    </form>
                    <button class="btn btn-primary" @click="saveRecord" :disabled="recordSaving">
                        <span v-if="recordSaving" class="loading loading-spinner"></span>
                        Save
                    </button>
                </div>
            </div>
        </dialog>

        <!-- 削除確認モーダル -->
        <dialog id="delete_record_modal" class="modal">
            <div class="modal-box">
                <h3 class="font-bold text-lg">記録の削除</h3>
                <p class="py-4 text-sm">
                    {{ deletingRecord ? formatDate(deletingRecord.record_date) : '' }} の記録を削除しますか？
                </p>
                <div class="modal-action">
                    <form method="dialog">
                        <button class="btn">キャンセル</button>
                    </form>
                    <button class="btn btn-error" @click="executeDeleteRecord" :disabled="recordDeleting">
                        <span v-if="recordDeleting" class="loading loading-spinner"></span>
                        削除
                    </button>
                </div>
            </div>
        </dialog>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { useRoute } from "vue-router";
import { toJSTDateString } from "../../utils/date";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler,
    type ChartData,
    type ChartOptions
} from 'chart.js';
import { Line } from 'vue-chartjs';
import * as growthApi from '../../api/growth';
import type { Children, Records, StandardGrowthData } from '../../../types/growth';

// チャートライブラリの登録（Filler は SD 帯の塗りつぶしに必要）
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

// チャート用の標準発育値フォーマット: [age_months, height_mean, height_sd, weight_mean, weight_sd]
type StandardRow = [number, number | null, number | null, number | null, number | null];

const route = useRoute();
const childId = Number(route.params.id);

const loading = ref(true);
const child = ref<Children | null>(null);
const recordsList = ref<Records[]>([]);
// APIから取得した標準発育値（子供の性別でフィルタ済み）
const standardGrowthDataList = ref<StandardGrowthData[]>([]);

const recordSaving = ref(false);
// 編集中の記録ID（nullの場合は新規登録モード）
const editingRecordId = ref<number | null>(null);
const recordDeleting = ref(false);
const deletingRecord = ref<Records | null>(null);

const recordForm = ref({
    record_date: toJSTDateString(),
    height: undefined as number | undefined,
    weight: undefined as number | undefined
});

// 日付順にソートされた記録
const sortedRecords = computed(() => {
    return [...recordsList.value].sort((a, b) =>
        new Date(a.record_date).getTime() - new Date(b.record_date).getTime()
    );
});

// 最新の記録
const lastRecord = computed(() => {
    const list = sortedRecords.value;
    return list.length > 0 ? list[list.length - 1] : null;
});

// kg値を適切な単位にフォーマット（10kg未満はg表示）
const formatWeight = (kg: number | null | undefined): { value: string; unit: string } => {
    if (kg == null) return { value: '-', unit: '' };
    if (kg < 10) {
        // 乳幼児期はg単位で表示
        return { value: String(Math.round(kg * 1000)), unit: 'g' };
    }
    return { value: String(kg), unit: 'kg' };
};

// 最新記録の体重を基準にグラフ全体の表示単位を決定
const weightDisplayUnit = computed<'kg' | 'g'>(() => {
    const w = lastRecord.value?.weight;
    return w != null && w < 10 ? 'g' : 'kg';
});

// 表示単位に対応するスケール係数（g表示のとき×1000）
const weightScale = computed(() => weightDisplayUnit.value === 'g' ? 1000 : 1);

// 年齢計算ロジック
const calculateAge = (birth: string | Date, target: string | Date = new Date()) => {
    const b = new Date(birth);
    const t = new Date(target);

    let years = t.getFullYear() - b.getFullYear();
    let months = t.getMonth() - b.getMonth();
    let days = t.getDate() - b.getDate();

    if (days < 0) {
        months--;
        const prevMonth = new Date(t.getFullYear(), t.getMonth(), 0);
        days += prevMonth.getDate();
    }
    if (months < 0) {
        years--;
        months += 12;
    }

    return { years, months, days };
};

// 月齢計算（切り捨て）
const calcAgeMonths = (birth: Date, target: Date): number => {
    return (target.getFullYear() - birth.getFullYear()) * 12
        + (target.getMonth() - birth.getMonth());
};

const ageText = computed(() => {
    if (!child.value) return "";
    const { years, months, days } = calculateAge(child.value.birth_date);
    return `${years}y ${months}m ${days}d`;
});

const totalDays = computed(() => {
    if (!child.value) return 0;
    const b = new Date(child.value.birth_date);
    const now = new Date();
    const diff = now.getTime() - b.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24));
});

const getAgeAt = (date: string | Date) => {
    if (!child.value) return "";
    const { years, months } = calculateAge(child.value.birth_date, date);
    return `${years}y ${months}m`;
};

const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString();
};

// 切り替え状態
const chartType = ref<'height' | 'weight'>('height');

// 表示範囲オプション（月齢）
const rangeOptions = [
    { label: '0-24m', value: 24 },
    { label: '0-6y', value: 72 },
    { label: '0-18y', value: 216 },
] as const;
type RangeValue = typeof rangeOptions[number]['value'];
const chartRange = ref<RangeValue>(24);

// チャートの X 軸ラベル範囲（月齢）: 選択中の範囲を使用
const chartMaxMonths = computed(() => chartRange.value);

// 子供の記録を月齢インデックスで引けるマップに変換
const childRecordsByMonth = computed(() => {
    if (!child.value) return { height: {} as Record<number, number>, weight: {} as Record<number, number> };
    const birth = new Date(child.value.birth_date);
    const height: Record<number, number> = {};
    const weight: Record<number, number> = {};
    for (const r of sortedRecords.value) {
        const months = calcAgeMonths(birth, new Date(r.record_date));
        if (r.height != null) height[months] = r.height;
        if (r.weight != null) weight[months] = r.weight;
    }
    return { height, weight };
});

// APIから取得した標準発育値をチャート用の配列形式に変換して返す
const standardRows = computed((): StandardRow[] => {
    return standardGrowthDataList.value.map(d => [
        d.age_months,
        d.height_mean,
        d.height_sd,
        d.weight_mean,
        d.weight_sd,
    ]);
});

// チャートオプション（表示中のグラフ用にリアクティブに生成）
const activeChartOptions = (yTitle: string): ChartOptions<'line'> => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
        legend: {
            labels: {
                // SD 帯の上限・下限ラベルは凡例から除外
                filter: (item) => item.text !== '' && item.text !== '_sd_upper' && item.text !== '_sd_lower',
            },
        },
    },
    scales: {
        x: {
            title: { display: true, text: 'Age (months)' },
        },
        y: {
            title: { display: true, text: yTitle },
        },
    },
});

// 身長チャートデータ
const heightChartData = computed<ChartData<'line'>>(() => {
    const maxMonths = chartMaxMonths.value;
    const stdMap = new Map(standardRows.value.map(r => [r[0], { mean: r[1], sd: r[2] }]));
    const labels = Array.from({ length: maxMonths + 1 }, (_, i) => String(i));

    const sdUpper = labels.map((_, m) => {
        const s = stdMap.get(m);
        return s?.mean != null && s?.sd != null ? s.mean + s.sd : null;
    });
    const sdLower = labels.map((_, m) => {
        const s = stdMap.get(m);
        return s?.mean != null && s?.sd != null ? s.mean - s.sd : null;
    });
    const meanLine = labels.map((_, m) => stdMap.get(m)?.mean ?? null);
    const childHeights = labels.map((_, m) => childRecordsByMonth.value.height[m] ?? null);

    return {
        labels,
        datasets: [
            {
                // SD 上限（次データセットとの間を黄色で塗りつぶす）
                label: '_sd_upper',
                data: sdUpper,
                fill: '+1',
                backgroundColor: 'rgba(255, 220, 0, 0.35)',
                borderColor: 'transparent',
                borderWidth: 0,
                pointRadius: 0,
                tension: 0.3,
            },
            {
                // SD 下限
                label: '_sd_lower',
                data: sdLower,
                fill: false,
                backgroundColor: 'transparent',
                borderColor: 'transparent',
                borderWidth: 0,
                pointRadius: 0,
                tension: 0.3,
            },
            {
                label: '平均',
                data: meanLine,
                fill: false,
                borderColor: 'rgba(160, 160, 160, 0.9)',
                borderWidth: 1.5,
                borderDash: [5, 4],
                pointRadius: 0,
                tension: 0.3,
            },
            {
                label: 'Height (cm)',
                data: childHeights,
                fill: false,
                borderColor: 'rgb(56, 189, 189)',
                backgroundColor: 'rgb(56, 189, 189)',
                borderWidth: 2.5,
                pointRadius: 2.5,
                spanGaps: false,
                tension: 0.2,
            },
        ],
    };
});

// 体重チャートデータ
const weightChartData = computed<ChartData<'line'>>(() => {
    const maxMonths = chartMaxMonths.value;
    const scale = weightScale.value;
    const unit = weightDisplayUnit.value;
    const stdMap = new Map(standardRows.value.map(r => [r[0], { mean: r[3], sd: r[4] }]));
    const labels = Array.from({ length: maxMonths + 1 }, (_, i) => String(i));

    const sdUpper = labels.map((_, m) => {
        const s = stdMap.get(m);
        return s?.mean != null && s?.sd != null ? (s.mean + s.sd) * scale : null;
    });
    const sdLower = labels.map((_, m) => {
        const s = stdMap.get(m);
        return s?.mean != null && s?.sd != null ? (s.mean - s.sd) * scale : null;
    });
    const meanLine = labels.map((_, m) => {
        const v = stdMap.get(m)?.mean;
        return v != null ? v * scale : null;
    });
    const childWeights = labels.map((_, m) => {
        const v = childRecordsByMonth.value.weight[m];
        return v != null ? v * scale : null;
    });

    return {
        labels,
        datasets: [
            {
                label: '_sd_upper',
                data: sdUpper,
                fill: '+1',
                backgroundColor: 'rgba(255, 220, 0, 0.35)',
                borderColor: 'transparent',
                borderWidth: 0,
                pointRadius: 0,
                tension: 0.3,
            },
            {
                label: '_sd_lower',
                data: sdLower,
                fill: false,
                backgroundColor: 'transparent',
                borderColor: 'transparent',
                borderWidth: 0,
                pointRadius: 0,
                tension: 0.3,
            },
            {
                label: '平均',
                data: meanLine,
                fill: false,
                borderColor: 'rgba(160, 160, 160, 0.9)',
                borderWidth: 1.5,
                borderDash: [5, 4],
                pointRadius: 0,
                tension: 0.3,
            },
            {
                label: `Weight (${unit})`,
                data: childWeights,
                fill: false,
                borderColor: 'rgb(255, 99, 132)',
                backgroundColor: 'rgb(255, 99, 132)',
                borderWidth: 2.5,
                pointRadius: 2.5,
                spanGaps: false,
                tension: 0.2,
            },
        ],
    };
});



// 成長記録モーダルの表示（新規登録）
const openRecordModal = () => {
    editingRecordId.value = null;
    recordForm.value = {
        record_date: toJSTDateString(),
        height: undefined,
        weight: undefined
    };
    (document.getElementById("record_modal") as HTMLDialogElement)?.showModal();
};

// 成長記録モーダルの表示（編集）
const openEditModal = (record: Records) => {
    editingRecordId.value = record.id;
    recordForm.value = {
        record_date: toJSTDateString(new Date(record.record_date)),
        height: record.height ?? undefined,
        weight: record.weight ?? undefined,
    };
    (document.getElementById("record_modal") as HTMLDialogElement)?.showModal();
};

// 成長記録の保存（新規登録・編集共用）
const saveRecord = async () => {
    if (!childId || (recordForm.value.height == null && recordForm.value.weight == null)) return;
    recordSaving.value = true;
    try {
        if (editingRecordId.value != null) {
            // 編集モード
            const updated = await growthApi.updateRecord(editingRecordId.value, {
                child_id: childId,
                record_date: new Date(recordForm.value.record_date),
                height: recordForm.value.height ?? null,
                weight: recordForm.value.weight ?? null,
            });
            const idx = recordsList.value.findIndex(r => r.id === editingRecordId.value);
            if (idx !== -1) recordsList.value[idx] = updated;
        } else {
            // 新規登録モード
            const newRecord = await growthApi.createRecord({
                child_id: childId,
                record_date: new Date(recordForm.value.record_date),
                height: recordForm.value.height ?? null,
                weight: recordForm.value.weight ?? null,
            });
            recordsList.value.push(newRecord);
        }
        (document.getElementById("record_modal") as HTMLDialogElement)?.close();
    } catch (e) {
        console.error(e);
        alert("Failed to save record");
    } finally {
        recordSaving.value = false;
    }
};

// 削除確認モーダルを表示
const confirmDeleteRecord = (record: Records) => {
    deletingRecord.value = record;
    (document.getElementById("delete_record_modal") as HTMLDialogElement)?.showModal();
};

// 記録の削除実行
const executeDeleteRecord = async () => {
    if (!deletingRecord.value) return;
    recordDeleting.value = true;
    try {
        await growthApi.deleteRecord(deletingRecord.value.id);
        recordsList.value = recordsList.value.filter(r => r.id !== deletingRecord.value!.id);
        (document.getElementById("delete_record_modal") as HTMLDialogElement)?.close();
        deletingRecord.value = null;
    } catch (e) {
        console.error(e);
        alert("Failed to delete record");
    } finally {
        recordDeleting.value = false;
    }
};

onMounted(async () => {
    loading.value = true;
    try {
        const [children, records] = await Promise.all([
            growthApi.getChildren(),
            growthApi.getRecords({ child_id: childId }),
        ]);
        child.value = children.find((c) => c.id === childId) ?? null;
        recordsList.value = records;

        // 子供の性別が確定してから標準発育値を取得
        const sex = child.value?.sex;
        if (sex === 'male' || sex === 'female') {
            standardGrowthDataList.value = await growthApi.getStandardGrowthData({ sex });
        }
    } catch (e) {
        console.error(e);
    } finally {
        loading.value = false;
    }
});
</script>
