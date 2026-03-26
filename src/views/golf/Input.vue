<script setup lang="ts">
import { ref, onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import * as golfApi from "../../api/golf";
import { toJSTDateString } from "../../utils/date";
import type { Clubs, Companion, Courses, Holes } from "../../../types/golf";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";

const router = useRouter();
const loading = ref(false);
const provisionalSaving = ref(false);
const roundDate = ref(toJSTDateString());

const clubs = ref<Clubs[]>([]);
const courses = ref<Courses[]>([]);

const selectedClubId = ref<number | null>(null);
const selectedCourseId1 = ref<number | null>(null);
const selectedCourseId2 = ref<number | null>(null);

// 同伴者
const allCompanions = ref<Companion[]>([]);
const selectedCompanions = ref<Companion[]>([]);

const course1Holes = ref<Holes[]>([]);
const course2Holes = ref<Holes[]>([]);

// Scores Data
const course1Pars = ref(new Array(9).fill(4));
const course1Yards = ref<(number | undefined)[]>(new Array(9).fill(undefined));
const course1Scores = ref(new Array(9).fill(undefined));
const course1Putts = ref(new Array(9).fill(undefined));
const course1TeeClubs = ref<string[]>(new Array(9).fill(''));
const course1TeeDirs = ref<(string | null)[]>(new Array(9).fill(null));
const course1TeeResults = ref<(string | null)[]>(new Array(9).fill(null));
const course1Obs = ref<number[]>(new Array(9).fill(0));
const course1Bunkers = ref<number[]>(new Array(9).fill(0));
const course1Penalties = ref<number[]>(new Array(9).fill(0));

const course2Pars = ref(new Array(9).fill(4));
const course2Yards = ref<(number | undefined)[]>(new Array(9).fill(undefined));
const course2Scores = ref(new Array(9).fill(undefined));
const course2Putts = ref(new Array(9).fill(undefined));
const course2TeeClubs = ref<string[]>(new Array(9).fill(''));
const course2TeeDirs = ref<(string | null)[]>(new Array(9).fill(null));
const course2TeeResults = ref<(string | null)[]>(new Array(9).fill(null));
const course2Obs = ref<number[]>(new Array(9).fill(0));
const course2Bunkers = ref<number[]>(new Array(9).fill(0));
const course2Penalties = ref<number[]>(new Array(9).fill(0));

const newClubName = ref("");
const newClubAddress = ref("");

const newCourseName = ref("");

// クラブ一覧の取得
const fetchClubs = async () => {
    try {
        clubs.value = await golfApi.getClubs();
    } catch (e) {
        console.error(e);
    }
};

// 同伴者一覧の取得
const fetchCompanions = async () => {
    try {
        allCompanions.value = await golfApi.getCompanions();
    } catch (e) {
        console.error(e);
    }
};

// クラブ変更時の処理（コース情報の取得）
const onClubChange = async () => {
    selectedCourseId1.value = null;
    selectedCourseId2.value = null;
    if (!selectedClubId.value) {
        courses.value = [];
        return;
    }
    try {
        courses.value = await golfApi.getCourses(selectedClubId.value);
    } catch (e) {
        console.error(e);
    }
};

// コース1選択時の処理（ホール情報の取得）
watch(selectedCourseId1, async (newId) => {
    if (newId) {
        try {
            const holes = await golfApi.getHoles(newId);
            // Sort by hole number just in case
            holes.sort((a, b) => a.hole_number - b.hole_number);
            course1Holes.value = holes;
            // Set pars and yards
            holes.forEach((h, i) => {
                if (i < 9) {
                    course1Pars.value[i] = h.par;
                    course1Yards.value[i] = h.yards ?? undefined;
                }
            });
        } catch (e) {
            console.error(e);
        }
    } else {
        course1Holes.value = [];
    }
});

// コース2選択時の処理（ホール情報の取得）
watch(selectedCourseId2, async (newId) => {
    if (newId) {
        try {
            const holes = await golfApi.getHoles(newId);
            holes.sort((a, b) => a.hole_number - b.hole_number);
            course2Holes.value = holes;
            holes.forEach((h, i) => {
                if (i < 9) {
                    course2Pars.value[i] = h.par;
                    course2Yards.value[i] = h.yards ?? undefined;
                }
            });
        } catch (e) {
            console.error(e);
        }
    } else {
        course2Holes.value = [];
    }
});

const openClubModal = () => {
    const modal = document.getElementById("club_modal") as HTMLDialogElement;
    if (modal) modal.showModal();
};

const openCourseModal = () => {
    const modal = document.getElementById("course_modal") as HTMLDialogElement;
    if (modal) modal.showModal();
};

// コースペイロードを組み立てるヘルパー
const buildCoursesPayload = () => {
    const payload = [
        {
            type: "existing" as const,
            course_id: selectedCourseId1.value!,
            pars: course1Pars.value.map((par, i) => ({
                hole_number: i + 1,
                par: Number(par),
                yards: course1Yards.value[i] != null ? Number(course1Yards.value[i]) : undefined,
            }))
        }
    ];
    if (selectedCourseId2.value) {
        payload.push({
            type: "existing" as const,
            course_id: selectedCourseId2.value,
            pars: course2Pars.value.map((par, i) => ({
                hole_number: i + 1,
                par: Number(par),
                yards: course2Yards.value[i] != null ? Number(course2Yards.value[i]) : undefined,
            }))
        });
    }
    return payload;
};

// スコアの保存
const save = async () => {
    if (!selectedClubId.value || !selectedCourseId1.value) return;

    loading.value = true;
    try {
        const scoresInputs = [];

        // Course 1 Scores
        for (let i = 0; i < 9; i++) {
            const strokes = course1Scores.value[i];
            const putts = course1Putts.value[i];

            if (strokes !== undefined && strokes !== null && strokes !== "") {
                const hole = course1Holes.value[i];
                if (hole) {
                    scoresInputs.push({
                        hole_id: hole.id,
                        strokes: Number(strokes),
                        putters: Number(putts || 0),
                        tee_shot_club: course1TeeClubs.value[i] || undefined,
                        tee_shot_direction: course1TeeDirs.value[i] ?? undefined,
                        tee_shot_result: course1TeeResults.value[i] ?? undefined,
                        ob: course1Obs.value[i] || undefined,
                        bunker: course1Bunkers.value[i] || undefined,
                        penalty: course1Penalties.value[i] || undefined,
                    });
                }
            }
        }

        // Course 2 Scores
        if (selectedCourseId2.value) {
            for (let i = 0; i < 9; i++) {
                const strokes = course2Scores.value[i];
                const putts = course2Putts.value[i];
                if (strokes !== undefined && strokes !== null && strokes !== "") {
                    const hole = course2Holes.value[i];
                    if (hole) {
                        scoresInputs.push({
                            hole_id: hole.id,
                            strokes: Number(strokes),
                            putters: Number(putts || 0),
                            tee_shot_club: course2TeeClubs.value[i] || undefined,
                            tee_shot_direction: course2TeeDirs.value[i] ?? undefined,
                            tee_shot_result: course2TeeResults.value[i] ?? undefined,
                            ob: course2Obs.value[i] || undefined,
                            bunker: course2Bunkers.value[i] || undefined,
                            penalty: course2Penalties.value[i] || undefined,
                        });
                    }
                }
            }
        }

        const result = await golfApi.createRoundBulk({
            played_at: new Date(roundDate.value),
            club: { type: "existing" as const, club_id: selectedClubId.value },
            courses: buildCoursesPayload(),
            scores: scoresInputs
        });
        await attachCompanions(result.round_id);
        router.push("/golf");
    } catch (e) {
        console.error(e);
        alert("Failed to save round.");
    } finally {
        loading.value = false;
    }
};

// 保存後のラウンドに同伴者を一括紐付けするヘルパー
const attachCompanions = async (roundId: number) => {
    for (const companion of selectedCompanions.value) {
        await golfApi.attachCompanionToRound(roundId, companion.id);
    }
};

// 仮保存（スコアなしでラウンド情報だけ保存）
const saveProvisional = async () => {
    if (!selectedClubId.value || !selectedCourseId1.value) return;
    provisionalSaving.value = true;
    try {
        const result = await golfApi.createRoundBulk({
            played_at: new Date(roundDate.value),
            club: { type: "existing" as const, club_id: selectedClubId.value },
            courses: buildCoursesPayload(),
        });
        await attachCompanions(result.round_id);
        router.push("/golf/scores");
    } catch (e) {
        console.error(e);
        alert("仮保存に失敗しました。");
    } finally {
        provisionalSaving.value = false;
    }
};


const saveClub = async () => {
    if (!newClubName.value) return;
    try {
        const newClub = await golfApi.createClub({
            name: newClubName.value,
            address: newClubAddress.value || undefined,
            // スコア入力時は訪問済みとする
            visited: true,
        });
        await fetchClubs();
        selectedClubId.value = newClub.id;
        // 新しいクラブを選択状態にする
        await onClubChange();

        newClubName.value = "";
        newClubAddress.value = "";

        const modal = document.getElementById("club_modal") as HTMLDialogElement;
        if (modal) modal.close();
    } catch (e) {
        console.error(e);
        alert("Failed to create club.");
    }
};

const saveCourse = async () => {
    if (!selectedClubId.value || !newCourseName.value) return;
    try {
        const newCourse = await golfApi.createCourse({
            club_id: selectedClubId.value,
            name: newCourseName.value,
        });
        await onClubChange(); // Refresh courses list
        selectedCourseId1.value = newCourse.id; // Select new course (for Course 1)

        newCourseName.value = "";
        const modal = document.getElementById("course_modal") as HTMLDialogElement;
        if (modal) modal.close();
    } catch (e) {
        console.error(e);
        alert("Failed to create course.");
    }
};

onMounted(() => {
    fetchClubs();
    fetchCompanions();
});
</script>


<template>
    <div class="space-y-6 pb-20">
        <!-- Header -->
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/golf" class="btn btn-ghost btn-circle btn-sm">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined">sports_golf</span> Input Score
            </h1>
            <div class="flex gap-2">
                <button class="btn btn-outline btn-sm" @click="saveProvisional"
                    :disabled="provisionalSaving || loading || !selectedClubId || !selectedCourseId1">
                    <span v-if="provisionalSaving" class="loading loading-spinner loading-xs"></span>
                    仮保存
                </button>
                <button class="btn btn-primary" @click="save" :disabled="loading || provisionalSaving">
                    <span v-if="loading" class="loading loading-spinner loading-xs"></span>
                    Save
                </button>
            </div>
        </div>

        <!-- Date -->
        <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
            <div class="card-body">
                <h2 class="card-title text-base">Round Info</h2>
                <div class="w-full">
                    <label class="label block mb-1"><span class="">Date</span></label>
                    <input type="date" v-model="roundDate" class="input w-full" />
                </div>
                <!-- 同伴者選択 -->
                <div class="w-full mt-2">
                    <label class="label block mb-1"><span class="">同伴者</span></label>
                    <AutocompleteSelect
                        :options="allCompanions"
                        v-model="selectedCompanions"
                        :multiple="true"
                        placeholder="同伴者を検索..."
                    />
                </div>
            </div>
        </div>

        <!-- Club & Course Selection -->
        <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
            <div class="card-body">
                <h2 class="card-title text-base">Club & Courses</h2>

                <!-- Club -->
                <div class="w-full">
                    <label class="label block mb-1"><span class="">Golf Club</span></label>
                    <div class="join">
                        <select class="select join-item w-full" v-model="selectedClubId" @change="onClubChange">
                            <option :value="null">Select Club...</option>
                            <option v-for="club in clubs" :key="club.id" :value="club.id">{{ club.name }}</option>
                        </select>
                        <button class="btn btn-outline join-item" @click="openClubModal">+</button>
                    </div>
                </div>

                <!-- Courses -->
                <div v-if="selectedClubId" class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <!-- Course 1 -->
                    <div class="w-full">
                        <label class="label block mb-1"><span class="">Course 1 (OUT/IN)</span></label>
                        <div class="join">
                            <select class="select w-full join-item" v-model="selectedCourseId1">
                                <option :value="null">Select Course...</option>
                                <option v-for="c in courses" :key="c.id" :value="c.id">{{ c.name }}</option>
                            </select>
                            <button class="btn btn-outline join-item" @click="openCourseModal">+</button>
                        </div>
                    </div>
                    <!-- Course 2 -->
                    <div class="w-full">
                        <label class="label block mb-1"><span class="">Course 2 (IN/OUT)</span></label>
                        <select class="select w-full" v-model="selectedCourseId2">
                            <option :value="null">None</option>
                            <option v-for="c in courses" :key="c.id" :value="c.id">{{ c.name }}</option>
                        </select>
                    </div>
                </div>
            </div>
        </div>

        <!-- Scores Input -->
        <div v-if="selectedCourseId1"
            class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 overflow-x-auto">
            <div class="card-body">
                <h2 class="card-title text-base">Scores</h2>

                <table class="table table-xs sm:table-sm text-center">
                    <thead>
                        <tr>
                            <th>Hole</th>
                            <th>Yards</th>
                            <th>Par</th>
                            <th>Score</th>
                            <th>Putts</th>
                            <th>Club</th>
                            <th>方向</th>
                            <th>当たり</th>
                            <th>OB</th>
                            <th>Bkr</th>
                            <th>Pen</th>
                        </tr>
                    </thead>
                    <tbody>
                        <!-- Course 1 Holes -->
                        <tr class="bg-base-200">
                            <td colspan="4" class="font-bold text-left pl-4">Course 1</td>
                        </tr>
                        <tr v-for="i in 9" :key="'c1-h' + i">
                            <td>{{ i }}</td>
                            <td><input type="number" class="input input-xs w-14 text-center"
                                    v-model.number="course1Yards[i - 1]" placeholder="—" /></td>
                            <td><input type="number" class="input input-xs w-12 text-center" placeholder="4"
                                    v-model.number="course1Pars[i - 1]" /></td>
                            <td><input type="number" class="input input-xs w-12 text-center"
                                    v-model.number="course1Scores[i - 1]"></td>
                            <td><input type="number" class="input input-xs w-12 text-center"
                                    v-model.number="course1Putts[i - 1]"></td>
                            <td><input type="text" class="input input-xs w-14 text-center"
                                    v-model="course1TeeClubs[i - 1]" placeholder="1W" /></td>
                            <td>
                                <!-- par=3(ショートホール)と4/5(ミドル/ロング)で選択肢を分ける -->
                                <select class="select select-xs w-16" v-model="course1TeeDirs[i - 1]">
                                    <option :value="null">—</option>
                                    <template v-if="course1Pars[i - 1] === 3">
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
                            </td>
                            <td>
                                <select class="select select-xs w-32" v-model="course1TeeResults[i - 1]">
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
                            </td>
                            <td><input type="number" min="0" max="9" class="input input-xs w-10 text-center"
                                    v-model.number="course1Obs[i - 1]" />
                            </td>
                            <td><input type="number" min="0" max="9" class="input input-xs w-10 text-center"
                                    v-model.number="course1Bunkers[i - 1]" /></td>
                            <td><input type="number" min="0" max="9" class="input input-xs w-10 text-center"
                                    v-model.number="course1Penalties[i - 1]" /></td>
                        </tr>

                        <!-- Course 2 Holes -->
                        <template v-if="selectedCourseId2">
                            <tr class="bg-base-200">
                                <td colspan="4" class="font-bold text-left pl-4">Course 2</td>
                            </tr>
                            <tr v-for="i in 9" :key="'c2-h' + i">
                                <td>{{ i + 9 }}</td>
                                <td><input type="number" class="input input-xs w-14 text-center"
                                        v-model.number="course2Yards[i - 1]" placeholder="—" /></td>
                                <td><input type="number" class="input input-xs w-12 text-center" placeholder="4"
                                        v-model.number="course2Pars[i - 1]" /></td>
                                <td><input type="number" class="input input-xs w-12 text-center"
                                        v-model.number="course2Scores[i - 1]"></td>
                                <td><input type="number" class="input input-xs w-12 text-center"
                                        v-model.number="course2Putts[i - 1]"></td>
                                <td><input type="text" class="input input-xs w-14 text-center"
                                        v-model="course2TeeClubs[i - 1]" placeholder="1W" /></td>
                                <td>
                                    <!-- par=3(ショートホール)と4/5(ミドル/ロング)で選択肢を分ける -->
                                    <select class="select select-xs w-16" v-model="course2TeeDirs[i - 1]">
                                        <option :value="null">—</option>
                                        <template v-if="course2Pars[i - 1] === 3">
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
                                </td>
                                <td>
                                    <select class="select select-xs w-32" v-model="course2TeeResults[i - 1]">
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
                                </td>
                                <td><input type="number" min="0" max="9" class="input input-xs w-10 text-center"
                                        v-model.number="course2Obs[i - 1]" />
                                </td>
                                <td><input type="number" min="0" max="9" class="input input-xs w-10 text-center"
                                        v-model.number="course2Bunkers[i - 1]" /></td>
                                <td><input type="number" min="0" max="9" class="input input-xs w-10 text-center"
                                        v-model.number="course2Penalties[i - 1]" /></td>
                            </tr>
                        </template>
                    </tbody>
                </table>

            </div>
        </div>

        <!-- Simple Modals -->
        <dialog id="club_modal" class="modal">
            <div class="modal-box">
                <h3 class="font-bold text-lg">Add New Club</h3>

                <div class="w-full mt-4">
                    <label class="label block mb-1"><span class="">Name</span></label>
                    <input type="text" v-model="newClubName" class="input w-full" placeholder="Ex: Tokyo Golf Club" />
                </div>

                <div class="w-full mt-4">
                    <label class="label block mb-1"><span class="">Address</span></label>
                    <input type="text" v-model="newClubAddress" class="input w-full" placeholder="Optional" />
                </div>

                <div class="modal-action">
                    <button class="btn btn-primary" @click="saveClub" :disabled="!newClubName">Save</button>
                    <form method="dialog">
                        <button class="btn">Close</button>
                    </form>
                </div>
            </div>
        </dialog>

        <!-- Use API for this -->
        <dialog id="course_modal" class="modal">
            <div class="modal-box">
                <h3 class="font-bold text-lg">Add New Course</h3>

                <div class="w-full mt-4">
                    <label class="label block mb-1"><span class="">Name</span></label>
                    <input type="text" v-model="newCourseName" class="input w-full" placeholder="Ex: OUT, IN, EAST" />
                </div>

                <div class="modal-action">
                    <button class="btn btn-primary" @click="saveCourse" :disabled="!newCourseName">Save</button>
                    <form method="dialog">
                        <button class="btn">Close</button>
                    </form>
                </div>
            </div>
        </dialog>

    </div>
</template>
