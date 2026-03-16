<template>
	<div class="space-y-6 pb-20">
		<!-- Header -->
		<div class="flex justify-between items-center">
			<h1 class="text-2xl font-bold flex items-center gap-2">
				<router-link to="/money" class="btn btn-ghost btn-circle btn-sm">
					<span class="material-symbols-outlined">arrow_back</span>
				</router-link>
				<span class="material-symbols-outlined">edit_note</span> Input / Edit
			</h1>
			<div class="flex items-center gap-2">
				<!-- ロック状態表示・切り替えボタン -->
				<button class="btn btn-circle btn-sm" :class="isLocked ? 'btn-warning' : 'btn-ghost'"
					:title="isLocked ? 'ロック中（クリックで解除）' : 'ロックする'"
					@click="isLocked ? openUnlockDialog() : lockCurrentMonth()">
					<span class="material-symbols-outlined text-lg">{{
						isLocked ? 'lock' : 'lock_open'
					}}</span>
				</button>
				<button class="btn btn-primary" :disabled="saving || isLocked" @click="saveAll">
					<span class="loading loading-spinner" v-if="saving"></span>
					Save All
				</button>
			</div>
		</div>

		<!-- Month Navigation -->
		<div class="flex justify-center items-center gap-4">
			<button class="btn btn-circle btn-sm btn-ghost" @click="changeMonth(-1)">
				<span class="material-symbols-outlined">chevron_left</span>
			</button>
			<!-- クリックで showPicker() を呼び出し、年月ピッカーを確実に開く -->
			<button class="text-xl font-bold px-2 hover:opacity-70 transition-opacity"
				@click="monthInputRef?.showPicker()">{{ currentYear }} / {{ String(currentMonth).padStart(2, '0')
				}}</button>
			<input ref="monthInputRef" type="month" class="absolute opacity-0 pointer-events-none w-0 h-0"
				:value="`${currentYear}-${String(currentMonth).padStart(2, '0')}`" @change="onMonthPicked" />
			<button class="btn btn-circle btn-sm btn-ghost" @click="changeMonth(1)">
				<span class="material-symbols-outlined">chevron_right</span>
			</button>
		</div>

		<!-- Teleport で body 直下に配置することで、drawer の transform による fixed ズレを回避 -->
		<Teleport to="body">
			<div v-if="loading" class="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
				<span class="loading loading-spinner loading-lg text-primary"></span>
			</div>
		</Teleport>

		<!-- ロック解除確認ダイアログ -->
		<Teleport to="body">
			<div v-if="showUnlockDialog" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
				@click.self="showUnlockDialog = false">
				<div class="card bg-base-100 shadow-2xl w-80">
					<div class="card-body">
						<h2 class="card-title flex items-center gap-2">
							<span class="material-symbols-outlined text-warning">lock_open</span>
							ロック解除
						</h2>
						<p class="text-sm text-base-content/70">このデータのロックを解除しますか？<br />解除すると再編集が可能になります。</p>
						<div class="card-actions justify-end mt-2">
							<button class="btn btn-ghost btn-sm" @click="showUnlockDialog = false">キャンセル</button>
							<button class="btn btn-warning btn-sm" @click="unlockCurrentMonth">
								<span class="loading loading-spinner loading-xs" v-if="locking"></span>
								ロック解除
							</button>
						</div>
					</div>
				</div>
			</div>
		</Teleport>

		<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">

			<!-- Left Column: Assets & Memo（スクロール時も常に表示） -->
			<div class="lg:col-span-1 space-y-6 lg:sticky lg:top-4 lg:self-start">
				<!-- Assets Input -->
				<div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
					<div class="card-body">
						<h2 class="card-title text-base flex items-center gap-2">
							<span class="material-symbols-outlined text-primary">account_balance</span> Assets
						</h2>

						<div class="form-control w-full">
							<label class="label">
								<span class="label-text">Cash</span>
							</label>
							<input type="number" v-model.number="assetsInput.cash" class="input input-bordered w-full"
								placeholder="0" :disabled="isLocked" />
						</div>

						<div class="form-control w-full">
							<label class="label">
								<span class="label-text">Investment</span>
							</label>
							<input type="number" v-model.number="assetsInput.investment"
								class="input input-bordered w-full" placeholder="0" :disabled="isLocked" />
						</div>

						<div class="form-control w-full">
							<label class="label">
								<span class="label-text">Points</span>
							</label>
							<input type="number" v-model.number="assetsInput.points" class="input input-bordered w-full"
								placeholder="0" :disabled="isLocked" />
						</div>

						<div class="stat px-0 py-2">
							<div class="stat-title">Total Estimate</div>
							<div class="stat-value text-2xl">{{ (assetsInput.cash || 0) + (assetsInput.investment || 0)
								+ (assetsInput.points || 0) }}</div>
						</div>
					</div>
				</div>

				<!-- Memo Input -->
				<div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
					<div class="card-body">
						<h2 class="card-title text-base flex items-center gap-2">
							<span class="material-symbols-outlined text-secondary">description</span> Monthly Memo
						</h2>
						<textarea v-model="memoInput" class="textarea textarea-bordered h-32"
							placeholder="Memo for this month..." :disabled="isLocked"></textarea>
					</div>
				</div>
			</div>

			<!-- Right Column: Records (Categories) -->
			<div class="lg:col-span-2">
				<!-- 収入・支出 合計サマリー -->
				<div class="grid grid-cols-2 gap-3 mb-4">
					<div class="card bg-success/10 border border-success/20">
						<div class="card-body p-3">
							<p class="text-xs text-success font-semibold">収入 合計</p>
							<p class="text-xl font-bold font-mono text-success">+¥{{ totalIncome.toLocaleString() }}</p>
						</div>
					</div>
					<div class="card bg-error/10 border border-error/20">
						<div class="card-body p-3">
							<p class="text-xs text-error font-semibold">支出 合計</p>
							<p class="text-xl font-bold font-mono text-error">-¥{{ totalExpense.toLocaleString() }}</p>
						</div>
					</div>
				</div>

				<div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
					<div class="card-body">
						<h2 class="card-title text-base flex items-center gap-2 mb-4">
							<span class="material-symbols-outlined text-accent">category</span> Income / Expense Records
						</h2>

						<!-- Group by Category Group -->
						<div v-for="group in sortedGroups" :key="group.id" :ref="(el) => setGroupRef(group.id, el)"
							class="collapse collapse-arrow bg-base-200 mb-2">
							<input type="checkbox" v-model="openGroups[group.id]" />
							<div class="collapse-title text-lg font-medium flex items-center gap-2">
								<span :style="{ color: group.color }">{{ group.name }}</span>
								<span class="badge badge-sm"
									:class="group.type === 'income' ? 'badge-success' : 'badge-error'">{{ group.type
									}}</span>
								<span class="ml-auto text-base font-bold"
									:class="group.type === 'income' ? 'text-success' : 'text-error'">
									¥{{ getGroupTotal(group.id).toLocaleString() }}
								</span>
							</div>
							<div class="collapse-content bg-base-100 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
								<div v-for="cat in getCategoriesByGroup(group.id)" :key="cat.id"
									class="form-control w-full">
									<label class="label py-1">
										<span class="label-text font-medium">{{ cat.name }}</span>
									</label>
									<div class="relative">
										<input type="number" v-model.number="recordsInput[cat.id]"
											class="input input-bordered input-sm w-full pr-8" placeholder="0"
											:disabled="isLocked" @blur="updateSortSnapshot(cat.id)" />
										<span class="absolute right-3 top-1 text-xs text-gray-400">¥</span>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>

		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, nextTick } from "vue";
import { useRoute } from "vue-router";
import { request } from "../../api/client"; // Need raw request for PUT
import * as moneyApi from "../../api/money";
import type {
	Categories,
	CategoryGroups,
	MoneyRecords,
} from "../../../types/money";

const route = useRoute();
const loading = ref(true);
const saving = ref(false);
// ロック中状態
const isLocked = ref(false);
// ロック操作中状態
const locking = ref(false);
// ロック解除確認ダイアログの表示フラグ
const showUnlockDialog = ref(false);
// クエリパラメータで年月が指定されていればそれを使用し、なければ現在日時を使用する
const now = new Date();
const currentYear = ref(route.query.year ? Number(route.query.year) : now.getFullYear());
const currentMonth = ref(route.query.month ? Number(route.query.month) : now.getMonth() + 1);
const monthInputRef = ref<HTMLInputElement | null>(null);

const categories = ref<Categories[]>([]);
const groups = ref<CategoryGroups[]>([]);
// グループIDをキーとした開閉状態（true: 開, false: 閉）
const openGroups = ref<Record<number, boolean>>({});

// Inputs
const assetsInput = ref({
	id: undefined as number | undefined,
	cash: 0,
	investment: 0,
	points: 0,
});
const memoInput = ref("");
const memoId = ref<number | undefined>(undefined);
// Key: category_id, Value: amount
const recordsInput = ref<Record<number, number>>({});
const originalRecordsInput = ref<Record<number, number>>({});
// ソート用スナップショット（フォーカスが外れたときにのみ更新してグループの並び替えを確定する）
const sortSnapshot = ref<Record<number, number>>({});
// グループ要素への参照マップ（スクロール追従用）
const groupRefs = ref<Record<number, HTMLElement>>({});

const setGroupRef = (groupId: number, el: unknown) => {
	if (el) {
		groupRefs.value[groupId] = el as HTMLElement;
	} else {
		delete groupRefs.value[groupId];
	}
};

const getGroupTotalFromSnapshot = (groupId: number) => {
	return getCategoriesByGroup(groupId).reduce(
		(sum, cat) => sum + (Number(sortSnapshot.value[cat.id]) || 0),
		0,
	);
};

const sortedGroups = computed(() => {
	// expense → income の順で、各タイプ内はスナップショット時点の小計額の多い順
	return [...groups.value].sort((a, b) => {
		if (a.type !== b.type) return a.type === "expense" ? -1 : 1;
		return getGroupTotalFromSnapshot(b.id) - getGroupTotalFromSnapshot(a.id);
	});
});

// フォーカスが外れたときにスナップショットを更新してソート順を確定し、編集中グループへスクロール追従する
const updateSortSnapshot = (catId: number) => {
	const groupId = categories.value.find((c) => c.id === catId)?.group_id;
	sortSnapshot.value = { ...recordsInput.value };
	if (groupId != null) {
		nextTick(() => {
			groupRefs.value[groupId]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
		});
	}
};

const getCategoriesByGroup = (groupId: number) => {
	return categories.value.filter((c) => c.group_id === groupId && c.enabled);
};

// グループごとの入力合計額を算出
const getGroupTotal = (groupId: number) => {
	return getCategoriesByGroup(groupId).reduce(
		(sum, cat) => sum + (Number(recordsInput.value[cat.id]) || 0),
		0,
	);
};

// 収入・支出の合計を算出
const totalIncome = computed(() =>
	groups.value
		.filter((g) => g.type === "income")
		.reduce((sum, g) => sum + getGroupTotal(g.id), 0),
);
const totalExpense = computed(() =>
	groups.value
		.filter((g) => g.type === "expense")
		.reduce((sum, g) => sum + getGroupTotal(g.id), 0),
);

// 年月ピッカーで直接選択した際に年月を更新する
const onMonthPicked = (e: Event) => {
	const val = (e.target as HTMLInputElement).value; // "YYYY-MM"
	if (!val) return;
	const [y, m] = val.split("-").map(Number);
	currentYear.value = y;
	currentMonth.value = m;
	openGroups.value = {};
	fetchData();
};

const changeMonth = (diff: number) => {
	let y = currentYear.value;
	let m = currentMonth.value + diff;
	if (m > 12) {
		y++;
		m = 1;
	} else if (m < 1) {
		y--;
		m = 12;
	}
	currentYear.value = y;
	currentMonth.value = m;
	// 月変更時は開閉状態をリセットして全グループを開く
	openGroups.value = {};
	fetchData();
};

const fetchData = async () => {
	loading.value = true;
	// Reset inputs
	assetsInput.value = { id: undefined, cash: 0, investment: 0, points: 0 };
	memoInput.value = "";
	memoId.value = undefined;
	recordsInput.value = {};
	originalRecordsInput.value = {};

	try {
		const [assetsRes, recordsRes, catsRes, groupsRes, memoRes] =
			await Promise.all([
				moneyApi.getAssets({
					start_year: currentYear.value,
					start_month: currentMonth.value,
					end_year: currentYear.value,
					end_month: currentMonth.value,
				}),
				moneyApi.getRecords({
					start_year: currentYear.value,
					start_month: currentMonth.value,
					end_year: currentYear.value,
					end_month: currentMonth.value,
				}),
				moneyApi.getCategories(),
				moneyApi.getCategoryGroups(),
				moneyApi.getMonthlyMemos({
					start_year: currentYear.value,
					start_month: currentMonth.value,
					end_year: currentYear.value,
					end_month: currentMonth.value,
				}),
			]);

		categories.value = catsRes;
		groups.value = groupsRes;

		// 未登録のグループはデフォルトで開いた状態にする（既存の開閉状態は維持）
		groupsRes.forEach((g) => {
			if (!(g.id in openGroups.value)) {
				openGroups.value[g.id] = true;
			}
		});

		// Assets
		if (assetsRes.length > 0) {
			const a = assetsRes[0];
			assetsInput.value = {
				id: a.id,
				cash: Number(a.cash) || 0,
				investment: Number(a.investment) || 0,
				points: Number(a.points) || 0,
			};
			isLocked.value = a.locked === 1;
		} else {
			isLocked.value = false;
		}

		// Memo
		if (memoRes.length > 0) {
			memoInput.value = memoRes[0].memo || "";
			memoId.value = memoRes[0].id;
		}

		// Records
		recordsRes.forEach((r) => {
			recordsInput.value[r.category_id] = r.amount;
			originalRecordsInput.value[r.category_id] = r.amount;
		});
		// データ読み込み後のスナップショットを初期化
		sortSnapshot.value = { ...recordsInput.value };
	} catch (e) {
		console.error(e);
	} finally {
		loading.value = false;
	}
};

const saveAll = async () => {
	if (saving.value) return;
	saving.value = true;
	try {
		const promises = [];

		// 1. Assets
		// Always upsert assets if there are values, or if we need to update existing
		// Check if changed
		// Actually simplicity is better: just put it
		promises.push(
			request("/money/assets", {
				method: "PUT",
				body: JSON.stringify({
					year: currentYear.value,
					month: currentMonth.value,
					cash: assetsInput.value.cash,
					investment: assetsInput.value.investment,
					points: assetsInput.value.points,
				}),
			}),
		);

		// 2. Memo
		// Only if content exists or we are clearing existing
		if (memoInput.value || memoId.value) {
			promises.push(
				request("/money/monthly-memos", {
					method: "PUT",
					body: JSON.stringify({
						year: currentYear.value,
						month: currentMonth.value,
						memo: memoInput.value,
					}),
				}),
			);
		}

		// 3. Records
		// Iterate all category inputs
		// If value exists, upsert.
		// OPTIMIZATION: Check if value changed from original?
		// Let's implement diff logic to reduce requests
		const recordPromises: Promise<MoneyRecords>[] = [];

		// Check for changed or new non-zero values
		for (const catIdStr in recordsInput.value) {
			const catId = Number(catIdStr);
			// 空文字列や未入力は 0 として扱う
			const val = Number(recordsInput.value[catId]) || 0;
			const orig = Number(originalRecordsInput.value[catId]) || 0;

			if (val !== orig) {
				// Value changed
				// If val is 0 or null, maybe we should not delete but update to 0?
				// Specification says "records is category*year*month combination 1 row". Upsert will handle create/update.
				recordPromises.push(
					request("/money/records", {
						method: "PUT",
						body: JSON.stringify({
							year: currentYear.value,
							month: currentMonth.value,
							category_id: catId,
							amount: val,
						}),
					}),
				);
			}
		}

		// Also check for deleted values (exists in original but not in current input)
		// But v-model keeps keys even if value is empty/null/0 if initialized
		// Since we initialize recordsInput from fetch, keys exist.
		// If user adds new input for a category not in original, key is added to recordsInput.

		if (recordPromises.length > 0) {
			promises.push(...recordPromises);
		}

		await Promise.all(promises);

		// Refresh to get new IDs etc
		await fetchData();
		alert("Saved successfully!");
	} catch (e) {
		console.error(e);
		alert("Failed to save.");
	} finally {
		saving.value = false;
	}
};

onMounted(() => {
	fetchData();
});

/** ロック解除確認ダイアログを開く */
const openUnlockDialog = () => {
	showUnlockDialog.value = true;
};

/** 現在の月をロックする */
const lockCurrentMonth = async () => {
	if (locking.value) return;
	locking.value = true;
	try {
		await moneyApi.lockMonth(currentYear.value, currentMonth.value, 1);
		isLocked.value = true;
	} catch (e) {
		console.error(e);
		alert("ロックに失敗しました。");
	} finally {
		locking.value = false;
	}
};

/** 現在の月のロックを解除する */
const unlockCurrentMonth = async () => {
	if (locking.value) return;
	locking.value = true;
	try {
		await moneyApi.lockMonth(currentYear.value, currentMonth.value, 0);
		isLocked.value = false;
		showUnlockDialog.value = false;
	} catch (e) {
		console.error(e);
		alert("ロック解除に失敗しました。");
	} finally {
		locking.value = false;
	}
};
</script>
