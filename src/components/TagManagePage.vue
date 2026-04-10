<template>
    <div class="space-y-6 pb-20">
        <!-- ヘッダー -->
        <div class="flex justify-between items-center">
            <div class="flex items-center gap-2">
                <router-link :to="backTo" class="btn btn-ghost btn-sm btn-square">
                    <span class="material-symbols-outlined">arrow_back</span>
                </router-link>
                <h1 class="text-2xl font-bold">タグ管理</h1>
            </div>
        </div>

        <!-- 新規作成フォーム -->
        <div class="flex gap-2">
            <input v-model="newTagName" type="text" placeholder="新しいタグ名" class="input flex-1"
                @keydown.enter="executeCreateTag" />
            <button class="btn btn-primary" :disabled="!newTagName.trim() || saving" @click="executeCreateTag">
                <span v-if="saving" class="loading loading-spinner loading-sm"></span>
                追加
            </button>
        </div>

        <!-- タグ一覧 -->
        <div v-if="loading" class="flex justify-center p-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <div v-else-if="tags.length === 0" class="text-center text-base-content/50 py-12">
            タグがありません
        </div>

        <div v-else class="space-y-2">
            <div v-for="tag in tags" :key="tag.id" class="card bg-base-100 shadow border border-base-200">
                <div class="card-body p-4 flex-row items-center gap-4">
                    <span class="material-symbols-outlined text-base-content/40">label</span>
                    <span class="flex-1 font-medium">{{ tag.name }}</span>
                    <button class="btn btn-ghost btn-xs text-error" :disabled="saving"
                        @click="executeDeleteTag(tag.id)">
                        <span class="material-symbols-outlined text-sm">delete</span>
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";

type Tag = { id: number; name: string };

const props = defineProps<{
    /** 戻り先のルートパス */
    backTo: string;
    /** タグ一覧を取得する関数 */
    fetchTags: () => Promise<Tag[]>;
    /** タグを新規作成する関数 */
    createTag: (name: string) => Promise<Tag>;
    /** タグを削除する関数 */
    deleteTag: (id: number) => Promise<void>;
}>();

const loading = ref(true);
const saving = ref(false);
const tags = ref<Tag[]>([]);
const newTagName = ref("");

const executeCreateTag = async () => {
    if (!newTagName.value.trim() || saving.value) return;
    saving.value = true;
    try {
        const created = await props.createTag(newTagName.value.trim());
        tags.value = [...tags.value, created].sort((a, b) => a.name.localeCompare(b.name));
        newTagName.value = "";
    } catch (e) {
        console.error(e);
    } finally {
        saving.value = false;
    }
};

const executeDeleteTag = async (tagId: number) => {
    if (saving.value) return;
    saving.value = true;
    try {
        await props.deleteTag(tagId);
        tags.value = tags.value.filter((t) => t.id !== tagId);
    } catch (e) {
        console.error(e);
    } finally {
        saving.value = false;
    }
};

onMounted(async () => {
    try {
        tags.value = await props.fetchTags();
    } finally {
        loading.value = false;
    }
});
</script>
