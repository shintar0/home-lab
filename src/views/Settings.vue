<template>
  <div class="space-y-4 pb-20">
    <h2 class="text-2xl font-bold">Settings</h2>

    <div class="card bg-base-100 shadow-xl">
      <div class="card-body">
        <h3 class="card-title">Theme Settings</h3>
        <div class="form-control">
          <label class="label">
            <span class="label-text">Select Color Theme</span>
          </label>
          <select v-model="selectedTheme" @change="changeTheme" class="select select-bordered">
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="cupcake">Cupcake</option>
            <option value="bumblebee">Bumblebee</option>
            <option value="emerald">Emerald</option>
            <option value="corporate">Corporate</option>
            <option value="synthwave">Synthwave</option>
            <option value="retro">Retro</option>
            <option value="cyberpunk">Cyberpunk</option>
            <option value="valentine">Valentine</option>
            <option value="halloween">Halloween</option>
            <option value="garden">Garden</option>
            <option value="forest">Forest</option>
            <option value="aqua">Aqua</option>
            <option value="lofi">Lofi</option>
            <option value="pastel">Pastel</option>
            <option value="fantasy">Fantasy</option>
            <option value="wireframe">Wireframe</option>
            <option value="black">Black</option>
            <option value="luxury">Luxury</option>
            <option value="dracula">Dracula</option>
            <option value="cmyk">CMYK</option>
            <option value="autumn">Autumn</option>
            <option value="business">Business</option>
            <option value="acid">Acid</option>
            <option value="lemonade">Lemonade</option>
            <option value="night">Night</option>
            <option value="coffee">Coffee</option>
            <option value="winter">Winter</option>
          </select>
        </div>
      </div>
    </div>

    <!-- アプリ情報 -->
    <div class="card bg-base-100 shadow-xl">
      <div class="card-body">
        <h3 class="card-title">App Information</h3>
        <div class="space-y-2 text-sm">
          <div class="flex justify-between">
            <span class="text-gray-600">Version</span>
            <span class="font-semibold">{{ appVersion }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-600">App Name</span>
            <span class="font-semibold">{{ appName }}</span>
          </div>
          <div class="divider my-2"></div>
          <p class="text-gray-600 text-xs">
            {{ appDescription }}
          </p>
          <div class="divider my-2"></div>
          <router-link to="/documentation" class="btn btn-outline btn-sm btn-block justify-start">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24"
              stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Documents
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import pkg from "../../package.json";

const appVersion = pkg.version;
const appName = pkg.name;
const appDescription = pkg.description;

const selectedTheme = ref("light");

const loadSettings = async () => {
  try {
    // 設定をAPIから取得
    const response = await fetch("/api/common/settings");
    const settings = await response.json();

    // テーマを適用（レスポンスは Settings[] 配列なので key で検索）
    const themeSetting = settings.find(
      (s: { key: string; value: string | null }) => s.key === "theme",
    );
    if (themeSetting?.value) {
      selectedTheme.value = themeSetting.value;
      document.documentElement.setAttribute("data-theme", themeSetting.value);
    }
  } catch (error) {
    console.error("Failed to load settings:", error);
  }
};

const changeTheme = async () => {
  document.documentElement.setAttribute("data-theme", selectedTheme.value);

  // APIにテーマを保存
  try {
    await fetch("/api/common/settings", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        key: "theme",
        value: selectedTheme.value,
      }),
    });
  } catch (error) {
    console.error("Failed to save theme:", error);
  }
};

onMounted(() => {
  loadSettings();
});
</script>
