<template>
    <!-- ピン先端ではなく白い円の中心が座標に重なるよう translate(-50%, -43%) で配置 -->
    <div
        style="width:36px; height:42px; position:relative; transform: translate(-50%, -43%); filter: drop-shadow(0 2px 4px rgba(0,0,0,0.35));">
        <svg viewBox="0 0 36 42" :fill="color" xmlns="http://www.w3.org/2000/svg" width="36" height="42"
            style="display:block;">
            <path d="M18 0C8.06 0 0 8.06 0 18c0 13.5 18 24 18 24S36 31.5 36 18C36 8.06 27.94 0 18 0z" />
            <circle cx="18" cy="18" r="10" fill="white" opacity="0.9" />
        </svg>
        <!-- アイコンは白い円の中心（top:18px）に正確に揃える -->
        <span class="material-symbols-outlined"
            :style="{ position: 'absolute', top: '18px', left: '50%', transform: 'translate(-50%, -50%)', fontSize: '16px', color: color, fontVariationSettings: '\'FILL\' 1' }">{{
                icon }}</span>
    </div>
</template>

<script setup lang="ts">
defineProps<{
    color: string;
    icon: string;
}>();
</script>
