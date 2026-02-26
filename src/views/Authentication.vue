<template>
    <div class="min-h-screen flex items-center justify-center bg-base-200">
        <AuthenticationModal :feature-name="featureName" @success="handleSuccess" @cancel="handleCancel" />
    </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import AuthenticationModal from "../components/AuthenticationModal.vue";

const route = useRoute();
const router = useRouter();

/** 認証対象機能の表示名 */
const featureName = (route.query.feature as string | undefined) ?? "この機能";

/** 認証成功後のリダイレクト先 */
const redirectPath = (route.query.redirect as string | undefined) ?? "/";

/** 認証成功 → リダイレクト */
const handleSuccess = () => {
    router.replace(redirectPath);
};

/** キャンセル → ホームへ */
const handleCancel = () => {
    router.replace("/");
};
</script>
