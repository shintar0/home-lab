<template>
    <HubLayout title="Mail" icon="mail" :items="items" />
</template>

<script setup lang="ts">
import HubLayout, { type HubCardItem } from "../../components/HubLayout.vue";

const items: HubCardItem[] = [
    {
        to: "/mail/blacklist",
        icon: "block",
        title: "Blacklist",
        description: "通知をスキップするメールアドレスを管理",
    },
    {
        to: "/mail/subject-filter",
        icon: "filter_alt",
        title: "Subject Filter",
        description: "通知をスキップする件名キーワードを管理",
    },
];
</script>
