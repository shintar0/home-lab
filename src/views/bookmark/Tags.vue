<template>
    <TagManagePage back-to="/bookmark" :fetch-tags="bookmarkApi.getBookmarkTags"
        :create-tag="(name) => bookmarkApi.createBookmarkTag(name)"
        :delete-tag="(id) => bookmarkApi.deleteBookmarkTag(id)" />
</template>

<script setup lang="ts">
import TagManagePage from "../../components/TagManagePage.vue";
import * as bookmarkApi from "../../api/bookmark";
</script>
