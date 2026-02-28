<template>
    <div class="distance-layout" :class="{ 'sidebar-open': sidebarOpen }">
        <!-- モバイル：サイドバートグルボタン -->
        <button
            class="btn btn-ghost btn-sm lg:hidden fixed bottom-20 left-4 z-30 shadow-lg bg-base-100 border border-base-300"
            @click="sidebarOpen = !sidebarOpen">
            <span class="material-symbols-outlined text-sm">{{ sidebarOpen ? 'close' : 'straighten' }}</span>
        </button>

        <!-- メモ一覧サイドバー -->
        <aside class="distance-sidebar bg-base-100 border-r border-base-300"
            :class="{ 'sidebar-visible': sidebarOpen }">
            <div class="flex items-center justify-between px-3 py-2 border-b border-base-300">
                <div class="flex items-center gap-1">
                    <router-link to="/golf" class="btn btn-ghost btn-xs btn-circle" title="ゴルフトップへ戻る">
                        <span class="material-symbols-outlined text-sm">arrow_back</span>
                    </router-link>
                    <span class="text-xs font-semibold text-base-content/60 uppercase tracking-wider">距離メモ</span>
                </div>
                <button class="btn btn-ghost btn-xs" title="新規作成" @click="openNewModal">
                    <span class="material-symbols-outlined text-sm">add</span>
                </button>
            </div>

            <!-- 検索ボックス -->
            <div class="px-2 py-2 border-b border-base-300">
                <div class="relative">
                    <span
                        class="material-symbols-outlined absolute left-2 top-1/2 -translate-y-1/2 text-sm text-base-content/40">search</span>
                    <input v-model="searchQuery" type="text" placeholder="キーワード検索..."
                        class="input input-bordered input-xs w-full pl-7" @input="onSearchInput" />
                </div>
            </div>

            <!-- ロード中 -->
            <div v-if="listLoading" class="p-4 text-center">
                <span class="loading loading-spinner loading-sm"></span>
            </div>

            <!-- エラー -->
            <div v-else-if="listError" class="p-3 text-xs text-error">{{ listError }}</div>

            <!-- メモなし -->
            <div v-else-if="notes.length === 0" class="p-4 text-xs text-base-content/50 text-center">
                <span class="material-symbols-outlined block text-2xl mb-1">straighten</span>
                {{ searchQuery ? '該当なし' : 'メモがありません' }}
            </div>

            <!-- メモ一覧 -->
            <ul v-else class="py-1 overflow-y-auto flex-1">
                <li v-for="note in notes" :key="note.id">
                    <div class="w-full text-left px-3 py-2 text-sm flex items-start gap-2 hover:bg-base-200 transition-colors group cursor-pointer"
                        :class="{ 'bg-primary/10 text-primary font-medium': activeNote?.id === note.id }" role="button"
                        tabindex="0" @click="selectNote(note)" @keydown.enter.space.prevent="selectNote(note)">
                        <span class="material-symbols-outlined text-sm shrink-0 mt-0.5">straighten</span>
                        <div class="flex-1 min-w-0">
                            <div class="truncate font-medium">{{ note.title }}</div>
                            <div class="text-xs text-base-content/50">
                                <span v-if="note.yards !== null"
                                    class="badge badge-xs badge-success text-white font-bold">
                                    {{ note.yards }}Y
                                </span>
                                <span v-else class="text-base-content/30">―</span>
                            </div>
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
        <div class="distance-main flex flex-col min-w-0">
            <!-- 未選択 -->
            <div v-if="!activeNote" class="flex-1 flex items-center justify-center text-base-content/40">
                <div class="text-center">
                    <span class="material-symbols-outlined text-6xl">straighten</span>
                    <p class="mt-2 text-sm">メモを選択するか、新規作成してください</p>
                </div>
            </div>

            <template v-else>
                <!-- ツールバー -->
                <div class="flex items-center gap-2 px-4 py-2 border-b border-base-300 bg-base-100 shrink-0">
                    <span class="text-xs text-base-content/50 flex-1">
                        作成: {{ formatDatetime(activeNote.created_at) }}
                        <template v-if="activeNote.updated_at !== activeNote.created_at">
                            ／ 更新: {{ formatDatetime(activeNote.updated_at) }}
                        </template>
                    </span>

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

                    <button class="btn btn-primary btn-xs gap-1 shrink-0" :disabled="saveStatus === 'saving'"
                        @click="saveNote">
                        <span class="material-symbols-outlined text-xs">save</span>Save
                    </button>
                </div>

                <!-- フォーム -->
                <div class="flex-1 overflow-auto p-4">
                    <div class="max-w-xl space-y-4">

                        <!-- タイトル -->
                        <div class="form-control">
                            <label class="label py-1">
                                <span class="label-text text-xs font-semibold">タイトル <span
                                        class="text-error">*</span></span>
                            </label>
                            <input v-model="editingTitle" type="text" class="input input-bordered w-full"
                                placeholder="例: 58°フルショット、9Iショートスイング" />
                        </div>

                        <!-- ヤード数 -->
                        <div class="form-control">
                            <label class="label py-1">
                                <span class="label-text text-xs font-semibold">ヤード数</span>
                                <span class="label-text-alt text-base-content/50">状況メモ等、距離がない場合は空欄</span>
                            </label>
                            <div class="join">
                                <input v-model.number="editingYards" type="number" min="1" max="500"
                                    class="input input-bordered join-item w-full" placeholder="例: 70" />
                                <span class="join-item btn btn-disabled no-animation font-bold">Y</span>
                            </div>
                        </div>

                        <!-- 詳細メモ -->
                        <div class="form-control">
                            <label class="label py-1">
                                <span class="label-text text-xs font-semibold">詳細メモ</span>
                            </label>
                            <textarea v-model="editingContent" rows="8" class="textarea textarea-bordered w-full"
                                placeholder="例: 腰までの高さのスイング、冬場は-10Y補正、左足上がりは1番手上げる"></textarea>
                        </div>

                    </div>
                </div>
            </template>
        </div>
    </div>

    <!-- 新規作成モーダル -->
    <dialog ref="newModalRef" class="modal">
        <div class="modal-box">
            <h3 class="font-bold text-lg mb-4">距離メモを作成</h3>
            <div class="space-y-3">
                <div class="form-control">
                    <label class="label">
                        <span class="label-text">タイトル <span class="text-error">*</span></span>
                    </label>
                    <input v-model="newTitle" type="text" placeholder="例: 58°フルショット" class="input input-bordered w-full"
                        @keydown.enter="createNote" />
                </div>
                <div class="form-control">
                    <label class="label">
                        <span class="label-text">ヤード数</span>
                        <span class="label-text-alt text-base-content/50">省略可</span>
                    </label>
                    <div class="join">
                        <input v-model.number="newYards" type="number" min="1" max="500"
                            class="input input-bordered join-item w-full" placeholder="例: 70" />
                        <span class="join-item btn btn-disabled no-animation font-bold">Y</span>
                    </div>
                </div>
            </div>
            <div class="modal-action">
                <button class="btn btn-ghost" @click="closeNewModal">キャンセル</button>
                <button class="btn btn-primary" :disabled="!newTitle.trim()" @click="createNote">
                    作成
                </button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>

    <!-- 削除確認モーダル -->
    <dialog ref="deleteModalRef" class="modal">
        <div class="modal-box">
            <h3 class="font-bold text-lg mb-2">メモを削除</h3>
            <p class="text-sm text-base-content/70">
                <strong>{{ noteToDelete?.title }}</strong> を削除しますか？この操作は元に戻せません。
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
import { onBeforeUnmount, onMounted, ref } from "vue";
import {
    createDistanceNote,
    deleteDistanceNote,
    getDistanceNotes,
    updateDistanceNote,
} from "../../api/golf";
import type { DistanceNote } from "../../../types/golf";

// --- 状態 ---
const notes = ref<DistanceNote[]>([]);
const listLoading = ref(false);
const listError = ref<string | null>(null);
const searchQuery = ref("");
let searchTimer: ReturnType<typeof setTimeout> | null = null;

const activeNote = ref<DistanceNote | null>(null);
const editingTitle = ref("");
const editingYards = ref<number | null | undefined>(null);
const editingContent = ref("");
const saveStatus = ref<"idle" | "saving" | "saved" | "error">("idle");
let saveStatusTimer: ReturnType<typeof setTimeout> | null = null;

const sidebarOpen = ref(false);

// --- モーダル ---
const newModalRef = ref<HTMLDialogElement | null>(null);
const newTitle = ref("");
const newYards = ref<number | undefined>(undefined);
const deleteModalRef = ref<HTMLDialogElement | null>(null);
const noteToDelete = ref<DistanceNote | null>(null);

// --- ユーティリティ ---
const formatDatetime = (d: string | Date): string => {
    const date = new Date(d);
    return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, "0")}/${String(date.getDate()).padStart(2, "0")} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
};

// --- 一覧取得 ---
const loadNotes = async (q?: string): Promise<void> => {
    listLoading.value = true;
    listError.value = null;
    try {
        notes.value = await getDistanceNotes(q);
    } catch {
        listError.value = "一覧の取得に失敗しました";
    } finally {
        listLoading.value = false;
    }
};

// --- 検索（デバウンス付き） ---
const onSearchInput = (): void => {
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        loadNotes(searchQuery.value.trim() || undefined);
    }, 300);
};

// --- メモ選択 ---
const selectNote = (note: DistanceNote): void => {
    sidebarOpen.value = false;
    activeNote.value = note;
    editingTitle.value = note.title;
    editingYards.value = note.yards;
    editingContent.value = note.content;
    saveStatus.value = "idle";
};

// --- 保存 ---
const saveNote = async (): Promise<void> => {
    if (!activeNote.value || saveStatus.value === "saving") return;
    const title = editingTitle.value.trim();
    if (!title) return;

    saveStatus.value = "saving";
    if (saveStatusTimer) clearTimeout(saveStatusTimer);

    try {
        // editingYards が空文字など falsy にならないよう null に正規化
        const yards = editingYards.value != null && editingYards.value > 0
            ? editingYards.value
            : null;
        const updated = await updateDistanceNote(activeNote.value.id, {
            title,
            yards,
            content: editingContent.value,
        });
        activeNote.value = updated;
        // サイドバーの一覧も更新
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
    newYards.value = undefined;
    newModalRef.value?.showModal();
};
const closeNewModal = (): void => {
    newModalRef.value?.close();
};
const createNote = async (): Promise<void> => {
    const title = newTitle.value.trim();
    if (!title) return;
    try {
        const yards = newYards.value != null && newYards.value > 0
            ? newYards.value
            : null;
        const created = await createDistanceNote({ title, yards, content: "" });
        notes.value = [created, ...notes.value];
        closeNewModal();
        selectNote(created);
    } catch {
        listError.value = "メモの作成に失敗しました";
    }
};

// --- 削除 ---
const confirmDelete = (note: DistanceNote): void => {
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
        await deleteDistanceNote(noteToDelete.value.id);
        notes.value = notes.value.filter((n) => n.id !== noteToDelete.value?.id);
        if (activeNote.value?.id === noteToDelete.value.id) {
            activeNote.value = null;
        }
        closeDeleteModal();
    } catch {
        listError.value = "メモの削除に失敗しました";
    }
};

// --- Ctrl+S でセーブ ---
const handleKeydown = (e: KeyboardEvent): void => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        saveNote();
    }
};

// --- ライフサイクル ---
onMounted(async () => {
    await loadNotes();
    document.addEventListener("keydown", handleKeydown);
});

onBeforeUnmount(() => {
    document.removeEventListener("keydown", handleKeydown);
    if (saveStatusTimer) clearTimeout(saveStatusTimer);
    if (searchTimer) clearTimeout(searchTimer);
});
</script>

<style scoped>
.distance-layout {
    display: flex;
    height: calc(100vh - 4rem);
    overflow: hidden;
    margin: -1rem;
}

.distance-sidebar {
    width: 220px;
    flex-shrink: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
}

.distance-main {
    flex: 1;
    overflow: hidden;
}

@media (max-width: 1023px) {
    .distance-sidebar {
        position: fixed;
        top: 0;
        left: 0;
        height: 100%;
        z-index: 25;
        transform: translateX(-100%);
        transition: transform 0.2s ease;
        box-shadow: 2px 0 8px rgba(0, 0, 0, 0.15);
    }

    .distance-sidebar.sidebar-visible {
        transform: translateX(0);
    }
}
</style>
