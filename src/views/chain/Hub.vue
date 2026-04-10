<template>
    <HubLayout title="チェーン店" icon="store" :items="items" />
</template>

<script setup lang="ts">
import HubLayout, { type HubCardItem } from "../../components/HubLayout.vue";

const items: HubCardItem[] = [
    {
        to: "/chain/list",
        icon: "storefront",
        title: "一覧",
        description: "登録済みチェーン店を閲覧",
    },
    {
        to: "/chain/add",
        icon: "add_business",
        title: "追加",
        description: "新しいチェーン店を登録",
    },
];
</script>
