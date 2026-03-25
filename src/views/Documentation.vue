<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

// README + docs/*.md を動的に読み込む（Vue コンポーネントとして表示するため）
const componentModules = import.meta.glob(
  ["../../README.md", "../../docs/*.md"],
  { eager: true },
) as Record<string, { default: unknown }>;

// ## 概要 を抽出するため raw テキストも読み込む
const rawModules = import.meta.glob(
  ["../../README.md", "../../docs/*.md"],
  { query: "?raw", eager: true },
) as Record<string, { default: string }>;

/** ## 概要 セクションのテキストを抽出する */
function extractDescription(raw: string): string {
  const match = raw.match(/^##\s+概要\s*\n+([\s\S]*?)(?=\n##|\n#|$)/im);
  return match?.[1]?.trim() ?? "";
}

/** h1 タイトルを抽出する（リンク記法があればテキスト部分のみ用いる） */
function extractTitle(raw: string, fallback: string): string {
  const match = raw.match(/^#\s+(.+)$/m);
  const title = match?.[1]?.replace(/\[([^\]]+)\]\([^)]+\)/, "$1").trim();
  return title ?? fallback;
}

// README + docs/*.md のオプションリストを構築する
const docOptions = Object.entries(componentModules)
  .map(([path, module]) => {
    const filename = path.split("/").pop()?.replace(".md", "") ?? "";
    const key = filename.toLowerCase();
    const raw = rawModules[path]?.default ?? "";
    return {
      key,
      label: extractTitle(raw, filename),
      component: module.default,
      description: extractDescription(raw),
    };
  })
  // README を先頭に、その他はアルファベット順
  .sort((a, b) => {
    if (a.key === "readme") return -1;
    if (b.key === "readme") return 1;
    return a.key.localeCompare(b.key);
  });

const docMap = Object.fromEntries(docOptions.map((o) => [o.key, o]));

// URL クエリ（?doc=xxx）で選択状態を管理する
const route = useRoute();
const router = useRouter();

const selectedMode = ref<string>(
  (route.query.doc as string) ?? docOptions[0]?.key ?? "",
);

watch(
  () => route.query.doc,
  (doc) => { selectedMode.value = (doc as string) ?? docOptions[0]?.key ?? ""; },
);

watch(selectedMode, (mode) => {
  router.replace({ query: { ...route.query, doc: mode } });
});

// 現在のドキュメントオプション（記述文表示に使用）
const currentDocOption = computed(() => docMap[selectedMode.value] ?? null);

const currentDoc = computed(
  () => currentDocOption.value?.component ?? docOptions[0]?.component,
);
</script>

<template>
  <div class="container mx-auto max-w-4xl p-4 pb-20">
    <div class="mb-6">
      <h1 class="text-3xl font-bold mb-2">ドキュメント</h1>
      <p class="text-gray-600">アプリケーションの仕様書とドキュメントを閲覧できます</p>
    </div>

    <!-- ドキュメント選択 -->
    <div class="card bg-base-100 shadow-xl mb-6">
      <div class="card-body">
        <h3 class="card-title mb-4">ドキュメント選択</h3>

        <label class="label block mb-1">
          <span class="">ドキュメント</span>
        </label>
        <select v-model="selectedMode" class="select w-full">
          <option v-for="doc in docOptions" :key="doc.key" :value="doc.key">
            {{ doc.label }}
          </option>
        </select>

        <!-- 説明文（各 md ファイルの ## 概要 より取得） -->
        <div class="text-sm text-gray-600 mt-2">{{ currentDocOption?.description }}</div>
      </div>
    </div>

    <!-- マークダウン表示 -->
    <div class="card bg-base-100 shadow-xl">
      <div class="card-body">
        <div class="markdown-body">
          <component :is="currentDoc" />
        </div>
      </div>
    </div>
  </div>
</template>

<style>
@import "github-markdown-css/github-markdown.css";
@reference "../style.css";

/*
 * github-markdown-css の色変数を DaisyUI のテーマ変数に橋渡しする。
 * これにより、DaisyUI のテーマを切り替えると markdown-body の配色も追従する。
 */
.markdown-body {
  --bgColor-default: var(--color-base-100);
  --fgColor-default: var(--color-base-content);
  --bgColor-muted: var(--color-base-200);
  --borderColor-default: var(--color-base-300);
  --borderColor-muted: var(--color-base-300);
  --bgColor-neutral-muted: color-mix(in oklch, var(--color-base-300) 50%, transparent);
}

/* バッジ等インライン画像が縦積みになる問題を修正 */
.markdown-body img {
  display: inline;
  vertical-align: middle;
}

/* Tailwind の preflight が list-style: none をリセットするため、明示的に上書きする */
.markdown-body ul {
  list-style: disc;
  padding-left: 2em;
}

.markdown-body ol {
  list-style: decimal;
  padding-left: 2em;
}

.markdown-body li>ul {
  list-style: circle;
}

.markdown-body li>ul>li>ul {
  list-style: square;
}
</style>
