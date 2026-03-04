<template>
    <div class="practice-layout" :class="{ 'sidebar-open': sidebarOpen }">
        <!-- モバイル：サイドバートグルボタン -->
        <button
            class="btn btn-ghost btn-sm lg:hidden fixed bottom-20 left-4 z-30 shadow-lg bg-base-100 border border-base-300"
            @click="sidebarOpen = !sidebarOpen">
            <span class="material-symbols-outlined text-sm">{{ sidebarOpen ? 'close' : 'folder_open' }}</span>
        </button>

        <!-- 日記一覧サイドバー -->
        <aside class="practice-sidebar bg-base-100 border-r border-base-300"
            :class="{ 'sidebar-visible': sidebarOpen }">
            <div class="flex items-center justify-between px-3 py-2 border-b border-base-300">
                <div class="flex items-center gap-1">
                    <router-link to="/golf" class="btn btn-ghost btn-xs btn-circle" title="ゴルフトップへ戻る">
                        <span class="material-symbols-outlined text-sm">arrow_back</span>
                    </router-link>
                    <span class="text-xs font-semibold text-base-content/60 uppercase tracking-wider">練習日記</span>
                </div>
                <button class="btn btn-ghost btn-xs" title="新規作成" @click="openNewModal">
                    <span class="material-symbols-outlined text-sm">add</span>
                </button>
            </div>

            <!-- ロード中 -->
            <div v-if="listLoading" class="p-4 text-center">
                <span class="loading loading-spinner loading-sm"></span>
            </div>

            <!-- エラー -->
            <div v-else-if="listError" class="p-3 text-xs text-error">{{ listError }}</div>

            <!-- 日記なし -->
            <div v-else-if="notes.length === 0" class="p-4 text-xs text-base-content/50 text-center">
                <span class="material-symbols-outlined block text-2xl mb-1">sports_golf</span>
                日記がありません
            </div>

            <!-- 日記一覧 -->
            <ul v-else class="py-1">
                <li v-for="note in notes" :key="note.id">
                    <div class="w-full text-left px-3 py-2 text-sm flex items-start gap-2 hover:bg-base-200 transition-colors group cursor-pointer"
                        :class="{ 'bg-primary/10 text-primary font-medium': activeNote?.id === note.id }" role="button"
                        tabindex="0" @click="selectNote(note.id)" @keydown.enter.space.prevent="selectNote(note.id)">
                        <span class="material-symbols-outlined text-sm shrink-0 mt-0.5">edit_note</span>
                        <div class="flex-1 min-w-0">
                            <div class="truncate font-medium">{{ note.title }}</div>
                            <div class="text-xs text-base-content/50">{{ formatDate(note.practiced_at) }}</div>
                        </div>
                        <button
                            class="btn btn-ghost btn-xs opacity-0 group-hover:opacity-100 shrink-0 p-0 min-h-0 h-auto"
                            title="削除" @click.stop="confirmDelete(note)">
                            <span class="material-symbols-outlined text-xs text-error">delete</span>
                        </button>
                    </div>
                </li>
            </ul>
        </aside>

        <!-- メインエリア -->
        <div class="practice-main flex flex-col min-w-0">
            <!-- 未選択 -->
            <div v-if="!activeNote" class="flex-1 flex items-center justify-center text-base-content/40">
                <div class="text-center">
                    <span class="material-symbols-outlined text-6xl">sports_golf</span>
                    <p class="mt-2 text-sm">日記を選択するか、新規作成してください</p>
                </div>
            </div>

            <template v-else>
                <!-- ツールバー -->
                <div class="flex items-center gap-2 px-3 py-2 border-b border-base-300 bg-base-100 shrink-0">
                    <div class="flex flex-col flex-1 min-w-0">
                        <!-- タイトル（インライン編集） -->
                        <input v-model="editingTitle" type="text"
                            class="text-sm font-medium bg-transparent border-none outline-none focus:bg-base-200 rounded px-1 py-0.5 min-w-0 w-full"
                            placeholder="タイトル" @blur="saveMeta" @keydown.enter="saveMeta" />
                        <!-- 練習日（インライン編集） -->
                        <input v-model="editingDate" type="date"
                            class="text-xs text-base-content/60 bg-transparent border-none outline-none focus:bg-base-200 rounded px-1 py-0.5"
                            @change="saveMeta" />
                    </div>

                    <!-- 保存状態 -->
                    <span v-if="saveStatus === 'saving'"
                        class="text-xs text-base-content/50 flex items-center gap-1 shrink-0">
                        <span class="loading loading-spinner loading-xs"></span>保存中...
                    </span>
                    <span v-else-if="saveStatus === 'saved'"
                        class="text-xs text-success flex items-center gap-1 shrink-0">
                        <span class="material-symbols-outlined text-xs">check_circle</span>保存済み
                    </span>
                    <span v-else-if="saveStatus === 'error'"
                        class="text-xs text-error flex items-center gap-1 shrink-0">
                        <span class="material-symbols-outlined text-xs">error</span>保存失敗
                    </span>

                    <!-- 保存ボタン -->
                    <button class="btn btn-primary btn-xs gap-1 shrink-0" :disabled="saveStatus === 'saving'"
                        @click="saveContent">
                        <span class="material-symbols-outlined text-xs">save</span>Save
                    </button>

                    <!-- プレビュートグル -->
                    <div class="join shrink-0">
                        <button class="join-item btn btn-xs btn-ghost" :class="{ 'btn-active': viewMode === 'editor' }"
                            title="エディタのみ" @click="viewMode = 'editor'">
                            <span class="material-symbols-outlined text-sm">code</span>
                        </button>
                        <button class="join-item btn btn-xs btn-ghost" :class="{ 'btn-active': viewMode === 'split' }"
                            title="分割表示" @click="viewMode = 'split'">
                            <span class="material-symbols-outlined text-sm">vertical_split</span>
                        </button>
                        <button class="join-item btn btn-xs btn-ghost" :class="{ 'btn-active': viewMode === 'preview' }"
                            title="プレビューのみ" @click="viewMode = 'preview'">
                            <span class="material-symbols-outlined text-sm">preview</span>
                        </button>
                    </div>
                </div>

                <!-- エディタ＋プレビュー -->
                <div class="flex-1 flex overflow-hidden">
                    <!-- CodeMirror エディタ -->
                    <div v-show="viewMode !== 'preview'" class="flex-1 overflow-auto min-w-0"
                        :class="{ 'border-r border-base-300': viewMode === 'split' }">
                        <div ref="editorContainer" class="h-full"></div>
                    </div>

                    <!-- Markdownプレビュー -->
                    <div v-if="viewMode !== 'editor'" class="flex-1 overflow-auto min-w-0 p-4">
                        <!-- biome-ignore lint/security/noDangerouslySetInnerHtml: marked でサニタイズ済みのHTMLを表示するための意図的な使用 -->
                        <div class="prose prose-sm max-w-none dark:prose-invert" v-html="renderedMarkdown"></div>
                    </div>
                </div>
            </template>
        </div>
    </div>

    <!-- 新規作成モーダル -->
    <dialog ref="newModalRef" class="modal">
        <div class="modal-box">
            <h3 class="font-bold text-lg mb-4">練習日記を作成</h3>
            <div class="space-y-3">
                <div class="form-control">
                    <label class="label">
                        <span class="label-text">練習日 <span class="text-error">*</span></span>
                    </label>
                    <input v-model="newDate" type="date" class="input input-bordered w-full" required />
                </div>
                <div class="form-control">
                    <label class="label">
                        <span class="label-text">タイトル <span class="text-error">*</span></span>
                    </label>
                    <input v-model="newTitle" type="text" placeholder="例: ドライバー練習、アプローチ特訓"
                        class="input input-bordered w-full" @keydown.enter="createNote" />
                </div>
            </div>
            <div class="modal-action">
                <button class="btn btn-ghost" @click="closeNewModal">キャンセル</button>
                <button class="btn btn-primary" :disabled="!newTitle.trim() || !newDate" @click="createNote">
                    作成
                </button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>

    <!-- 削除確認モーダル -->
    <dialog ref="deleteModalRef" class="modal">
        <div class="modal-box">
            <h3 class="font-bold text-lg mb-2">日記を削除</h3>
            <p class="text-sm text-base-content/70">
                <strong>{{ noteToDelete?.title }}</strong>（{{ noteToDelete ? formatDate(noteToDelete.practiced_at) :
                    '' }}）を削除しますか？この操作は元に戻せません。
            </p>
            <div class="modal-action">
                <button class="btn btn-ghost" @click="closeDeleteModal">キャンセル</button>
                <button class="btn btn-error" @click="executeDelete">削除</button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>
</template>

<script setup lang="ts">
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { defaultHighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView, keymap, lineNumbers } from "@codemirror/view";
import { marked } from "marked";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { toJSTDateString } from "../../utils/date";
import {
    createPracticeNote,
    deletePracticeNote,
    getPracticeNoteById,
    getPracticeNotes,
    updatePracticeNote,
} from "../../api/golf";
import type { PracticeNote } from "../../../types/golf";

// --- 状態 ---
const notes = ref<PracticeNote[]>([]);
const listLoading = ref(false);
const listError = ref<string | null>(null);

const activeNote = ref<PracticeNote | null>(null);
const editingTitle = ref("");
const editingDate = ref("");
const currentContent = ref("");
const saveStatus = ref<"idle" | "saving" | "saved" | "error">("idle");
let saveStatusTimer: ReturnType<typeof setTimeout> | null = null;

const viewMode = ref<"editor" | "split" | "preview">("split");
const sidebarOpen = ref(false);

// --- モーダル ---
const newModalRef = ref<HTMLDialogElement | null>(null);
const newTitle = ref("");
const newDate = ref(toJSTDateString());
const deleteModalRef = ref<HTMLDialogElement | null>(null);
const noteToDelete = ref<PracticeNote | null>(null);

// --- CodeMirror ---
const editorContainer = ref<HTMLDivElement | null>(null);
let editorView: EditorView | null = null;

/** ダークモードかどうかを判定 */
const isDarkMode = (): boolean =>
    document.documentElement.getAttribute("data-theme") === "dark" ||
    window.matchMedia("(prefers-color-scheme: dark)").matches;

/** CodeMirrorエディタを初期化する */
const initEditor = (content: string): void => {
    if (!editorContainer.value) return;
    editorView?.destroy();

    const extensions = [
        lineNumbers(),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        markdown(),
        syntaxHighlighting(defaultHighlightStyle),
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
            if (update.docChanged) {
                currentContent.value = update.state.doc.toString();
            }
        }),
    ];

    if (isDarkMode()) {
        extensions.push(oneDark);
    }

    editorView = new EditorView({
        state: EditorState.create({ doc: content, extensions }),
        parent: editorContainer.value,
    });
};

/** エディタの内容を差し替える */
const replaceEditorContent = (content: string): void => {
    if (!editorView) return;
    editorView.dispatch({
        changes: { from: 0, to: editorView.state.doc.length, insert: content },
    });
};

// --- Markdownプレビュー ---
const renderedMarkdown = computed((): string =>
    marked.parse(currentContent.value) as string
);

// --- ユーティリティ ---
const formatDate = (d: string): string => {
    // practiced_atはYYYY-MM-DD文字列で返ってくる
    const [y, m, day] = d.split("-");
    return `${y}/${m}/${day}`;
};

// --- 一覧取得 ---
const loadNotes = async (): Promise<void> => {
    listLoading.value = true;
    listError.value = null;
    try {
        notes.value = await getPracticeNotes();
    } catch {
        listError.value = "一覧の取得に失敗しました";
    } finally {
        listLoading.value = false;
    }
};

// --- 日記選択 ---
const selectNote = async (id: number): Promise<void> => {
    sidebarOpen.value = false;
    try {
        const note = await getPracticeNoteById(id);
        activeNote.value = note;
        editingTitle.value = note.title;
        editingDate.value = note.practiced_at;
        currentContent.value = note.content;
        await nextTick();
        if (editorView) {
            replaceEditorContent(note.content);
        } else {
            initEditor(note.content);
        }
    } catch {
        listError.value = "日記の取得に失敗しました";
    }
};

// --- タイトル・日付の保存（blur / change時） ---
const saveMeta = async (): Promise<void> => {
    if (!activeNote.value) return;
    const title = editingTitle.value.trim();
    const date = editingDate.value;
    if (
        !title ||
        (title === activeNote.value.title && date === activeNote.value.practiced_at)
    )
        return;
    try {
        const updated = await updatePracticeNote(activeNote.value.id, {
            title: title || activeNote.value.title,
            content: currentContent.value,
            practiced_at: date || activeNote.value.practiced_at,
        });
        activeNote.value = updated;
        editingTitle.value = updated.title;
        editingDate.value = updated.practiced_at;
        // サイドバーの一覧も更新
        const idx = notes.value.findIndex((n) => n.id === updated.id);
        if (idx !== -1) notes.value[idx] = updated;
        notes.value = [...notes.value].sort(
            (a, b) => b.practiced_at.localeCompare(a.practiced_at)
        );
    } catch {
        editingTitle.value = activeNote.value.title;
        editingDate.value = activeNote.value.practiced_at;
    }
};

// --- 本文保存 ---
const saveContent = async (): Promise<void> => {
    if (!activeNote.value || saveStatus.value === "saving") return;

    saveStatus.value = "saving";
    if (saveStatusTimer) clearTimeout(saveStatusTimer);

    try {
        const updated = await updatePracticeNote(activeNote.value.id, {
            title: editingTitle.value || activeNote.value.title,
            content: currentContent.value,
            practiced_at: editingDate.value || activeNote.value.practiced_at,
        });
        activeNote.value = updated;
        const idx = notes.value.findIndex((n) => n.id === updated.id);
        if (idx !== -1) notes.value[idx] = updated;
        saveStatus.value = "saved";
    } catch {
        saveStatus.value = "error";
    } finally {
        saveStatusTimer = setTimeout(() => {
            saveStatus.value = "idle";
        }, 3000);
    }
};

// --- 新規作成 ---
const openNewModal = (): void => {
    newTitle.value = "";
    newDate.value = toJSTDateString();
    newModalRef.value?.showModal();
};
const closeNewModal = (): void => {
    newModalRef.value?.close();
};
const createNote = async (): Promise<void> => {
    const title = newTitle.value.trim();
    const date = newDate.value;
    if (!title || !date) return;
    try {
        const created = await createPracticeNote({ title, practiced_at: date, content: "" });
        notes.value = [created, ...notes.value];
        closeNewModal();
        await selectNote(created.id);
    } catch {
        listError.value = "日記の作成に失敗しました";
    }
};

// --- 削除 ---
const confirmDelete = (note: PracticeNote): void => {
    noteToDelete.value = note;
    deleteModalRef.value?.showModal();
};
const closeDeleteModal = (): void => {
    deleteModalRef.value?.close();
    noteToDelete.value = null;
};
const executeDelete = async (): Promise<void> => {
    if (!noteToDelete.value) return;
    try {
        await deletePracticeNote(noteToDelete.value.id);
        notes.value = notes.value.filter((n) => n.id !== noteToDelete.value?.id);
        if (activeNote.value?.id === noteToDelete.value.id) {
            activeNote.value = null;
            currentContent.value = "";
            editorView?.destroy();
            editorView = null;
        }
        closeDeleteModal();
    } catch {
        listError.value = "日記の削除に失敗しました";
    }
};

// --- Ctrl+S でセーブ ---
const handleKeydown = (e: KeyboardEvent): void => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        saveContent();
    }
};

// --- ライフサイクル ---
onMounted(async () => {
    await loadNotes();
    document.addEventListener("keydown", handleKeydown);
});

onBeforeUnmount(() => {
    editorView?.destroy();
    document.removeEventListener("keydown", handleKeydown);
    if (saveStatusTimer) clearTimeout(saveStatusTimer);
});

// viewMode 切替時にエディタを再初期化
watch(viewMode, async () => {
    if (!activeNote.value) return;
    await nextTick();
    if (!editorView && editorContainer.value) {
        initEditor(currentContent.value);
    }
});
</script>

<style scoped>
.practice-layout {
    display: flex;
    height: calc(100vh - 4rem);
    overflow: hidden;
    margin: -1rem;
}

.practice-sidebar {
    width: 220px;
    flex-shrink: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
}

.practice-main {
    flex: 1;
    overflow: hidden;
}

@media (max-width: 1023px) {
    .practice-sidebar {
        position: fixed;
        top: 0;
        left: 0;
        height: 100%;
        z-index: 25;
        transform: translateX(-100%);
        transition: transform 0.2s ease;
        box-shadow: 2px 0 8px rgba(0, 0, 0, 0.15);
    }

    .practice-sidebar.sidebar-visible {
        transform: translateX(0);
    }
}

:deep(.cm-editor) {
    height: 100%;
}

:deep(.cm-scroller) {
    overflow: auto;
    font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
    font-size: 0.875rem;
    line-height: 1.6;
}
</style>
