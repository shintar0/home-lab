<template>
    <div v-if="modelValue" class="relative rounded-lg overflow-hidden h-28 bg-base-200">
        <img :src="modelValue" alt="サムネイル" class="w-full h-full object-contain"
            @error="handleRemove" />
        <button type="button" class="absolute top-1 right-1 btn btn-xs btn-circle btn-ghost bg-base-100/80"
            aria-label="削除" @click="handleRemove">
            <span class="material-symbols-outlined text-sm">close</span>
        </button>
    </div>
</template>

<script setup lang="ts">
defineProps<{
    modelValue: string | null;
}>();

const emit = defineEmits<{
    "update:modelValue": [value: string | null];
}>();

function handleRemove() {
    emit("update:modelValue", null);
}
</script>
