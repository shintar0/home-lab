<template>
  <div class="drawer lg:drawer-open">
    <input id="my-drawer" type="checkbox" class="drawer-toggle" />
    <div class="drawer-content flex flex-col min-h-screen bg-base-200">
      <!-- Navbar (Mobile only) -->
      <div class="w-full navbar bg-base-100 shadow-sm lg:hidden">
        <div class="flex-none">
          <label for="my-drawer" aria-label="open sidebar" class="btn btn-square btn-ghost">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
              class="inline-block w-6 h-6 stroke-current">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
            </svg>
          </label>
        </div>
        <div class="flex-1 px-2 mx-2 text-xl font-bold">
          <router-link to="/">Homelab</router-link>
        </div>
      </div>

      <!-- アナウンスバナー -->
      <AnnouncementBanner />

      <!-- Page content -->
      <main class="flex-1 p-4">
        <div class="container mx-auto max-w-7xl">
          <router-view />
        </div>
      </main>
    </div>

    <div class="drawer-side z-20">
      <label for="my-drawer" aria-label="close sidebar" class="drawer-overlay"></label>
      <ul class="menu p-4 w-80 min-h-full bg-base-100 text-base-content">
        <!-- Sidebar content -->
        <li class="mb-4 text-2xl font-bold hidden lg:block">
          <router-link to="/">Homelab</router-link>
        </li>

        <li><router-link to="/" active-class="active">Home</router-link></li>
        <li><router-link to="/anniversary" active-class="active">Anniversary</router-link></li>
        <li><router-link to="/bookmark" active-class="active">Bookmark</router-link></li>
        <li><router-link to="/chain" active-class="active">Chain</router-link></li>
        <li><router-link to="/golf" active-class="active">Golf</router-link></li>
        <li><router-link to="/growth" active-class="active">Growth</router-link></li>
        <li><router-link to="/karaoke" active-class="active">Karaoke</router-link></li>
        <li><router-link to="/mahjong" active-class="active">Mahjong</router-link></li>
        <li><router-link to="/mail" active-class="active">Mail</router-link></li>
        <li><router-link to="/manga" active-class="active">Manga</router-link></li>
        <li><router-link to="/money" active-class="active">Money</router-link></li>
        <li><router-link to="/movie" active-class="active">Movie</router-link></li>
        <li><router-link to="/password" active-class="active">Password</router-link></li>
        <li><router-link to="/recipe" active-class="active">Recipe</router-link></li>
        <li><router-link to="/spot" active-class="active">Spot</router-link></li>

        <div class="divider"></div>

        <li><router-link to="/settings" active-class="active">Settings</router-link></li>
        <li><router-link to="/documentation" active-class="active">Documentation</router-link></li>
      </ul>
    </div>
  </div>

  <!-- グローバル API エラーダイアログ -->
  <dialog ref="errorDialogRef" class="modal">
    <div class="modal-box max-w-lg">
      <h3 class="font-bold text-lg text-error flex items-center gap-2">
        <span class="material-symbols-outlined">error</span>
        エラー {{ apiError?.status }}
      </h3>
      <p class="py-4 whitespace-pre-wrap break-all font-mono text-sm">{{ apiError?.message }}</p>
      <div class="modal-action">
        <button class="btn" @click="errorDialogRef?.close()">OK</button>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop">
      <button>close</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import AnnouncementBanner from "./components/AnnouncementBanner.vue";
import { useTheme } from "./utils/useTheme.js";

const router = useRouter();
const { loadAndApplyTheme } = useTheme();

// グローバル API エラーダイアログ
const errorDialogRef = ref<HTMLDialogElement | null>(null);
const apiError = ref<{ status: number; message: string } | null>(null);

const handleApiError = (e: Event) => {
  const { status, message } = (e as CustomEvent<{ status: number; message: string }>).detail;
  apiError.value = { status, message };
  errorDialogRef.value?.showModal();
};

// 認証済みで初回ロードされたタイミングでテーマを適用する
//（Settings.vue を開かなくても保存済テーマが反映される）
onMounted(() => {
  loadAndApplyTheme();
  window.addEventListener("api-error", handleApiError);
});

onUnmounted(() => {
  window.removeEventListener("api-error", handleApiError);
});

// モバイルでサイドバーのリンクをタップした後にドロワーを閉じる
// lg ブレークポイント（1024px）以上はすでに常時表示なので何もしない
router.afterEach(() => {
  if (window.innerWidth < 1024) {
    const drawer = document.getElementById("my-drawer") as HTMLInputElement | null;
    if (drawer) drawer.checked = false;
  }
});
</script>
