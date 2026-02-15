import { createRouter, createWebHistory } from "vue-router";
import Documentation from "../views/Documentation.vue";
import GolfHome from "../views/golf/Home.vue";
import GrowthHome from "../views/growth/Home.vue";
import Home from "../views/Home.vue";
import MoneyHome from "../views/money/Home.vue";
import MoneyRecords from "../views/money/Records.vue";
import RecipeHome from "../views/recipe/Home.vue";
import Settings from "../views/Settings.vue";

const router = createRouter({
	history: createWebHistory(),
	routes: [
		{
			path: "/",
			name: "home",
			component: Home,
		},
		{
			path: "/money",
			name: "money",
			component: MoneyHome,
		},
		{
			path: "/money/edit",
			name: "money-edit",
			component: MoneyRecords,
		},
		{
			path: "/golf",
			name: "golf",
			component: GolfHome,
		},
		{
			path: "/growth",
			name: "growth",
			component: GrowthHome,
		},
		{
			path: "/recipe",
			name: "recipe",
			component: RecipeHome,
		},
		{
			path: "/documentation",
			name: "documentation",
			component: Documentation,
		},
		{
			path: "/settings",
			name: "settings",
			component: Settings,
		},
	],
});

export default router;
