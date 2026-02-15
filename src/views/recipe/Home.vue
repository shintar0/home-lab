<script setup lang="ts">
import { ref, onMounted } from "vue";
import * as recipeApi from "../../api/recipe";
import type { RandomRecommendation } from "../../../types/recipe";

const loading = ref(true);
const recommendation = ref<RandomRecommendation | null>(null);

const fetchData = async () => {
	loading.value = true;
	try {
		recommendation.value = await recipeApi.getRecommendation();
	} catch (e) {
		console.error(e);
	} finally {
		loading.value = false;
	}
};

const formatDate = (d: string | Date | null) =>
	d ? new Date(d).toLocaleDateString() : "Never";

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
           </h2>
           <div v-if="recommendation">
             <div class="stat p-0">
               <div class="stat-value text-xl break-words">{{ recommendation.menu_name }}</div>
               <div class="stat-desc mt-2">
                 Last date: {{ formatDate(recommendation.last_ate_date) }}<br/>
                 {{ recommendation.days_since_last_ate !== null ? recommendation.days_since_last_ate + ' days ago' : 'Never recorded' }}
               </div>
             </div>
           </div>
           <div v-else class="text-gray-500 py-4">No recommendation available.</div>
        </div>
      </div>

      <!-- Yesterday's Meal (Placeholder) -->
      <div class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700">
        <div class="card-body">
           <h2 class="card-title text-base flex items-center gap-2">
             <span class="material-symbols-outlined">calendar_today</span> Yesterday's Meals
           </h2>
           <div class="text-gray-500 text-sm py-4">
             (Yesterday's history will verify if you missed recording)
             <br/>
             <router-link to="/recipe/history" class="link">Check History</router-link>
           </div>
        </div>
      </div>

    </div>
  </div>
</template>
