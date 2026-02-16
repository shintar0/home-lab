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
          <h2 class="card-title text-xl">{{ round.club?.name || 'Unknown Club' }}</h2>
          <p class="text-gray-500">{{ formatDate(round.played_at) }}</p>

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
      <div v-for="course in round.courses" :key="course.id"
        class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 overflow-x-auto">
        <div class="card-body p-4 sm:p-8">
          <h3 class="card-title text-lg mb-4">{{ course.name }} Course</h3>
          <table class="table table-xs sm:table-sm text-center">
            <thead>
              <tr>
                <th>Hole</th>
                <th v-for="hole in course.holes" :key="hole.id">{{ hole.hole_number }}</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              <!-- Par -->
              <tr>
                <td class="font-bold">Par</td>
                <td v-for="hole in course.holes" :key="hole.id">{{ hole.par }}</td>
                <td class="font-bold">{{ sum(course.holes, 'par') }}</td>
              </tr>
              <!-- Score -->
              <tr>
                <td class="font-bold">Score</td>
                <td v-for="hole in course.holes" :key="hole.id" :class="getScoreClass(hole.strokes, hole.par)">
                  {{ hole.strokes }}
                </td>
                <td class="font-bold">{{ sum(course.holes, 'strokes') }}</td>
              </tr>
              <!-- Putts -->
              <tr>
                <td class="font-bold">Putts</td>
                <td v-for="hole in course.holes" :key="hole.id">{{ hole.putters }}</td>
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
import { ref, onMounted, computed } from "vue";
import { useRoute } from "vue-router";
import * as golfApi from "../../api/golf";
import type { RoundDetail } from "../../../types/golf";

const route = useRoute();
const roundId = Number(route.params.id);

const round = ref<RoundDetail | null>(null);
const loading = ref<boolean>(true);
const error = ref<string | null>(null);

const formatDate = (date: Date | string) => {
  return new Date(date).toLocaleDateString();
};

const sum = (items: Record<string, unknown>[], key: string) => {
  return items.reduce((acc, item) => acc + (Number(item[key]) || 0), 0);
};

const totalScore = computed(() => {
  if (!round.value) return 0;
  return round.value.courses.reduce((acc, course) => acc + sum(course.holes, 'strokes'), 0);
});

const totalPutts = computed(() => {
  if (!round.value) return 0;
  return round.value.courses.reduce((acc, course) => acc + sum(course.holes, 'putters'), 0);
});

const getScoreClass = (strokes: number | undefined, par: number | undefined) => {
  if (strokes === undefined || par === undefined) return '';
  const diff = strokes - par;
  if (diff <= -2) return 'text-yellow-500 font-bold'; // Eagle or better
  if (diff === -1) return 'text-red-500 font-bold'; // Birdie
  if (diff === 0) return 'text-gray-700'; // Par
  if (diff === 1) return 'text-blue-500'; // Bogey
  if (diff >= 2) return 'text-black'; // Double Bogey or worse
  return '';
};

const fetchRound = async () => {
  loading.value = true;
  error.value = null;
  try {
    round.value = await golfApi.getRoundById(roundId);
  } catch (e) {
    console.error(e);
    error.value = "Failed to load round details.";
  } finally {
    loading.value = false;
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
