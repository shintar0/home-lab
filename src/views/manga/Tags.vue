<template>
    <TagManagePage back-to="/manga" :fetch-tags="mangaApi.getMangaTags"
        :create-tag="(name) => mangaApi.createMangaTag(name)" :delete-tag="(id) => mangaApi.deleteMangaTag(id)" />
</template>

<script setup lang="ts">
import TagManagePage from "../../components/TagManagePage.vue";
import * as mangaApi from "../../api/manga";
</script>
