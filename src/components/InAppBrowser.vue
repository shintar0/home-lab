<template>
    <dialog ref="dialogRef" class="modal" @close="emit('close')">
        <div class="modal-box w-full max-w-3xl h-[92dvh] flex flex-col p-0 overflow-hidden rounded-2xl">
            <!-- ヘッダー -->
            <div class="flex items-center gap-2 px-3 py-2 bg-base-200 border-b border-base-300 shrink-0">
                <!-- 読み込み中インジケータ -->
                <span v-if="loading" class="loading loading-spinner loading-xs text-primary"></span>
                <span v-else class="material-symbols-outlined text-sm text-base-content/50">language</span>
                <span class="text-xs text-base-content/60 truncate flex-1">{{ url }}</span>
                <!-- Safariで開くフォールバック -->
                <a :href="url" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-xs gap-1"
                    title="外部ブラウザで開く">
                    <span class="material-symbols-outlined text-sm">open_in_new</span>
                </a>
                <form method="dialog">
                    <button class="btn btn-ghost btn-xs btn-circle">
                        <span class="material-symbols-outlined text-sm">close</span>
                    </button>
                </form>
            </div>

            <!-- ブロック時の案内 -->
            <div v-if="blocked"
                class="flex flex-col items-center justify-center flex-1 gap-4 text-center px-6 text-base-content/60">
                <span class="material-symbols-outlined text-5xl">block</span>
                <p class="text-sm">このサイトはアプリ内では表示できません</p>
                <a :href="url" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm gap-1">
                    <span class="material-symbols-outlined text-sm">open_in_new</span>
                    外部ブラウザで開く
                </a>
            </div>

            <!-- iframe -->
            <iframe v-show="!blocked" :src="url" class="flex-1 w-full border-none" referrerpolicy="no-referrer"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                @load="onLoad" @error="onError" />
        </div>
        <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";

defineProps<{ url: string }>();
const emit = defineEmits<{ close: [] }>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const loading = ref(true);
const blocked = ref(false);

function onLoad() {
    loading.value = false;
    // iframe の contentDocument が null か空（X-Frame-Options ブロック）かをチェック
    try {
        const doc = dialogRef.value?.querySelector("iframe")?.contentDocument;
        if (doc && doc.body && doc.body.innerHTML === "") {
            blocked.value = true;
        }
    } catch {
        // cross-origin アクセスエラー → ブロックされていないケースが多い（正常にロードされている）
        blocked.value = false;
    }
}

function onError() {
    loading.value = false;
    blocked.value = true;
}

onMounted(() => {
    dialogRef.value?.showModal();
});
</script>
