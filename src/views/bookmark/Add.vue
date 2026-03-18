<template>
    <div class="max-w-lg mx-auto space-y-4 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center gap-2">
            <router-link to="/bookmark" class="btn btn-ghost btn-sm">
                <span class="material-symbols-outlined">arrow_back</span>
            </router-link>
            <h1 class="text-2xl font-bold">ブックマークを追加</h1>
        </div>

        <div class="card bg-base-100 shadow border border-base-200">
            <div class="card-body space-y-3">
                <!-- URL -->
                <label class="form-control w-full">
                    <div class="label py-1">
                        <span class="label-text">URL <span class="text-error">*</span></span>
                    </div>
                    <div class="flex gap-2">
                        <input v-model="form.url" type="url" class="input input-bordered input-sm flex-1"
                            placeholder="https://example.com" @blur="autoFetchMeta" />
                        <button type="button" class="btn btn-sm btn-outline" :disabled="!form.url || fetchingMeta"
                            @click="autoFetchMeta">
                            <span v-if="fetchingMeta" class="loading loading-spinner loading-xs"></span>
                            <span v-else class="material-symbols-outlined text-sm">auto_awesome</span>
                        </button>
                    </div>
                </label>

                <!-- タイトル -->
                <label class="form-control w-full">
                    <div class="label py-1">
                        <span class="label-text">タイトル</span>
                        <span class="label-text-alt text-base-content/50">URLから自動取得・編集可</span>
                    </div>
                    <input v-model="form.title" type="text" class="input input-bordered input-sm w-full"
                        :placeholder="fetchingMeta ? '取得中...' : 'ページタイトル'" />
                </label>

                <!-- サムネイルURL -->
                <div class="form-control w-full">
                    <div class="label py-1">
                        <span class="label-text">サムネイルURL</span>
                        <span class="label-text-alt text-base-content/50">URLから自動取得・編集可</span>
                    </div>
                    <div class="flex gap-2">
                        <input v-model="form.thumbnail_url" type="text" class="input input-bordered input-sm flex-1"
                            :placeholder="fetchingMeta ? '取得中...' : 'https://example.com/image.jpg'" />
                        <label class="btn btn-sm btn-outline" title="画像ファイルを選択">
                            <span class="material-symbols-outlined text-sm">upload</span>
                            <input type="file" accept="image/*" class="hidden" @change="onThumbnailFileChange" />
                        </label>
                    </div>
                </div>

                <!-- サムネイルプレビュー -->
                <div v-if="form.thumbnail_url" class="rounded-lg overflow-hidden h-28 bg-base-200">
                    <img :src="form.thumbnail_url" alt="サムネイル" class="w-full h-full object-contain"
                        @error="form.thumbnail_url = null" />
                </div>

                <!-- タグ（オートコンプリート+NEW形式） -->
                <div class="form-control w-full">
                    <div class="label py-1"><span class="label-text">タグ</span></div>
                    <div v-if="form.selectedTags.length > 0" class="flex flex-wrap gap-1 mb-2">
                        <span v-for="tag in form.selectedTags" :key="tag.id"
                            class="badge badge-primary badge-sm gap-1 cursor-pointer"
                            @click="removeSelectedTag(tag.id)">
                            {{ tag.name }}<span class="material-symbols-outlined text-xs">close</span>
                        </span>
                    </div>
                    <div class="dropdown w-full"
                        :class="{ 'dropdown-open': tagDropdownOpen && (filteredTagSuggestions.length > 0 || tagInput.trim().length > 0) }">
                        <input type="text" v-model="tagInput" class="input input-bordered input-sm w-full"
                            placeholder="タグを検索または新規作成..." @focus="tagDropdownOpen = true" @blur="closeTagDropdown"
                            @keydown.enter.prevent="selectOrAddTag" />
                        <ul v-if="tagDropdownOpen && (filteredTagSuggestions.length > 0 || tagInput.trim().length > 0)"
                            class="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-full max-h-48 overflow-y-auto">
                            <li v-for="tag in filteredTagSuggestions" :key="tag.id">
                                <a @mousedown="selectExistingTag(tag)">{{ tag.name }}</a>
                            </li>
                            <li v-if="tagInput.trim().length > 0 && !filteredTagSuggestions.some(t => t.name === tagInput.trim())">
                                <a @mousedown="createAndSelectTag" class="text-primary font-bold">NEW: {{
                                    tagInput.trim() }}</a>
                            </li>
                        </ul>
                    </div>
                </div>

                <!-- 保存ボタン -->
                <button class="btn btn-primary w-full" :disabled="!form.url || saving" @click="handleSave">
                    <span v-if="saving" class="loading loading-spinner loading-xs"></span>
                    追加
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import * as bookmarkApi from "../../api/bookmark";
import type { BookmarkTag } from "../../../types/bookmark";

const router = useRouter();

const saving = ref(false);
const fetchingMeta = ref(false);
const allTags = ref<BookmarkTag[]>([]);

const form = reactive({
    url: "",
    title: null as string | null,
    thumbnail_url: null as string | null,
    selectedTags: [] as BookmarkTag[],
});

// ---- タグオートコンプリート ----
const tagInput = ref("");
const tagDropdownOpen = ref(false);

const filteredTagSuggestions = computed(() => {
    const input = tagInput.value.trim().toLowerCase();
    return allTags.value.filter(
        (t) =>
            (!input || t.name.toLowerCase().includes(input)) &&
            !form.selectedTags.some((s) => s.id === t.id),
    );
});

function closeTagDropdown() {
    setTimeout(() => { tagDropdownOpen.value = false; }, 150);
}

function selectOrAddTag() {
    const input = tagInput.value.trim();
    if (!input) return;
    const exact = allTags.value.find((t) => t.name === input && !form.selectedTags.some((s) => s.id === t.id));
    if (exact) {
        selectExistingTag(exact);
    } else {
        createAndSelectTag();
    }
}

function selectExistingTag(tag: BookmarkTag) {
    if (!form.selectedTags.some((t) => t.id === tag.id)) {
        form.selectedTags.push(tag);
    }
    tagInput.value = "";
    tagDropdownOpen.value = false;
}

async function createAndSelectTag() {
    const name = tagInput.value.trim();
    if (!name) return;
    try {
        const created = await bookmarkApi.createBookmarkTag(name);
        allTags.value = [...allTags.value, created].sort((a, b) => a.name.localeCompare(b.name));
        selectExistingTag(created);
    } catch {
        // 作成失敗は無視（重複など）
    }
}

function removeSelectedTag(tagId: number) {
    form.selectedTags = form.selectedTags.filter((t) => t.id !== tagId);
}

// ---- URLからメタ情報を自動取得 ----
async function autoFetchMeta() {
    if (!form.url) return;
    try {
        new URL(form.url);
    } catch {
        return;
    }
    fetchingMeta.value = true;
    try {
        const meta = await bookmarkApi.fetchMeta(form.url);
        form.title = meta.title;
        form.thumbnail_url = meta.thumbnail_url;
    } catch {
        // 取得失敗は無視
    } finally {
        fetchingMeta.value = false;
    }
}

// ---- サムネイル画像選択 ----
function onThumbnailFileChange(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { form.thumbnail_url = reader.result as string; };
    reader.readAsDataURL(file);
}

// ---- 保存 ----
async function handleSave() {
    if (!form.url) return;
    saving.value = true;
    try {
        const tagIds = form.selectedTags.map((t) => t.id);
        await bookmarkApi.createBookmark({
            url: form.url,
            tag_ids: tagIds.length > 0 ? tagIds : null,
            title: form.title ?? null,
            thumbnail_url: form.thumbnail_url ?? null,
        });
        router.push("/bookmark/list");
    } finally {
        saving.value = false;
    }
}

onMounted(async () => {
    allTags.value = await bookmarkApi.getBookmarkTags();
});
</script>
