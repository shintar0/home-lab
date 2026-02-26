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

    <!-- 認証設定 -->
    <div class="card bg-base-100 shadow-xl">
      <div class="card-body space-y-4">
        <h3 class="card-title">
          <span class="material-symbols-outlined text-primary">security</span>
          機能認証の設定
        </h3>
        <p class="text-sm text-base-content/60">
          家計簿・パスワード管理・ノートなど、センシティブな機能へのアクセスには認証が必要です。
        </p>

        <!-- パスキー（生体認証）セクション -->
        <div>
          <div class="flex items-center justify-between mb-2">
            <span class="font-medium text-sm flex items-center gap-1">
              <span class="material-symbols-outlined text-sm">face</span>
              生体認証（Face ID / Touch ID）
            </span>
            <button class="btn btn-primary btn-xs gap-1" :disabled="isVaultLoading" @click="handleRegisterPasskey">
              <span class="material-symbols-outlined text-xs">add</span>
              登録
            </button>
          </div>

          <!-- 登録済みパスキー一覧 -->
          <div v-if="passkeys.length > 0" class="space-y-1">
            <div v-for="pk in passkeys" :key="pk.id"
              class="flex items-center justify-between bg-base-200 rounded-lg px-3 py-2">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-sm text-base-content/60">smartphone</span>
                <span class="text-sm">{{ pk.name }}</span>
                <span class="text-xs text-base-content/40">{{ formatDate(pk.createdAt) }}</span>
              </div>
              <button class="btn btn-ghost btn-xs text-error" @click="handleDeletePasskey(pk.id)">
                <span class="material-symbols-outlined text-sm">delete</span>
              </button>
            </div>
          </div>
          <p v-else class="text-xs text-base-content/40 py-1">
            登録済みのパスキーはありません
          </p>
        </div>

        <div class="divider my-0" />

        <!-- PIN 設定セクション -->
        <div>
          <div class="flex items-center justify-between mb-2">
            <span class="font-medium text-sm flex items-center gap-1">
              <span class="material-symbols-outlined text-sm">pin</span>
              PIN コード（フォールバック）
            </span>
            <span v-if="pinConfigured" class="badge badge-success badge-sm">設定済み</span>
            <span v-else class="badge badge-warning badge-sm">未設定</span>
          </div>
          <div class="flex gap-2">
            <input v-model="pinInput" type="password" inputmode="numeric" maxlength="8" pattern="\d*"
              placeholder="4〜8 桁の数字" class="input input-bordered input-sm flex-1" />
            <button class="btn btn-sm btn-outline" :disabled="isVaultLoading || pinInput.length < 4"
              @click="handleSetPin">
              {{ pinConfigured ? "変更" : "設定" }}
            </button>
          </div>
        </div>

        <!-- メッセージ表示 -->
        <div v-if="vaultMessage" class="alert py-2 text-sm"
          :class="vaultMessageType === 'error' ? 'alert-error' : 'alert-success'">
          {{ vaultMessage }}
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
import { onMounted, ref } from "vue";
import * as vaultApi from "../api/vault.js";
import pkg from "../../package.json";

const appVersion = pkg.version;
const appName = pkg.name;
const appDescription = pkg.description;

const selectedTheme = ref("light");

// ---- 認証設定 ----
type PasskeyItem = { id: number; name: string; createdAt: string };

const passkeys = ref<PasskeyItem[]>([]);
const pinConfigured = ref(false);
const pinInput = ref("");
const isVaultLoading = ref(false);
const vaultMessage = ref("");
const vaultMessageType = ref<"success" | "error">("success");

/** フィードバックメッセージを表示して 3 秒後に消す */
const showMessage = (msg: string, type: "success" | "error") => {
  vaultMessage.value = msg;
  vaultMessageType.value = type;
  setTimeout(() => { vaultMessage.value = ""; }, 3000);
};

/** 日付を日本語フォーマットで表示 */
const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString("ja-JP");
};

/** 認証設定の状態を読み込む */
const loadVaultSettings = async () => {
  const [passkeyList, status] = await Promise.all([
    vaultApi.fetchPasskeys(),
    vaultApi.fetchVaultStatus(),
  ]);
  passkeys.value = passkeyList;
  pinConfigured.value = status.pinConfigured;
};

/** パスキーを登録する */
const handleRegisterPasskey = async () => {
  const deviceName = window.prompt("デバイス名を入力してください（例: iPhone 15）") ?? "デバイス";
  if (!deviceName) return;

  isVaultLoading.value = true;
  try {
    await vaultApi.registerPasskey(deviceName);
    await loadVaultSettings();
    showMessage("生体認証を登録しました", "success");
  } catch (err) {
    showMessage(err instanceof Error ? err.message : "登録に失敗しました", "error");
  } finally {
    isVaultLoading.value = false;
  }
};

/** パスキーを削除する */
const handleDeletePasskey = async (id: number) => {
  if (!window.confirm("このパスキーを削除しますか？")) return;

  isVaultLoading.value = true;
  try {
    await vaultApi.deletePasskey(id);
    await loadVaultSettings();
    showMessage("パスキーを削除しました", "success");
  } catch {
    showMessage("削除に失敗しました", "error");
  } finally {
    isVaultLoading.value = false;
  }
};

/** PIN を設定・変更する */
const handleSetPin = async () => {
  if (pinInput.value.length < 4) return;

  isVaultLoading.value = true;
  try {
    await vaultApi.setupPIN(pinInput.value);
    pinInput.value = "";
    await loadVaultSettings();
    showMessage("PIN を設定しました", "success");
  } catch {
    showMessage("PIN の設定に失敗しました", "error");
  } finally {
    isVaultLoading.value = false;
  }
};
// ---- 認証設定ここまで ----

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
  loadVaultSettings();
});
</script>
