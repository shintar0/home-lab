<template>
  <div class="space-y-4 pb-20">
    <h2 class="text-2xl font-bold">設定</h2>

    <div class="card bg-base-100 shadow-xl">
      <div class="card-body">
        <h3 class="card-title">テーマ</h3>
        <div class="form-control">
          <label class="label">
            <span class="label-text">カラーテーマを選択</span>
          </label>
          <select v-model="selectedTheme" @change="changeTheme" class="select select-bordered">
            <option value="light">ライト</option>
            <option value="dark">ダーク</option>
            <option value="cupcake">カップケーキ</option>
            <option value="bumblebee">バンブルビー</option>
            <option value="emerald">エメラルド</option>
            <option value="corporate">コーポレート</option>
            <option value="synthwave">シンセウェーブ</option>
            <option value="retro">レトロ</option>
            <option value="cyberpunk">サイバーパンク</option>
            <option value="valentine">バレンタイン</option>
            <option value="halloween">ハロウィン</option>
            <option value="garden">ガーデン</option>
            <option value="forest">フォレスト</option>
            <option value="aqua">アクア</option>
            <option value="lofi">ローファイ</option>
            <option value="pastel">パステル</option>
            <option value="fantasy">ファンタジー</option>
            <option value="wireframe">ワイヤーフレーム</option>
            <option value="black">ブラック</option>
            <option value="luxury">ラグジュアリー</option>
            <option value="dracula">ドラキュラ</option>
            <option value="cmyk">CMYK</option>
            <option value="autumn">オータム</option>
            <option value="business">ビジネス</option>
            <option value="acid">アシッド</option>
            <option value="lemonade">レモネード</option>
            <option value="night">ナイト</option>
            <option value="coffee">コーヒー</option>
            <option value="winter">ウィンター</option>
          </select>
        </div>
      </div>
    </div>

    <!-- アプリ情報 -->
    <div class="card bg-base-100 shadow-xl">
      <div class="card-body">
        <h3 class="card-title">アプリ情報</h3>
        <div class="space-y-2 text-sm">
          <div class="flex justify-between">
            <span class="text-gray-600">バージョン</span>
            <span class="font-semibold">{{ appVersion }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-600">アプリ名</span>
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
            ドキュメント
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
