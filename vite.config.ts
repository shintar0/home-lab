import { fileURLToPath, URL } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import Markdown from "vite-plugin-md";

export default defineConfig({
	plugins: [
		vue({
			include: [/\.vue$/, /\.md$/],
		}),
		Markdown({
			markdownItSetup(md) {
				// Forgejo 向けに public/xxx と書いた画像パスを /xxx に変換する
				// （Vite では public/ 配下は / でサーブされるため）
				const defaultImageRender = md.renderer.rules.image;
				md.renderer.rules.image = (tokens, idx, options, env, self) => {
					const token = tokens[idx];
					const srcIndex = token.attrIndex("src");
					if (srcIndex >= 0 && token.attrs) {
						const src = token.attrs[srcIndex][1];
						if (src.startsWith("public/")) {
							token.attrs[srcIndex][1] = src.replace(/^public\//, "/");
						}
					}
					return defaultImageRender
						? defaultImageRender(tokens, idx, options, env, self)
						: self.renderToken(tokens, idx, options);
				};
			},
		}),
	],
	resolve: {
		alias: {
			"@": fileURLToPath(new URL("./src", import.meta.url)),
		},
	},
	build: {
		outDir: "dist-client",
	},
	server: {
		host: "0.0.0.0",
		port: 5173,
		proxy: {
			"/api": {
				target: "http://localhost:3000",
				changeOrigin: true,
			},
		},
	},
});
