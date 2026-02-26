<template>
  <div class="space-y-6 pb-20">
    <!-- Header -->
    <div class="flex justify-between items-center">
      <h1 class="text-2xl font-bold flex items-center gap-2">
        <span class="material-symbols-outlined">child_care</span> Growth
      </h1>
      <div class="flex gap-2">
        <select v-if="childrenList.length > 0" v-model="selectedChildId"
          class="select select-bordered select-sm max-w-[150px]">
          <option v-for="c in childrenList" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <button class="btn btn-sm btn-circle btn-ghost" @click="openChildModal">
          <span class="material-symbols-outlined">add</span>
        </button>
        <button v-if="selectedChild" class="btn btn-sm btn-ghost" @click="openChildEditModal">
          Edit
        </button>
        <button v-if="selectedChild" class="btn btn-sm btn-error" :disabled="childDeleting"
          @click="deleteSelectedChild">
          <span v-if="childDeleting" class="loading loading-spinner loading-xs"></span>
          Delete
        </button>
      </div>
    </div>

    <div v-if="loading" class="flex justify-center p-8">
      <span class="loading loading-spinner loading-lg text-primary"></span>
    </div>

    <div v-else-if="!selectedChild" class="text-center py-10">
      <p class="text-gray-500 mb-4">No child selected or registered.</p>
      <button class="btn btn-primary" @click="openChildModal">Add Child</button>
    </div>

    <div v-else class="space-y-6">
      <!-- Child Info Card -->
      <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body">
          <h2 class="card-title justify-between">
            {{ selectedChild.name }}
            <div class="badge badge-outline">{{ selectedChild.sex }}</div>
          </h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
            <div>
              <div class="text-sm text-gray-500">Age</div>
              <div class="text-lg font-bold">{{ ageText }}</div>
              <div class="text-xs text-gray-400">({{ totalDays }} days)</div>
            </div>
            <div>
              <div class="text-sm text-gray-500">Birth Date</div>
              <div class="text-lg">{{ formatDate(selectedChild.birth_date) }}</div>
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
                <div class="stat-value text-xl">{{ lastRecord.weight ?? '-' }} <span
                    class="text-xs font-normal">kg</span>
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

      <!-- Growth Curve Charts -->
      <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body p-4">
          <h2 class="card-title text-base mb-1">Height Curve</h2>
          <p class="text-xs text-gray-400 mb-3">Yellow band = mean ± 1SD</p>
          <div class="h-64 relative w-full">
            <Line :data="heightChartData" :options="heightChartOptions" />
          </div>
        </div>
      </div>

      <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body p-4">
          <h2 class="card-title text-base mb-1">Weight Curve</h2>
          <p class="text-xs text-gray-400 mb-3">Yellow band = mean ± 1SD</p>
          <div class="h-64 relative w-full">
            <Line :data="weightChartData" :options="weightChartOptions" />
          </div>
        </div>
      </div>
    </div>

    <!-- Add / Edit Child Modal -->
    <dialog id="child_modal" class="modal">
      <div class="modal-box">
        <h3 class="font-bold text-lg">{{ childEditMode ? 'Edit Child' : 'Add Child' }}</h3>
        <div class="form-control w-full mt-4">
          <label class="label"><span class="label-text">Name</span></label>
          <input type="text" v-model="childForm.name" class="input input-bordered w-full" />
        </div>
        <div class="form-control w-full mt-2">
          <label class="label"><span class="label-text">Sex</span></label>
          <select class="select select-bordered" v-model="childForm.sex">
            <option value="male">Boy</option>
            <option value="female">Girl</option>
          </select>
        </div>
        <div class="form-control w-full mt-2">
          <label class="label"><span class="label-text">Birth Date</span></label>
          <input type="date" v-model="childForm.birth_date" class="input input-bordered w-full" />
        </div>
        <div class="modal-action">
          <form method="dialog">
            <button class="btn">Cancel</button>
          </form>
          <button class="btn btn-primary" @click="saveChild" :disabled="childSaving">
            <span v-if="childSaving" class="loading loading-spinner"></span>
            {{ childEditMode ? 'Update' : 'Save' }}
          </button>
        </div>
      </div>
    </dialog>

    <!-- Add Record Modal -->
    <dialog id="record_modal" class="modal">
      <div class="modal-box">
        <h3 class="font-bold text-lg">Add Growth Record</h3>
        <div class="form-control w-full mt-4">
          <label class="label"><span class="label-text">Date</span></label>
          <input type="date" v-model="recordForm.record_date" class="input input-bordered w-full" />
        </div>
        <div class="grid grid-cols-2 gap-4 mt-2">
          <div class="form-control w-full">
            <label class="label"><span class="label-text">Height (cm)</span></label>
            <input type="number" step="0.1" v-model.number="recordForm.height" class="input input-bordered w-full" />
          </div>
          <div class="form-control w-full">
            <label class="label"><span class="label-text">Weight (kg)</span></label>
            <input type="number" step="0.1" v-model.number="recordForm.weight" class="input input-bordered w-full" />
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
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from "vue";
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

const loading = ref(true);
const childrenList = ref<Children[]>([]);
const selectedChildId = ref<number | null>(null);
const recordsList = ref<Records[]>([]);
// APIから取得した標準発育値（選択中の子供の性別でフィルタ済み）
const standardGrowthDataList = ref<StandardGrowthData[]>([]);

// フォーム状態
const childSaving = ref(false);
const childDeleting = ref(false);
const childEditMode = ref(false);
const childForm = ref({
  name: "",
  birth_date: "",
  sex: "male"
});

const recordSaving = ref(false);
const recordForm = ref({
  record_date: new Date().toISOString().split("T")[0],
  height: undefined as number | undefined,
  weight: undefined as number | undefined
});

// 選択中の子供データ
const selectedChild = computed(() =>
  childrenList.value.find(c => c.id === selectedChildId.value)
);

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

// 年齢計算ロジック
const calculateAge = (birth: string | Date, target: string | Date = new Date()) => {
  const b = new Date(birth);
  const t = new Date(target);

  // Calculate YMD
  let years = t.getFullYear() - b.getFullYear();
  let months = t.getMonth() - b.getMonth();
  let days = t.getDate() - b.getDate();

  if (days < 0) {
    months--;
    // Get days in previous month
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
  if (!selectedChild.value) return "";
  const { years, months, days } = calculateAge(selectedChild.value.birth_date);
  return `${years}y ${months}m ${days}d`;
});

const totalDays = computed(() => {
  if (!selectedChild.value) return 0;
  const b = new Date(selectedChild.value.birth_date);
  const now = new Date();
  const diff = now.getTime() - b.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
});

const getAgeAt = (date: string | Date) => {
  if (!selectedChild.value) return "";
  const { years, months } = calculateAge(selectedChild.value.birth_date, date);
  return `${years}y ${months}m`;
};

const formatDate = (date: string | Date) => {
  return new Date(date).toLocaleDateString();
};

// チャートの X 軸ラベル範囲（月齢）
const chartMaxMonths = computed(() => {
  if (!selectedChild.value) return 36;
  const birth = new Date(selectedChild.value.birth_date);
  const currentMonths = calcAgeMonths(birth, new Date());
  const lastRecordMonths = lastRecord.value
    ? calcAgeMonths(birth, new Date(lastRecord.value.record_date))
    : 0;
  // 標準データの上限と子供の現在月齢のうち大きい方に余白を加える
  return Math.max(36, currentMonths + 3, lastRecordMonths + 3);
});

// 子供の記録を月齢インデックスで引けるマップに変換
const childRecordsByMonth = computed(() => {
  if (!selectedChild.value) return { height: {} as Record<number, number>, weight: {} as Record<number, number> };
  const birth = new Date(selectedChild.value.birth_date);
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

// 共通チャートオプションファクトリ
const makeChartOptions = (yTitle: string): ChartOptions<'line'> => ({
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
  // 標準データの月齢ラベルは 0〜maxMonths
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
        pointRadius: 4,
        spanGaps: false,
        tension: 0.2,
      },
    ],
  };
});

// 体重チャートデータ
const weightChartData = computed<ChartData<'line'>>(() => {
  const maxMonths = chartMaxMonths.value;
  const stdMap = new Map(standardRows.value.map(r => [r[0], { mean: r[3], sd: r[4] }]));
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
  const childWeights = labels.map((_, m) => childRecordsByMonth.value.weight[m] ?? null);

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
        label: 'Weight (kg)',
        data: childWeights,
        fill: false,
        borderColor: 'rgb(255, 99, 132)',
        backgroundColor: 'rgb(255, 99, 132)',
        borderWidth: 2.5,
        pointRadius: 4,
        spanGaps: false,
        tension: 0.2,
      },
    ],
  };
});

const heightChartOptions = computed(() => makeChartOptions('Height (cm)'));
const weightChartOptions = computed(() => makeChartOptions('Weight (kg)'));

// 初期データ取得
const fetchData = async () => {
  loading.value = true;
  try {
    const children = await growthApi.getChildren();
    childrenList.value = children;
    if (children.length > 0 && !selectedChildId.value) {
      selectedChildId.value = children[0].id;
    } else {
      // Also need to trigger fetch records if initial load has children but selectedChildId was null
      // Watcher will handle it if I set selectedChildId here.
    }
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
};

// 標準発育値の取得（選択中の子供の性別でフィルタリング）
const fetchStandardGrowthData = async () => {
  const sex = selectedChild.value?.sex;
  if (sex !== 'male' && sex !== 'female') {
    standardGrowthDataList.value = [];
    return;
  }
  try {
    standardGrowthDataList.value = await growthApi.getStandardGrowthData({ sex });
  } catch (e) {
    console.error(e);
    standardGrowthDataList.value = [];
  }
};

// 記録データの取得
const fetchRecords = async () => {
  if (!selectedChildId.value) {
    recordsList.value = [];
    return;
  }
  try {
    const recs = await growthApi.getRecords({ child_id: selectedChildId.value });
    recordsList.value = recs;
  } catch (e) {
    console.error(e);
    recordsList.value = [];
  }
};

// 子供選択時に記録と標準発育値を再取得
watch(selectedChildId, () => {
  fetchRecords();
  fetchStandardGrowthData();
});

// 子供登録モーダルの表示
const openChildModal = () => {
  childEditMode.value = false;
  childForm.value = { name: "", birth_date: "", sex: "male" };
  (document.getElementById("child_modal") as HTMLDialogElement)?.showModal();
};

const openChildEditModal = () => {
  if (!selectedChild.value) return;
  childEditMode.value = true;
  childForm.value = {
    name: selectedChild.value.name,
    birth_date: new Date(selectedChild.value.birth_date).toISOString().split("T")[0],
    sex: selectedChild.value.sex
  };
  (document.getElementById("child_modal") as HTMLDialogElement)?.showModal();
};

// 子供情報の保存
const saveChild = async () => {
  if (!childForm.value.name || !childForm.value.birth_date) return;
  childSaving.value = true;
  try {
    if (childEditMode.value && selectedChild.value) {
      const updated = await growthApi.updateChild(selectedChild.value.id, {
        name: childForm.value.name,
        birth_date: new Date(childForm.value.birth_date),
        sex: childForm.value.sex
      });
      const idx = childrenList.value.findIndex(c => c.id === updated.id);
      if (idx >= 0) {
        childrenList.value[idx] = updated;
      }
      selectedChildId.value = updated.id;
    } else {
      const newChild = await growthApi.createChild({
        name: childForm.value.name,
        birth_date: new Date(childForm.value.birth_date),
        sex: childForm.value.sex
      });
      childrenList.value.push(newChild);
      selectedChildId.value = newChild.id;
    }
    (document.getElementById("child_modal") as HTMLDialogElement)?.close();
  } catch (e) {
    console.error(e);
    alert("Failed to save child");
  } finally {
    childSaving.value = false;
  }
};

const deleteSelectedChild = async () => {
  if (!selectedChild.value) return;
  const ok = window.confirm("選択中の子供を削除しますか？");
  if (!ok) return;
  childDeleting.value = true;
  try {
    await growthApi.deleteChild(selectedChild.value.id);
    childrenList.value = childrenList.value.filter(c => c.id !== selectedChild.value?.id);
    if (childrenList.value.length > 0) {
      selectedChildId.value = childrenList.value[0].id;
    } else {
      selectedChildId.value = null;
      recordsList.value = [];
    }
  } catch (e) {
    console.error(e);
    alert("Failed to delete child");
  } finally {
    childDeleting.value = false;
  }
};

// 記録登録モーダルの表示
const openRecordModal = () => {
  recordForm.value = {
    record_date: new Date().toISOString().split("T")[0],
    height: undefined,
    weight: undefined
  };
  (document.getElementById("record_modal") as HTMLDialogElement)?.showModal();
};

// 成長記録の保存
const saveRecord = async () => {
  // 身長・体重のどちらか一方は必須
  if (!selectedChildId.value || (recordForm.value.height == null && recordForm.value.weight == null)) return;
  recordSaving.value = true;
  try {
    const newRecord = await growthApi.createRecord({
      child_id: selectedChildId.value,
      record_date: new Date(recordForm.value.record_date),
      height: recordForm.value.height ?? null,
      weight: recordForm.value.weight ?? null,
    });
    recordsList.value.push(newRecord);
    (document.getElementById("record_modal") as HTMLDialogElement)?.close();
  } catch (e) {
    console.error(e);
    alert("Failed to save record");
  } finally {
    recordSaving.value = false;
  }
};

onMounted(() => {
  fetchData();
});
</script>
