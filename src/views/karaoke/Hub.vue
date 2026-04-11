<template>
    <HubLayout title="Karaoke" icon="mic" :items="items" />
</template>

<script setup lang="ts">
import HubLayout, { type HubCardItem } from "../../components/HubLayout.vue";

const items: HubCardItem[] = [
    {
        to: "/karaoke/list",
        icon: "queue_music",
        title: "一覧",
        description: "登録済み曲を閲覧",
    },
    {
        to: "/karaoke/add",
        icon: "add",
        title: "追加",
        description: "新しい曲を追加",
    },
    {
        to: "/karaoke/situations",
        icon: "label",
        title: "シーン管理",
        description: "シーンの作成・削除",
    },
];
</script>
