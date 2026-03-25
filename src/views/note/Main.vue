<template>
    <div class="note-layout" :class="{ 'sidebar-open': sidebarOpen }">
        <!-- モバイル：サイドバートグルボタン -->
        <button
            class="btn btn-ghost btn-sm lg:hidden fixed bottom-20 left-4 z-30 shadow-lg bg-base-100 border border-base-300"
            @click="sidebarOpen = !sidebarOpen">
            <span class="material-symbols-outlined text-sm">{{ sidebarOpen ? 'close' : 'folder_open' }}</span>
        </button>

        <!-- ファイル一覧サイドバー -->
        <aside class="note-sidebar bg-base-100 border-r border-base-300" :class="{ 'sidebar-visible': sidebarOpen }">
            <div class="flex items-center justify-between px-3 py-2 border-b border-base-300">
                <span class="text-xs font-semibold text-base-content/60 uppercase tracking-wider">Files</span>
                <button class="btn btn-ghost btn-xs" title="新規ファイルを作成" @click="openNewFileModal">
                    <span class="material-symbols-outlined text-sm">add</span>
                </button>
            </div>

            <!-- ロード中 -->
            <div v-if="filesLoading" class="p-4 text-center">
                <span class="loading loading-spinner loading-sm"></span>
            </div>

            <!-- エラー -->
            <div v-else-if="filesError" class="p-3 text-xs text-error">{{ filesError }}</div>

            <!-- ファイルなし -->
            <div v-else-if="files.length === 0" class="p-4 text-xs text-base-content/50 text-center">
                <span class="material-symbols-outlined block text-2xl mb-1">note_add</span>
                ファイルがありません
            </div>

            <!-- ファイル一覧 -->
            <ul v-else class="py-1">
                <li v-for="file in files" :key="file.id">
                    <div class="w-full text-left px-3 py-2 text-sm flex items-center gap-2 hover:bg-base-200 transition-colors group cursor-pointer"
                        :class="{ 'bg-primary/10 text-primary font-medium': activeFile?.id === file.id }" role="button"
                        tabindex="0" @click="selectFile(file.id)" @keydown.enter.space.prevent="selectFile(file.id)">
                        <span class="material-symbols-outlined text-sm shrink-0">
                            {{ isMarkdown(file.name) ? 'article' : 'description' }}
                        </span>
                        <span class="truncate flex-1">{{ file.name }}</span>
                        <button
                            class="btn btn-ghost btn-xs opacity-0 group-hover:opacity-100 shrink-0 p-0 min-h-0 h-auto"
                            title="削除" @click.stop="confirmDelete(file)">
                            <span class="material-symbols-outlined text-xs text-error">delete</span>
                        </button>
                    </div>
                </li>
            </ul>
        </aside>

        <!-- メインエリア -->
        <div class="note-main flex flex-col min-w-0">
            <!-- ファイル未選択 -->
            <div v-if="!activeFile" class="flex-1 flex items-center justify-center text-base-content/40">
                <div class="text-center">
                    <span class="material-symbols-outlined text-6xl">edit_note</span>
                    <p class="mt-2 text-sm">ファイルを選択するか、新規作成してください</p>
                </div>
            </div>

            <template v-else>
                <!-- ツールバー -->
                <div class="flex items-center gap-2 px-3 py-2 border-b border-base-300 bg-base-100 shrink-0">
                    <!-- ファイル名（インライン編集） -->
                    <div class="flex items-center gap-1 flex-1 min-w-0">
                        <span class="material-symbols-outlined text-sm text-base-content/50">
                            {{ isMarkdown(activeFile.name) ? 'article' : 'description' }}
                        </span>
                        <input v-model="editingName" type="text"
                            class="text-sm font-medium bg-transparent border-none outline-none focus:bg-base-200 rounded px-1 py-0.5 min-w-0 flex-1"
                            :title="activeFile.name" @blur="saveFileName" @keydown.enter="saveFileName" />
                    </div>

                    <!-- 保存状態 -->
                    <span v-if="saveStatus === 'saving'" class="text-xs text-base-content/50 flex items-center gap-1">
                        <span class="loading loading-spinner loading-xs"></span>保存中...
                    </span>
                    <span v-else-if="saveStatus === 'saved'" class="text-xs text-success flex items-center gap-1">
                        <span class="material-symbols-outlined text-xs">check_circle</span>保存済み
                    </span>
                    <span v-else-if="saveStatus === 'error'" class="text-xs text-error flex items-center gap-1">
                        <span class="material-symbols-outlined text-xs">error</span>保存失敗
                    </span>

                    <!-- 保存ボタン -->
                    <button class="btn btn-primary btn-xs gap-1" :disabled="saveStatus === 'saving'"
                        @click="saveContent">
                        <span class="material-symbols-outlined text-xs">save</span>Save
                    </button>

                    <!-- プレビュートグル（Markdownのみ） -->
                    <div v-if="isMarkdown(activeFile.name)" class="join shrink-0">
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
                    <div v-if="isMarkdown(activeFile.name) && viewMode !== 'editor'"
                        class="flex-1 overflow-auto min-w-0 p-4">
                        <!-- biome-ignore lint/security/noDangerouslySetInnerHtml: markdown-it でレンダリングしたHTMLを表示するための意図的な使用 -->
                        <div class="prose prose-sm max-w-none dark:prose-invert" v-html="renderedMarkdown"></div>
                    </div>
                </div>
            </template>
        </div>
    </div>

    <!-- 新規ファイル作成モーダル -->
    <dialog ref="newFileModalRef" class="modal">
        <div class="modal-box">
            <h3 class="font-bold text-lg mb-4">新規ファイルを作成</h3>
            <div class="">
                <label class="label block mb-1">
                    <span class="">ファイル名</span>
                    <span class="text-base-content/50">例: memo.md, notes.md</span>
                </label>
                <input v-model="newFileName" type="text" placeholder="untitled.md" class="input w-full"
                    @keydown.enter="createFile" />
            </div>
            <div class="modal-action">
                <button class="btn btn-ghost" @click="closeNewFileModal">キャンセル</button>
                <button class="btn btn-primary" :disabled="!newFileName.trim()" @click="createFile">作成</button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>

    <!-- 削除確認モーダル -->
    <dialog ref="deleteModalRef" class="modal">
        <div class="modal-box">
            <h3 class="font-bold text-lg mb-2">ファイルを削除</h3>
            <p class="text-sm text-base-content/70">
                <strong>{{ fileToDelete?.name }}</strong> を削除しますか？この操作は元に戻せません。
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
import { syntaxHighlighting, defaultHighlightStyle } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView, keymap, lineNumbers } from "@codemirror/view";
import MarkdownIt from "markdown-it";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { createNoteFile, deleteNoteFile, getNoteFile, getNoteFiles, updateNoteFile } from "../../api/note";
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from "../../utils/storage";
import type { NoteFile } from "../../../types/note";

// --- 状態 ---
const files = ref<NoteFile[]>([]);
const filesLoading = ref(false);
const filesError = ref<string | null>(null);

const activeFile = ref<NoteFile | null>(null);
const editingName = ref("");
const currentContent = ref("");
const saveStatus = ref<"idle" | "saving" | "saved" | "error">("idle");
let saveStatusTimer: ReturnType<typeof setTimeout> | null = null;

/** 表示モード: editor=エディタのみ / split=分割 / preview=プレビューのみ
 * localStorageに永続化し、最後に設定したモードを復元する
 */
const viewMode = ref<"editor" | "split" | "preview">(
    loadFromStorage<"editor" | "split" | "preview">(
        STORAGE_KEYS.NOTE_VIEW_MODE,
        "split",
    ),
);

// viewMode の変更をlocalStorageに保存する
watch(viewMode, (newMode) => {
    saveToStorage(STORAGE_KEYS.NOTE_VIEW_MODE, newMode);
});

const sidebarOpen = ref(false);

// --- モーダル ---
const newFileModalRef = ref<HTMLDialogElement | null>(null);
const newFileName = ref("");
const deleteModalRef = ref<HTMLDialogElement | null>(null);
const fileToDelete = ref<NoteFile | null>(null);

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

    // 既存のエディタを破棄
    editorView?.destroy();

    const extensions = [
        lineNumbers(),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        markdown(),
        syntaxHighlighting(defaultHighlightStyle),
        EditorView.lineWrapping,
        // 内容が変化したら currentContent を更新する
        EditorView.updateListener.of((update) => {
            if (update.docChanged) {
                currentContent.value = update.state.doc.toString();
            }
        }),
    ];

    if (isDarkMode()) {
        extensions.push(oneDark);
    }

    const state = EditorState.create({
        doc: content,
        extensions,
    });

    editorView = new EditorView({
        state,
        parent: editorContainer.value,
    });
};

/** エディタの内容を差し替える（ファイル切替時） */
const replaceEditorContent = (content: string): void => {
    if (!editorView) return;
    editorView.dispatch({
        changes: {
            from: 0,
            to: editorView.state.doc.length,
            insert: content,
        },
    });
};

// --- Markdownプレビュー ---
const md = new MarkdownIt({ html: false, linkify: true, typographer: true });
const renderedMarkdown = computed((): string => {
    if (!activeFile.value || !isMarkdown(activeFile.value.name)) return "";
    return md.render(currentContent.value);
});

// --- ユーティリティ ---
const isMarkdown = (name: string): boolean =>
    name.toLowerCase().endsWith(".md");

// --- ファイル一覧 ---
const loadFiles = async (): Promise<void> => {
    filesLoading.value = true;
    filesError.value = null;
    try {
        files.value = await getNoteFiles();
    } catch {
        filesError.value = "ファイル一覧の取得に失敗しました";
    } finally {
        filesLoading.value = false;
    }
};

// --- ファイル選択 ---
const selectFile = async (id: number): Promise<void> => {
    sidebarOpen.value = false;
    try {
        const file = await getNoteFile(id);
        activeFile.value = file;
        editingName.value = file.name;
        currentContent.value = file.content;
        await nextTick();
        if (editorView) {
            replaceEditorContent(file.content);
        } else {
            initEditor(file.content);
        }
    } catch {
        filesError.value = "ファイルの取得に失敗しました";
    }
};

// --- ファイル名保存 ---
const saveFileName = async (): Promise<void> => {
    if (!activeFile.value) return;
    const trimmed = editingName.value.trim();
    if (!trimmed || trimmed === activeFile.value.name) return;
    try {
        const updated = await updateNoteFile(activeFile.value.id, {
            name: trimmed,
            content: currentContent.value,
        });
        activeFile.value = updated;
        editingName.value = updated.name;
        // 一覧も更新
        const idx = files.value.findIndex((f) => f.id === updated.id);
        if (idx !== -1) files.value[idx] = updated;
    } catch {
        // 失敗したらファイル名を元に戻す
        editingName.value = activeFile.value.name;
    }
};

// --- 本文保存 ---
const saveContent = async (): Promise<void> => {
    if (!activeFile.value) return;
    if (saveStatus.value === "saving") return;

    saveStatus.value = "saving";
    if (saveStatusTimer) clearTimeout(saveStatusTimer);

    try {
        const updated = await updateNoteFile(activeFile.value.id, {
            name: activeFile.value.name,
            content: currentContent.value,
        });
        activeFile.value = updated;
        const idx = files.value.findIndex((f) => f.id === updated.id);
        if (idx !== -1) files.value[idx] = updated;
        saveStatus.value = "saved";
    } catch {
        saveStatus.value = "error";
    } finally {
        saveStatusTimer = setTimeout(() => {
            saveStatus.value = "idle";
        }, 3000);
    }
};

// --- 新規ファイル ---
const openNewFileModal = (): void => {
    newFileName.value = "untitled.md";
    newFileModalRef.value?.showModal();
};
const closeNewFileModal = (): void => {
    newFileModalRef.value?.close();
};
const createFile = async (): Promise<void> => {
    const name = newFileName.value.trim();
    if (!name) return;
    try {
        const created = await createNoteFile({ name, content: "" });
        files.value.push(created);
        closeNewFileModal();
        await selectFile(created.id);
    } catch {
        filesError.value = "ファイルの作成に失敗しました";
    }
};

// --- 削除 ---
const confirmDelete = (file: NoteFile): void => {
    fileToDelete.value = file;
    deleteModalRef.value?.showModal();
};
const closeDeleteModal = (): void => {
    deleteModalRef.value?.close();
    fileToDelete.value = null;
};
const executeDelete = async (): Promise<void> => {
    if (!fileToDelete.value) return;
    try {
        await deleteNoteFile(fileToDelete.value.id);
        files.value = files.value.filter((f) => f.id !== fileToDelete.value?.id);
        // 削除したファイルが選択中だったらアクティブを解除
        if (activeFile.value?.id === fileToDelete.value.id) {
            activeFile.value = null;
            currentContent.value = "";
            editorView?.destroy();
            editorView = null;
        }
        closeDeleteModal();
    } catch {
        filesError.value = "ファイルの削除に失敗しました";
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
    await loadFiles();
    document.addEventListener("keydown", handleKeydown);
});

onBeforeUnmount(() => {
    editorView?.destroy();
    document.removeEventListener("keydown", handleKeydown);
    if (saveStatusTimer) clearTimeout(saveStatusTimer);
});

// viewMode が切り替わったときにエディタコンテナが再表示されたら再初期化
watch(viewMode, async () => {
    if (!activeFile.value) return;
    await nextTick();
    if (!editorView && editorContainer.value) {
        initEditor(currentContent.value);
    }
});
</script>

<style scoped>
.note-layout {
    display: flex;
    height: calc(100vh - 4rem);
    /* ナビバー分を引く */
    overflow: hidden;
    margin: -1rem;
    /* p-4 のpadding相殺 */
}

/* サイドバー */
.note-sidebar {
    width: 220px;
    flex-shrink: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
}

/* メインエリア */
.note-main {
    flex: 1;
    overflow: hidden;
}

/* モバイル：サイドバーをデフォルトで非表示 */
@media (max-width: 1023px) {
    .note-sidebar {
        position: fixed;
        top: 0;
        left: 0;
        height: 100%;
        z-index: 25;
        transform: translateX(-100%);
        transition: transform 0.2s ease;
        box-shadow: 2px 0 8px rgba(0, 0, 0, 0.15);
    }

    .note-sidebar.sidebar-visible {
        transform: translateX(0);
    }
}

/* CodeMirrorの高さをコンテナに合わせる */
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
