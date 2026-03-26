<template>
    <div class="space-y-4 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center gap-2">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined text-primary">auto_stories</span>
                Manga
            </h1>
        </div>

        <!-- 機能カード一覧 -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <router-link to="/manga/list"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                <div class="card-body p-5 flex flex-row items-center gap-4">
                    <span class="material-symbols-outlined text-4xl text-primary">library_books</span>
                    <div>
                        <p class="font-bold text-lg">一覧</p>
                        <p class="text-sm text-base-content/60">登録済み漫画を閲覧</p>
                    </div>
                    <span class="material-symbols-outlined ml-auto text-base-content/30">chevron_right</span>
                </div>
            </router-link>
            <router-link to="/manga/upload"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                <div class="card-body p-5 flex flex-row items-center gap-4">
                    <span class="material-symbols-outlined text-4xl text-primary">upload</span>
                    <div>
                        <p class="font-bold text-lg">アップロード</p>
                        <p class="text-sm text-base-content/60">新しい漫画を追加</p>
                    </div>
                    <span class="material-symbols-outlined ml-auto text-base-content/30">chevron_right</span>
                </div>
            </router-link>
            <div class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer"
                @click="openTagManageModal">
                <div class="card-body p-5 flex flex-row items-center gap-4">
                    <span class="material-symbols-outlined text-4xl text-primary">label</span>
                    <div>
                        <p class="font-bold text-lg">タグ管理</p>
                        <p class="text-sm text-base-content/60">タグの作成・削除</p>
                    </div>
                    <span class="material-symbols-outlined ml-auto text-base-content/30">chevron_right</span>
                </div>
            </div>
            <div class="card bg-base-100 shadow border border-base-200 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer"
                @click="openBookManageModal">
                <div class="card-body p-5 flex flex-row items-center gap-4">
                    <span class="material-symbols-outlined text-4xl text-primary">book</span>
                    <div>
                        <p class="font-bold text-lg">単行本管理</p>
                        <p class="text-sm text-base-content/60">作者・サークル・表紙の管理</p>
                    </div>
                    <span class="material-symbols-outlined ml-auto text-base-content/30">chevron_right</span>
                </div>
            </div>
        </div>
    </div>

    <!-- タグ管理モーダル -->
    <dialog ref="tagManageModalRef" class="modal">
        <div class="modal-box">
            <h3 class="font-bold text-lg mb-4">タグ管理</h3>
            <div class="flex gap-2 mb-4">
                <input v-model="newTagName" type="text" placeholder="新しいタグ名" class="input input-sm flex-1"
                    @keydown.enter="executeCreateTag" />
                <button class="btn btn-primary btn-sm" :disabled="!newTagName.trim() || tagSaving"
                    @click="executeCreateTag">
                    <span v-if="tagSaving" class="loading loading-spinner loading-xs"></span>
                    追加
                </button>
            </div>
            <div v-if="allTags.length === 0" class="text-sm text-base-content/50">タグがありません</div>
            <ul v-else class="space-y-1">
                <li v-for="tag in allTags" :key="tag.id"
                    class="flex items-center justify-between py-1 border-b border-base-200">
                    <span class="text-sm">{{ tag.name }}</span>
                    <button class="btn btn-ghost btn-xs text-error" :disabled="tagSaving"
                        @click="executeDeleteTag(tag.id)">
                        <span class="material-symbols-outlined text-sm">delete</span>
                    </button>
                </li>
            </ul>
            <div class="modal-action">
                <button class="btn btn-ghost" @click="closeTagManageModal">閉じる</button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button @click="closeTagManageModal">close</button></form>
    </dialog>

    <!-- 単行本管理モーダル -->
    <dialog ref="bookManageModalRef" class="modal">
        <div class="modal-box max-w-2xl">
            <h3 class="font-bold text-lg mb-4">単行本管理</h3>

            <!-- 新規作成フォーム -->
            <div class="flex gap-2 mb-4">
                <input v-model="newBookName" type="text" placeholder="新しい単行本名" class="input input-sm flex-1"
                    @keydown.enter="executeCreateBook" />
                <button class="btn btn-primary btn-sm" :disabled="!newBookName.trim() || bookSaving"
                    @click="executeCreateBook">
                    <span v-if="bookSaving" class="loading loading-spinner loading-xs"></span>
                    追加
                </button>
            </div>

            <!-- 単行本一覧 -->
            <div v-if="allBooks.length === 0" class="text-sm text-base-content/50">単行本がありません</div>
            <ul v-else class="space-y-2">
                <li v-for="book in allBooks" :key="book.id" class="border border-base-200 rounded-lg p-3 space-y-2">
                    <!-- 単行本名 -->
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-semibold text-sm">{{ book.name }}</span>
                        <button class="btn btn-ghost btn-xs text-error" :disabled="bookSaving"
                            @click="executeDeleteBook(book.id)">
                            <span class="material-symbols-outlined text-sm">delete</span>
                        </button>
                    </div>
                    <!-- 作者 -->
                    <div class="flex items-center gap-2">
                        <span class="text-xs text-base-content/60 w-12 shrink-0">作者</span>
                        <div class="flex-1">
                            <AutocompleteSelect :options="allAuthors"
                                :modelValue="allAuthors.find(a => a.id === book.author_id) ?? null" :multiple="false"
                                placeholder="作者を検索または新規作成..." :onCreate="createAuthorForBook"
                                @update:modelValue="(v) => updateBookRelation(book.id, 'author_id', (v as MangaAuthor | null)?.id ?? null)" />
                        </div>
                    </div>
                    <!-- サークル -->
                    <div class="flex items-center gap-2">
                        <span class="text-xs text-base-content/60 w-12 shrink-0">サークル</span>
                        <div class="flex-1">
                            <AutocompleteSelect :options="allCircles"
                                :modelValue="allCircles.find(c => c.id === book.circle_id) ?? null" :multiple="false"
                                placeholder="サークルを検索または新規作成..." :onCreate="createCircleForBook"
                                @update:modelValue="(v) => updateBookRelation(book.id, 'circle_id', (v as MangaCircle | null)?.id ?? null)" />
                        </div>
                    </div>
                    <!-- 表紙サムネイル -->
                    <div class="flex items-center gap-3">
                        <span class="text-xs text-base-content/60 w-12 shrink-0">表紙</span>
                        <div class="flex items-center gap-2">
                            <img v-if="bookThumbnails[book.id]" :src="bookThumbnails[book.id]"
                                class="w-12 h-16 object-cover rounded border border-base-200" :alt="book.name" />
                            <div v-else
                                class="w-12 h-16 bg-base-200 rounded border border-base-200 flex items-center justify-center">
                                <span class="material-symbols-outlined text-base-content/30 text-lg">image</span>
                            </div>
                            <label class="btn btn-ghost btn-xs cursor-pointer">
                                <span class="material-symbols-outlined text-sm">upload</span>
                                <input type="file" accept="image/*" class="hidden"
                                    @change="(e) => uploadBookThumbnail(book.id, e)" />
                            </label>
                            <button v-if="bookThumbnails[book.id]" class="btn btn-ghost btn-xs text-error"
                                @click="deleteBookThumbnail(book.id)">
                                <span class="material-symbols-outlined text-sm">delete</span>
                            </button>
                        </div>
                    </div>
                </li>
            </ul>

            <div class="modal-action">
                <button class="btn btn-ghost" @click="closeBookManageModal">閉じる</button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button @click="closeBookManageModal">close</button></form>
    </dialog>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import * as mangaApi from "../../api/manga";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";
import type { MangaAuthor, MangaBook, MangaCircle, MangaTag } from "../../../types/manga";

const allTags = ref<MangaTag[]>([]);
const tagManageModalRef = ref<HTMLDialogElement | null>(null);
const newTagName = ref("");
const tagSaving = ref(false);

const fetchTags = async () => {
    allTags.value = await mangaApi.getMangaTags();
};

const openTagManageModal = () => {
    newTagName.value = "";
    tagManageModalRef.value?.showModal();
};

const closeTagManageModal = () => {
    tagManageModalRef.value?.close();
};

/** タグを新規作成 */
const executeCreateTag = async () => {
    if (!newTagName.value.trim() || tagSaving.value) return;
    tagSaving.value = true;
    try {
        const created = await mangaApi.createMangaTag(newTagName.value.trim());
        allTags.value = [...allTags.value, created].sort((a, b) => a.name.localeCompare(b.name));
        newTagName.value = "";
    } finally {
        tagSaving.value = false;
    }
};

/** タグを削除 */
const executeDeleteTag = async (tagId: number) => {
    if (tagSaving.value) return;
    tagSaving.value = true;
    try {
        await mangaApi.deleteMangaTag(tagId);
        allTags.value = allTags.value.filter((t) => t.id !== tagId);
    } finally {
        tagSaving.value = false;
    }
};

// ---- 単行本管理 ----
const allBooks = ref<MangaBook[]>([]);
const allAuthors = ref<MangaAuthor[]>([]);
const allCircles = ref<MangaCircle[]>([]);
const bookManageModalRef = ref<HTMLDialogElement | null>(null);
const newBookName = ref("");
const bookSaving = ref(false);
/** サムネイルのbase64データURI（book_idをキーとする） */
const bookThumbnails = ref<Record<number, string>>({});

const fetchBooks = async () => {
    allBooks.value = await mangaApi.getMangaBooks();
};

const fetchAuthorsAndCircles = async () => {
    const [authors, circles] = await Promise.all([
        mangaApi.getMangaAuthors(),
        mangaApi.getMangaCircles(),
    ]);
    allAuthors.value = authors;
    allCircles.value = circles;
};

/** 単行本各行のサムネイルを非同期で取得（未登録は無視） */
const loadBookThumbnails = async () => {
    await Promise.all(
        allBooks.value.map(async (book) => {
            const data = await mangaApi.getMangaBookThumbnail(book.id);
            if (data) {
                bookThumbnails.value[book.id] = data.thumbnail;
            }
        }),
    );
};

const openBookManageModal = async () => {
    newBookName.value = "";
    bookManageModalRef.value?.showModal();
    await Promise.all([fetchBooks(), fetchAuthorsAndCircles()]);
    await loadBookThumbnails();
};

const closeBookManageModal = () => {
    bookManageModalRef.value?.close();
};

/** 単行本を新規作成 */
const executeCreateBook = async () => {
    if (!newBookName.value.trim() || bookSaving.value) return;
    bookSaving.value = true;
    try {
        const created = await mangaApi.createMangaBook({ name: newBookName.value.trim() });
        allBooks.value = [...allBooks.value, created].sort((a, b) => a.name.localeCompare(b.name));
        newBookName.value = "";
    } finally {
        bookSaving.value = false;
    }
};

/** 単行本を削除 */
const executeDeleteBook = async (bookId: number) => {
    if (bookSaving.value) return;
    bookSaving.value = true;
    try {
        await mangaApi.deleteMangaBook(bookId);
        allBooks.value = allBooks.value.filter((b) => b.id !== bookId);
        delete bookThumbnails.value[bookId];
    } finally {
        bookSaving.value = false;
    }
};

/** 単行本の作者またはサークル紐づけを更新 */
const updateBookRelation = async (
    bookId: number,
    field: "author_id" | "circle_id",
    value: number | null,
) => {
    try {
        const updated = await mangaApi.updateMangaBook(bookId, { [field]: value });
        const idx = allBooks.value.findIndex((b) => b.id === bookId);
        if (idx !== -1) allBooks.value[idx] = updated;
    } catch { /* 無視 */ }
};

/** 単行本管理モーダル内での作者新規作成 */
const createAuthorForBook = async (name: string): Promise<MangaAuthor> => {
    const created = await mangaApi.createMangaAuthor(name);
    allAuthors.value = [...allAuthors.value, created].sort((a, b) => a.name.localeCompare(b.name));
    return created;
};

/** 単行本管理モーダル内でのサークル新規作成 */
const createCircleForBook = async (name: string): Promise<MangaCircle> => {
    const created = await mangaApi.createMangaCircle(name);
    allCircles.value = [...allCircles.value, created].sort((a, b) => a.name.localeCompare(b.name));
    return created;
};
/** 単行本表紙をアップロード（ファイル→base64→API） */
const uploadBookThumbnail = async (bookId: number, event: Event) => {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
        const base64 = reader.result as string;
        try {
            const result = await mangaApi.upsertMangaBookThumbnail(bookId, base64);
            bookThumbnails.value[bookId] = result.thumbnail;
        } catch { /* 無視 */ }
    };
    reader.readAsDataURL(file);
    // 同じファイルを再選択できるようにリセット
    input.value = "";
};

/** 単行本表紙を削除 */
const deleteBookThumbnail = async (bookId: number) => {
    try {
        await mangaApi.deleteMangaBookThumbnail(bookId);
        delete bookThumbnails.value[bookId];
    } catch { /* 無視 */ }
};

onMounted(async () => {
    await fetchTags();
});
</script>
