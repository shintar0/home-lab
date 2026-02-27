<template>
  <div class="space-y-6 pb-20">
    <!-- Header -->
    <div class="flex justify-between items-center">
      <h1 class="text-2xl font-bold flex items-center gap-2">
        <router-link to="/golf/scores" class="btn btn-ghost btn-circle btn-sm">
          <span class="material-symbols-outlined">arrow_back</span>
        </router-link>
        <span class="material-symbols-outlined">description</span> Score Detail
      </h1>
      <div class="flex items-center gap-2">
        <button v-if="!editing" class="btn btn-sm" :disabled="loading || !round" @click="startEdit">
          Edit
        </button>
        <button v-if="!editing" class="btn btn-error btn-sm" :disabled="loading || deleting || !round"
          @click="onDelete">
          <span v-if="deleting" class="loading loading-spinner loading-xs" />Delete
        </button>
        <button v-else class="btn btn-primary btn-sm" :disabled="saving" @click="onSave">
          <span v-if="saving" class="loading loading-spinner loading-xs" />Save
        </button>
        <button v-if="editing" class="btn btn-ghost btn-sm" :disabled="saving" @click="cancelEdit">
          Cancel
        </button>
      </div>
    </div>

    <div v-if="loading" class="text-center py-10">
      Loading...
    </div>

    <div v-else-if="error" class="alert alert-error">
      {{ error }}
    </div>

    <div v-else-if="round" class="space-y-6">
      <!-- Round Info -->
      <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body">
          <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 class="card-title text-xl">{{ round.club?.name || 'Unknown Club' }}</h2>
              <p class="text-gray-500">{{ formatDate(displayPlayedAt) }}</p>
            </div>
            <div v-if="editing" class="form-control w-48">
              <label class="label"><span class="label-text">プレー日</span></label>
              <input v-model="roundDate" type="date" class="input input-bordered" />
            </div>
          </div>

          <div class="stats shadow mt-4">
            <div class="stat">
              <div class="stat-title">Total Score</div>
              <div class="stat-value">{{ totalScore }}</div>
            </div>
            <div class="stat">
              <div class="stat-title">Total Putts</div>
              <div class="stat-value">{{ totalPutts }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Score Cards -->
      <div v-for="course in displayCourses" :key="course.id"
        class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 overflow-x-auto">
        <div class="card-body p-4 sm:p-8">
          <div class="flex items-center justify-between mb-4">
            <h3 class="card-title text-lg">{{ course.name }} Course</h3>
          </div>
          <table class="table table-xs sm:table-sm text-center">
            <thead>
              <tr>
                <th>Hole</th>
                <th v-for="hole in course.holes" :key="hole.holeId">{{ hole.holeNumber }}</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              <!-- Par -->
              <tr>
                <td class="font-bold">Par</td>
                <td v-for="hole in course.holes" :key="hole.holeId">
                  <template v-if="editing">
                    <input v-model.number="hole.par" type="number" min="3" max="6"
                      class="input input-bordered input-xs w-16" />
                  </template>
                  <template v-else>{{ hole.par }}</template>
                </td>
                <td class="font-bold">{{ sum(course.holes, 'par') }}</td>
              </tr>
              <!-- Score -->
              <tr>
                <td class="font-bold">Score</td>
                <td v-for="hole in course.holes" :key="hole.holeId"
                  :class="!editing ? getScoreClass(hole.strokes, hole.par) : ''">
                  <template v-if="editing">
                    <input v-model.number="hole.strokes" type="number" min="1"
                      class="input input-bordered input-xs w-16" />
                  </template>
                  <template v-else>{{ hole.strokes }}</template>
                </td>
                <td class="font-bold">{{ sum(course.holes, 'strokes') }}</td>
              </tr>
              <!-- Putts -->
              <tr>
                <td class="font-bold">Putts</td>
                <td v-for="hole in course.holes" :key="hole.holeId" :class="!editing ? getPuttClass(hole.putters) : ''">
                  <template v-if="editing">
                    <input v-model.number="hole.putters" type="number" min="0"
                      class="input input-bordered input-xs w-16" />
                  </template>
                  <template v-else>{{ hole.putters }}</template>
                </td>
                <td class="font-bold">{{ sum(course.holes, 'putters') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import * as golfApi from "../../api/golf";
import type { RoundDetail } from "../../../types/golf";
import type { RoundBulkUpdateInput } from "../../../validations/golf/round-bulk";

type HoleForm = {
  holeId: number;
  holeNumber: number;
  par: number;
  strokes: number;
  putters: number;
};

type CourseForm = {
  courseId: number;
  courseName: string;
  holes: HoleForm[];
};

const route = useRoute();
const router = useRouter();
const roundId = Number(route.params.id);

const round = ref<RoundDetail | null>(null);
const loading = ref<boolean>(true);
const error = ref<string | null>(null);
const roundDate = ref<string>("");
const courseForms = ref<CourseForm[]>([]);
const editing = ref(false);
const saving = ref(false);
const deleting = ref(false);

const displayPlayedAt = computed(() => roundDate.value || round.value?.played_at);

const formatDate = (date: Date | string | undefined) => {
  if (!date) return "-";
  return new Date(date).toLocaleDateString();
};

const sum = (items: HoleForm[], key: keyof HoleForm) => {
  return items.reduce((acc, item) => acc + Number(item[key] ?? 0), 0);
};

const displayCourses = computed(() => {
  if (editing.value) {
    return courseForms.value.map((course) => ({
      id: course.courseId,
      name: course.courseName,
      holes: course.holes,
    }));
  }
  return (
    round.value?.courses.map((course) => ({
      id: course.id,
      name: course.name,
      holes: course.holes.map((hole) => ({
        holeId: hole.id,
        holeNumber: hole.hole_number,
        par: hole.par,
        strokes: hole.strokes,
        putters: hole.putters,
      })),
    })) ?? []
  );
});

const totalScore = computed(() => {
  const courses = displayCourses.value;
  return courses.reduce((acc, course) => acc + sum(course.holes, "strokes"), 0);
});

const totalPutts = computed(() => {
  const courses = displayCourses.value;
  return courses.reduce((acc, course) => acc + sum(course.holes, "putters"), 0);
});

const getScoreClass = (strokes: number | undefined, par: number | undefined) => {
  if (strokes === undefined || par === undefined) return "";
  const diff = strokes - par;
  // ダブルイーグル以上：金色＋太字（最高評価）
  if (diff <= -2) return "text-yellow-500 font-bold";
  // バーディ：赤＋太字
  if (diff === -1) return "text-red-500 font-bold";
  // パー：緑＋太字（自分にとっても十分すごい）
  if (diff === 0) return "text-green-600 font-bold";
  // ボギー：青＋太字（自分にとってもすごい）
  if (diff === 1) return "text-blue-500 font-bold";
  // ダブルボギー以上：グレーで控えめに
  return "text-gray-400";
};

const getPuttClass = (putters: number | undefined) => {
  if (putters === undefined) return "";
  // 1パット：最高。赤＋太字で強調
  if (putters === 1) return "text-red-500 font-bold";
  // 2パット：そこそこ良い。青で表示
  if (putters === 2) return "text-blue-500";
  // 3パット以上：ダメ。薄グレーで控えめに
  return "text-gray-400";
};

const setFormsFromRound = (data: RoundDetail) => {
  roundDate.value = new Date(data.played_at).toISOString().split("T")[0];
  courseForms.value = data.courses.map((course) => ({
    courseId: course.id,
    courseName: course.name,
    holes: course.holes.map((hole) => ({
      holeId: hole.id,
      holeNumber: hole.hole_number,
      par: hole.par,
      strokes: hole.strokes,
      putters: hole.putters,
    })),
  }));
};

const fetchRound = async () => {
  loading.value = true;
  error.value = null;
  try {
    const result = await golfApi.getRoundById(roundId);
    round.value = result;
    setFormsFromRound(result);
  } catch (e) {
    console.error(e);
    error.value = "Failed to load round details.";
  } finally {
    loading.value = false;
  }
};

const startEdit = () => {
  if (!round.value) return;
  setFormsFromRound(round.value);
  editing.value = true;
};

const cancelEdit = () => {
  if (round.value) {
    setFormsFromRound(round.value);
  }
  editing.value = false;
};

const buildUpdatePayload = (): RoundBulkUpdateInput | null => {
  if (!round.value) return null;
  return {
    played_at: new Date(roundDate.value),
    club: { type: "existing", club_id: round.value.club.id },
    courses: courseForms.value.map((course) => ({
      type: "existing", // 既存コースを前提とした更新
      course_id: course.courseId,
      pars: course.holes.map((hole) => ({
        hole_number: hole.holeNumber,
        par: Number(hole.par),
      })),
    })),
    scores: courseForms.value.flatMap((course) =>
      course.holes.map((hole) => ({
        hole_id: hole.holeId,
        strokes: Number(hole.strokes),
        putters: Number(hole.putters),
      })),
    ),
  };
};

const onSave = async () => {
  const payload = buildUpdatePayload();
  if (!payload) return;
  saving.value = true;
  try {
    await golfApi.updateRoundBulk(roundId, payload);
    await fetchRound();
    editing.value = false;
  } catch (e) {
    console.error(e);
    alert("更新に失敗しました");
  } finally {
    saving.value = false;
  }
};

const onDelete = async () => {
  if (!round.value) return;
  const ok = window.confirm("このラウンドを削除しますか？");
  if (!ok) return;
  deleting.value = true;
  try {
    await golfApi.deleteRoundBulk(roundId);
    router.push("/golf/scores");
  } catch (e) {
    console.error(e);
    alert("削除に失敗しました");
  } finally {
    deleting.value = false;
  }
};

onMounted(() => {
  if (roundId) {
    fetchRound();
  } else {
    error.value = "Invalid Round ID";
    loading.value = false;
  }
});
</script>
