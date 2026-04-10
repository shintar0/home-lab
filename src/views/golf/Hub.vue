<template>
    <HubLayout title="Golf" icon="sports_golf" iconColor="" :items="items" gridCols="md:grid-cols-3" />
</template>

<script setup lang="ts">
import HubLayout, { type HubCardItem } from "../../components/HubLayout.vue";

const items: HubCardItem[] = [
    {
        to: "/golf/input",
        icon: "add",
        title: "New Round",
        description: "新しいラウンドを記録",
    },
    {
        to: "/golf/scores",
        icon: "history",
        title: "History",
        description: "スコア履歴",
    },
    {
        to: "/golf/map",
        icon: "map",
        title: "Map",
        description: "コースマップ",
    },
    {
        to: "/golf/my-clubs",
        icon: "golf_course",
        title: "My Clubs",
        description: "クラブ管理",
    },
    {
        to: "/golf/companions",
        icon: "group",
        title: "Companions",
        description: "同伴者管理",
    },
    {
        to: "/golf/analytics",
        icon: "analytics",
        title: "Analytics",
        description: "スタッツ分析",
    },
    {
        to: "/golf/achievements",
        icon: "emoji_events",
        title: "Achievements",
        description: "実績のロードマップ",
    },
];
</script>
