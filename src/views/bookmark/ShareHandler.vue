<template>
    <div class="max-w-lg mx-auto space-y-4 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-primary">share</span>
            <h1 class="text-xl font-bold">Share Bookmark</h1>
        </div>

        <!-- URL未指定時の手動入力欄 -->
        <template v-if="!urlConfirmed">
            <label class="w-full">
                <div class="label block mb-1 py-1">
                    <span class="">URL</span>
                </div>
                <input v-model="urlInput" type="url" class="input w-full" placeholder="https://example.com/..."
                    @keydown.enter="confirmUrl" />
            </label>
            <div class="flex justify-end">
                <button class="btn btn-primary btn-sm" :disabled="!urlInput.trim()" @click="confirmUrl">
                    <span class="material-symbols-outlined text-sm">search</span>
                    読み込む
                </button>
            </div>
        </template>

        <!-- ローディング -->
        <div v-else-if="loading" class="flex justify-center py-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <template v-else>
            <!-- URLプレビュー -->
            <div class="card bg-base-100 shadow border border-base-200">
                <!-- サムネイル -->
                <figure v-if="meta.thumbnail_url" class="h-36 overflow-hidden rounded-t-2xl bg-base-200">
                    <img :src="meta.thumbnail_url" alt="サムネイル" class="w-full h-full object-cover"
                        @error="meta.thumbnail_url = null" />
                </figure>
                <div class="card-body p-4 gap-1">
                    <p class="text-xs text-primary truncate">{{ sharedUrl }}</p>
                    <!-- URL変更ボタン（手動入力モード時のみ表示） -->
                    <button v-if="!queryUrl" class="btn btn-xs btn-ghost self-start -ml-1 text-base-content/50"
                        @click="resetUrl">
                        <span class="material-symbols-outlined text-xs">edit</span>URLを変更
                    </button>
                </div>
            </div>

            <!-- タイトル編集 -->
            <label class="w-full">
                <div class="label block mb-1 py-1">
                    <span class="">名前</span>
                    <span class="text-base-content/50">自動取得・編集可</span>
                </div>
                <input v-model="meta.title" type="text" class="input input-sm w-full" placeholder="ページタイトル" />
            </label>

            <!-- サムネイルURL編集 -->
            <div class="w-full">
                <div class="label block mb-1 py-1">
                    <span class="">サムネイルURL</span>
                    <span class="text-base-content/50">自動取得・編集可</span>
                </div>
                <div class="flex gap-2">
                    <input v-model="meta.thumbnail_url" type="text" class="input input-sm flex-1"
                        placeholder="https://example.com/image.jpg" />
                    <!-- 画像ファイルを選択してbase64変換 -->
                    <label class="btn btn-sm btn-outline" title="画像ファイルを選択">
                        <span class="material-symbols-outlined text-sm">upload</span>
                        <input type="file" accept="image/*" class="hidden" @change="onThumbnailFileChange" />
                    </label>
                </div>
            </div>

            <!-- タグ（オートコンプリート+NEW形式） -->
            <div class="w-full">
                <div class="label block mb-1 py-1"><span class="">タグ</span></div>
                <!-- 選択済みタグバッジ -->
                <div v-if="selectedTags.length > 0" class="flex flex-wrap gap-1 mb-2">
                    <span v-for="tag in selectedTags" :key="tag.id"
                        class="badge badge-primary badge-sm gap-1 cursor-pointer" @click="removeSelectedTag(tag.id)">
                        {{ tag.name }}<span class="material-symbols-outlined text-xs">close</span>
                    </span>
                </div>
                <!-- オートコンプリート入力 -->
                <div class="dropdown w-full"
                    :class="{ 'dropdown-open': tagDropdownOpen && (filteredTagSuggestions.length > 0 || tagInput.trim().length > 0) }">
                    <input type="text" v-model="tagInput" class="input input-sm w-full" placeholder="タグを検索または新規作成..."
                        @focus="tagDropdownOpen = true" @blur="closeTagDropdown"
                        @keydown.enter.prevent="selectOrAddTag" />
                    <ul v-if="tagDropdownOpen && (filteredTagSuggestions.length > 0 || tagInput.trim().length > 0)"
                        class="dropdown-content z-1 menu p-2 shadow bg-base-100 rounded-box w-full max-h-48 overflow-y-auto">
                        <li v-for="tag in filteredTagSuggestions" :key="tag.id">
                            <a @mousedown="selectExistingTag(tag)">{{ tag.name }}</a>
                        </li>
                        <!-- 完全一致する既存タグがない場合のみ新規作成候補を表示 -->
                        <li
                            v-if="tagInput.trim().length > 0 && !filteredTagSuggestions.some(t => t.name === tagInput.trim())">
                            <a @mousedown="createAndSelectTag" class="text-primary font-bold">NEW: {{ tagInput.trim()
                            }}</a>
                        </li>
                    </ul>
                </div>
            </div>

            <!-- 隠しブックマーク設定 -->
            <label class="flex items-center gap-3 cursor-pointer select-none">
                <input type="checkbox" v-model="hidden" class="checkbox checkbox-warning" />
                <div>
                    <span class="font-medium text-sm">隠しブックマークとして保存</span>
                    <p class="text-xs text-base-content/50">通常の一覧には表示されません</p>
                </div>
            </label>

            <!-- エラー表示 -->
            <div v-if="errorMsg" class="alert alert-error text-sm py-2">
                <span class="material-symbols-outlined text-base">error</span>
                {{ errorMsg }}
            </div>

            <!-- 保存ボタン -->
            <div class="flex gap-2 justify-end">
                <button class="btn btn-ghost btn-sm" @click="handleCancel">キャンセル</button>
                <button class="btn btn-primary btn-sm" :disabled="saving || !sharedUrl" @click="handleSave">
                    <span v-if="saving" class="loading loading-spinner loading-xs"></span>
                    <span v-else class="material-symbols-outlined text-sm">save</span>
                    保存する
                </button>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import * as bookmarkApi from "../../api/bookmark";
import type { BookmarkTag } from "../../../types/bookmark";

const route = useRoute();
const router = useRouter();

// Safari の Web Share Target は url / title / text の3フィールドを渡す
// url が空のとき text に URL が入る場合があるため、両方を考慮する
const queryUrl = (route.query.url as string) || (route.query.text as string) || "";
const sharedTitle = (route.query.title as string) || "";

// URL入力欄（query未指定時の手動入力用）
const urlInput = ref(queryUrl);
// 手動入力を確定した後に true になり、OGP取得・保存フォームを表示する
const urlConfirmed = ref(!!queryUrl);
// 実際に登録する URL（query から来たものか手動入力のどちらか）
const sharedUrl = ref(queryUrl);

// OGPメタ情報
const meta = ref<{ title: string | null; thumbnail_url: string | null }>({
    title: null,
    thumbnail_url: null,
});

// ---- タグ ----
const allTags = ref<BookmarkTag[]>([]);
const selectedTags = ref<BookmarkTag[]>([]);
const tagInput = ref("");
const tagDropdownOpen = ref(false);

const filteredTagSuggestions = computed(() => {
    const input = tagInput.value.trim().toLowerCase();
    return allTags.value.filter(
        (t) =>
            (!input || t.name.toLowerCase().includes(input)) &&
            !selectedTags.value.some((s) => s.id === t.id),
    );
});

function closeTagDropdown() {
    setTimeout(() => {
        tagDropdownOpen.value = false;
    }, 150);
}

function selectOrAddTag() {
    const input = tagInput.value.trim();
    if (!input) return;
    const exact = allTags.value.find((t) => t.name === input && !selectedTags.value.some((s) => s.id === t.id));
    if (exact) {
        selectExistingTag(exact);
    } else {
        createAndSelectTag();
    }
}

function selectExistingTag(tag: BookmarkTag) {
    if (!selectedTags.value.some((t) => t.id === tag.id)) {
        selectedTags.value.push(tag);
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
    selectedTags.value = selectedTags.value.filter((t) => t.id !== tagId);
}

// 隠しブックマーク設定（デフォルト: true）
const hidden = ref(true);

// ローディング・保存中・エラー
const loading = ref(true);
const saving = ref(false);
const errorMsg = ref<string | null>(null);

// ---- ライフサイクル ----
onMounted(async () => {
    if (!queryUrl) {
        // URL未指定で直接アクセスされた場合はタグだけ事前取得しておく
        try {
            allTags.value = await bookmarkApi.getBookmarkTags(false);
        } catch {
            // 取得失敗は無視
        } finally {
            loading.value = false;
        }
        return;
    }
    await loadMeta(queryUrl);
});

// OGP + タグを取得する共通処理
async function loadMeta(url: string) {
    loading.value = true;
    try {
        const [fetchedMeta, fetchedTags] = await Promise.all([
            bookmarkApi.fetchMeta(url),
            bookmarkApi.getBookmarkTags(false),
        ]);
        meta.value = fetchedMeta;
        allTags.value = fetchedTags;
    } catch {
        // 取得失敗は無視
    } finally {
        loading.value = false;
    }
}

// URL手動入力を確定して OGP を読み込む
async function confirmUrl() {
    const url = urlInput.value.trim();
    if (!url) return;
    sharedUrl.value = url;
    urlConfirmed.value = true;
    await loadMeta(url);
}

// URLをリセットして入力欄に戻る（手動入力モードのみ）
function resetUrl() {
    urlConfirmed.value = false;
    meta.value = { title: null, thumbnail_url: null };
    selectedTags.value = [];
}

// ---- 保存 ----
async function handleSave() {
    if (!sharedUrl.value) return;
    saving.value = true;
    errorMsg.value = null;
    try {
        const tagIds = selectedTags.value.map((t) => t.id);
        await bookmarkApi.createBookmark({
            url: sharedUrl.value,
            tag_ids: tagIds.length > 0 ? tagIds : null,
            hidden: hidden.value,
            // iOSのWeb Share Target経由でページタイトルが渡された場合や
            // fetchMetaで取得済みの場合はそれを渡す（サーバー側のフォールバックとして利用）
            title: meta.value.title ?? (sharedTitle || null),
            thumbnail_url: meta.value.thumbnail_url ?? null,
        });
        // 保存後はブックマーク一覧へ遷移
        router.replace("/bookmark");
    } catch {
        errorMsg.value = "保存に失敗しました。もう一度お試しください。";
    } finally {
        saving.value = false;
    }
}

// ---- キャンセル ----
function handleCancel() {
    router.replace("/bookmark");
}

// ---- サムネイル画像ファイル選択 → base64変換 ----
function onThumbnailFileChange(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        meta.value.thumbnail_url = reader.result as string;
    };
    reader.readAsDataURL(file);
}
</script>
