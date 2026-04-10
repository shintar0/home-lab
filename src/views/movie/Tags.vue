<template>
    <TagManagePage back-to="/movie" :fetch-tags="movieApi.getMovieTags"
        :create-tag="(name) => movieApi.createMovieTag(name)" :delete-tag="(id) => movieApi.deleteMovieTag(id)" />
</template>

<script setup lang="ts">
import TagManagePage from "../../components/TagManagePage.vue";
import * as movieApi from "../../api/movie";
</script>
