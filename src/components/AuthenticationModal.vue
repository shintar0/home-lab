<template>
    <dialog class="modal" open>
        <div class="modal-box max-w-sm">
            <!-- ヘッダー -->
            <div class="flex flex-col items-center gap-3 mb-6">
                <span class="material-symbols-outlined text-5xl text-primary">face</span>
                <h3 class="font-bold text-lg">顔認証が必要です</h3>
                <p class="text-sm text-base-content/60 text-center">
                    サイトにアクセスするには顔認証（Face ID）が必要です
                </p>
            </div>

            <!-- エラーメッセージ -->
            <div v-if="errorMessage" class="alert alert-error mb-4 py-2 text-sm">
                <span class="material-symbols-outlined text-sm">error</span>
                {{ errorMessage }}
            </div>

            <!-- 顔認証ボタン -->
            <button class="btn btn-primary w-full gap-2" :disabled="isLoading" @click="handleBiometricAuth">
                <span v-if="isLoading" class="loading loading-spinner loading-sm" />
                <template v-else>
                    <span class="material-symbols-outlined">face</span>
                    Face ID / 生体認証
                </template>
            </button>
        </div>
        <div class="modal-backdrop" />
    </dialog>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import * as authApi from "../api/authentication.js";
import { useAuthentication } from "../utils/useAuthentication.js";

const emit = defineEmits<{
    /** 認証成功 */
    success: [];
}>();

const { saveSession } = useAuthentication();

const isLoading = ref(false);
const errorMessage = ref("");

/** 生体認証（Face ID / Touch ID）で認証 */
const handleBiometricAuth = async () => {
    isLoading.value = true;
    errorMessage.value = "";

    try {
        const { sessionToken } = await authApi.authenticateWithPasskey();
        saveSession(sessionToken);
        emit("success");
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (message.includes("HTTPS または localhost")) {
            errorMessage.value = "このURLではパスキー認証できません。HTTPSのURLで開くか、localhostからアクセスしてください。";
        } else if (message.includes("対応していません")) {
            errorMessage.value = "このブラウザはパスキーに対応していません。別ブラウザでお試しください。";
        } else
            if (
                message.includes("cancelled") ||
                message.includes("NotAllowedError") ||
                message.includes("The operation either timed out")
            ) {
                errorMessage.value = "認証がキャンセルされました。もう一度お試しください。";
            } else {
                errorMessage.value = "顔認証に失敗しました。もう一度お試しください。";
            }
    } finally {
        isLoading.value = false;
    }
};

/** マウント時に自動で生体認証ダイアログを開く */
onMounted(() => {
    handleBiometricAuth();
});
</script>
