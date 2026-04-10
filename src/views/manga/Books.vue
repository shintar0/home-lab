<template>
    <div class="space-y-6 pb-20">
        <!-- ヘッダー -->
        <div class="flex justify-between items-center">
            <div class="flex items-center gap-2">
                <router-link to="/manga" class="btn btn-ghost btn-sm btn-square">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <h1 class="text-2xl font-bold">単行本管理</h1>
            </div>
        </div>

        <!-- 新規作成フォーム -->
        <div class="flex gap-2">
            <input v-model="newBookName" type="text" placeholder="新しい単行本名" class="input flex-1"
                @keydown.enter="executeCreateBook" />
            <button class="btn btn-primary" :disabled="!newBookName.trim() || saving" @click="executeCreateBook">
                <span v-if="saving" class="loading loading-spinner loading-sm"></span>
                追加
            </button>
        </div>

        <!-- 単行本一覧 -->
        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <div v-else-if="allBooks.length === 0" class="text-center text-base-content/50 py-12">
            単行本がありません
        </div>

        <div v-else class="space-y-2">
            <div v-for="book in allBooks" :key="book.id" class="card bg-base-100 shadow border border-base-200">
                <div class="card-body p-4 space-y-3">
                    <!-- 単行本名 -->
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-semibold">{{ book.name }}</span>
                        <button class="btn btn-ghost btn-xs text-error" :disabled="saving"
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
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import * as mangaApi from "../../api/manga";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";
import type { MangaAuthor, MangaBook, MangaCircle } from "../../../types/manga";

const loading = ref(true);
const saving = ref(false);
const allBooks = ref<MangaBook[]>([]);
const allAuthors = ref<MangaAuthor[]>([]);
const allCircles = ref<MangaCircle[]>([]);
const newBookName = ref("");
/** サムネイルのbase64データURI（book_idをキーとする） */
const bookThumbnails = ref<Record<number, string>>({});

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

/** 単行本を新規作成 */
const executeCreateBook = async () => {
    if (!newBookName.value.trim() || saving.value) return;
    saving.value = true;
    try {
        const created = await mangaApi.createMangaBook({ name: newBookName.value.trim() });
        allBooks.value = [...allBooks.value, created].sort((a, b) => a.name.localeCompare(b.name));
        newBookName.value = "";
    } finally {
        saving.value = false;
    }
};

/** 単行本を削除 */
const executeDeleteBook = async (bookId: number) => {
    if (saving.value) return;
    saving.value = true;
    try {
        await mangaApi.deleteMangaBook(bookId);
        allBooks.value = allBooks.value.filter((b) => b.id !== bookId);
        delete bookThumbnails.value[bookId];
    } finally {
        saving.value = false;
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
    } catch (e) { console.error(e); }
};

/** 単行本管理画面内での作者新規作成 */
const createAuthorForBook = async (name: string): Promise<MangaAuthor> => {
    const created = await mangaApi.createMangaAuthor(name);
    allAuthors.value = [...allAuthors.value, created].sort((a, b) => a.name.localeCompare(b.name));
    return created;
};

/** 単行本管理画面内でのサークル新規作成 */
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
        } catch (e) { console.error(e); }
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
    } catch (e) { console.error(e); }
};

onMounted(async () => {
    try {
        const [books, authors, circles] = await Promise.all([
            mangaApi.getMangaBooks(),
            mangaApi.getMangaAuthors(),
            mangaApi.getMangaCircles(),
        ]);
        allBooks.value = books;
        allAuthors.value = authors;
        allCircles.value = circles;
    } finally {
        loading.value = false;
    }
    // ローディング解除後にサムネイルをバックグラウンドで取得
    loadBookThumbnails();
});
</script>
