<template>
    <dialog class="modal" open>
        <div class="modal-box max-w-sm">
            <!-- ヘッダー -->
            <div class="flex flex-col items-center gap-3 mb-6">
                <span class="material-symbols-outlined text-5xl text-warning">lock</span>
                <h3 class="font-bold text-lg">DEVELOPER ZONE</h3>
                <p class="text-sm text-base-content/60 text-center">
                    Shows developer content. Enter the password to unlock.
                </p>
            </div>

            <!-- エラーメッセージ -->
            <div v-if="errorMessage" class="alert alert-error mb-4 py-2 text-sm">
                <span class="material-symbols-outlined text-sm">error</span>
                {{ errorMessage }}
            </div>

            <!-- パスワード入力 -->
            <div class="space-y-3">
                <input ref="inputRef" v-model="password" type="password" placeholder="Enter password"
                    class="input w-full" :disabled="isLoading" @keyup.enter="handleVerify" />
                <button class="btn btn-warning w-full" :disabled="isLoading || password.length === 0"
                    @click="handleVerify">
                    <span v-if="isLoading" class="loading loading-spinner loading-sm" />
                    <template v-else>
                        <span class="material-symbols-outlined">lock_open</span>
                        Unlock
                    </template>
                </button>
            </div>

            <!-- キャンセルボタン -->
            <div class="modal-action mt-4 justify-center">
                <button class="btn btn-ghost btn-sm" @click="emit('cancel')">
                    Cancel
                </button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop">
            <button @click="emit('cancel')">close</button>
        </form>
    </dialog>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref } from "vue";
import * as commonApi from "../api/common.js";

const emit = defineEmits<{
    /** 認証成功（モードを返す） */
    success: [mode: "hidden" | "super_secret"];
    /** キャンセル */
    cancel: [];
}>();

const password = ref("");
const isLoading = ref(false);
const errorMessage = ref("");
const inputRef = ref<HTMLInputElement | null>(null);

/**
 * 入力されたパスワードを通常の隠しPWとスーパーシークレットPWの両方で試行する
 * 一致したほうのモードで success を emit する
 */
const handleVerify = async () => {
    if (password.value.length === 0) return;

    isLoading.value = true;
    errorMessage.value = "";

    try {
        // 両方のパスワードを並列で検証する
        const [hiddenResult, superSecretResult] = await Promise.all([
            commonApi.verifySettingsPassword(password.value),
            commonApi.verifySuperSecretPassword(password.value),
        ]);

        if (superSecretResult.match) {
            // スーパーシークレットパスワードが一致
            emit("success", "super_secret");
        } else if (hiddenResult.match) {
            // 通常のシークレットパスワードが一致
            emit("success", "hidden");
        } else {
            password.value = "";
            errorMessage.value = "パスワードが正しくありません";
        }
    } finally {
        isLoading.value = false;
        await nextTick();
        inputRef.value?.focus();
    }
};

onMounted(async () => {
    await nextTick();
    inputRef.value?.focus();
});
</script>
