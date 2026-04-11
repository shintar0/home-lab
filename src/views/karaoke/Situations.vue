<template>
    <TagManagePage back-to="/karaoke" :fetch-tags="karaokeApi.getKaraokeSituations"
        :create-tag="(name) => karaokeApi.createKaraokeSituation(name)"
        :delete-tag="(id) => karaokeApi.deleteKaraokeSituation(id)" />
</template>

<script setup lang="ts">
import TagManagePage from "../../components/TagManagePage.vue";
import * as karaokeApi from "../../api/karaoke";
</script>
