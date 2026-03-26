<template>
  <div class="max-w-xl mx-auto space-y-4 pb-6">
    <div class="flex items-center gap-2">
      <RouterLink to="/manga" class="btn btn-ghost btn-sm">
        <span class="material-symbols-outlined">arrow_back</span>
      </RouterLink>
      <h1 class="text-2xl font-bold">Upload Manga</h1>
    </div>

    <div class="card bg-base-100 shadow border border-base-200">
      <div class="card-body space-y-4">
        <!-- タイトル -->
        <label class="w-full">
          <div class="label block mb-1"><span class="">タイトル</span></div>
          <input v-model="title" type="text" class="input w-full" placeholder="漫画のタイトルを入力" :disabled="uploading" />
        </label>

        <!-- ファイル選択 -->
        <label class="w-full">
          <div class="label block mb-1"><span class="">ページ画像（複数選択可）</span></div>
          <input type="file" class="file-input w-full" accept="image/jpeg,image/png" multiple :disabled="uploading"
            @change="onFilesChange" />
          <div class="label block mb-1">
            <span class="text-base-content/50">
              ファイル名順でページ番号を割り当てます
            </span>
          </div>
        </label>

        <!-- 選択済みファイル一覧 -->
        <div v-if="sortedFiles.length > 0" class="space-y-1 max-h-48 overflow-y-auto">
          <div v-for="(file, index) in sortedFiles" :key="file.name"
            class="flex items-center gap-2 text-sm px-2 py-1 rounded" :class="getFileStatusClass(index)">
            <span class="text-base-content/50 w-8 text-right shrink-0">
              {{ String(index + 1).padStart(3, '0') }}
            </span>
            <span class="truncate flex-1">{{ file.name }}</span>
            <span v-if="uploadedCount > index"
              class="material-symbols-outlined text-success text-base shrink-0">check_circle</span>
            <span v-else-if="uploading && uploadedCount === index"
              class="loading loading-spinner loading-xs shrink-0"></span>
          </div>
        </div>

        <!-- 進捗バー -->
        <div v-if="uploading" class="space-y-1">
          <div class="flex justify-between text-sm">
            <span>アップロード中...</span>
            <span>{{ uploadedCount }} / {{ sortedFiles.length }}</span>
          </div>
          <progress class="progress progress-primary w-full" :value="uploadedCount"
            :max="sortedFiles.length"></progress>
        </div>

        <!-- エラー -->
        <div v-if="error" class="alert alert-error text-sm">
          <span class="material-symbols-outlined">error</span>
          {{ error }}
        </div>

        <!-- タグ（オートコンプリート+NEW形式） -->
        <div class="w-full">
          <div class="label block mb-1 py-1"><span class="">タグ</span></div>
          <AutocompleteSelect :options="allTags" v-model="selectedTags" :multiple="true" placeholder="タグを検索または新規作成..."
            :disabled="uploading" :onCreate="createTag" />
        </div>

        <!-- 作者 -->
        <div class="w-full">
          <div class="label block mb-1 py-1"><span class="">作者</span></div>
          <AutocompleteSelect :options="allAuthors" v-model="selectedAuthor" :multiple="false"
            placeholder="作者を検索または新規作成..." :disabled="uploading" :onCreate="createAuthor" />
        </div>

        <!-- サークル -->
        <div class="w-full">
          <div class="label block mb-1 py-1"><span class="">サークル</span></div>
          <AutocompleteSelect :options="allCircles" v-model="selectedCircle" :multiple="false"
            placeholder="サークルを検索または新規作成..." :disabled="uploading" :onCreate="createCircle" />
        </div>

        <!-- 単行本 -->
        <div class="w-full">
          <div class="label block mb-1 py-1"><span class="">単行本</span></div>
          <AutocompleteSelect :options="allBooks" v-model="selectedBook" :multiple="false"
            placeholder="単行本を検索または新規作成..." :disabled="uploading" :onCreate="createBook" />
        </div>

        <!-- アップロードボタン -->
        <button class="btn btn-primary w-full" :disabled="!canUpload || uploading" @click="upload">
          <span v-if="uploading" class="loading loading-spinner loading-sm"></span>
          <span v-else class="material-symbols-outlined">upload</span>
          {{ uploading ? 'アップロード中...' : 'アップロード' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import * as mangaApi from "../../api/manga";
import type { MangaAuthor, MangaBook, MangaCircle, MangaTag } from "../../../types/manga";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";

const router = useRouter();
const route = useRoute();

// 隠しフォルダへのアップロードかどうかをルートクエリから判定する
const isHidden = computed(() => route.query.hidden === "true");
// スーパーシークレットフォルダへのアップロードかどうかをルートクエリから判定する
const isSuperSecret = computed(() => route.query.super_secret === "true");

const title = ref("");
const sortedFiles = ref<File[]>([]);
const uploading = ref(false);
const uploadedCount = ref(0);
const error = ref("");

// ---- タグ ----
const allTags = ref<MangaTag[]>([]);
const selectedTags = ref<MangaTag[]>([]);

/** タグ新規作成コールバック */
const createTag = async (name: string): Promise<MangaTag> => {
  const created = await mangaApi.createMangaTag(name);
  allTags.value = [...allTags.value, created].sort((a, b) => a.name.localeCompare(b.name));
  return created;
};

// ---- 作者 ----
const allAuthors = ref<MangaAuthor[]>([]);
const selectedAuthor = ref<MangaAuthor | null>(null);

/** 作者新規作成コールバック */
const createAuthor = async (name: string): Promise<MangaAuthor> => {
  const created = await mangaApi.createMangaAuthor(name);
  allAuthors.value = [...allAuthors.value, created].sort((a, b) => a.name.localeCompare(b.name));
  return created;
};

// ---- サークル ----
const allCircles = ref<MangaCircle[]>([]);
const selectedCircle = ref<MangaCircle | null>(null);

/** サークル新規作成コールバック */
const createCircle = async (name: string): Promise<MangaCircle> => {
  const created = await mangaApi.createMangaCircle(name);
  allCircles.value = [...allCircles.value, created].sort((a, b) => a.name.localeCompare(b.name));
  return created;
};

// ---- 単行本 ----
const allBooks = ref<MangaBook[]>([]);
const selectedBook = ref<MangaBook | null>(null);

/** 単行本新規作成コールバック（選択中の作者/サークルを自動セット） */
const createBook = async (name: string): Promise<MangaBook> => {
  const created = await mangaApi.createMangaBook({
    name,
    author_id: selectedAuthor.value?.id,
    circle_id: selectedCircle.value?.id,
  });
  allBooks.value = [...allBooks.value, created].sort((a, b) => a.name.localeCompare(b.name));
  return created;
};

/** ファイル選択時にファイル名順でソートする */
const onFilesChange = (e: Event) => {
  const input = e.target as HTMLInputElement;
  if (!input.files) return;
  sortedFiles.value = Array.from(input.files).sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true }),
  );
};

const canUpload = computed(
  () => title.value.trim().length > 0 && sortedFiles.value.length > 0,
);

/** アップロード済み・処理中のファイル行のスタイル */
const getFileStatusClass = (index: number) => {
  if (uploadedCount.value > index) return "bg-success/10";
  if (uploading.value && uploadedCount.value === index) return "bg-primary/10";
  return "";
};

/** ファイルを R2 へ直接アップロードし、完了後にメタデータを登録する */
const upload = async () => {
  if (!canUpload.value) return;
  uploading.value = true;
  uploadedCount.value = 0;
  error.value = "";

  try {
    // フロントで r2_prefix を一意に生成する（ブラウザネイティブの UUID）
    const r2_prefix = `manga/${crypto.randomUUID()}/`;
    const page_count = sortedFiles.value.length;

    // バックエンドから署名付き PUT URL を一括取得
    const { urls } = await mangaApi.presignMangaUpload(r2_prefix, page_count);

    // 各ページを順番に R2 へ直接アップロード
    for (let i = 0; i < sortedFiles.value.length; i++) {
      const file = sortedFiles.value[i];
      const res = await fetch(urls[i], {
        method: "PUT",
        headers: { "Content-Type": "image/jpeg" },
        body: file,
      });
      if (!res.ok) {
        throw new Error(`ページ ${i + 1} のアップロードに失敗しました`);
      }
      uploadedCount.value = i + 1;
    }

    // メタデータをDBに登録（選択済みタグも送信）
    // author_id等は未選択時にundefinedとして送ることでフィールドを省略する（nullはスキーマ非許容）
    await mangaApi.createManga({
      title: title.value.trim(),
      r2_prefix,
      page_count,
      hidden: isHidden.value,
      super_secret: isSuperSecret.value,
      tag_ids: selectedTags.value.map((t) => t.id),
      author_id: selectedAuthor.value?.id,
      circle_id: selectedCircle.value?.id,
      book_id: selectedBook.value?.id,
    });

    // 一覧ページへ遷移（隠しモードの場合はクエリを引き継ぎ表示のため単純に/mangaへ）
    router.push("/manga");
  } catch (e) {
    error.value = e instanceof Error ? e.message : "アップロードに失敗しました";
    uploading.value = false;
  }
};

onMounted(async () => {
  const [tags, authors, circles, books] = await Promise.all([
    mangaApi.getMangaTags(isHidden.value, isSuperSecret.value),
    mangaApi.getMangaAuthors(),
    mangaApi.getMangaCircles(),
    mangaApi.getMangaBooks(),
  ]);
  allTags.value = tags;
  allAuthors.value = authors;
  allCircles.value = circles;
  allBooks.value = books;
});
</script>
