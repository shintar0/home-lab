<template>
    <div class="space-y-3 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center justify-between">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <!-- ダブルクリック or 長押しで隠しモードを起動 -->
                <span class="material-symbols-outlined cursor-pointer select-none transition-colors"
                    :class="showHiddenMode ? 'text-warning' : 'text-primary'"
                    :title="showHiddenMode ? '隠しモード中（もう一度ダブルクリック or 長押しで終了）' : ''" @dblclick="handleIconActivate"
                    @mousedown="handleLongPressStart" @mouseup="handleLongPressEnd" @mouseleave="handleLongPressEnd"
                    @touchstart.prevent="handleLongPressStart" @touchend="handleLongPressEnd"
                    @touchcancel="handleLongPressEnd">{{ showHiddenMode ? 'lock_open' : 'bookmark' }}</span>
                Bookmark
                <span v-if="showHiddenMode" class="badge badge-warning badge-sm font-normal">SECRET</span>
            </h1>
            <button class="btn btn-primary btn-sm gap-1" @click="openAddModal">
                <span class="material-symbols-outlined text-sm">add</span>
                Add
            </button>
        </div>

        <!-- ローディング -->
        <div v-if="loading" class="flex justify-center py-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <!-- 空状態 -->
        <div v-else-if="bookmarks.length === 0" class="text-center text-base-content/50 py-12">
            <span class="material-symbols-outlined text-5xl block mb-2">{{ showHiddenMode ? 'lock' : 'bookmarks'
                }}</span>
            {{ showHiddenMode ? '隠しブックマークがありません' : 'ブックマークがありません' }}
        </div>

        <!-- リスト -->
        <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <div v-for="bookmark in bookmarks" :key="bookmark.id"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md transition-shadow">
                <!-- サムネイル -->
                <figure v-if="bookmark.thumbnail_url" class="h-36 overflow-hidden rounded-t-2xl bg-base-200">
                    <img :src="bookmark.thumbnail_url" :alt="bookmark.title ?? bookmark.url"
                        :class="portraitThumbnails.has(bookmark.id) ? 'w-full h-full object-contain' : 'w-full h-full object-cover'"
                        @load="onImageLoad($event, bookmark.id)" @error="onImageError" />
                </figure>
                <div class="card-body p-4 gap-2">
                    <!-- タイトル・URL -->
                    <div class="min-w-0">
                        <div class="font-semibold text-sm truncate">
                            {{ bookmark.title || bookmark.url }}
                        </div>
                        <a :href="bookmark.url" target="_blank" rel="noopener noreferrer"
                            class="text-xs text-primary hover:underline truncate block" @click.stop>
                            {{ bookmark.url }}
                        </a>
                    </div>
                    <!-- タグ -->
                    <div v-if="bookmark.tags && bookmark.tags.length > 0" class="flex flex-wrap gap-1">
                        <span v-for="tag in bookmark.tags" :key="tag" class="badge badge-outline badge-xs">{{ tag
                            }}</span>
                    </div>
                    <!-- アクション -->
                    <div class="flex justify-end gap-1 mt-1">
                        <button class="btn btn-ghost btn-xs text-error" @click="handleDelete(bookmark.id)">
                            <span class="material-symbols-outlined text-sm">delete</span>
                        </button>
                        <button class="btn btn-ghost btn-xs" @click="openEditModal(bookmark)">
                            <span class="material-symbols-outlined text-sm">edit</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- 追加・編集フォームモーダル -->
    <dialog ref="formModalRef" class="modal">
        <div class="modal-box max-w-lg">
            <form method="dialog">
                <button class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">✕</button>
            </form>
            <h3 class="font-bold text-lg mb-4">
                {{ editingBookmark ? 'ブックマークを編集' : 'ブックマークを追加' }}
            </h3>

            <div class="space-y-3">
                <!-- URL -->
                <label class="form-control w-full">
                    <div class="label py-1">
                        <span class="label-text">URL <span class="text-error">*</span></span>
                    </div>
                    <div class="flex gap-2">
                        <input v-model="form.url" type="url" class="input input-bordered input-sm flex-1"
                            placeholder="https://example.com" @blur="!editingBookmark && autoFetchMeta()" />
                        <!-- 新規作成時のみメタ取得ボタンを表示 -->
                        <button v-if="!editingBookmark" type="button" class="btn btn-sm btn-outline"
                            :disabled="!form.url || fetchingMeta" @click="autoFetchMeta">
                            <span v-if="fetchingMeta" class="loading loading-spinner loading-xs"></span>
                            <span v-else class="material-symbols-outlined text-sm">auto_awesome</span>
                        </button>
                    </div>
                </label>

                <!-- タイトル -->
                <label class="form-control w-full">
                    <div class="label py-1">
                        <span class="label-text">タイトル</span>
                        <span v-if="!editingBookmark" class="label-text-alt text-base-content/50">URLから自動取得・編集可</span>
                    </div>
                    <input v-model="form.title" type="text" class="input input-bordered input-sm w-full"
                        :placeholder="fetchingMeta ? '取得中...' : 'ページタイトル'" />
                </label>

                <!-- サムネイルURL -->
                <div class="form-control w-full">
                    <div class="label py-1">
                        <span class="label-text">サムネイルURL</span>
                        <span v-if="!editingBookmark" class="label-text-alt text-base-content/50">URLから自動取得・編集可</span>
                    </div>
                    <div class="flex gap-2">
                        <input v-model="form.thumbnail_url" type="text" class="input input-bordered input-sm flex-1"
                            :placeholder="fetchingMeta ? '取得中...' : 'https://example.com/image.jpg'" />
                        <!-- 画像ファイルを選択してbase64変換 -->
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

                <!-- タグ -->
                <div class="form-control w-full">
                    <div class="label py-1"><span class="label-text">タグ</span></div>
                    <div class="flex flex-wrap gap-1 p-2 border border-base-300 rounded-lg min-h-9">
                        <span v-for="tag in form.tags" :key="tag"
                            class="badge badge-outline badge-sm gap-1 cursor-pointer" @click="removeTag(tag)">
                            {{ tag }}<span class="material-symbols-outlined text-xs">close</span>
                        </span>
                        <input v-model="tagInput" type="text"
                            class="input input-xs flex-1 min-w-20 border-none p-0 focus:outline-none"
                            placeholder="タグを入力してEnter" @keydown.enter.prevent="addTag"
                            @keydown.comma.prevent="addTag" />
                    </div>
                    <div class="label py-0.5">
                        <span class="label-text-alt text-base-content/50">Enterまたはカンマで追加・タグをクリックで削除</span>
                    </div>
                </div>
            </div>

            <div class="modal-action">
                <button class="btn btn-ghost" @click="formModalRef?.close()">キャンセル</button>
                <button class="btn btn-primary" :disabled="!form.url || saving" @click="handleSave">
                    <span v-if="saving" class="loading loading-spinner loading-xs"></span>
                    {{ editingBookmark ? '更新' : '追加' }}
                </button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>

    <!-- 隠しモード認証モーダル -->
    <HiddenPasswordModal v-if="showAuthModal" @success="handleAuthSuccess" @cancel="showAuthModal = false" />
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import * as bookmarkApi from "../../api/bookmark";
import HiddenPasswordModal from "../../components/HiddenPasswordModal.vue";
import type { Bookmark } from "../../../types/bookmark";

// ---- 状態 ----
const loading = ref(true);
const saving = ref(false);
const fetchingMeta = ref(false);
const bookmarks = ref<Bookmark[]>([]);
// 縦長サムネイルと判定されたブックマークIDのSet（ロード時に検出してobject-containに切り替え）
const portraitThumbnails = reactive(new Set<number>());
const editingBookmark = ref<Bookmark | null>(null);
const tagInput = ref("");

// ---- 隠しモード ----
const showHiddenMode = ref(false);
const showAuthModal = ref(false);
let longPressTimer: ReturnType<typeof setTimeout> | null = null;

/** ダブルクリック or 長押しで隠しモードのトグル処理を開始 */
function handleIconActivate() {
    if (showHiddenMode.value) {
        // 隠しモード中 → 終了してノーマルモードへ戻す
        showHiddenMode.value = false;
        fetchBookmarks();
    } else {
        // 認証モーダルを表示
        showAuthModal.value = true;
    }
}

/** 長押し開始（600ms で発火） */
function handleLongPressStart() {
    longPressTimer = setTimeout(() => {
        handleIconActivate();
    }, 600);
}

/** 長押しキャンセル */
function handleLongPressEnd() {
    if (longPressTimer !== null) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
    }
}

/** 認証成功時 → 隠しモードに切り替えてデータ再取得 */
function handleAuthSuccess() {
    showAuthModal.value = false;
    showHiddenMode.value = true;
    fetchBookmarks();
}

// ---- モーダル ----
const formModalRef = ref<HTMLDialogElement | null>(null);

// ---- フォーム ----
const initialForm = () => ({
    url: "",
    title: null as string | null,
    thumbnail_url: null as string | null,
    tags: [] as string[],
});
const form = reactive(initialForm());

// ---- データ取得 ----
async function fetchBookmarks() {
    loading.value = true;
    try {
        bookmarks.value = await bookmarkApi.getBookmarks(showHiddenMode.value);
    } finally {
        loading.value = false;
    }
}

// ---- URLからメタ情報を自動取得 ----
async function autoFetchMeta() {
    if (!form.url) return;
    try {
        new URL(form.url);
    } catch {
        // 無効なURLは無視
        return;
    }
    fetchingMeta.value = true;
    try {
        const meta = await bookmarkApi.fetchMeta(form.url);
        form.title = meta.title;
        form.thumbnail_url = meta.thumbnail_url;
    } catch {
        // 取得失敗は無視（手動入力に切り替えられる）
    } finally {
        fetchingMeta.value = false;
    }
}

// ---- モーダル操作 ----
function openAddModal() {
    editingBookmark.value = null;
    Object.assign(form, initialForm());
    tagInput.value = "";
    formModalRef.value?.showModal();
}

function openEditModal(bookmark: Bookmark) {
    editingBookmark.value = bookmark;
    Object.assign(form, {
        url: bookmark.url,
        title: bookmark.title ?? null,
        thumbnail_url: bookmark.thumbnail_url ?? null,
        tags: bookmark.tags ? [...bookmark.tags] : [],
    });
    tagInput.value = "";
    formModalRef.value?.showModal();
}

// ---- タグ操作 ----
function addTag() {
    const t = tagInput.value.trim().replace(/,$/, "");
    if (t && !form.tags.includes(t)) {
        form.tags.push(t);
    }
    tagInput.value = "";
}

function removeTag(tag: string) {
    form.tags = form.tags.filter((t) => t !== tag);
}

// ---- 保存 ----
async function handleSave() {
    if (!form.url) return;
    saving.value = true;
    try {
        if (editingBookmark.value) {
            const updated = await bookmarkApi.updateBookmark(editingBookmark.value.id, {
                url: form.url,
                title: form.title,
                thumbnail_url: form.thumbnail_url,
                tags: form.tags.length > 0 ? form.tags : null,
            });
            const idx = bookmarks.value.findIndex((b) => b.id === updated.id);
            if (idx !== -1) bookmarks.value[idx] = updated;
        } else {
            const created = await bookmarkApi.createBookmark({
                url: form.url,
                tags: form.tags.length > 0 ? form.tags : null,
                // 隠しモード中に作成したブックマークはhiddenとして保存
                hidden: showHiddenMode.value,
                // autoFetchMetaで取得済みのタイトル・サムネイルをヒントとして渡す
                title: form.title ?? null,
                thumbnail_url: form.thumbnail_url ?? null,
            });
            bookmarks.value.unshift(created);
        }
        formModalRef.value?.close();
    } finally {
        saving.value = false;
    }
}

// ---- 削除 ----
async function handleDelete(id: number) {
    if (!confirm("このブックマークを削除しますか？")) return;
    await bookmarkApi.deleteBookmark(id);
    bookmarks.value = bookmarks.value.filter((b) => b.id !== id);
}

// ---- サムネイル画像ファイル選択 → base64変換 ----
function onThumbnailFileChange(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        form.thumbnail_url = reader.result as string;
    };
    reader.readAsDataURL(file);
}

// ---- サムネイルロード時に縦画像を検出してobject-containに切り替え ----
function onImageLoad(e: Event, id: number) {
    const img = e.target as HTMLImageElement;
    if (img.naturalHeight > img.naturalWidth) {
        portraitThumbnails.add(id);
    }
}

// ---- サムネイル読み込みエラー時はimg要素ごと非表示 ----
function onImageError(e: Event) {
    const img = e.target as HTMLImageElement;
    const figure = img.closest("figure");
    if (figure) figure.style.display = "none";
}

// ---- ライフサイクル ----
onMounted(async () => {
    await fetchBookmarks();
});
</script>
