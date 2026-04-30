<template>
    <div class="max-w-lg mx-auto space-y-4 pb-6">
        <!-- ヘッダー -->
        <div class="flex items-center gap-2">
            <router-link to="/karaoke" class="btn btn-ghost btn-sm">
                <span class="material-symbols-outlined">arrow_back</span>
            </router-link>
            <h1 class="text-2xl font-bold">曲を追加</h1>
        </div>

        <div class="card bg-base-100 shadow border border-base-200">
            <div class="card-body space-y-3">
                <!-- 曲名 -->
                <label class="w-full">
                    <div class="label block mb-1 py-1">
                        <span>曲名 <span class="text-error">*</span></span>
                    </div>
                    <input v-model="form.title" type="text" class="input input-sm w-full" placeholder="曲名" />
                </label>

                <!-- アーティスト名（AutoComplete） -->
                <div class="w-full">
                    <div class="label block mb-1 py-1">
                        <span>アーティスト <span class="text-error">*</span></span>
                    </div>
                    <AutocompleteSelect :options="allArtists" v-model="form.selectedArtist" :multiple="false"
                        placeholder="アーティストを検索または新規作成..." :onCreate="createArtist" />
                </div>

                <!-- 歌唱難易度 -->
                <div class="w-full">
                    <div class="label block mb-1 py-1">
                        <span>歌唱難易度 <span class="text-error">*</span></span>
                    </div>
                    <div class="flex gap-2">
                        <label v-for="opt in difficultyOptions" :key="opt.value"
                            class="flex items-center gap-1 cursor-pointer">
                            <input type="radio" v-model="form.difficulty" :value="opt.value"
                                class="radio radio-sm radio-primary" />
                            <span class="text-sm">{{ opt.label }}</span>
                        </label>
                    </div>
                </div>

                <!-- 習熟度 -->
                <div class="w-full">
                    <div class="label block mb-1 py-1">
                        <span>習熟度 <span class="text-error">*</span></span>
                    </div>
                    <div class="flex gap-2 flex-wrap">
                        <label v-for="opt in proficiencyOptions" :key="opt.value"
                            class="flex items-center gap-1 cursor-pointer">
                            <input type="radio" v-model="form.proficiency" :value="opt.value"
                                class="radio radio-sm radio-primary" />
                            <span class="text-sm">{{ opt.label }}</span>
                        </label>
                    </div>
                </div>

                <!-- Key -->
                <div class="w-full">
                    <div class="label block mb-1 py-1"><span>Key</span></div>
                    <div class="flex items-center gap-2">
                        <button type="button" class="btn btn-sm btn-outline btn-square"
                            :disabled="form.key_shift <= -12"
                            @click="form.key_shift = Math.max(-12, form.key_shift - 1)">-</button>
                        <span class="w-20 text-center text-sm font-mono">
                            {{ form.key_shift === 0 ? '原曲キー' : form.key_shift === -12 ? '1oct↓' : form.key_shift > 0 ? `+${form.key_shift}` : String(form.key_shift) }}
                        </span>
                        <button type="button" class="btn btn-sm btn-outline btn-square"
                            :disabled="form.key_shift >= 12"
                            @click="form.key_shift = Math.min(12, form.key_shift + 1)">+</button>
                    </div>
                </div>

                <!-- 歌ったことがあるか / 歌えるか -->
                <div class="w-full space-y-1">
                    <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" v-model="form.has_sung" class="checkbox checkbox-sm checkbox-primary" />
                        <span class="text-sm">カラオケで歌ったことがある</span>
                    </label>
                    <!--
                        can_sing は「歌える（true）」がデフォルト。
                        チェックを入れる = 歌えない判定（false）を明示する操作。
                        通常は何もしない → チェックなし = 歌える、という運用を想定。
                    -->
                    <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" :checked="!form.can_sing"
                            @change="form.can_sing = !($event.target as HTMLInputElement).checked"
                            class="checkbox checkbox-sm checkbox-error" />
                        <span class="text-sm">歌えない（音域・リズム等の理由で歌えないと判断した場合にチェック）</span>
                    </label>
                </div>

                <!-- シチュエーション -->
                <div class="w-full">
                    <div class="label block mb-1 py-1"><span>シーン</span></div>
                    <AutocompleteSelect :options="allSituations" v-model="form.selectedSituations" :multiple="true"
                        placeholder="シーンを検索または新規作成..." :onCreate="createSituation" />
                </div>

                <!-- サムネイル -->
                <div class="w-full">
                    <div class="label block mb-1 py-1"><span>サムネイル</span></div>
                    <label class="btn btn-sm btn-outline w-full">
                        <span class="material-symbols-outlined text-sm">upload</span>
                        画像を選択
                        <input type="file" accept="image/*" class="hidden" @change="onThumbnailFileChange" />
                    </label>
                    <div v-if="form.thumbnail" class="mt-2 rounded-lg overflow-hidden h-28 bg-base-200">
                        <img :src="form.thumbnail" alt="サムネイル" class="w-full h-full object-contain" />
                    </div>
                </div>

                <!-- 保存ボタン -->
                <button class="btn btn-primary w-full" :disabled="!isFormValid || saving" @click="handleSave">
                    <span v-if="saving" class="loading loading-spinner loading-xs"></span>
                    追加
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import * as karaokeApi from "../../api/karaoke";
import type { KaraokeArtist, KaraokeSituation } from "../../../types/karaoke";
import AutocompleteSelect from "../../components/AutocompleteSelect.vue";
import { compressImage } from "../../utils/image";

const router = useRouter();
const saving = ref(false);
const allArtists = ref<KaraokeArtist[]>([]);
const allSituations = ref<KaraokeSituation[]>([]);

const difficultyOptions = [
    { value: "easy", label: "簡単" },
    { value: "normal", label: "普通" },
    { value: "hard", label: "難しい" },
] as const;

const proficiencyOptions = [
    { value: "owned", label: "持ち歌" },
    { value: "almost", label: "あとちょっと" },
    { value: "vague", label: "あやふや" },
] as const;

const form = reactive({
    title: "",
    selectedArtist: null as KaraokeArtist | null,
    difficulty: "normal" as "easy" | "normal" | "hard",
    proficiency: "vague" as "owned" | "almost" | "vague",
    has_sung: false,
    can_sing: true,
    key_shift: 0,
    thumbnail: null as string | null,
    selectedSituations: [] as KaraokeSituation[],
});

const isFormValid = computed(
    () =>
        form.title.trim().length > 0 &&
        form.selectedArtist !== null,
);

// ---- アーティスト新規作成コールバック ----
async function createArtist(name: string): Promise<KaraokeArtist> {
    const created = await karaokeApi.createKaraokeArtist(name);
    allArtists.value = [...allArtists.value, created].sort((a, b) =>
        a.name.localeCompare(b.name),
    );
    return created;
}

// ---- シチュエーション新規作成コールバック ----
async function createSituation(name: string): Promise<KaraokeSituation> {
    const created = await karaokeApi.createKaraokeSituation(name);
    allSituations.value = [...allSituations.value, created].sort((a, b) =>
        a.name.localeCompare(b.name),
    );
    return created;
}

// ---- サムネイル画像選択 ----
async function onThumbnailFileChange(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    form.thumbnail = await compressImage(file);
}

// ---- 保存 ----
async function handleSave() {
    if (!isFormValid.value || !form.selectedArtist) return;
    saving.value = true;
    try {
        const situationIds = form.selectedSituations.map((s) => s.id);
        await karaokeApi.createKaraokeSong({
            title: form.title.trim(),
            artist_id: form.selectedArtist.id,
            difficulty: form.difficulty,
            proficiency: form.proficiency,
            has_sung: form.has_sung,
            can_sing: form.can_sing,
            key_shift: form.key_shift,
            thumbnail: form.thumbnail ?? null,
            situation_ids: situationIds,
        });
        router.push("/karaoke/list");
    } finally {
        saving.value = false;
    }
}

onMounted(async () => {
    [allArtists.value, allSituations.value] = await Promise.all([
        karaokeApi.getKaraokeArtists(),
        karaokeApi.getKaraokeSituations(),
    ]);
});
</script>
