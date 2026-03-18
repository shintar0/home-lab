<template>
  <div class="max-w-xl mx-auto space-y-4 pb-6">
    <div class="flex items-center gap-2">
      <RouterLink to="/movie" class="btn btn-ghost btn-sm">
        <span class="material-symbols-outlined">arrow_back</span>
      </RouterLink>
      <h1 class="text-2xl font-bold">動画アップロード</h1>
    </div>

    <div class="card bg-base-100 shadow border border-base-200">
      <div class="card-body space-y-4">
        <!-- タイトル -->
        <label class="form-control w-full">
          <div class="label"><span class="label-text">タイトル</span></div>
          <input v-model="title" type="text" class="input input-bordered w-full" placeholder="動画のタイトルを入力"
            :disabled="uploading" />
        </label>

        <!-- ファイル選択 -->
        <label class="form-control w-full">
          <div class="label"><span class="label-text">動画ファイル（MP4）</span></div>
          <input type="file" class="file-input file-input-bordered w-full" accept="video/mp4" :disabled="uploading"
            @change="onFileChange" />
        </label>

        <!-- 選択済みファイル情報 -->
        <div v-if="selectedFile" class="text-sm text-base-content/70 flex gap-2 items-center">
          <span class="material-symbols-outlined text-base">movie</span>
          <span class="truncate">{{ selectedFile.name }}</span>
          <span class="shrink-0">（{{ formatBytes(selectedFile.size) }}）</span>
        </div>

        <!-- 進捗バー -->
        <div v-if="uploading" class="space-y-1">
          <div class="flex justify-between text-sm">
            <span>{{ progressPercent < 100 ? 'アップロード中...' : 'サーバーへ転送中...' }}</span>
                <span>{{ progressPercent }}%</span>
          </div>
          <progress class="progress progress-primary w-full" :value="progressPercent" max="100"></progress>
          <!-- 100%後はindeterminateのバーを重ねて「処理中」を表現する -->
          <progress v-if="progressPercent >= 100" class="progress progress-primary w-full opacity-50"></progress>
        </div>

        <!-- エラー -->
        <div v-if="error" class="alert alert-error text-sm">
          <span class="material-symbols-outlined">error</span>
          {{ error }}
        </div>

        <!-- タグ（オートコンプリート+NEW形式） -->
        <div class="form-control w-full">
          <div class="label py-1"><span class="label-text">タグ</span></div>
          <!-- 選択済みタグバッジ -->
          <div v-if="selectedTags.length > 0" class="flex flex-wrap gap-1 mb-2">
            <span v-for="tag in selectedTags" :key="tag.id" class="badge badge-primary badge-sm gap-1 cursor-pointer"
              @click="removeSelectedTag(tag.id)">
              {{ tag.name }}<span class="material-symbols-outlined text-xs">close</span>
            </span>
          </div>
          <!-- オートコンプリート入力 -->
          <div class="dropdown w-full"
            :class="{ 'dropdown-open': tagDropdownOpen && (filteredTagSuggestions.length > 0 || tagInput.trim().length > 0) }">
            <input type="text" v-model="tagInput" class="input input-bordered input-sm w-full"
              placeholder="タグを検索または新規作成..." :disabled="uploading" @focus="tagDropdownOpen = true"
              @blur="closeTagDropdown" @keydown.enter.prevent="selectOrAddTag" />
            <ul v-if="tagDropdownOpen && (filteredTagSuggestions.length > 0 || tagInput.trim().length > 0)"
              class="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-full max-h-48 overflow-y-auto">
              <li v-for="tag in filteredTagSuggestions" :key="tag.id">
                <a @mousedown="selectExistingTag(tag)">{{ tag.name }}</a>
              </li>
              <!-- 完全一致する既存タグがない場合のみ新規作成候補を表示 -->
              <li v-if="tagInput.trim().length > 0 && !filteredTagSuggestions.some(t => t.name === tagInput.trim())">
                <a @mousedown="createAndSelectTag" class="text-primary font-bold">NEW: {{ tagInput.trim() }}</a>
              </li>
            </ul>
          </div>
        </div>

        <!-- アップロードボタン -->
        <button class="btn btn-primary w-full" :disabled="!canUpload || uploading" @click="upload">
          <span v-if="uploading" class="loading loading-spinner loading-sm"></span>
          <span v-else class="material-symbols-outlined">upload</span>
          {{ uploading ? (progressPercent < 100 ? 'アップロード中...' : 'サーバーへ転送中...') : 'アップロード' }} </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import * as movieApi from "../../api/movie";
import type { MovieTag } from "../../../types/movie";

const router = useRouter();
const route = useRoute();

// 隠しフォルダへのアップロードかどうかをルートクエリから判定する
const isHidden = computed(() => route.query.hidden === "true");
// スーパーシークレットフォルダへのアップロードかどうかをルートクエリから判定する
const isSuperSecret = computed(() => route.query.super_secret === "true");

const title = ref("");
const selectedFile = ref<File | null>(null);
const uploading = ref(false);
const progressPercent = ref(0);
const error = ref("");

// ---- タグ ----
const allTags = ref<MovieTag[]>([]);
const selectedTags = ref<MovieTag[]>([]);
const tagInput = ref("");
const tagDropdownOpen = ref(false);

/** 入力に基づいてフィルタリングされたタグ候補（未選択のもののみ） */
const filteredTagSuggestions = computed(() => {
  const input = tagInput.value.trim().toLowerCase();
  return allTags.value.filter(
    (t) =>
      (!input || t.name.toLowerCase().includes(input)) &&
      !selectedTags.value.some((s) => s.id === t.id),
  );
});

/** ドロップダウンを安全に閉じる（blurイベントのタイミングずれを考慮） */
const closeTagDropdown = () => {
  setTimeout(() => {
    tagDropdownOpen.value = false;
  }, 150);
};

/** Enterキーで選択 or 新規作成 */
const selectOrAddTag = () => {
  const input = tagInput.value.trim();
  if (!input) return;
  const exact = allTags.value.find((t) => t.name === input && !selectedTags.value.some((s) => s.id === t.id));
  if (exact) {
    selectExistingTag(exact);
  } else {
    createAndSelectTag();
  }
};

/** 既存タグを選択して入力をクリア */
const selectExistingTag = (tag: MovieTag) => {
  if (!selectedTags.value.some((t) => t.id === tag.id)) {
    selectedTags.value.push(tag);
  }
  tagInput.value = "";
  tagDropdownOpen.value = false;
};

/** 新規タグを作成して選択 */
const createAndSelectTag = async () => {
  const name = tagInput.value.trim();
  if (!name) return;
  try {
    const created = await movieApi.createMovieTag(name);
    allTags.value = [...allTags.value, created].sort((a, b) => a.name.localeCompare(b.name));
    selectExistingTag(created);
  } catch {
    // 作成失敗は無視（重複など）
  }
};

/** 選択済みタグを外す */
const removeSelectedTag = (tagId: number) => {
  selectedTags.value = selectedTags.value.filter((t) => t.id !== tagId);
};

const onFileChange = (e: Event) => {
  const input = e.target as HTMLInputElement;
  selectedFile.value = input.files?.[0] ?? null;
};

const canUpload = computed(
  () => title.value.trim().length > 0 && selectedFile.value !== null,
);

/** バイト数を読みやすい単位に変換する */
const formatBytes = (bytes: number): string => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/**
 * XMLHttpRequest を使って R2 へ直接アップロードし、進捗を追跡する
 * fetch API はアップロード進捗を取得できないため XHR を使用する
 */
const uploadWithProgress = (url: string, file: File): Promise<void> =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable) {
        progressPercent.value = Math.round((e.loaded / e.total) * 100);
      }
    });
    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`アップロードに失敗しました（HTTP ${xhr.status}）: ${xhr.responseText}`));
      }
    });
    xhr.addEventListener("error", () => reject(new Error("ネットワークエラーが発生しました")));
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", "video/mp4");
    xhr.send(file);
  });

/** ファイルを R2 へ直接アップロードし、完了後にメタデータを登録する */
const upload = async () => {
  if (!canUpload.value || !selectedFile.value) return;
  uploading.value = true;
  progressPercent.value = 0;
  error.value = "";

  try {
    // フロントで r2_key を一意に生成する（ブラウザネイティブの UUID）
    const r2_key = `movie/${crypto.randomUUID()}.mp4`;

    // バックエンドから署名付き PUT URL を取得
    const { url } = await movieApi.presignMovieUpload(r2_key);

    // R2 へ直接アップロード（進捗付き）
    await uploadWithProgress(url, selectedFile.value);

    // メタデータをDBに登録（選択済みタグも送信）
    await movieApi.createMovie({
      title: title.value.trim(),
      r2_key,
      hidden: isHidden.value,
      super_secret: isSuperSecret.value,
      tag_ids: selectedTags.value.map((t) => t.id),
    });

    // 一覧ページへ遷移
    router.push("/movie");
  } catch (e) {
    error.value = e instanceof Error ? e.message : "アップロードに失敗しました";
    uploading.value = false;
  }
};

onMounted(async () => {
  allTags.value = await movieApi.getMovieTags(isHidden.value, isSuperSecret.value);
});
</script>
