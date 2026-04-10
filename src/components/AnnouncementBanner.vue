<template>
  <div v-if="announcements.length > 0" class="flex flex-col gap-2 px-4 pt-4">
    <div v-for="announcement in announcements" :key="announcement.id" :class="alertClass(announcement.level)"
      role="alert">
      <span class="material-symbols-outlined text-base" aria-hidden="true">{{ levelIcon(announcement.level) }}</span>
      <span>{{ announcement.message }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import type { Announcement, AnnouncementLevel } from "../../types/common.js";
import { fetchAnnouncements } from "../api/common.js";

const ALERT_VARIANTS: Record<AnnouncementLevel, string> = {
  info: "alert-info",
  warning: "alert-warning",
  error: "alert-error",
  success: "alert-success",
};

const LEVEL_ICONS: Record<AnnouncementLevel, string> = {
  info: "info",
  warning: "warning",
  error: "error",
  success: "check_circle",
};

const announcements = ref<Announcement[]>([]);

const alertClass = (level: AnnouncementLevel): string =>
  `alert ${ALERT_VARIANTS[level]}`;

const levelIcon = (level: AnnouncementLevel): string => LEVEL_ICONS[level];

onMounted(async () => {
  try {
    announcements.value = await fetchAnnouncements();
  } catch {
    // アナウンス取得失敗時は表示しない（サイレント）
  }
});
</script>
