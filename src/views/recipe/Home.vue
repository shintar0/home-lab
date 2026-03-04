<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import * as recipeApi from "../../api/recipe";
import { toJSTDateString } from "../../utils/date";
import type {
  Histories,
  Menus,
  RandomRecommendation,
  Stores,
} from "../../../types/recipe";

const loading = ref(true);
const recommendationLoading = ref(false);
const recommendation = ref<RandomRecommendation | null>(null);
const yesterdayHistories = ref<Histories[]>([]);
const menus = ref<Menus[]>([]);
const stores = ref<Stores[]>([]);

const yesterdayDate = (() => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d;
})();

const yesterdayDateParam = toJSTDateString(yesterdayDate);
const yesterdayDateLabel = yesterdayDate.toLocaleDateString();

const trackedMealTypes = ["breakfast", "lunch", "dinner"] as const;
type TrackedMealType = (typeof trackedMealTypes)[number];

const missingMealTypes = computed<TrackedMealType[]>(() =>
  trackedMealTypes.filter(
    (meal) => !yesterdayHistories.value.some((h) => h.meal_type === meal),
  ),
);

// 朝・昼は食べていない場合もあるため、夜ご飯が未登録のときのみ警告を表示する
const shouldWarnMissing = computed(
  () => missingMealTypes.value.includes("dinner"),
);

const getMealLabel = (meal: string | null) => {
  if (!meal) return "Unknown";
  switch (meal) {
    case "breakfast":
      return "Breakfast";
    case "lunch":
      return "Lunch";
    case "dinner":
      return "Dinner";
    default:
      return meal;
  }
};

const getMenuName = (id: number | null) => {
  if (!id) return "-";
  const menu = menus.value.find((m) => m.id === id);
  return menu ? menu.name : "-";
};

const getStoreName = (id: number | null | undefined) => {
  if (!id) return "-";
  const store = stores.value.find((s) => s.id === id);
  return store ? store.name : "-";
};

const fetchData = async () => {
  loading.value = true;
  try {
    const [rec, histories, menuList, storeList] = await Promise.all([
      recipeApi.getRecommendation(),
      recipeApi.getHistories({
        start_date: yesterdayDateParam,
        end_date: yesterdayDateParam,
      }),
      recipeApi.getMenus(),
      recipeApi.getStores(),
    ]);

    recommendation.value = rec;
    yesterdayHistories.value = histories;
    menus.value = menuList;
    stores.value = storeList;
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
};

const formatDate = (d: string | Date | null) =>
  d ? new Date(d).toLocaleDateString() : "Never";

// レコメンドのみ単独で再取得する（リロードボタン用）
const reloadRecommendation = async () => {
  try {
    recommendationLoading.value = true;
    recommendation.value = await recipeApi.getRecommendation();
  } catch (e) {
    console.error("Failed to reload recommendation", e);
  } finally {
    recommendationLoading.value = false;
  }
};

onMounted(() => {
  fetchData();
});
</script>

<template>
  <div class="space-y-6 pb-20">
    <div class="flex justify-between items-center">
      <h1 class="text-2xl font-bold flex items-center gap-2">
        <span class="material-symbols-outlined">restaurant</span> Recipe
      </h1>
      <div class="flex gap-2">
        <router-link to="/recipe/history" class="btn btn-ghost btn-sm" title="History">
          <span class="material-symbols-outlined">history</span>
        </router-link>
        <router-link to="/recipe/input" class="btn btn-primary btn-sm">
          <span class="material-symbols-outlined text-sm">add</span> Record Meal
        </router-link>
      </div>
    </div>

    <div v-if="loading" class="flex justify-center p-8">
      <span class="loading loading-spinner loading-lg text-primary"></span>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-6">

      <!-- Recommendation -->
      <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body">
          <h2 class="card-title text-accent flex items-center gap-2">
            <span class="material-symbols-outlined">lightbulb</span> Recommendation
            <button class="btn btn-ghost btn-xs ml-auto" :disabled="recommendationLoading" @click="reloadRecommendation"
              title="Reload">
              <span class="material-symbols-outlined text-base"
                :class="{ 'animate-spin': recommendationLoading }">refresh</span>
            </button>
          </h2>
          <div v-if="recommendationLoading" class="skeleton h-20 w-full"></div>
          <div v-else-if="recommendation">
            <div class="stat p-0">
              <div class="stat-value text-xl break-words">{{ recommendation.menu_name }}</div>
              <div class="stat-desc mt-2">
                Last date: {{ formatDate(recommendation.last_ate_date) }}<br />
                {{ recommendation.days_since_last_ate !== null ? recommendation.days_since_last_ate + ' days ago' :
                  'Never recorded' }}
              </div>
            </div>
          </div>
          <div v-else class="text-gray-500 py-4">No recommendation available.</div>
        </div>
      </div>

      <!-- Yesterday's Meal (Placeholder) -->
      <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <h2 class="card-title text-base flex items-center gap-2">
              <span class="material-symbols-outlined">calendar_today</span> Yesterday's Meals
            </h2>
            <div class="badge badge-outline">{{ yesterdayDateLabel }}</div>
          </div>

          <div v-if="yesterdayHistories.length > 0" class="space-y-3 mt-2">
            <div v-for="h in yesterdayHistories" :key="h.id"
              class="border border-gray-200 dark:border-gray-700 rounded-lg p-3 flex items-center justify-between">
              <div>
                <div class="text-xs text-gray-500">{{ getMealLabel(h.meal_type) }}</div>
                <div class="font-semibold">{{ getMenuName(h.menu_id) }}</div>
                <div class="text-xs text-gray-500">{{ getStoreName(h.store_id) }}</div>
              </div>
              <span class="badge badge-sm badge-outline">{{ h.meal_type }}</span>
            </div>

            <div v-if="shouldWarnMissing" class="alert alert-warning py-2">
              <div class="flex items-center gap-2 text-sm">
                <span class="material-symbols-outlined text-base">info</span>
                <span>
                  Missing {{missingMealTypes.map((m) => getMealLabel(m)).join(", ")}}.
                  <router-link to="/recipe/input" class="link ml-1">Record now</router-link>
                </span>
              </div>
            </div>
          </div>

          <div v-else class="text-gray-500 text-sm py-4 space-y-2">
            <div>No meals recorded for yesterday.</div>
            <router-link to="/recipe/input" class="btn btn-primary btn-sm w-fit">Record now</router-link>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>
