<template>
    <div class="modal modal-open">
        <div class="modal-box max-w-sm">
            <!-- ヘッダー -->
            <div class="flex flex-col items-center gap-3 mb-6">
                <span class="material-symbols-outlined text-5xl text-primary">
                    {{ showPinInput ? "pin" : "face" }}
                </span>
                <h3 class="font-bold text-lg">認証が必要です</h3>
                <p class="text-sm text-base-content/60 text-center">
                    {{ featureName }} へのアクセスには認証が必要です
                </p>
            </div>

            <!-- エラーメッセージ -->
            <div v-if="errorMessage" class="alert alert-error mb-4 py-2 text-sm">
                <span class="material-symbols-outlined text-sm">error</span>
                {{ errorMessage }}
            </div>

            <!-- PIN 入力フォーム -->
            <div v-if="showPinInput" class="space-y-4">
                <div class="form-control">
                    <label class="label">
                        <span class="label-text">PIN コード（4〜8 桁）</span>
                    </label>
                    <input ref="pinInputRef" v-model="pinValue" type="password" inputmode="numeric" maxlength="8"
                        pattern="\d*" placeholder="••••"
                        class="input input-bordered text-center text-2xl tracking-widest" :disabled="isLoading"
                        @keyup.enter="handlePinVerify" />
                </div>
                <button class="btn btn-primary w-full" :disabled="isLoading || pinValue.length < 4"
                    @click="handlePinVerify">
                    <span v-if="isLoading" class="loading loading-spinner loading-sm" />
                    <span v-else>確認</span>
                </button>

                <!-- 生体認証に戻るボタン（パスキー登録済みの場合） -->
                <button v-if="canUseBiometrics" class="btn btn-ghost btn-sm w-full" :disabled="isLoading"
                    @click="handleBiometricAuth">
                    <span class="material-symbols-outlined text-sm">face</span>
                    生体認証で認証
                </button>
            </div>

            <!-- 生体認証ボタン（デフォルト表示） -->
            <div v-else class="space-y-3">
                <button class="btn btn-primary w-full gap-2" :disabled="isLoading" @click="handleBiometricAuth">
                    <span v-if="isLoading" class="loading loading-spinner loading-sm" />
                    <template v-else>
                        <span class="material-symbols-outlined">face</span>
                        Face ID / 生体認証
                    </template>
                </button>

                <!-- PIN フォールバック -->
                <button class="btn btn-ghost btn-sm w-full" :disabled="isLoading" @click="switchToPinInput">
                    <span class="material-symbols-outlined text-sm">pin</span>
                    PIN コードで認証
                </button>
            </div>

            <!-- キャンセルボタン -->
            <div class="modal-action mt-4 justify-center">
                <button class="btn btn-ghost btn-sm" @click="handleCancel">
                    キャンセル
                </button>
            </div>
        </div>
        <div class="modal-backdrop" @click="handleCancel" />
    </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref } from "vue";
import * as authApi from "../api/authentication.js";
import { useAuthentication } from "../utils/useAuthentication.js";

const props = defineProps<{
    /** 認証が必要な機能の名前（例: "家計簿"） */
    featureName: string;
}>();

const emit = defineEmits<{
    /** 認証成功 */
    success: [];
    /** キャンセル */
    cancel: [];
}>();

const { saveSession } = useAuthentication();

const showPinInput = ref(false);
const canUseBiometrics = ref(false);
const pinValue = ref("");
const isLoading = ref(false);
const errorMessage = ref("");
const pinInputRef = ref<HTMLInputElement | null>(null);

/** エラーメッセージをセットしてローディングを解除 */
const setError = (message: string) => {
    errorMessage.value = message;
    isLoading.value = false;
};

/** 生体認証（Face ID / Touch ID）で認証 */
const handleBiometricAuth = async () => {
    isLoading.value = true;
    errorMessage.value = "";

    try {
        const { sessionToken } = await authApi.authenticateWithPasskey();
        saveSession(sessionToken);
        emit("success");
    } catch (err) {
        // ユーザーがキャンセルした場合のエラーメッセージは表示しない
        const message = err instanceof Error ? err.message : String(err);
        if (
            message.includes("cancelled") ||
            message.includes("NotAllowedError") ||
            message.includes("The operation either timed out")
        ) {
            setError("認証がキャンセルされました。PIN で認証してください。");
        } else {
            setError("生体認証に失敗しました。PIN で認証してください。");
        }
        // 自動的に PIN 入力へ切り替え
        switchToPinInput();
    }
};

/** PIN で認証 */
const handlePinVerify = async () => {
    if (pinValue.value.length < 4) return;

    isLoading.value = true;
    errorMessage.value = "";

    try {
        const { sessionToken } = await authApi.authenticateWithPIN(pinValue.value);
        saveSession(sessionToken);
        emit("success");
    } catch {
        pinValue.value = "";
        setError("PIN が正しくありません");
    }
};

/** PIN 入力フォームに切り替え */
const switchToPinInput = () => {
    showPinInput.value = true;
    nextTick(() => {
        pinInputRef.value?.focus();
    });
};

/** キャンセル */
const handleCancel = () => {
    emit("cancel");
};

/** マウント時にパスキーが登録済みなら自動で生体認証を試みる */
onMounted(async () => {
    try {
        const passkeys = await authApi.fetchPasskeys();
        canUseBiometrics.value = passkeys.length > 0;

        if (passkeys.length > 0) {
            // パスキーが登録済みなら自動で生体認証ダイアログを出す
            await handleBiometricAuth();
        } else {
            // 未登録なら直接 PIN 入力へ
            switchToPinInput();
        }
    } catch {
        // API エラーの場合は PIN 入力へフォールバック
        switchToPinInput();
    }
});
</script>
