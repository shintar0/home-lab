<template>
    <div class="max-w-lg mx-auto space-y-4 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center gap-2">
            <router-link to="/chain/list" class="btn btn-ghost btn-sm">
                <span class="material-symbols-outlined">arrow_back</span>
            </router-link>
            <h1 class="text-2xl font-bold">チェーン店を追加</h1>
        </div>

        <div class="card bg-base-100 shadow border border-base-200">
            <div class="card-body space-y-3">
                <!-- 店名 -->
                <label class="w-full">
                    <div class="label block mb-1 py-1">
                        <span>店名 <span class="text-error">*</span></span>
                    </div>
                    <input v-model="form.name" type="text" class="input input-sm w-full"
                        placeholder="例: マクドナルド" />
                </label>

                <!-- アイコン -->
                <div class="w-full">
                    <div class="label block mb-1 py-1"><span>アイコン画像</span></div>
                    <div class="flex gap-2 items-center">
                        <label class="btn btn-sm btn-outline">
                            <span class="material-symbols-outlined text-sm">upload</span>
                            ファイルを選択
                            <input type="file" accept="image/*" class="hidden" @change="onIconFileChange" />
                        </label>
                        <button v-if="form.icon" type="button" class="btn btn-sm btn-ghost text-error"
                            @click="form.icon = null">
                            <span class="material-symbols-outlined text-sm">delete</span>削除
                        </button>
                    </div>
                    <!-- プレビュー -->
                    <div v-if="form.icon" class="mt-2 w-16 h-16 rounded-lg overflow-hidden bg-base-200">
                        <img :src="form.icon" alt="アイコンプレビュー" class="w-full h-full object-contain" />
                    </div>
                </div>

                <!-- タグ（オートコンプリート+NEW形式） -->
                <div class="w-full">
                    <div class="label block mb-1 py-1"><span>タグ</span></div>
                    <AutocompleteSelect :options="allTags" v-model="selectedTagObjects" :multiple="true"
                        placeholder="タグを検索または新規追加（例: ラーメン、ファストフード）..."
                        :onCreate="createTag" />
                </div>

                <!-- 保存ボタン -->
                <button class="btn btn-primary w-full" :disabled="!form.name || saving" @click="handleSave">
                    <span v-if="saving" class="loading loading-spinner loading-xs"></span>
                    追加
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";
import * as chainApi from "../../api/chain";
import type { ChainTag } from "../../../types/chain";

const router = useRouter();

const saving = ref(false);
const allTags = ref<ChainTag[]>([]);
const selectedTagObjects = ref<ChainTag[]>([]);

const form = reactive({
    name: "",
    icon: null as string | null,
});

// ---- タグ新規作成コールバック ----
async function createTag(name: string): Promise<ChainTag> {
    const created = await chainApi.createChainTag(name);
    allTags.value = [...allTags.value, created].sort((a, b) => a.name.localeCompare(b.name));
    return created;
}

// ---- アイコンファイル選択 ----
function onIconFileChange(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { form.icon = reader.result as string; };
    reader.readAsDataURL(file);
}

// ---- 保存 ----
async function handleSave() {
    if (!form.name) return;
    saving.value = true;
    try {
        await chainApi.createChainStore({
            name: form.name,
            icon: form.icon,
            tag_ids: selectedTagObjects.value.length > 0
                ? selectedTagObjects.value.map((t) => t.id)
                : null,
        });
        router.push("/chain/list");
    } finally {
        saving.value = false;
    }
}

// ---- ライフサイクル ----
onMounted(async () => {
    allTags.value = await chainApi.getChainTags();
});
</script>
