<template>
    <div class="max-w-lg mx-auto space-y-4 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-primary">share</span>
            <h1 class="text-xl font-bold">ブックマークに追加</h1>
        </div>

        <!-- ローディング -->
        <div v-if="loading" class="flex justify-center py-8">
            <span class="loading loading-spinner loading-lg text-primary"></span>
        </div>

        <template v-else>
            <!-- URLプレビュー -->
            <div class="card bg-base-100 shadow border border-base-200">
                <!-- サムネイル -->
                <figure v-if="meta.thumbnail_url" class="h-36 overflow-hidden rounded-t-2xl bg-base-200">
                    <img :src="meta.thumbnail_url" alt="サムネイル" class="w-full h-full object-cover"
                        @error="meta.thumbnail_url = null" />
                </figure>
                <div class="card-body p-4 gap-1">
                    <p class="text-xs text-primary truncate">{{ sharedUrl }}</p>
                </div>
            </div>

            <!-- タイトル編集 -->
            <label class="form-control w-full">
                <div class="label py-1">
                    <span class="label-text">名前</span>
                    <span class="label-text-alt text-base-content/50">自動取得・編集可</span>
                </div>
                <input v-model="meta.title" type="text" class="input input-bordered input-sm w-full"
                    placeholder="ページタイトル" />
            </label>

            <!-- サムネイルURL編集 -->
            <div class="form-control w-full">
                <div class="label py-1">
                    <span class="label-text">サムネイルURL</span>
                    <span class="label-text-alt text-base-content/50">自動取得・編集可</span>
                </div>
                <div class="flex gap-2">
                    <input v-model="meta.thumbnail_url" type="text" class="input input-bordered input-sm flex-1"
                        placeholder="https://example.com/image.jpg" />
                    <!-- 画像ファイルを選択してbase64変換 -->
                    <label class="btn btn-sm btn-outline" title="画像ファイルを選択">
                        <span class="material-symbols-outlined text-sm">upload</span>
                        <input type="file" accept="image/*" class="hidden" @change="onThumbnailFileChange" />
                    </label>
                </div>
            </div>

            <!-- タグ入力 -->
            <div class="form-control w-full">
                <div class="label py-1"><span class="label-text">タグ</span></div>
                <div class="flex flex-wrap gap-1 p-2 border border-base-300 rounded-lg min-h-9">
                    <span v-for="tag in tags" :key="tag" class="badge badge-outline badge-sm gap-1 cursor-pointer"
                        @click="removeTag(tag)">
                        {{ tag }}<span class="material-symbols-outlined text-xs">close</span>
                    </span>
                    <input v-model="tagInput" type="text"
                        class="input input-xs flex-1 min-w-20 border-none p-0 focus:outline-none"
                        placeholder="タグを入力してEnter" @keydown.enter.prevent="addTag" @keydown.comma.prevent="addTag" />
                </div>
                <div class="label py-0.5">
                    <span class="label-text-alt text-base-content/50">Enterまたはカンマで追加・タグをクリックで削除</span>
                </div>
            </div>

            <!-- 隠しブックマーク設定 -->
            <label class="flex items-center gap-3 cursor-pointer select-none">
                <input type="checkbox" v-model="hidden" class="checkbox checkbox-warning" />
                <div>
                    <span class="font-medium text-sm">隠しブックマークとして保存</span>
                    <p class="text-xs text-base-content/50">通常の一覧には表示されません</p>
                </div>
            </label>

            <!-- エラー表示 -->
            <div v-if="errorMsg" class="alert alert-error text-sm py-2">
                <span class="material-symbols-outlined text-base">error</span>
                {{ errorMsg }}
            </div>

            <!-- 保存ボタン -->
            <div class="flex gap-2 justify-end">
                <button class="btn btn-ghost btn-sm" @click="handleCancel">キャンセル</button>
                <button class="btn btn-primary btn-sm" :disabled="saving || !sharedUrl" @click="handleSave">
                    <span v-if="saving" class="loading loading-spinner loading-xs"></span>
                    <span v-else class="material-symbols-outlined text-sm">save</span>
                    保存する
                </button>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import * as bookmarkApi from "../../api/bookmark";

const route = useRoute();
const router = useRouter();

// Safari の Web Share Target は url / title / text の3フィールドを渡す
// url が空のとき text に URL が入る場合があるため、両方を考慮する
const sharedUrl = (route.query.url as string) || (route.query.text as string) || "";
const sharedTitle = (route.query.title as string) || "";

// OGPメタ情報
const meta = ref<{ title: string | null; thumbnail_url: string | null }>({
    title: null,
    thumbnail_url: null,
});

// タグ入力
const tags = ref<string[]>([]);
const tagInput = ref("");

// 隠しブックマーク設定（デフォルト: true）
const hidden = ref(true);

// ローディング・保存中・エラー
const loading = ref(true);
const saving = ref(false);
const errorMsg = ref<string | null>(null);

// ---- ライフサイクル ----
onMounted(async () => {
    if (!sharedUrl) {
        loading.value = false;
        return;
    }
    try {
        meta.value = await bookmarkApi.fetchMeta(sharedUrl);
    } catch {
        // メタ取得失敗は無視（URLのみで保存できる）
    } finally {
        loading.value = false;
    }
});

// ---- タグ操作 ----
function addTag() {
    const t = tagInput.value.trim().replace(/,$/, "");
    if (t && !tags.value.includes(t)) {
        tags.value.push(t);
    }
    tagInput.value = "";
}

function removeTag(tag: string) {
    tags.value = tags.value.filter((t) => t !== tag);
}

// ---- 保存 ----
async function handleSave() {
    if (!sharedUrl) return;
    saving.value = true;
    errorMsg.value = null;
    try {
        await bookmarkApi.createBookmark({
            url: sharedUrl,
            tags: tags.value.length > 0 ? tags.value : null,
            hidden: hidden.value,
            // iOSのWeb Share Target経由でページタイトルが渡された場合や
            // fetchMetaで取得済みの場合はそれを渡す（サーバー側のフォールバックとして利用）
            title: meta.value.title ?? (sharedTitle || null),
            thumbnail_url: meta.value.thumbnail_url ?? null,
        });
        // 保存後はブックマーク一覧へ遷移
        router.replace("/bookmark");
    } catch {
        errorMsg.value = "保存に失敗しました。もう一度お試しください。";
    } finally {
        saving.value = false;
    }
}

// ---- キャンセル ----
function handleCancel() {
    router.replace("/bookmark");
}

// ---- サムネイル画像ファイル選択 → base64変換 ----
function onThumbnailFileChange(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        meta.value.thumbnail_url = reader.result as string;
    };
    reader.readAsDataURL(file);
}
</script>
