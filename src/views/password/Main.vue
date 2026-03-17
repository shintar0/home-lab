<template>
    <div class="space-y-4 pb-20">
        <!-- ヘッダー -->
        <div class="flex items-center justify-between">
            <h1 class="text-2xl font-bold flex items-center gap-2">
                <span class="material-symbols-outlined text-warning">lock</span>
                Password Manager
            </h1>
            <button class="btn btn-primary btn-sm gap-1" @click="openAddModal">
                <span class="material-symbols-outlined text-sm">add</span>
                Add
            </button>
        </div>

        <!-- 検索バー -->
        <div class="form-control">
            <label class="input input-bordered flex items-center gap-2">
                <span class="material-symbols-outlined text-base-content/50">search</span>
                <input v-model="searchQuery" type="text" class="grow" placeholder="サービス名・URL・IDで検索..." />
                <button v-if="searchQuery" class="btn btn-ghost btn-xs" @click="searchQuery = ''">
                    <span class="material-symbols-outlined text-sm">close</span>
                </button>
            </label>
        </div>

        <!-- フィルタータブ -->
        <div class="tabs tabs-boxed w-fit">
            <button class="tab" :class="{ 'tab-active': filterType === 'all' }" @click="filterType = 'all'">
                All
                <span class="badge badge-sm ml-1">{{ entries.length }}</span>
            </button>
            <button class="tab" :class="{ 'tab-active': filterType === 'id_pw' }" @click="filterType = 'id_pw'">
                ID/PW
                <span class="badge badge-sm ml-1">{{ countByType("id_pw") }}</span>
            </button>
            <button class="tab" :class="{ 'tab-active': filterType === 'social' }" @click="filterType = 'social'">
                Social
                <span class="badge badge-sm ml-1">{{ countByType("social") }}</span>
            </button>
            <button class="tab" :class="{ 'tab-active': filterType === 'other' }" @click="filterType = 'other'">
                Other
                <span class="badge badge-sm ml-1">{{ countByType("other") }}</span>
            </button>
        </div>

        <!-- ローディング -->
        <div v-if="isLoading" class="text-center py-16 text-base-content/50">
            <span class="loading loading-spinner loading-lg"></span>
        </div>

        <!-- エラー -->
        <div v-else-if="loadError" class="alert alert-error">
            <span class="material-symbols-outlined">error</span>
            <span>{{ loadError }}</span>
        </div>

        <!-- 一覧（結果なし） -->
        <div v-else-if="filteredEntries.length === 0" class="text-center py-16 text-base-content/50">
            <span class="material-symbols-outlined text-5xl">manage_search</span>
            <p class="mt-2">
                {{ searchQuery ? "該当するエントリが見つかりません。" : "登録されたパスワードがありません。" }}
            </p>
        </div>

        <!-- エントリ一覧 -->
        <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <div v-for="entry in filteredEntries" :key="entry.id"
                class="card bg-base-100 shadow border border-base-200 hover:shadow-md transition-shadow">
                <div class="card-body p-4 gap-3">
                    <!-- サービス名とバッジ -->
                    <div class="flex items-start justify-between gap-2">
                        <div class="flex items-center gap-2 min-w-0">
                            <!-- ファビコン -->
                            <div class="avatar placeholder shrink-0">
                                <div class="rounded-full w-9 h-9 text-white flex items-center justify-center relative overflow-hidden"
                                    :class="serviceColor(entry)">
                                    <span class="material-symbols-outlined text-base">
                                        {{ loginTypeIcon(entry.credential.loginType) }}
                                    </span>
                                    <!-- faviconが取得できれば上に重ねて表示する（白背景で透過素材の透け防止） -->
                                    <div v-if="entry.url"
                                        class="absolute inset-0 rounded-full bg-white flex items-center justify-center"
                                        style="display: none;">
                                        <img :src="faviconUrl(entry.url)" class="w-5 h-5 object-contain"
                                            :alt="entry.serviceName"
                                            @load="(e) => ((e.target as HTMLImageElement).parentElement!.style.display = 'flex')"
                                            @error="(e) => ((e.target as HTMLImageElement).parentElement!.style.display = 'none')" />
                                    </div>
                                </div>
                            </div>
                            <div class="min-w-0">
                                <div class="font-semibold text-sm truncate">{{ entry.serviceName }}</div>
                                <a v-if="entry.url" :href="entry.url" target="_blank" rel="noopener noreferrer"
                                    class="text-xs text-primary truncate block hover:underline" :title="entry.url">
                                    {{ displayUrl(entry.url) }}
                                </a>
                            </div>
                        </div>
                        <span class="badge badge-sm shrink-0" :class="loginTypeBadge(entry.credential.loginType)">
                            {{ loginTypeLabel(entry.credential.loginType) }}
                        </span>
                    </div>

                    <!-- 認証情報 -->
                    <div class="space-y-1 text-sm">
                        <!-- ID/PW -->
                        <template v-if="entry.credential.loginType === 'id_pw'">
                            <div class="flex items-center gap-1 text-base-content/70">
                                <span class="material-symbols-outlined text-xs">person</span>
                                <span class="truncate">{{ entry.credential.loginId }}</span>
                                <button class="btn btn-ghost btn-xs ml-auto shrink-0"
                                    @click="copyToClipboard(entry.credential.loginId, entry.id, 'id')">
                                    <span class="material-symbols-outlined text-xs">
                                        {{ copiedMap[`${entry.id}-id`] ? "check" : "content_copy" }}
                                    </span>
                                </button>
                            </div>
                            <div class="flex items-center gap-1 text-base-content/70">
                                <span class="material-symbols-outlined text-xs">key</span>
                                <span class="font-mono tracking-widest">
                                    {{ visiblePwMap[entry.id] ? entry.credential.password : "••••••••" }}
                                </span>
                                <button class="btn btn-ghost btn-xs ml-auto shrink-0" @click="togglePw(entry.id)">
                                    <span class="material-symbols-outlined text-xs">
                                        {{ visiblePwMap[entry.id] ? "visibility_off" : "visibility" }}
                                    </span>
                                </button>
                                <button class="btn btn-ghost btn-xs shrink-0"
                                    @click="copyToClipboard(entry.credential.password, entry.id, 'pw')">
                                    <span class="material-symbols-outlined text-xs">
                                        {{ copiedMap[`${entry.id}-pw`] ? "check" : "content_copy" }}
                                    </span>
                                </button>
                            </div>
                        </template>

                        <!-- ソーシャルログイン -->
                        <template v-else-if="entry.credential.loginType === 'social'">
                            <div class="flex items-center gap-2">
                                <span class="badge badge-outline badge-sm"
                                    :class="providerBadge(entry.credential.provider)">
                                    {{ providerLabel(entry.credential.provider) }}
                                </span>
                                <span v-if="entry.credential.linkedAccount"
                                    class="text-xs text-base-content/60 truncate">
                                    {{ entry.credential.linkedAccount }}
                                </span>
                            </div>
                        </template>

                        <!-- その他 -->
                        <template v-else-if="entry.credential.loginType === 'other'">
                            <p class="text-xs text-base-content/70 line-clamp-2">
                                {{ entry.credential.description }}
                            </p>
                        </template>
                    </div>

                    <!-- メモ -->
                    <p v-if="entry.memo"
                        class="text-xs text-base-content/50 border-t border-base-200 pt-2 line-clamp-2">
                        {{ entry.memo }}
                    </p>

                    <!-- 操作ボタン -->
                    <div class="flex justify-end gap-1 border-t border-base-200 pt-2">
                        <button class="btn btn-ghost btn-xs" @click="openEditModal(entry)">
                            <span class="material-symbols-outlined text-sm">edit</span>
                            Edit
                        </button>
                        <button class="btn btn-ghost btn-xs text-error" @click="openDeleteModal(entry)">
                            <span class="material-symbols-outlined text-sm">delete</span>
                            Delete
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- 追加・編集モーダル -->
    <dialog ref="formModalRef" class="modal">
        <div class="modal-box max-w-md">
            <h3 class="font-bold text-lg mb-4">
                {{ editingEntry ? "エントリを編集" : "新規エントリを追加" }}
            </h3>
            <form class="space-y-3" @submit.prevent="saveEntry">
                <!-- サービス名 -->
                <label class="form-control w-full">
                    <div class="label py-1">
                        <span class="label-text">サービス名 <span class="text-error">*</span></span>
                    </div>
                    <input v-model="form.serviceName" type="text" class="input input-bordered input-sm w-full"
                        placeholder="例: Gmail" required />
                </label>

                <!-- URL -->
                <label class="form-control w-full">
                    <div class="label py-1">
                        <span class="label-text">URL</span>
                    </div>
                    <input v-model="form.url" type="url" class="input input-bordered input-sm w-full"
                        placeholder="例: https://mail.google.com" />
                </label>

                <!-- ログイン方式 -->
                <div class="form-control w-full">
                    <div class="label py-1">
                        <span class="label-text">ログイン方式 <span class="text-error">*</span></span>
                    </div>
                    <div class="flex gap-2 flex-wrap">
                        <label v-for="type in loginTypes" :key="type.value"
                            class="flex items-center gap-1 cursor-pointer">
                            <input v-model="form.loginType" type="radio" class="radio radio-sm" :value="type.value" />
                            <span class="text-sm">{{ type.label }}</span>
                        </label>
                    </div>
                </div>

                <!-- ID/PW のフィールド -->
                <template v-if="form.loginType === 'id_pw'">
                    <label class="form-control w-full">
                        <div class="label py-1">
                            <span class="label-text">ログインID <span class="text-error">*</span></span>
                        </div>
                        <input v-model="form.loginId" type="text" class="input input-bordered input-sm w-full"
                            placeholder="例: user@example.com" required />
                    </label>
                    <label class="form-control w-full">
                        <div class="label py-1">
                            <span class="label-text">パスワード <span class="text-error">*</span></span>
                        </div>
                        <div class="join w-full">
                            <input v-model="form.password" :type="showFormPw ? 'text' : 'password'"
                                class="input input-bordered input-sm join-item flex-1" required />
                            <button type="button" class="btn btn-sm btn-outline join-item"
                                @click="showFormPw = !showFormPw">
                                <span class="material-symbols-outlined text-sm">
                                    {{ showFormPw ? "visibility_off" : "visibility" }}
                                </span>
                            </button>
                        </div>
                    </label>
                </template>

                <!-- ソーシャルログインのフィールド -->
                <template v-else-if="form.loginType === 'social'">
                    <label class="form-control w-full">
                        <div class="label py-1">
                            <span class="label-text">プロバイダー <span class="text-error">*</span></span>
                        </div>
                        <select v-model="form.provider" class="select select-bordered select-sm w-full" required>
                            <option value="">選択してください</option>
                            <option v-for="p in socialProviders" :key="p.value" :value="p.value">
                                {{ p.label }}
                            </option>
                        </select>
                    </label>
                    <label class="form-control w-full">
                        <div class="label py-1">
                            <span class="label-text">紐づきアカウント（任意）</span>
                        </div>
                        <input v-model="form.linkedAccount" type="text" class="input input-bordered input-sm w-full"
                            placeholder="例: user@gmail.com" />
                    </label>
                </template>

                <!-- その他のフィールド -->
                <template v-else-if="form.loginType === 'other'">
                    <label class="form-control w-full">
                        <div class="label py-1">
                            <span class="label-text">説明 <span class="text-error">*</span></span>
                        </div>
                        <textarea v-model="form.description" class="textarea textarea-bordered textarea-sm w-full"
                            placeholder="例: 社員番号でログインする" required></textarea>
                    </label>
                </template>

                <!-- メモ -->
                <label class="form-control w-full">
                    <div class="label py-1">
                        <span class="label-text">メモ（任意）</span>
                    </div>
                    <textarea v-model="form.memo" class="textarea textarea-bordered textarea-sm w-full"
                        placeholder="備考など"></textarea>
                </label>

                <div class="modal-action mt-4">
                    <button type="button" class="btn btn-ghost btn-sm" @click="closeFormModal">キャンセル</button>
                    <button type="submit" class="btn btn-primary btn-sm">
                        {{ editingEntry ? "更新" : "追加" }}
                    </button>
                </div>
            </form>
        </div>
        <form method="dialog" class="modal-backdrop">
            <button @click="closeFormModal">close</button>
        </form>
    </dialog>

    <!-- 削除確認モーダル -->
    <dialog ref="deleteModalRef" class="modal">
        <div class="modal-box max-w-sm">
            <h3 class="font-bold text-lg text-error flex items-center gap-2">
                <span class="material-symbols-outlined">warning</span>
                削除の確認
            </h3>
            <p class="py-4">
                <span class="font-semibold">{{ deletingEntry?.serviceName }}</span> を削除しますか？<br />
                <span class="text-sm text-base-content/60">この操作は取り消せません。</span>
            </p>
            <div class="modal-action">
                <button class="btn btn-ghost btn-sm" @click="closeDeleteModal">キャンセル</button>
                <button class="btn btn-error btn-sm" @click="deleteEntry">削除</button>
            </div>
        </div>
        <form method="dialog" class="modal-backdrop">
            <button @click="closeDeleteModal">close</button>
        </form>
    </dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import type {
    LoginType,
    PasswordEntry,
    SocialProvider,
} from "../../../types/password";
import * as passwordApi from "../../api/password";

// ---- エントリ一覧 ----
const entries = ref<PasswordEntry[]>([]);
const isLoading = ref(false);
const loadError = ref<string | null>(null);

async function loadEntries() {
    isLoading.value = true;
    loadError.value = null;
    try {
        entries.value = await passwordApi.getPasswordEntries();
    } catch {
        loadError.value = "エントリの取得に失敗しました。";
    } finally {
        isLoading.value = false;
    }
}

onMounted(() => loadEntries());

// ---- フィルター・検索 ----
const searchQuery = ref("");
const filterType = ref<LoginType | "all">("all");

const filteredEntries = computed(() => {
    return entries.value.filter((entry) => {
        // ログイン方式フィルター
        if (filterType.value !== "all" && entry.credential.loginType !== filterType.value) {
            return false;
        }
        // テキスト検索
        if (searchQuery.value) {
            const q = searchQuery.value.toLowerCase();
            const loginId =
                entry.credential.loginType === "id_pw" ? entry.credential.loginId : "";
            return (
                entry.serviceName.toLowerCase().includes(q) ||
                (entry.url ?? "").toLowerCase().includes(q) ||
                loginId.toLowerCase().includes(q)
            );
        }
        return true;
    });
});

function countByType(type: LoginType): number {
    return entries.value.filter((e) => e.credential.loginType === type).length;
}

// ---- パスワード表示切替 ----
const visiblePwMap = reactive<Record<number, boolean>>({});
function togglePw(id: number) {
    visiblePwMap[id] = !visiblePwMap[id];
}

// ---- クリップボードコピー ----
const copiedMap = reactive<Record<string, boolean>>({});
async function copyToClipboard(text: string, entryId: number, field: "id" | "pw") {
    await navigator.clipboard.writeText(text);
    const key = `${entryId}-${field}`;
    copiedMap[key] = true;
    setTimeout(() => {
        copiedMap[key] = false;
    }, 2000);
}

// ---- ヘルパー関数 ----
function faviconUrl(url: string): string {
    try {
        const hostname = new URL(url).hostname;
        // Google Favicon APIでドメインのfaviconを取得する
        return `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`;
    } catch {
        return "";
    }
}

function displayUrl(url: string): string {
    try {
        return new URL(url).hostname;
    } catch {
        return url;
    }
}

function loginTypeLabel(type: LoginType): string {
    const map: Record<LoginType, string> = {
        id_pw: "ID/PW",
        social: "ソーシャル",
        other: "その他",
    };
    return map[type];
}

function loginTypeBadge(type: LoginType): string {
    const map: Record<LoginType, string> = {
        id_pw: "badge-info",
        social: "badge-success",
        other: "badge-warning",
    };
    return map[type];
}

function loginTypeIcon(type: LoginType): string {
    const map: Record<LoginType, string> = {
        id_pw: "key",
        social: "groups",
        other: "more_horiz",
    };
    return map[type];
}

function serviceColor(entry: PasswordEntry): string {
    const map: Record<LoginType, string> = {
        id_pw: "bg-info",
        social: "bg-success",
        other: "bg-warning",
    };
    return map[entry.credential.loginType];
}

const socialProviderLabels: Record<SocialProvider, string> = {
    google: "Google",
    apple: "Apple",
    github: "GitHub",
    twitter: "Twitter / X",
    facebook: "Facebook",
    line: "LINE",
    microsoft: "Microsoft",
    yahoo: "Yahoo!",
};

function providerLabel(provider: SocialProvider): string {
    return socialProviderLabels[provider] ?? provider;
}

function providerBadge(provider: SocialProvider): string {
    const map: Partial<Record<SocialProvider, string>> = {
        google: "badge-error",
        apple: "badge-neutral",
        github: "badge-neutral",
        twitter: "badge-info",
        facebook: "badge-primary",
        line: "badge-success",
        microsoft: "badge-info",
        yahoo: "badge-warning",
    };
    return map[provider] ?? "badge-secondary";
}

// ---- フォームモーダル ----
const formModalRef = ref<HTMLDialogElement | null>(null);
const editingEntry = ref<PasswordEntry | null>(null);
const showFormPw = ref(false);

const loginTypes: { value: LoginType; label: string }[] = [
    { value: "id_pw", label: "ID / パスワード" },
    { value: "social", label: "ソーシャルログイン" },
    { value: "other", label: "その他" },
];

const socialProviders: { value: SocialProvider; label: string }[] = [
    { value: "google", label: "Google" },
    { value: "apple", label: "Apple" },
    { value: "github", label: "GitHub" },
    { value: "twitter", label: "Twitter / X" },
    { value: "facebook", label: "Facebook" },
    { value: "line", label: "LINE" },
    { value: "microsoft", label: "Microsoft" },
    { value: "yahoo", label: "Yahoo!" },
];

/** フォームの状態 */
const initialForm = () => ({
    serviceName: "",
    url: "",
    loginType: "id_pw" as LoginType,
    loginId: "",
    password: "",
    provider: "" as SocialProvider | "",
    linkedAccount: "",
    description: "",
    memo: "",
});

const form = reactive(initialForm());

function openAddModal() {
    editingEntry.value = null;
    Object.assign(form, initialForm());
    showFormPw.value = false;
    formModalRef.value?.showModal();
}

function openEditModal(entry: PasswordEntry) {
    editingEntry.value = entry;
    form.serviceName = entry.serviceName;
    form.url = entry.url ?? "";
    form.memo = entry.memo ?? "";
    form.loginType = entry.credential.loginType;
    if (entry.credential.loginType === "id_pw") {
        form.loginId = entry.credential.loginId;
        form.password = entry.credential.password;
        form.provider = "";
        form.linkedAccount = "";
        form.description = "";
    } else if (entry.credential.loginType === "social") {
        form.loginId = "";
        form.password = "";
        form.provider = entry.credential.provider;
        form.linkedAccount = entry.credential.linkedAccount ?? "";
        form.description = "";
    } else {
        form.loginId = "";
        form.password = "";
        form.provider = "";
        form.linkedAccount = "";
        form.description = entry.credential.description;
    }
    showFormPw.value = false;
    formModalRef.value?.showModal();
}

function closeFormModal() {
    formModalRef.value?.close();
}

async function saveEntry() {
    // credential の組み立て
    let credential: PasswordEntry["credential"];
    if (form.loginType === "id_pw") {
        credential = {
            loginType: "id_pw",
            loginId: form.loginId,
            password: form.password,
        };
    } else if (form.loginType === "social") {
        credential = {
            loginType: "social",
            provider: form.provider as SocialProvider,
            linkedAccount: form.linkedAccount || undefined,
        };
    } else {
        credential = {
            loginType: "other",
            description: form.description,
        };
    }

    const body: passwordApi.PasswordEntryBody = {
        serviceName: form.serviceName,
        url: form.url || undefined,
        credential,
        memo: form.memo || undefined,
    };

    try {
        if (editingEntry.value) {
            const updated = await passwordApi.updatePasswordEntry(editingEntry.value.id, body);
            const idx = entries.value.findIndex((e) => e.id === editingEntry.value!.id);
            if (idx !== -1) entries.value[idx] = updated;
        } else {
            const created = await passwordApi.createPasswordEntry(body);
            entries.value.unshift(created);
        }
        closeFormModal();
    } catch {
        // TODO: エラートースト表示
        alert("保存に失敗しました。");
    }
}

// ---- 削除モーダル ----
const deleteModalRef = ref<HTMLDialogElement | null>(null);
const deletingEntry = ref<PasswordEntry | null>(null);

function openDeleteModal(entry: PasswordEntry) {
    deletingEntry.value = entry;
    deleteModalRef.value?.showModal();
}

function closeDeleteModal() {
    deleteModalRef.value?.close();
}

async function deleteEntry() {
    if (!deletingEntry.value) return;
    try {
        await passwordApi.deletePasswordEntry(deletingEntry.value.id);
        entries.value = entries.value.filter((e) => e.id !== deletingEntry.value!.id);
        closeDeleteModal();
    } catch {
        // TODO: エラートースト表示
        alert("削除に失敗しました。");
    }
}
</script>
