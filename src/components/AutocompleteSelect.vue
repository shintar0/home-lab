<template>
    <div class="w-full">
        <!-- 複数選択：選択済みバッジ一覧 -->
        <div v-if="multiple && selectedItems.length > 0" class="flex flex-wrap gap-1 mb-2">
            <span v-for="item in selectedItems" :key="item.id" class="badge badge-primary badge-sm gap-1 cursor-pointer"
                @click="removeItem(item.id)">
                {{ item.name }}<span class="material-symbols-outlined text-xs">close</span>
            </span>
        </div>

        <!-- 入力フィールドとドロップダウン（複数選択時 or 単一選択で未選択時） -->
        <div v-if="multiple || !singleSelectedItem" class="dropdown w-full"
            :class="{ 'dropdown-open': dropdownOpen && (filteredOptions.length > 0 || inputValue.trim().length > 0) }">
            <input type="text" v-model="inputValue" class="input input-bordered input-sm w-full"
                :placeholder="placeholder" :disabled="disabled || creating" @focus="dropdownOpen = true"
                @blur="closeDropdown" @keydown.enter.prevent="selectOrCreate" />
            <ul v-if="dropdownOpen && (filteredOptions.length > 0 || inputValue.trim().length > 0)"
                class="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-full max-h-48 overflow-y-auto">
                <li v-for="item in filteredOptions" :key="item.id">
                    <a @mousedown="selectItem(item)">{{ item.name }}</a>
                </li>
                <!-- 完全一致する既存アイテムがない場合のみ新規作成候補を表示 -->
                <li
                    v-if="onCreate && inputValue.trim().length > 0 && !filteredOptions.some(o => o.name === inputValue.trim())">
                    <a @mousedown="createAndSelect" class="text-primary font-bold">
                        <span v-if="creating" class="loading loading-spinner loading-xs"></span>
                        NEW: {{ inputValue.trim() }}
                    </a>
                </li>
            </ul>
        </div>

        <!-- 単一選択：選択済み表示 -->
        <div v-if="!multiple && singleSelectedItem" class="label">
            <span class="label-text-alt text-success">Selected: {{ singleSelectedItem.name }}</span>
            <button class="btn btn-ghost btn-xs text-error" @click="clearSingle">Change</button>
        </div>
    </div>
</template>

<script setup lang="ts" generic="T extends { id: number; name: string }">
import { computed, ref } from "vue";

const props = withDefaults(
    defineProps<{
        /** 候補アイテム一覧 */
        options: T[];
        /** 選択済みアイテム（複数選択時は配列、単一選択時はアイテムまたはnull） */
        modelValue: T[] | T | null;
        /** 複数選択モード（デフォルト: false） */
        multiple?: boolean;
        /** 入力フィールドのプレースホルダー */
        placeholder?: string;
        /** 無効化フラグ */
        disabled?: boolean;
        /** 新規作成コールバック（省略時は新規作成非表示） */
        onCreate?: (name: string) => Promise<T>;
    }>(),
    {
        multiple: false,
        placeholder: "検索または新規作成...",
        disabled: false,
    },
);

const emit = defineEmits<{
    "update:modelValue": [value: T[] | T | null];
}>();

const inputValue = ref("");
const dropdownOpen = ref(false);
const creating = ref(false);

/** フィルタリング済み候補（未選択のもののみ） */
const filteredOptions = computed(() => {
    const input = inputValue.value.trim().toLowerCase();
    const selectedIds = selectedItems.value.map((v) => v.id);
    return props.options.filter(
        (o) => (!input || o.name.toLowerCase().includes(input)) && !selectedIds.includes(o.id),
    );
});

/** 現在の選択済みアイテム（複数選択時に使用） */
const selectedItems = computed<T[]>(() => {
    if (props.multiple) {
        return Array.isArray(props.modelValue) ? props.modelValue : [];
    }
    return [];
});

/** 単一選択時の選択済みアイテム */
const singleSelectedItem = computed<T | null>(() => {
    if (!props.multiple && !Array.isArray(props.modelValue)) {
        return (props.modelValue as T | null) ?? null;
    }
    return null;
});

/** アイテムを選択する */
const selectItem = (item: T) => {
    if (props.multiple) {
        const current = Array.isArray(props.modelValue) ? props.modelValue : [];
        if (!current.some((v) => v.id === item.id)) {
            emit("update:modelValue", [...current, item]);
        }
    } else {
        emit("update:modelValue", item);
    }
    inputValue.value = "";
    dropdownOpen.value = false;
};

/** アイテムを選択解除する */
const removeItem = (id: number) => {
    if (props.multiple) {
        const current = Array.isArray(props.modelValue) ? props.modelValue : [];
        emit("update:modelValue", current.filter((v) => v.id !== id));
    }
};

/** 単一選択のクリア */
const clearSingle = () => {
    emit("update:modelValue", null);
};

/** Enterキーで選択 or 新規作成 */
const selectOrCreate = () => {
    const trimmed = inputValue.value.trim();
    if (!trimmed) return;
    // 全候補（未選択フィルタあり）から完全一致を探す
    const exact = filteredOptions.value.find((o) => o.name === trimmed);
    if (exact) {
        selectItem(exact);
    } else if (props.onCreate) {
        createAndSelect();
    }
};

/** 新規作成してから選択する */
const createAndSelect = async () => {
    if (!props.onCreate) return;
    const name = inputValue.value.trim();
    if (!name) return;
    creating.value = true;
    try {
        const created = await props.onCreate(name);
        selectItem(created);
    } finally {
        creating.value = false;
    }
};

/** ドロップダウンを安全に閉じる（blurイベントのタイミングずれを考慮） */
const closeDropdown = () => {
    setTimeout(() => {
        dropdownOpen.value = false;
    }, 150);
};
</script>
