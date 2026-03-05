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
          認証設定
        </h3>

        <p class="text-sm text-base-content/60">
          サイトアクセスには顔認証（Face ID）が必要です。デバイスを登録・管理できます。
        </p>

        <!-- パスキー（生体認証）セクション -->
        <div>
          <div class="flex items-center justify-between mb-2">
            <span class="font-medium text-sm flex items-center gap-1">
              <span class="material-symbols-outlined text-sm">face</span>
              生体認証デバイス（Face ID / Touch ID）
            </span>
            <button class="btn btn-primary btn-xs gap-1" :disabled="isAuthLoading" @click="handleRegisterPasskey">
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

        <!-- 隠しコンテンツパスワードの設定・変更（App Name の長押し or ダブルクリックで表示） -->
        <div v-if="showPasswordSection">
          <div class="flex items-center justify-between mb-1">
            <span class="font-medium text-sm flex items-center gap-1">
              <!-- ダブルクリック or 長押しで TOP SECRET エリアを開く -->
              <span class="material-symbols-outlined text-sm cursor-pointer select-none transition-colors"
                :class="showSuperSecretSection ? 'text-error' : 'text-base-content'"
                :title="showSuperSecretSection ? 'TOP SECRETエリアを閉じる' : '長押しまたはダブルクリックでTOP SECRET設定'"
                @dblclick="handleSuperSecretIconActivate" @mousedown="handleSuperSecretLongPressStart"
                @mouseup="handleSuperSecretLongPressEnd" @mouseleave="handleSuperSecretLongPressEnd"
                @touchstart.prevent="handleSuperSecretLongPressStart" @touchend="handleSuperSecretLongPressEnd"
                @touchcancel="handleSuperSecretLongPressEnd">lock</span>
              隠しコンテンツパスワード
            </span>
            <span v-if="settingsPasswordConfigured" class="badge badge-success badge-sm">設定済み</span>
            <span v-else class="badge badge-warning badge-sm">未設定</span>
          </div>
          <p class="text-xs text-base-content/50 mb-2">
            漫画・動画・ブックマークの隠しコンテンツを表示する際に使用するパスワードです。
          </p>
          <!-- 変更時は現在のパスワードも入力 -->
          <div v-if="settingsPasswordConfigured" class="mb-2">
            <input v-model="currentSettingsPassword" type="password" placeholder="現在のパスワード"
              class="input input-bordered input-sm w-full" />
          </div>
          <div class="flex gap-2">
            <input v-model="newSettingsPassword" type="password" placeholder="新しいパスワード（4 文字以上）"
              class="input input-bordered input-sm flex-1" />
            <button class="btn btn-sm btn-outline" :disabled="isPasswordSetupLoading || newSettingsPassword.length < 4"
              @click="handleSetSettingsPassword">
              {{ settingsPasswordConfigured ? '変更' : '設定' }}
            </button>
          </div>
        </div>

        <!-- TOP SECRET エリア（アイコンのダブルクリック or 長押しで開く） -->
        <div v-if="showSuperSecretSection" class="border border-error/30 rounded-lg p-3 space-y-2 bg-error/5">
          <div class="flex items-center justify-between">
            <span class="font-medium text-sm flex items-center gap-2 text-error">
              <span class="material-symbols-outlined text-sm">lock</span>
              TOP SECRET 暗証番号
            </span>
            <span v-if="superSecretPasswordConfigured" class="badge badge-error badge-sm">設定済み</span>
            <span v-else class="badge badge-outline badge-sm">未設定</span>
          </div>
          <p class="text-xs text-base-content/50">
            漫画・動画のTOP SECRETコンテンツを表示する際に使用する専用の暗証番号です。
          </p>
          <div v-if="superSecretPasswordConfigured" class="mb-1">
            <input v-model="currentSuperSecretPassword" type="password" placeholder="現在のTOP SECRET暗証番号"
              class="input input-bordered input-sm w-full" />
          </div>
          <div class="flex gap-2">
            <input v-model="newSuperSecretPassword" type="password" placeholder="数字4桁以上"
              class="input input-bordered input-sm flex-1" />
            <button class="btn btn-sm btn-error btn-outline"
              :disabled="isSuperSecretPasswordSetupLoading || newSuperSecretPassword.length < 4"
              @click="handleSetSuperSecretPassword">
              {{ superSecretPasswordConfigured ? '変更' : '設定' }}
            </button>
          </div>
        </div>

        <!-- メッセージ表示 -->
        <div v-if="authMessage" class="alert py-2 text-sm"
          :class="authMessageType === 'error' ? 'alert-error' : 'alert-success'">
          {{ authMessage }}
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
            <span class="text-gray-600 cursor-pointer select-none"
              :title="showPasswordSection ? '隠しパスワード設定を閉じる' : '長押しまたはダブルクリックで隠しパスワード設定'"
              @dblclick="handlePasswordSectionActivate" @mousedown="handlePasswordSectionLongPressStart"
              @mouseup="handlePasswordSectionLongPressEnd" @mouseleave="handlePasswordSectionLongPressEnd"
              @touchstart.prevent="handlePasswordSectionLongPressStart" @touchend="handlePasswordSectionLongPressEnd"
              @touchcancel="handlePasswordSectionLongPressEnd">App Name</span>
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

  <!-- デバイス名入力モーダル -->
  <div v-if="showPasskeyNameModal" class="modal modal-open">
    <div class="modal-box max-w-sm">
      <h3 class="font-bold text-lg mb-4">デバイス名を入力</h3>
      <div class="form-control">
        <label class="label">
          <span class="label-text">デバイスの識別名（例: iPhone 15）</span>
        </label>
        <input ref="passkeyNameInputRef" v-model="passkeyNameInput" type="text" maxlength="50" placeholder="デバイス"
          class="input input-bordered w-full" @keyup.enter="handlePasskeyModalSubmit" />
      </div>
      <div class="modal-action">
        <button class="btn btn-ghost" @click="showPasskeyNameModal = false">キャンセル</button>
        <button class="btn btn-primary" @click="handlePasskeyModalSubmit">登録する</button>
      </div>
    </div>
    <div class="modal-backdrop" @click="showPasskeyNameModal = false" />
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref } from "vue";
import * as authApi from "../api/authentication.js";
import * as commonApi from "../api/common.js";
import pkg from "../../package.json";

const appVersion = pkg.version;
const appName = pkg.name;
const appDescription = pkg.description;

const selectedTheme = ref("light");

// ---- 認証設定 ----
type PasskeyItem = { id: number; name: string; createdAt: string };

// デバイス名入力モーダル
const showPasskeyNameModal = ref(false);
const passkeyNameInput = ref("");
const passkeyNameInputRef = ref<HTMLInputElement | null>(null);

const passkeys = ref<PasskeyItem[]>([]);
const isAuthLoading = ref(false);
const authMessage = ref("");
const authMessageType = ref<"success" | "error">("success");

// 隠しコンテンツパスワード
const settingsPasswordConfigured = ref(false);
const newSettingsPassword = ref("");
const currentSettingsPassword = ref("");
const isPasswordSetupLoading = ref(false);

// TOP SECRET暗証番号設定エリアの表示制御
const showPasswordSection = ref(false);
const showSuperSecretSection = ref(false);
const superSecretPasswordConfigured = ref(false);
const newSuperSecretPassword = ref("");
const currentSuperSecretPassword = ref("");
const isSuperSecretPasswordSetupLoading = ref(false);
let superSecretLongPressTimer: ReturnType<typeof setTimeout> | null = null;

/** フィードバックメッセージを表示して 3 秒後に消す */
const showMessage = (msg: string, type: "success" | "error") => {
  authMessage.value = msg;
  authMessageType.value = type;
  setTimeout(() => { authMessage.value = ""; }, 3000);
};

/** 日付を日本語フォーマットで表示 */
const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString("ja-JP");
};

/** 認証設定の状態を読み込む */
const loadAuthSettings = async () => {
  const [passkeyList, passwordStatus, superSecretStatus] = await Promise.all([
    authApi.fetchPasskeys(),
    commonApi.fetchSettingsPasswordStatus(),
    commonApi.fetchSuperSecretPasswordStatus(),
  ]);
  passkeys.value = passkeyList;
  settingsPasswordConfigured.value = passwordStatus.configured;
  superSecretPasswordConfigured.value = superSecretStatus.configured;
};

/** デバイス名入力モーダルを開く */
const handleRegisterPasskey = async () => {
  // window.prompt() はブラウザの Transient Activation を消費してしまい
  // 後続の WebAuthn API 呼び出しがセキュリティエラーになるため、
  // インラインモーダルを使用してユーザージェスチャーを保持する
  passkeyNameInput.value = "";
  showPasskeyNameModal.value = true;
  await nextTick();
  passkeyNameInputRef.value?.focus();
};

/** モーダルの「登録する」ボタン：生体認証を起動して登録を完了する */
const handlePasskeyModalSubmit = async () => {
  const deviceName = passkeyNameInput.value.trim() || "デバイス";
  showPasskeyNameModal.value = false;

  isAuthLoading.value = true;
  try {
    await authApi.registerPasskey(deviceName);
    await loadAuthSettings();
    showMessage("生体認証を登録しました", "success");
  } catch (err) {
    showMessage(err instanceof Error ? err.message : "登録に失敗しました", "error");
  } finally {
    isAuthLoading.value = false;
  }
};

/** パスキーを削除する */
const handleDeletePasskey = async (id: number) => {
  if (!window.confirm("このパスキーを削除しますか？")) return;

  isAuthLoading.value = true;
  try {
    await authApi.deletePasskey(id);
    await loadAuthSettings();
    showMessage("パスキーを削除しました", "success");
  } catch {
    showMessage("削除に失敗しました", "error");
  } finally {
    isAuthLoading.value = false;
  }
};

/** 設定パスワードを設定・変更する */
const handleSetSettingsPassword = async () => {
  if (newSettingsPassword.value.length < 4) return;
  isPasswordSetupLoading.value = true;
  try {
    await commonApi.setupSettingsPassword(
      newSettingsPassword.value,
      settingsPasswordConfigured.value ? currentSettingsPassword.value : undefined,
    );
    newSettingsPassword.value = "";
    currentSettingsPassword.value = "";
    settingsPasswordConfigured.value = true;
    showMessage("隠しコンテンツパスワードを設定しました", "success");
  } catch (err) {
    showMessage(err instanceof Error ? err.message : "設定に失敗しました", "error");
  } finally {
    isPasswordSetupLoading.value = false;
  }
};

/** TOP SECRET 暗証番号を設定・変更する */
const handleSetSuperSecretPassword = async () => {
  if (newSuperSecretPassword.value.length < 4) return;
  isSuperSecretPasswordSetupLoading.value = true;
  try {
    await commonApi.setupSuperSecretPassword(
      newSuperSecretPassword.value,
      superSecretPasswordConfigured.value ? currentSuperSecretPassword.value : undefined,
    );
    newSuperSecretPassword.value = "";
    currentSuperSecretPassword.value = "";
    superSecretPasswordConfigured.value = true;
    showMessage("TOP SECRET 暗証番号を設定しました", "success");
  } catch (err) {
    showMessage(err instanceof Error ? err.message : "設定に失敗しました", "error");
  } finally {
    isSuperSecretPasswordSetupLoading.value = false;
  }
};

/** 隠しコンテンツパスワードセクションのトグル */
const handlePasswordSectionActivate = () => {
  showPasswordSection.value = !showPasswordSection.value;
  // セクションを閉じたらTOP SECRETも閉じる
  if (!showPasswordSection.value) showSuperSecretSection.value = false;
};

let passwordSectionLongPressTimer: ReturnType<typeof setTimeout> | null = null;

/** 隠しコンテンツパスワード 長押し開始（600ms で発火） */
const handlePasswordSectionLongPressStart = () => {
  passwordSectionLongPressTimer = setTimeout(() => {
    handlePasswordSectionActivate();
  }, 600);
};

/** 隠しコンテンツパスワード 長押しキャンセル */
const handlePasswordSectionLongPressEnd = () => {
  if (passwordSectionLongPressTimer !== null) {
    clearTimeout(passwordSectionLongPressTimer);
    passwordSectionLongPressTimer = null;
  }
};

/** App Name ラベルのダブルクリック or 長押しで TOP SECRET エリアをトグル */
const handleSuperSecretIconActivate = () => {
  showSuperSecretSection.value = !showSuperSecretSection.value;
};

/** TOP SECRET 長押し開始（600ms で発火） */
const handleSuperSecretLongPressStart = () => {
  superSecretLongPressTimer = setTimeout(() => {
    handleSuperSecretIconActivate();
  }, 600);
};

/** TOP SECRET 長押しキャンセル */
const handleSuperSecretLongPressEnd = () => {
  if (superSecretLongPressTimer !== null) {
    clearTimeout(superSecretLongPressTimer);
    superSecretLongPressTimer = null;
  }
};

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
  loadAuthSettings();
});
</script>
