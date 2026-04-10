<template>
  <div v-if="announcements.length > 0" class="flex flex-col gap-2 px-4 pt-4">
    <div v-for="announcement in announcements" :key="announcement.id" :class="alertClass(announcement.level)"
      role="alert">
      <span class="material-symbols-outlined text-base">{{ levelIcon(announcement.level) }}</span>
      <span>{{ announcement.message }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import type { Announcement, AnnouncementLevel } from "../../types/common.js";
import { fetchAnnouncements } from "../api/common.js";

const announcements = ref<Announcement[]>([]);

const alertClass = (level: AnnouncementLevel): string => {
  const base = "alert";
  const variants: Record<AnnouncementLevel, string> = {
    info: "alert-info",
    warning: "alert-warning",
    error: "alert-error",
    success: "alert-success",
  };
  return `${base} ${variants[level]}`;
};

const levelIcon = (level: AnnouncementLevel): string => {
  const icons: Record<AnnouncementLevel, string> = {
    info: "info",
    warning: "warning",
    error: "error",
    success: "check_circle",
  };
  return icons[level];
};

onMounted(async () => {
  try {
    announcements.value = await fetchAnnouncements();
  } catch {
    // アナウンス取得失敗時は表示しない（サイレント）
  }
});
</script>
