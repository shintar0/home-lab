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

                <!-- ドメイン（Favicon取得用） -->
                <label class="w-full">
                    <div class="label block mb-1 py-1"><span>ドメイン（Favicon表示用）</span></div>
                    <input v-model="form.domain" type="text" class="input input-sm w-full"
                        placeholder="例: www.mcdonalds.com" />
                    <!-- プレビュー -->
                    <div v-if="faviconUrl" class="mt-2 w-10 h-10 rounded-lg overflow-hidden bg-base-200 flex items-center justify-center">
                        <img v-if="!faviconHasError" :src="faviconUrl" alt="Faviconプレビュー" class="w-full h-full object-contain"
                            @error="faviconHasError = true" />
                        <span v-else class="material-symbols-outlined text-base-content/30">store</span>
                    </div>
                </label>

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
import { computed, onMounted, reactive, ref, watch } from "vue";
import { RouterLink, useRouter } from "vue-router";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";
import * as chainApi from "../../api/chain";
import { getFaviconUrl } from "../../utils/favicon";
import type { ChainTag } from "../../../types/chain";

const router = useRouter();

const saving = ref(false);
const allTags = ref<ChainTag[]>([]);
const selectedTagObjects = ref<ChainTag[]>([]);
const faviconHasError = ref(false);

const form = reactive({
    name: "",
    domain: null as string | null,
});

// ドメインが変わったらエラー状態をリセット
watch(() => form.domain, () => {
    faviconHasError.value = false;
});

// Google Favicon APIのURL
const faviconUrl = computed(() =>
    form.domain ? getFaviconUrl(form.domain.trim()) : null
);

// ---- タグ新規作成コールバック ----
async function createTag(name: string): Promise<ChainTag> {
    const created = await chainApi.createChainTag(name);
    allTags.value = [...allTags.value, created].sort((a, b) => a.name.localeCompare(b.name));
    return created;
}

// ---- 保存 ----
async function handleSave() {
    if (!form.name) return;
    saving.value = true;
    try {
        await chainApi.createChainStore({
            name: form.name,
            domain: form.domain || null,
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
