<script setup lang="ts">
import { ref, computed } from "vue";
import pkg from "../../package.json";
import docs from "../../docs/docs.md";
import api from "../../docs/api.md";
import db from "../../docs/db.md";
import web from "../../docs/web.md";

type Category = "versions" | "docs" | "api" | "db" | "web";

const selectedCategory = ref<Category>("versions");
const versionModules = import.meta.glob("../../versions/*.md", {
	eager: true,
}) as Record<string, { default: unknown }>;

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

const categoryDescriptions: Record<Category, string> = {
	versions: "バージョンごとの仕様書",
	docs: "システムの基本設計・アーキテクチャ・技術スタックの説明",
	api: "RESTful APIのエンドポイント一覧と仕様",
	db: "データベーススキーマとテーブル設計",
	web: "フロントエンドのコンポーネント設計とルーティング",
};

const currentDoc = computed(() => {
	if (selectedCategory.value === "versions") {
		return (
			versionMap[selectedVersion.value] || versionOptions[0]?.component || docs
		);
	}
	if (selectedCategory.value === "docs") return docs;
	if (selectedCategory.value === "api") return api;
	if (selectedCategory.value === "db") return db;
	if (selectedCategory.value === "web") return web;
	return docs;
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
        
        <!-- カテゴリ選択タブ -->
        <div class="tabs tabs-boxed mb-4">
          <a 
            class="tab" 
            :class="{ 'tab-active': selectedCategory === 'versions' }"
            @click="selectedCategory = 'versions'"
          >
            Versions
          </a>
          <a 
            class="tab" 
            :class="{ 'tab-active': selectedCategory === 'docs' }"
            @click="selectedCategory = 'docs'"
          >
            基本設計
          </a>
          <a 
            class="tab" 
            :class="{ 'tab-active': selectedCategory === 'api' }"
            @click="selectedCategory = 'api'"
          >
            API設計
          </a>
          <a 
            class="tab" 
            :class="{ 'tab-active': selectedCategory === 'db' }"
            @click="selectedCategory = 'db'"
          >
            DB設計
          </a>
          <a 
            class="tab" 
            :class="{ 'tab-active': selectedCategory === 'web' }"
            @click="selectedCategory = 'web'"
          >
            Web設計
          </a>
        </div>

        <!-- バージョン選択（Versionsカテゴリのみ表示） -->
        <div v-if="selectedCategory === 'versions'">
          <label class="label">
            <span class="label-text">バージョン</span>
          </label>
          <select v-model="selectedVersion" class="select select-bordered w-full">
            <option
              v-for="version in versionOptions"
              :key="version.key"
              :value="version.key"
            >
              {{ version.label }}
            </option>
          </select>
        </div>
        
        <!-- カテゴリ説明 -->
        <div class="text-sm text-gray-600 mt-2">
          {{ categoryDescriptions[selectedCategory] }}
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
