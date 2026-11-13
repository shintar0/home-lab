/// <reference types="vite/client" />

interface ImportMetaEnv {
	readonly VITE_AUTH_BYPASS?: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}

declare module "*.vue" {
	import type { DefineComponent } from "vue";
	const component: DefineComponent;
	export default component;
}

declare module "*.md" {
	import type { DefineComponent } from "vue";
	const component: DefineComponent;
	export default component;
}

// swiper は CSS をサブパスで公開しているが型宣言を含まないため、side-effect import 用に宣言する
declare module "swiper/css";
