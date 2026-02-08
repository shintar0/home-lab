# Web（フロントエンド）設計

## 概要

Vue 3のComposition APIを使用したSPA（Single Page Application）です。

## ルーティング設計

### ルート一覧

| パス | コンポーネント | 説明 |
|------|---------------|------|
| /settings | Settings.vue | 設定 |

## コンポーネント設計

### Documentation.vue（ドキュメント表示）

**機能:**
- ドキュメントカテゴリ選択
  - Versions（バージョン別仕様書）
  - Docs（基本設計）
  - API（API設計）
  - DB（DB設計）
  - Web（Web設計）
- Markdownの表示

### Settings.vue（設定）

**機能:**
- テーマ変更
- アプリ情報表示
- 各種管理画面へのリンク

## スタイリング

### TailwindCSS + daisyUI

**ユーティリティクラス:**
- `container`: コンテンツの最大幅を設定
- `mx-auto`: 中央揃え
- `p-4`: パディング
- `space-y-4`: 縦方向のマージン

**daisyUIコンポーネント:**
- `btn`: ボタン
- `card`: カード
- `input`: 入力フィールド
- `select`: セレクトボックス
- `modal`: モーダル
- `badge`: バッジ
- `loading`: ローディングインジケータ

**テーマ:**
- 19種類のテーマから選択可能
- `data-theme`属性で動的に切り替え

## レスポンシブデザイン

### ブレークポイント

| サイズ | 幅 | 用途 |
|--------|-----|------|
| デフォルト | ~640px | スマートフォン |
| sm | 640px~ | タブレット縦 |
| md | 768px~ | タブレット横 |
| lg | 1024px~ | PC |
| xl | 1280px~ | 大画面PC |

### コンテナ最大幅

- スマホ/タブレット: 672px
- PC（lg以上）: 1024px
- 大画面（xl以上）: 1280px

## 状態管理パターン

### ローカル状態

各コンポーネント内で完結する状態は`ref`/`reactive`で管理します。

```typescript
const count = ref(0)
const user = reactive({ name: "", email: "" })
```

### API状態

API呼び出しの状態を管理します。

```typescript
const isLoading = ref(false)
const error = ref<string | null>(null)

const fetchData = async () => {
  isLoading.value = true
  error.value = null
  try {
    const data = await api.get('/endpoint')
    // データ処理
  } catch (e) {
    error.value = e.message
  } finally {
    isLoading.value = false
  }
}
```

## エラーハンドリング

### try-catchパターン

```typescript
try {
  await api.post('/dishes', newDish)
  // 成功時の処理
} catch (error) {
  alert(`エラー: ${error.message}`)
}
```

### ローディング表示

```vue
<div v-if="isLoading" class="loading loading-spinner"></div>
<div v-else>
  <!-- コンテンツ -->
</div>
```

## APIクライアント（utils/api.ts）

**機能:**
- `get(url)`: GETリクエスト
- `post(url, data)`: POSTリクエスト
- `put(url, data)`: PUTリクエスト
- `del(url)`: DELETEリクエスト

**エラーハンドリング:**
- レスポンスが!okの場合はエラーをthrow
- エラーメッセージをレスポンスから抽出

## フォームバリデーション

### クライアント側

- 必須項目チェック
- 型チェック
- 範囲チェック

```vue
<input 
  v-model="form.name"
  required
  maxlength="100"
  class="input input-bordered"
>
```

### サーバー側

- クライアント側のバリデーションを通過してもサーバー側で再度チェック
- データベース整合性チェック

## パフォーマンス最適化

### 遅延ロード

```typescript
const Documentation = () => import('./views/Documentation.vue')
```

### メモ化

```typescript
const filteredDishes = computed(() => {
  return dishes.value.filter(dish => dish.name.includes(searchText.value))
})
```

## アクセシビリティ

### キーボード操作

- Tabキーでフォーカス移動
- Enterキーで決定

### ARIAラベル

```vue
<button aria-label="料理を追加">
  <svg><!-- アイコン --></svg>
</button>
```

## 将来の拡張
