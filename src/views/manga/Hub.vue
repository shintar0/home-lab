<template>
    <HubLayout title="Manga" icon="auto_stories" :items="items" gridCols="md:grid-cols-3" />
</template>

<script setup lang="ts">
import HubLayout, { type HubCardItem } from "../../components/HubLayout.vue";

const items: HubCardItem[] = [
    {
        to: "/manga/list",
        icon: "library_books",
        title: "一覧",
        description: "登録済み漫画を閲覧",
    },
    {
        to: "/manga/upload",
        icon: "upload",
        title: "アップロード",
        description: "新しい漫画を追加",
    },
    {
        to: "/manga/tags",
        icon: "label",
        title: "タグ管理",
        description: "タグの作成・削除",
    },
    {
        to: "/manga/books",
        icon: "book",
        title: "単行本管理",
        description: "作者・サークル・表紙の管理",
    },
];
</script>
