<template>
    <div class="min-h-screen flex items-center justify-center bg-base-200">
        <!-- パスキー存在確認中はローディング表示 -->
        <span v-if="isChecking" class="loading loading-spinner loading-lg text-primary" />
        <!-- パスキーが存在する場合のみ認証モーダルを表示 -->
        <AuthenticationModal v-else @success="handleSuccess" />
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import * as authApi from "../api/authentication.js";
import AuthenticationModal from "../components/AuthenticationModal.vue";

const router = useRouter();

const isChecking = ref(true);

/** 認証成功後: リダイレクト先 or ホームへ */
const handleSuccess = () => {
    const redirect = new URLSearchParams(window.location.search).get("redirect");
    router.replace(redirect ?? "/");
};

/** マウント時にパスキー存在確認を行い、未登録なら初回セットアップへ */
onMounted(async () => {
    try {
        const { exists } = await authApi.fetchPasskeyExists();
        if (!exists) {
            // パスキーが1件もなければ初回セットアップ画面へ
            router.replace("/setup");
            return;
        }
    } catch {
        // ネットワークエラー等は無視してモーダルを表示する
    } finally {
        isChecking.value = false;
    }
});
</script>
