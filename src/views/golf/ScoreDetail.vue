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
        <button v-if="!editing" class="btn btn-sm" :disabled="loading || loadingHoles || !round" @click="startEdit">
          <span v-if="loadingHoles" class="loading loading-spinner loading-xs" />
          <span v-else>{{ isUnplayed ? 'スコアを入力' : 'Edit' }}</span>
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
              <span v-if="isUnplayed && !editing" class="badge badge-warning mt-1">未プレー</span>
            </div>
            <div v-if="editing" class="w-48">
              <label class="label block mb-1"><span class="">プレー日</span></label>
              <input v-model="roundDate" type="date" class="input" />
            </div>
          </div>

          <div v-if="!isUnplayed || editing" class="stats shadow mt-4">
            <div class="stat">
              <div class="stat-title">Total Score</div>
              <div class="stat-value">{{ totalScore }}</div>
            </div>
            <div class="stat">
              <div class="stat-title">Total Putts</div>
              <div class="stat-value">{{ totalPutts }}</div>
            </div>
          </div>

          <!-- 同伴者 -->
          <div v-if="round.companions.length > 0 || editing" class="mt-3">
            <p class="text-sm text-base-content/60 mb-1">同伴者</p>
            <template v-if="!editing">
              <div class="flex flex-wrap gap-2">
                <div v-for="c in round.companions" :key="c.id" class="flex items-center gap-1">
                  <div class="w-6 h-6 rounded-full overflow-hidden bg-base-300 flex items-center justify-center">
                    <img v-if="c.icon" :src="c.icon" class="w-full h-full object-cover" />
                    <span v-else class="material-symbols-outlined text-xs">person</span>
                  </div>
                  <span class="text-sm">{{ c.name }}</span>
                </div>
              </div>
            </template>
            <template v-else>
              <AutocompleteSelect :options="allCompanions" v-model="editingCompanions" :multiple="true" placeholder="同伴者を検索..." />
            </template>
          </div>
        </div>
      </div>

      <!-- Score Cards -->
      <template v-if="!isUnplayed || editing">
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
                  <td class="font-bold whitespace-nowrap">Par</td>
                  <td v-for="hole in course.holes" :key="hole.holeId">
                    <template v-if="editing">
                      <input v-model.number="hole.par" type="number" min="3" max="6" class="input input-xs w-14" />
                    </template>
                    <template v-else>{{ hole.par }}</template>
                  </td>
                  <td class="font-bold">{{ sum(course.holes, 'par') }}</td>
                </tr>
                <!-- Yard -->
                <tr>
                  <td class="font-bold whitespace-nowrap text-xs text-gray-500">Yard</td>
                  <td v-for="hole in course.holes" :key="hole.holeId" class="text-gray-500 text-xs">
                    <template v-if="editing">
                      <input v-model.number="hole.yards" type="number" min="0" class="input input-xs w-14" />
                    </template>
                    <template v-else>{{ hole.yards != null ? hole.yards + 'y' : '—' }}</template>
                  </td>
                  <td class="text-gray-500 text-xs font-bold">
                    {{ sum(course.holes, 'yards') > 0 ? sum(course.holes, 'yards').toLocaleString() + 'y' : '—' }}
                  </td>
                </tr>
                <!-- Score（自分） -->
                <tr class="bg-base-200">
                  <td class="font-bold whitespace-nowrap">自分</td>
                  <td v-for="hole in course.holes" :key="hole.holeId"
                    :class="!editing ? getScoreClass(hole.strokes ?? undefined, hole.par) : ''">
                    <template v-if="editing">
                      <input v-model.number="hole.strokes" type="number" min="1" class="input input-xs w-14" />
                    </template>
                    <template v-else>{{ hole.strokes }}</template>
                  </td>
                  <td class="font-bold">{{ sum(course.holes, 'strokes') }}</td>
                </tr>
                <!-- Putts -->
                <tr>
                  <td class="font-bold whitespace-nowrap">Putt</td>
                  <td v-for="hole in course.holes" :key="hole.holeId"
                    :class="!editing ? getPuttClass(hole.putters) : ''">
                    <template v-if="editing">
                      <input v-model.number="hole.putters" type="number" min="0" class="input input-xs w-14" />
                    </template>
                    <template v-else>{{ hole.putters }}</template>
                  </td>
                  <td class="font-bold">{{ sum(course.holes, 'putters') }}</td>
                </tr>
                <!-- スコア指標（表示のみ） -->
                <tr v-if="!editing">
                  <td></td>
                  <td v-for="hole in course.holes" :key="hole.holeId" class="text-center">
                    <span :class="scoreIndicatorClass((hole.strokes ?? 0) - hole.par)">
                      {{ scoreIndicatorText((hole.strokes ?? 0) - hole.par) }}
                    </span>
                  </td>
                  <td class="font-bold text-sm">{{ overUnderStr(course.holes) }}</td>
                </tr>
                <!-- ティショットクラブ -->
                <tr>
                  <td class="font-bold whitespace-nowrap text-xs">ティショット<br>クラブ</td>
                  <td v-for="hole in course.holes" :key="hole.holeId" class="text-xs">
                    <template v-if="editing">
                      <input v-model="hole.tee_shot_club" type="text" placeholder="1W" class="input input-xs w-14" />
                    </template>
                    <template v-else>{{ hole.tee_shot_club ?? '—' }}</template>
                  </td>
                  <td></td>
                </tr>
                <!-- 打球方向 -->
                <tr>
                  <td class="font-bold whitespace-nowrap text-xs">打球方向</td>
                  <td v-for="hole in course.holes" :key="hole.holeId">
                    <template v-if="editing">
                      <!-- par=3(ショートホール)と4/5(ミドル/ロング)で選択肢を分ける -->
                      <select v-model="hole.tee_shot_direction" class="select select-xs w-16">
                        <option :value="null">—</option>
                        <template v-if="hole.par === 3">
                          <option value="オーバー">↑オーバー</option>
                          <option value="左">←左</option>
                          <option value="ワンオン">○1on</option>
                          <option value="右">→右</option>
                          <option value="ショート">↓ショート</option>
                        </template>
                        <template v-else>
                          <option value="左">←左</option>
                          <option value="FW">FW</option>
                          <option value="右">→右</option>
                        </template>
                      </select>
                    </template>
                    <template v-else>
                      <span :class="teeDirClass(hole.tee_shot_direction, hole.par)">{{
                        teeDirLabel(hole.tee_shot_direction)
                        }}</span>
                    </template>
                  </td>
                  <td class="text-xs font-bold">{{ teeDirSummary(course.holes) }}</td>
                </tr>
                <!-- 当たり -->
                <tr>
                  <td class="font-bold whitespace-nowrap text-xs">当たり</td>
                  <td v-for="hole in course.holes" :key="hole.holeId">
                    <template v-if="editing">
                      <select v-model="hole.tee_shot_result" class="select select-xs w-32">
                        <option :value="null">—</option>
                        <option value="ストレート">〇ストレート</option>
                        <option value="ドロー">◐ドロー</option>
                        <option value="フェード">◑フェード</option>
                        <option value="フック">↰フック</option>
                        <option value="スライス">↱スライス</option>
                        <option value="引っ掛け">↖引っ掛け</option>
                        <option value="プッシュアウト">↗プッシュアウト</option>
                        <option value="チーピン">←チーピン</option>
                        <option value="プッシュスライス">→プッシュスライス</option>
                        <option value="シャンク">×シャンク</option>
                        <option value="テンプラ">⇈テンプラ</option>
                        <option value="トップ">⇊トップ</option>
                      </select>
                    </template>
                    <template v-else>
                      <span :class="teeResultClass(hole.tee_shot_result)">{{ teeResultLabel(hole.tee_shot_result)
                        }}</span>
                    </template>
                  </td>
                  <td></td>
                </tr>
                <!-- OB -->
                <tr>
                  <td class="font-bold whitespace-nowrap text-xs">OB</td>
                  <td v-for="hole in course.holes" :key="hole.holeId">
                    <template v-if="editing">
                      <input v-model.number="hole.ob" type="number" min="0" max="9" class="input input-xs w-12" />
                    </template>
                    <template v-else>
                      <span :class="hole.ob ? 'text-red-500 font-bold' : 'text-gray-400'">
                        {{ hole.ob ? hole.ob : '—' }}
                      </span>
                    </template>
                  </td>
                  <td class="text-xs font-bold">{{ countTotal(course.holes, 'ob') }}</td>
                </tr>
                <!-- バンカー -->
                <tr>
                  <td class="font-bold whitespace-nowrap text-xs">バンカー</td>
                  <td v-for="hole in course.holes" :key="hole.holeId">
                    <template v-if="editing">
                      <input v-model.number="hole.bunker" type="number" min="0" max="9" class="input input-xs w-12" />
                    </template>
                    <template v-else>
                      <span :class="hole.bunker ? 'text-orange-500 font-bold' : 'text-gray-400'">
                        {{ hole.bunker ? hole.bunker : '—' }}
                      </span>
                    </template>
                  </td>
                  <td class="text-xs font-bold">{{ countTotal(course.holes, 'bunker') }}</td>
                </tr>
                <!-- ペナルティ -->
                <tr>
                  <td class="font-bold whitespace-nowrap text-xs">ペナルティ</td>
                  <td v-for="hole in course.holes" :key="hole.holeId">
                    <template v-if="editing">
                      <input v-model.number="hole.penalty" type="number" min="0" max="9" class="input input-xs w-12" />
                    </template>
                    <template v-else>
                      <span :class="hole.penalty ? 'text-red-500 font-bold' : 'text-gray-400'">
                        {{ hole.penalty ? hole.penalty : '—' }}
                      </span>
                    </template>
                  </td>
                  <td class="text-xs font-bold">{{ countTotal(course.holes, 'penalty') }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>

      <!-- 未プレーの場合のスコア入力促進 -->
      <div v-if="isUnplayed && !editing" class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body text-center py-10">
          <span class="material-symbols-outlined text-4xl text-gray-400">sports_golf</span>
          <p class="mt-4 text-gray-500">スコアがまだ入力されていません</p>
          <p class="text-sm text-gray-400 mt-1">プレー後にスコアを入力してください</p>
          <button class="btn btn-primary mt-6" :disabled="loadingHoles" @click="startEdit">
            <span v-if="loadingHoles" class="loading loading-spinner loading-xs" />
            スコアを入力する
          </button>
        </div>
      </div>

      <!-- スコア凡例 -->
      <template v-if="!isUnplayed || editing">
        <div class="flex flex-wrap gap-2 text-xs px-1">
          <span class="text-yellow-400 font-bold">☆ アルバトロス</span>
          <span class="text-yellow-500 font-bold">◎ イーグル</span>
          <span class="text-red-500 font-bold">○ バーディ</span>
          <span class="text-gray-400">— パー</span>
          <span class="text-blue-500">△ ボギー</span>
          <span class="text-orange-400">□ ダブルボギー</span>
          <span class="bg-green-500 text-white px-1 rounded">+3 トリプルボギー</span>
          <span class="bg-gray-600 text-white px-1 rounded">+4 以上</span>
        </div>
        <!-- 打球方向凡例 -->
        <div class="flex flex-wrap gap-3 text-xs px-1">
          <span class="text-gray-500 font-semibold">ミドル/ロング:</span>
          <span class="text-orange-400">← 左</span>
          <span class="text-green-600 font-bold">○ FW</span>
          <span class="text-orange-400">→ 右</span>
          <span class="text-gray-500 font-semibold ml-2">ショート:</span>
          <span class="text-orange-400">↑ オーバー</span>
          <span class="text-red-500">← 左</span>
          <span class="text-green-600 font-bold">○ ワンオン</span>
          <span class="text-red-500">→ 右</span>
          <span class="text-orange-400">↓ ショート</span>
        </div>
        <!-- 当たり凡例 -->
        <div class="flex flex-wrap gap-2 text-xs px-1">
          <span class="text-green-600 font-bold">〇 ストレート</span>
          <span class="text-blue-500">◐ ドロー</span>
          <span class="text-blue-500">◑ フェード</span>
          <span class="text-orange-400">↰ フック</span>
          <span class="text-orange-400">↱ スライス</span>
          <span class="text-orange-400">↖ 引っ掛け</span>
          <span class="text-orange-400">↗ プッシュアウト</span>
          <span class="text-orange-400">← チーピン</span>
          <span class="text-orange-400">→ プッシュスライス</span>
          <span class="text-red-500">× シャンク</span>
          <span class="text-red-500">⇈ テンプラ</span>
          <span class="text-red-500">⇊ トップ</span>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import * as golfApi from "../../api/golf";
import type { Companion, RoundDetail } from "../../../types/golf";
import type { RoundBulkUpdateInput } from "../../../validations/golf/round-bulk";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";

type HoleForm = {
  holeId: number;
  holeNumber: number;
  par: number;
  yards: number | null;
  strokes: number | null;
  putters: number;
  tee_shot_club: string | null;
  tee_shot_direction: string | null;
  tee_shot_result: string | null;
  ob: number | null;
  bunker: number | null;
  penalty: number | null;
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
const loadingHoles = ref(false);
const allCompanions = ref<Companion[]>([]);
const editingCompanions = ref<Companion[]>([]);

const displayPlayedAt = computed(() => roundDate.value || round.value?.played_at);

// スコアが0件のコースしかない場合が「未プレー」状態
const isUnplayed = computed(() => {
  if (!round.value) return false;
  return round.value.courses.length > 0 && round.value.courses.every((c) => c.holes.length === 0);
});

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
        yards: hole.yards,
        strokes: hole.strokes,
        putters: hole.putters,
        tee_shot_club: hole.tee_shot_club,
        tee_shot_direction: hole.tee_shot_direction,
        tee_shot_result: hole.tee_shot_result,
        ob: hole.ob,
        bunker: hole.bunker,
        penalty: hole.penalty,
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

/** スコア対パーの差分からシンボル文字を返す */
const scoreIndicatorText = (diff: number) => {
  if (diff <= -3) return "☆";
  if (diff === -2) return "◎";
  if (diff === -1) return "○";
  if (diff === 0) return "—";
  if (diff === 1) return "△";
  if (diff === 2) return "□";
  if (diff === 3) return "+3";
  return `+${diff}`;
};

/** スコア対パーの差分からTailwindクラスを返す */
const scoreIndicatorClass = (diff: number) => {
  if (diff <= -3) return "text-yellow-400 font-bold text-sm";
  if (diff === -2) return "text-yellow-500 font-bold text-sm";
  if (diff === -1) return "text-red-500 font-bold text-sm";
  if (diff === 0) return "text-gray-400 text-sm";
  if (diff === 1) return "text-blue-500 text-sm";
  if (diff === 2) return "text-orange-400 text-sm";
  if (diff === 3) return "bg-green-500 text-white px-1 rounded text-xs";
  return "bg-gray-600 text-white px-1 rounded text-xs";
};

/** コースのトータルスコアを +n / E 形式で返す */
const overUnderStr = (items: HoleForm[]) => {
  const diff = items.reduce((acc, h) => acc + (h.strokes ?? 0) - (h.par ?? 0), 0);
  if (diff === 0) return "E";
  return diff > 0 ? `+${diff}` : String(diff);
};

/** 打球方向の値を記号のみに変換して返す */
const TEE_DIR_SYMBOLS: Record<string, string> = {
  FW: "○",
  ワンオン: "○",
  オーバー: "↑",
  ショート: "↓",
  左: "←",
  右: "→",
};
const teeDirLabel = (dir: string | null | undefined) => {
  if (!dir) return "—";
  return TEE_DIR_SYMBOLS[dir] ?? dir;
};

/** 打球方向の値に応じたTailwindクラスを返す */
const teeDirClass = (dir: string | null | undefined, par: number) => {
  if (!dir) return "text-gray-400";
  if (par === 3) {
    if (dir === "ワンオン") return "text-green-600 font-bold";
    if (dir === "オーバー" || dir === "ショート") return "text-orange-400";
    return "text-red-500";
  }
  if (dir === "FW") return "text-green-600 font-bold";
  return "text-orange-400";
};

/** ミドル/ロングのFWキープ率 or par3のワンオン率をサマリー表示 */
const teeDirSummary = (items: HoleForm[]) => {
  const midLong = items.filter((h) => h.par > 3 && h.tee_shot_direction != null);
  if (midLong.length > 0) {
    const fw = midLong.filter((h) => h.tee_shot_direction === "FW").length;
    return `FW ${((fw / midLong.length) * 100).toFixed(0)}%`;
  }
  const par3 = items.filter((h) => h.par === 3 && h.tee_shot_direction != null);
  if (par3.length > 0) {
    const on = par3.filter((h) => h.tee_shot_direction === "ワンオン").length;
    return `1on ${((on / par3.length) * 100).toFixed(0)}%`;
  }
  return "—";
};

/** 打球の種別と記号のマッピング */
const TEE_RESULT_SYMBOLS: Record<string, string> = {
  ストレート: "〇",
  ドロー: "◐",
  フェード: "◑",
  フック: "↰",
  スライス: "↱",
  引っ掛け: "↖",
  プッシュアウト: "↗",
  チーピン: "←",
  プッシュスライス: "→",
  シャンク: "×",
  テンプラ: "⇈",
  トップ: "⇊",
};

/** 当たりの値を記号のみに変換して返す */
const teeResultLabel = (result: string | null | undefined) => {
  if (!result) return "—";
  return TEE_RESULT_SYMBOLS[result] ?? result;
};

/** 当たりの値に応じたTailwindクラスを返す */
const teeResultClass = (result: string | null | undefined) => {
  if (!result) return "text-gray-400";
  if (result === "ストレート") return "text-green-600 font-bold";
  if (result === "ドロー" || result === "フェード") return "text-blue-500";
  if (
    result === "フック" ||
    result === "スライス" ||
    result === "引っ掛け" ||
    result === "プッシュアウト" ||
    result === "チーピン" ||
    result === "プッシュスライス"
  ) return "text-orange-400";
  if (result === "シャンク" || result === "テンプラ" || result === "トップ") return "text-red-500";
  return "text-gray-400";
};

/** OB/バンカー/ペナルティの合計を "n回" / "—" 形式で返す */
const countTotal = (items: HoleForm[], key: "ob" | "bunker" | "penalty") => {
  const total = items.reduce((acc, h) => acc + (h[key] ?? 0), 0);
  return total > 0 ? `${total}回` : "—";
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
      yards: hole.yards,
      strokes: hole.strokes,
      putters: hole.putters,
      tee_shot_club: hole.tee_shot_club,
      tee_shot_direction: hole.tee_shot_direction,
      tee_shot_result: hole.tee_shot_result,
      ob: hole.ob,
      bunker: hole.bunker,
      penalty: hole.penalty,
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

const startEdit = async () => {
  if (!round.value) return;
  loadingHoles.value = true;
  try {
    const forms: CourseForm[] = [];
    for (const course of round.value.courses) {
      if (course.holes.length > 0) {
        forms.push({
          courseId: course.id,
          courseName: course.name,
          holes: course.holes.map((hole) => ({
            holeId: hole.id,
            holeNumber: hole.hole_number,
            par: hole.par,
            yards: hole.yards,
            strokes: hole.strokes,
            putters: hole.putters,
            tee_shot_club: hole.tee_shot_club,
            tee_shot_direction: hole.tee_shot_direction,
            tee_shot_result: hole.tee_shot_result,
            ob: hole.ob,
            bunker: hole.bunker,
            penalty: hole.penalty,
          })),
        });
      } else {
        // スコア未登録のコースはホール定義から空フォームを生成する
        const holeData = await golfApi.getHoles(course.id);
        holeData.sort((a, b) => a.hole_number - b.hole_number);
        forms.push({
          courseId: course.id,
          courseName: course.name,
          holes: holeData.map((hole) => ({
            holeId: hole.id,
            holeNumber: hole.hole_number,
            par: hole.par,
            yards: hole.yards ?? null,
            strokes: null,
            putters: 0,
            tee_shot_club: null,
            tee_shot_direction: null,
            tee_shot_result: null,
            ob: null,
            bunker: null,
            penalty: null,
          })),
        });
      }
    }
    courseForms.value = forms;
    roundDate.value = new Date(round.value.played_at).toISOString().split("T")[0];
    editingCompanions.value = [...(round.value?.companions ?? [])];
    editing.value = true;
  } finally {
    loadingHoles.value = false;
  }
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
      type: "existing",
      course_id: course.courseId,
      pars: course.holes.map((hole) => ({
        hole_number: hole.holeNumber,
        par: Number(hole.par),
        yards: hole.yards ?? undefined,
      })),
    })),
    scores: courseForms.value.flatMap((course) =>
      course.holes
        .filter((hole) => hole.strokes !== null && hole.strokes > 0)
        .map((hole) => ({
          hole_id: hole.holeId,
          strokes: hole.strokes as number,
          putters: Number(hole.putters),
          tee_shot_club: hole.tee_shot_club ?? undefined,
          tee_shot_direction: hole.tee_shot_direction ?? undefined,
          tee_shot_result: hole.tee_shot_result ?? undefined,
          ob: hole.ob ?? undefined,
          bunker: hole.bunker ?? undefined,
          penalty: hole.penalty ?? undefined,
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
    // 同伴者の差分同期
    const original = round.value?.companions ?? [];
    const toDetach = original.filter((c) => !editingCompanions.value.some((e) => e.id === c.id));
    const toAttach = editingCompanions.value.filter((c) => !original.some((o) => o.id === c.id));
    for (const c of toDetach) await golfApi.detachCompanionFromRound(roundId, c.id);
    for (const c of toAttach) await golfApi.attachCompanionToRound(roundId, c.id);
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

onMounted(async () => {
  if (roundId) {
    fetchRound();
  } else {
    error.value = "Invalid Round ID";
    loading.value = false;
  }
  allCompanions.value = await golfApi.getCompanions();
});
</script>
