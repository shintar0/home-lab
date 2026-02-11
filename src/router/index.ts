import { createRouter, createWebHistory } from "vue-router";
import Documentation from "../views/Documentation.vue";
import Home from "../views/Home.vue";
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
