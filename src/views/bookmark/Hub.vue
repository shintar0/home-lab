<template>
    <HubLayout title="Bookmark" icon="bookmark" :items="items" gridCols="md:grid-cols-3" />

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
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import HubLayout, { type HubCardItem } from "../../components/HubLayout.vue";
import * as bookmarkApi from "../../api/bookmark";
import type { BookmarkTag } from "../../../types/bookmark";

const allTags = ref<BookmarkTag[]>([]);
const tagManageModalRef = ref<HTMLDialogElement | null>(null);
const newTagName = ref("");
const tagSaving = ref(false);

const fetchTags = async () => {
    allTags.value = await bookmarkApi.getBookmarkTags();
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
        const created = await bookmarkApi.createBookmarkTag(newTagName.value.trim());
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
        await bookmarkApi.deleteBookmarkTag(tagId);
        allTags.value = allTags.value.filter((t) => t.id !== tagId);
    } finally {
        tagSaving.value = false;
    }
};

const items: HubCardItem[] = [
    {
        to: "/bookmark/list",
        icon: "bookmarks",
        title: "一覧",
        description: "登録済みブックマークを閲覧",
    },
    {
        to: "/bookmark/add",
        icon: "add_link",
        title: "追加",
        description: "新しいブックマークを追加",
    },
    {
        icon: "label",
        title: "タグ管理",
        description: "タグの作成・削除",
        onClick: openTagManageModal,
    },
];

onMounted(async () => {
    await fetchTags();
});
</script>
