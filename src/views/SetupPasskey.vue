<template>
    <div class="min-h-screen flex items-center justify-center bg-base-200">
        <div class="modal modal-open">
            <div class="modal-box max-w-sm">
                <!-- ヘッダー -->
                <div class="flex flex-col items-center gap-3 mb-6">
                    <span class="material-symbols-outlined text-5xl text-primary">passkey</span>
                    <h3 class="font-bold text-lg">初回パスキー設定</h3>
                    <p class="text-sm text-base-content/60 text-center">
                        パスキーが登録されていません。<br>
                        4桁の管理者番号を入力して最初のパスキーを登録してください。
                    </p>
                </div>

                <!-- エラーメッセージ -->
                <div v-if="errorMessage" class="alert alert-error mb-4 py-2 text-sm">
                    <span class="material-symbols-outlined text-sm">error</span>
                    {{ errorMessage }}
                </div>

                <!-- 成功メッセージ -->
                <div v-if="isSuccess" class="alert alert-success mb-4 py-2 text-sm">
                    <span class="material-symbols-outlined text-sm">check_circle</span>
                    パスキーの登録が完了しました。認証画面に移動します…
                </div>

                <form v-if="!isSuccess" @submit.prevent="handleSubmit">
                    <!-- 管理者番号入力 -->
                    <label class="form-control mb-4">
                        <div class="label">
                            <span class="label-text">管理者番号（4桁）</span>
                        </div>
                        <input v-model="adminCode" type="password" inputmode="numeric" maxlength="4" pattern="\d{4}"
                            placeholder="0000" class="input input-bordered w-full text-center tracking-widest text-lg"
                            :disabled="isLoading" required />
                    </label>

                    <!-- デバイス名入力 -->
                    <label class="form-control mb-6">
                        <div class="label">
                            <span class="label-text">デバイス名（任意）</span>
                        </div>
                        <input v-model="deviceName" type="text" maxlength="50" placeholder="例: iPhone 15"
                            class="input input-bordered w-full" :disabled="isLoading" />
                    </label>

                    <!-- 登録ボタン -->
                    <button type="submit" class="btn btn-primary w-full gap-2"
                        :disabled="isLoading || adminCode.length !== 4">
                        <span v-if="isLoading" class="loading loading-spinner loading-sm" />
                        <template v-else>
                            <span class="material-symbols-outlined">passkey</span>
                            パスキーを登録する
                        </template>
                    </button>
                </form>
            </div>
            <div class="modal-backdrop" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import * as authApi from "../api/authentication.js";

const router = useRouter();

const adminCode = ref("");
const deviceName = ref("デバイス");
const isLoading = ref(false);
const errorMessage = ref("");
const isSuccess = ref(false);

/** 管理者番号を検証してパスキーを登録する */
const handleSubmit = async () => {
    isLoading.value = true;
    errorMessage.value = "";

    try {
        await authApi.registerInitialPasskey(adminCode.value, deviceName.value || "デバイス");
        isSuccess.value = true;
        // 登録完了後は認証画面へ遷移してパスキー認証を促す
        setTimeout(() => {
            router.replace("/authentication");
        }, 1500);
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (message.includes("管理者番号") || message.includes("Unauthorized") || message.includes("401")) {
            errorMessage.value = "管理者番号が正しくありません。";
        } else if (message.includes("cancelled") || message.includes("NotAllowedError")) {
            errorMessage.value = "パスキー登録がキャンセルされました。もう一度お試しください。";
        } else {
            errorMessage.value = "登録に失敗しました。もう一度お試しください。";
        }
    } finally {
        isLoading.value = false;
    }
};
</script>
