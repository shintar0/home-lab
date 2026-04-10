<template>
    <HubLayout title="Movie" icon="movie" :items="items" gridCols="md:grid-cols-3" />
</template>

<script setup lang="ts">
import HubLayout, { type HubCardItem } from "../../components/HubLayout.vue";

const items: HubCardItem[] = [
    {
        to: "/movie/list",
        icon: "video_library",
        title: "一覧",
        description: "登録済み動画を閲覧",
    },
    {
        to: "/movie/upload",
        icon: "upload",
        title: "アップロード",
        description: "新しい動画を追加",
    },
    {
        to: "/movie/tags",
        icon: "label",
        title: "タグ管理",
        description: "タグの作成・削除",
    },
];
</script>
