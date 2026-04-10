<template>
    <HubLayout title="Recipe" icon="restaurant" iconColor="text-accent" :items="items" />
</template>

<script setup lang="ts">
import HubLayout, { type HubCardItem } from "../../components/HubLayout.vue";

const items: HubCardItem[] = [
    {
        to: "/recipe/input",
        icon: "add_circle",
        title: "食事を記録",
        description: "今日の食事を記録する",
    },
    {
        to: "/recipe/history",
        icon: "history",
        title: "食事履歴",
        description: "過去の食事記録を確認",
    },
];
</script>
