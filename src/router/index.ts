import { createRouter, createWebHistory } from "vue-router";
import Settings from "../views/Settings.vue";
import Home from "../views/Home.vue";
import Documentation from "../views/Documentation.vue";

const router = createRouter({
	history: createWebHistory(),
	routes: [
		{
			path: "/",
			name: "home",
			component: Home,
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
