import { networkInterfaces } from "node:os";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import QRCode from "qrcode";
import Markdown from "unplugin-vue-markdown/vite";
import { defineConfig } from "vite";

const getLocalIpv4Candidates = (): string[] => {
	const interfaces = networkInterfaces();
	const ips = new Set<string>();

	for (const addresses of Object.values(interfaces)) {
		for (const address of addresses ?? []) {
			if (address.family !== "IPv4" || address.internal) {
				continue;
			}
			ips.add(address.address);
		}
	}

	return [...ips];
};

const pickMobileIp = (): string | null => {
	// ホスト側のIPを明示したい場合の上書き手段。
	const fromEnv = process.env.DEV_LOCAL_IP?.trim();
	if (fromEnv) {
		return fromEnv;
	}

	const candidates = getLocalIpv4Candidates();
	const preferred = candidates.find((ip) =>
		/^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[0-1])\./.test(ip),
	);
	return preferred ?? candidates[0] ?? null;
};

const devcontainerUrlPlugin = (): import("vite").Plugin => ({
	name: "devcontainer-url",
	configureServer(server) {
		const port = "10110";
		const original = server.printUrls.bind(server);
		server.printUrls = () => {
			original();
			server.config.logger.info(
				`  ➜  DevContainer: \x1b[36mhttp://localhost:${port}/\x1b[0m`,
			);

			const mobileIp = pickMobileIp();
			if (!mobileIp) {
				server.config.logger.info(
					"  ➜  Mobile URL: \\x1b[33mローカルIPを検出できませんでした（DEV_LOCAL_IPで指定可能）\\x1b[0m",
				);
				return;
			}

			const mobileUrl = `http://${mobileIp}:${port}/`;
			server.config.logger.info(`  ➜  Mobile URL: \x1b[36m${mobileUrl}\x1b[0m`);

			void QRCode.toString(mobileUrl, { type: "terminal", small: true })
				.then((qr: string) => {
					server.config.logger.info("  ➜  Mobile QR:");
					console.log(qr);
				})
				.catch(() => {
					server.config.logger.info(
						"  ➜  Mobile QR: \x1b[33m生成に失敗しました\x1b[0m",
					);
				});
		};
	},
});

export default defineConfig({
	plugins: [
		tailwindcss(),
		devcontainerUrlPlugin(),
		vue({
			include: [/\.vue$/, /\.md$/],
		}),
		Markdown({
			markdownSetup(md) {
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
		outDir: "dist-frontend",
		// video.js を含む動画プレイヤーチャンクが 700kB 程度になるため閾値を引き上げる
		chunkSizeWarningLimit: 750,
	},
	server: {
		host: "0.0.0.0",
		port: 5173,
		proxy: {
			"/api": {
				target: "http://localhost:3000",
				changeOrigin: true,
			},
			// MinIOへの直接アップロードをプロキシ経由にすることでCORSを回避する
			// （ブラウザは同一オリジンの localhost:5173 にリクエストし、Vite が minio:9000 へ転送する）
			"/home-lab-media": {
				target: "http://minio:9000",
				// changeOrigin: false（デフォルト）にしてHost: localhost:5173 を維持する
				// MinIO の MINIO_SERVER_URL と一致させることで署名検証を通す
				changeOrigin: false,
			},
		},
	},
});
