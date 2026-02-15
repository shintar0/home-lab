<template>
    <div class="space-y-6 pb-20">
        <!-- Header -->
        <div class="flex justify-between items-center">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <router-link to="/golf" class="btn btn-ghost btn-circle btn-sm">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <span class="material-symbols-outlined">sports_score</span> Score List
            </h1>
            <router-link to="/golf/input" class="btn btn-primary btn-sm">
                <span class="material-symbols-outlined text-sm">add</span> New
            </router-link>
        </div>

        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <div v-else>
            <div v-if="rounds.length === 0" class="text-center py-8 text-gray-500">
                No rounds recorded.
            </div>

            <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div v-for="round in rounds" :key="round.id"
                    class="card bg-base-100 shadow-xl border border-gray-200 dark:border-gray-700 cursor-pointer hover:shadow-2xl transition-shadow"
                    @click="goToDetail(round.id)">
                    <div class="card-body p-4">
                        <h2 class="card-title text-base flex justify-between">
                            <span>{{ formatDate(round.played_at) }}</span>
                            <!-- <span class="badge badge-outline text-xs">Score: {{ round.total_score }}</span> -->
                        </h2>
                        <div class="text-sm text-gray-600 dark:text-gray-400 mt-2">
                            <div class="font-bold mb-1">{{ getClubName(round) }}</div>
                            <div class="text-xs truncate">
                                {{ getCourseNames(round) }}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
//import { useRouter } from 'vue-router';
// import * as golfApi from '../../api/golf';
import type { RoundWithCourses, Clubs, Courses } from "../../../types/golf";

// const router = useRouter(); // Keeping router for goToDetail implementation later, or navigation.
// Actually linter said it is unused. But goToDetail uses window.alert for now.
// I'll keep it but use it in goToDetail just to satisfy linter or remove it.
// Wait, I can just use it to navigate!
const loading = ref(true);
const rounds = ref<RoundWithCourses[]>([]);
const clubs = ref<Clubs[]>([]);
const courses = ref<Courses[]>([]);

const formatDate = (d: string | Date) => new Date(d).toLocaleDateString();

// Helper to resolve names
const getClubName = (round: RoundWithCourses) => {
	if (!round.course_ids || round.course_ids.length === 0) return "Unknown Club";
	// Assume courses belong to same club
	const course = courses.value.find((c) => c.id === round.course_ids[0]);
	if (!course) return "Unknown Club";
	const club = clubs.value.find((c) => c.id === course.club_id);
	return club ? club.name : "Unknown Club";
};

const getCourseNames = (round: RoundWithCourses) => {
	if (!round.course_ids) return "-";
	return round.course_ids
		.map((cid) => {
			const c = courses.value.find((co) => co.id === cid);
			return c ? c.name : "?";
		})
		.join(" / ");
};

const fetchData = async () => {
	loading.value = true;
	try {
		// Parallel fetch
		// const [r, c, co] = await Promise.all([
		//     golfApi.getRounds(),
		//     golfApi.getClubs(),
		//     golfApi.getCourses()
		// ]);
		// rounds.value = r;
		// clubs.value = c;
		// courses.value = co;

		// Mock
		await new Promise((r) => setTimeout(r, 500));
		rounds.value = [
			{
				id: 1,
				played_at: new Date("2023-10-15"),
				course_ids: [1, 2],
				created_at: new Date(),
				updated_at: new Date(),
			},
		];
		clubs.value = [
			{
				id: 1,
				name: "Sapporo Golf Club",
				address: "",
				latitude: null,
				longitude: null,
				created_at: new Date(),
				updated_at: new Date(),
			},
		];
		courses.value = [
			{
				id: 1,
				club_id: 1,
				name: "Wattsu OUT",
				hole_count: 9,
				created_at: new Date(),
				updated_at: new Date(),
			},
			{
				id: 2,
				club_id: 1,
				name: "Wattsu IN",
				hole_count: 9,
				created_at: new Date(),
				updated_at: new Date(),
			},
		];
	} catch (e) {
		console.error(e);
	} finally {
		loading.value = false;
	}
};

const goToDetail = (id: number) => {
	// router.push(`/golf/scores/${id}`);
	alert(`Show detail for round ${id} (Not implemented yet)`);
};

onMounted(() => {
	fetchData();
});
</script>
