# API設計

## 概要

RESTful APIの設計に基づき、各リソースに対してCRUD操作を提供します。

## レスポンス形式

すべてのAPIレスポンスはJSON形式です。

## HTTPステータスコード

- `200 OK`: 成功（GET, PUT）
- `201 Created`: 作成成功（POST）
- `204 No Content`: 削除成功（DELETE）
- `400 Bad Request`: リクエストが不正
- `404 Not Found`: リソースが見つからない
- `500 Internal Server Error`: サーバーエラー

## バリデーション

### 共通ルール

- 必須フィールドが空の場合は400エラー
- 存在しないIDを指定した場合は404エラー
- データ型が不正な場合は400エラー

## エラーコード

| コード | 説明 |
|--------|------|
| 400 | リクエストが不正です |
| 404 | リソースが見つかりません |
| 500 | サーバー内部エラーが発生しました |

---

## Karaoke API

カラオケ持ち曲管理機能のAPIです。曲・アーティスト・シチュエーションの3リソースで構成されます。

### 曲

#### `GET /api/karaoke`

カラオケ曲一覧を取得します。アーティスト・シチュエーション情報を含みます。

**クエリパラメータ**

| パラメータ | 型 | 説明 |
|---|---|---|
| `situation_id` | number (任意) | 指定したシチュエーションが付いた曲のみ返す |
| `artist_id` | number (任意) | 指定したアーティストの曲のみ返す |

**レスポンス例** `200 OK`

```json
[
  {
    "id": 1,
    "title": "曲名",
    "artist_id": 1,
    "thumbnail": null,
    "difficulty": "normal",
    "proficiency": "owned",
    "has_sung": true,
    "can_sing": true,
    "created_at": "2025-01-01T00:00:00.000Z",
    "updated_at": "2025-01-01T00:00:00.000Z",
    "artist": { "id": 1, "name": "アーティスト名", ... },
    "situations": [{ "id": 1, "name": "シチュエーション名", ... }]
  }
]
```

#### `GET /api/karaoke/:id`

指定IDの曲詳細を取得します。

**レスポンス** `200 OK` — `KaraokeSongWithDetails`

#### `POST /api/karaoke`

曲を新規登録します。

**リクエストボディ**

| フィールド | 型 | 説明 |
|---|---|---|
| `title` | string (必須) | 曲名 |
| `artist_id` | number (必須) | アーティストID |
| `thumbnail` | string \| null (任意) | base64形式のサムネイル画像 |
| `difficulty` | `"easy"` \| `"normal"` \| `"hard"` (必須) | 歌唱難易度 |
| `proficiency` | `"owned"` \| `"almost"` \| `"vague"` (必須) | 習熟度 |
| `has_sung` | boolean (任意, 既定: `false`) | カラオケで歌ったことがあるか |
| `can_sing` | boolean (任意, 既定: `true`) | 歌えるか。`false` は「音域・リズム等の理由で歌えない」と明示的に判定した場合のみ指定。省略時は `true`（歌える）として扱う |
| `situation_ids` | number[] (任意, 既定: `[]`) | 付与するシチュエーションIDの配列 |

**レスポンス** `201 Created` — `KaraokeSongWithDetails`

#### `PUT /api/karaoke/:id`

曲情報を更新します。リクエストボディのフィールドはすべて任意です（部分更新）。

**レスポンス** `200 OK` — `KaraokeSongWithDetails`

#### `DELETE /api/karaoke/:id`

曲を削除します。

**レスポンス** `204 No Content`

---

### アーティスト

#### `GET /api/karaoke/artists`

アーティスト一覧を取得します。

**レスポンス** `200 OK` — `KaraokeArtist[]`

#### `POST /api/karaoke/artists`

アーティストを新規作成します。

**リクエストボディ**

| フィールド | 型 | 説明 |
|---|---|---|
| `name` | string (必須) | アーティスト名（schema内でユニーク） |

**レスポンス** `201 Created` — `KaraokeArtist`

#### `DELETE /api/karaoke/artists/:artistId`

アーティストを削除します。曲が紐付いている場合は削除不可（`restrict`）。

**レスポンス** `204 No Content`

---

### シチュエーション

#### `GET /api/karaoke/situations`

シチュエーション一覧を取得します。

**レスポンス** `200 OK` — `KaraokeSituation[]`

#### `POST /api/karaoke/situations`

シチュエーションを新規作成します。

**リクエストボディ**

| フィールド | 型 | 説明 |
|---|---|---|
| `name` | string (必須) | シチュエーション名（schema内でユニーク） |

**レスポンス** `201 Created` — `KaraokeSituation`

#### `DELETE /api/karaoke/situations/:situationId`

シチュエーションを削除します。

**レスポンス** `204 No Content`

#### `GET /api/karaoke/:id/situations`

指定した曲に紐付いたシチュエーション一覧を取得します。

**レスポンス** `200 OK` — `KaraokeSituation[]`

#### `POST /api/karaoke/:id/situations`

曲にシチュエーションを付けます。

**リクエストボディ**

| フィールド | 型 | 説明 |
|---|---|---|
| `situation_id` | number (必須) | 付与するシチュエーションID |

**レスポンス** `201 Created` — `KaraokeSongSituation`

#### `DELETE /api/karaoke/:id/situations/:situationId`

曲からシチュエーションを外します。

**レスポンス** `204 No Content`
