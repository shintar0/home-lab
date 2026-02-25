<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import pkg from "../../package.json";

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

// バージョンメモ（従来通り）
const versionModules = import.meta.glob("../../versions/*.md", {
  eager: true,
}) as Record<string, { default: unknown }>;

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

const versionOptions = Object.entries(versionModules)
  .map(([path, module]) => {
    const key = path.split("/").pop()?.replace(".md", "") || "";
    return {
      key,
      label: key.replace(/_/g, "."),
      component: module.default,
    };
  })
  .filter((option) => option.key)
  .sort((a, b) => b.label.localeCompare(a.label, "ja", { numeric: true }));

const versionMap = Object.fromEntries(
  versionOptions.map((option) => [option.key, option.component]),
);

const defaultVersionKey = `v${pkg.version.replace(/\./g, "_")}`;
const selectedVersion = ref(
  versionMap[defaultVersionKey]
    ? defaultVersionKey
    : versionOptions[0]?.key || defaultVersionKey,
);

// URL クエリ（?doc=xxx）で選択状態を管理する
const route = useRoute();
const router = useRouter();

const selectedMode = ref<string>(
  (route.query.doc as string) ?? "versions",
);

watch(
  () => route.query.doc,
  (doc) => { selectedMode.value = (doc as string) ?? "versions"; },
);

watch(selectedMode, (mode) => {
  router.replace({ query: { ...route.query, doc: mode } });
});

// 現在のドキュメントオプション（記述文表示に使用）
const currentDocOption = computed(() =>
  selectedMode.value !== "versions" ? docMap[selectedMode.value] : null,
);

const currentDoc = computed(() => {
  if (selectedMode.value === "versions") {
    return (
      versionMap[selectedVersion.value] ||
      versionOptions[0]?.component ||
      docOptions[0]?.component
    );
  }
  return currentDocOption.value?.component ?? docOptions[0]?.component;
});
</script>

<template>
  <div class="container mx-auto max-w-4xl p-4 pb-20">
    <div class="mb-6">
      <h1 class="text-3xl font-bold mb-2">ドキュメント</h1>
      <p class="text-gray-600">アプリケーションの仕様書とドキュメントを閲覧できます</p>
    </div>

    <!-- カテゴリとドキュメント選択 -->
    <div class="card bg-base-100 shadow-xl mb-6">
      <div class="card-body">
        <h3 class="card-title mb-4">ドキュメント選択</h3>

        <!-- モード切り替えタブ -->
        <div class="tabs tabs-boxed mb-4">
          <a class="tab" :class="{ 'tab-active': selectedMode === 'versions' }" @click="selectedMode = 'versions'">
            Versions
          </a>
          <a class="tab" :class="{ 'tab-active': selectedMode !== 'versions' }"
            @click="selectedMode = docOptions[0]?.key ?? ''">
            ドキュメント
          </a>
        </div>

        <!-- バージョン選択（Versions モードのみ） -->
        <div v-if="selectedMode === 'versions'">
          <label class="label">
            <span class="label-text">バージョン</span>
          </label>
          <select v-model="selectedVersion" class="select select-bordered w-full">
            <option v-for="version in versionOptions" :key="version.key" :value="version.key">
              {{ version.label }}
            </option>
          </select>
        </div>

        <!-- ドキュメント選択（ドキュメントモードのみ） -->
        <div v-else>
          <label class="label">
            <span class="label-text">ドキュメント</span>
          </label>
          <select v-model="selectedMode" class="select select-bordered w-full">
            <option v-for="doc in docOptions" :key="doc.key" :value="doc.key">
              {{ doc.label }}
            </option>
          </select>
        </div>

        <!-- 説明文（各 md ファイルの ## Description より取得） -->
        <div class="text-sm text-gray-600 mt-2">
          <template v-if="selectedMode === 'versions'">バージョンごとの仕様書</template>
          <template v-else>{{ currentDocOption?.description }}</template>
        </div>
      </div>
    </div>

    <!-- マークダウン表示 -->
    <div class="card bg-base-100 shadow-xl">
      <div class="card-body prose max-w-none">
        <component :is="currentDoc" />
      </div>
    </div>
  </div>
</template>

<style>
/* マークダウンのスタイル調整 */
.prose {
  max-width: 100% !important;
}

.prose h1 {
  @apply text-3xl font-bold mt-8 mb-4 border-b-2 border-base-300 pb-2;
}

.prose h2 {
  @apply text-2xl font-bold mt-6 mb-3 border-b border-base-300 pb-2;
}

.prose h3 {
  @apply text-xl font-bold mt-4 mb-2;
}

.prose h4 {
  @apply text-lg font-semibold mt-3 mb-2;
}

.prose p {
  @apply my-3;
}

.prose ul {
  @apply list-disc list-inside my-3 ml-4;
}

.prose ol {
  @apply list-decimal list-inside my-3 ml-4;
}

.prose li {
  @apply my-1;
}

.prose code {
  @apply bg-base-200 px-1 py-0.5 rounded text-sm;
}

.prose pre {
  @apply bg-base-200 p-4 rounded-lg overflow-x-auto my-4;
}

.prose pre code {
  @apply bg-transparent p-0;
}

.prose blockquote {
  @apply border-l-4 border-primary pl-4 italic my-4;
}

.prose table {
  @apply w-full border-collapse my-4;
}

.prose th {
  @apply bg-base-200 p-2 border border-base-300 font-semibold text-left;
}

.prose td {
  @apply p-2 border border-base-300;
}

.prose a {
  @apply text-primary hover:underline;
}

.prose strong {
  @apply font-bold;
}

.prose em {
  @apply italic;
}
</style>
