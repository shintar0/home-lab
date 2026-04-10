<template>
    <HubLayout title="Bookmark" icon="bookmark" :items="items" gridCols="md:grid-cols-3" />
</template>

<script setup lang="ts">
import HubLayout, { type HubCardItem } from "../../components/HubLayout.vue";

const items: HubCardItem[] = [
    {
        to: "/bookmark/list",
        icon: "bookmarks",
        title: "一覧",
        description: "登録済みブックマークを閲覧",
    },
    {
        to: "/bookmark/add",
        icon: "add_link",
        title: "追加",
        description: "新しいブックマークを追加",
    },
    {
        to: "/bookmark/tags",
        icon: "label",
        title: "タグ管理",
        description: "タグの作成・削除",
    },
];
</script>
