# データベース設計

## 概要

PostgreSQLを使用したRDB設計です。第三正規化まで実施し、データの整合性を保ちます。

## スキーマ設計

各大機能ごとにスキーマを分割しています。（共通部分は`common`スキーマを利用）

## テーブル設計

- 原則、主キーは`id`
- 日時を表す場合は`過去分詞+_at`（例: `created_at`: 作成日時）
- 日付を表す場合は`過去分詞+_date`（例:`ate_date`: 食事日）

## テーブル一覧

### `karaoke` スキーマ

カラオケ持ち曲管理機能のテーブル群です。

| テーブル名 | 説明 |
|---|---|
| `karaoke.artists` | アーティストマスタ。`name` はスキーマ内でユニーク |
| `karaoke.songs` | カラオケ曲。難易度 (`difficulty`) と習熟度 (`proficiency`) を管理 |
| `karaoke.situations` | シチュエーションマスタ（例: 合コン・飲み会など）。`name` はスキーマ内でユニーク |
| `karaoke.song_situations` | 曲とシチュエーションの中間テーブル。`(song_id, situation_id)` でユニーク制約あり |

**`karaoke.songs` の主なカラム**

| カラム名 | 型 | 説明 |
|---|---|---|
| `difficulty` | varchar | `easy` / `normal` / `hard` |
| `proficiency` | varchar | `owned`（持ち歌） / `almost`（あとちょっと） / `vague`（あやふや） |
| `has_sung` | boolean | カラオケで歌ったことがあるか（既定: `false`） |
| `can_sing` | boolean | 歌えるか（既定: `true`）。`false` は「音域・リズム等の理由で歌えない」と明示的に判定した場合のみ。UIでは `false` のときだけ「歌えない」バッジを表示し、`true` は何も表示しない |
| `thumbnail` | text | base64形式のサムネイル画像（任意） |

---

## PSQLコマンドによるコマンドラインからの操作

### 接続

```bash
## DEV
PGPASSWORD=postgres psql -U postgres -d postgres -h postgres
## TEST
PGPASSWORD=test_password psql -U test_user -d test_db -h test-postgres
```

> **NOTE**: PostgreSQLのDockerイメージは `POSTGRES_PASSWORD` をデータディレクトリの**初回初期化時のみ**使用します。
> ボリュームにデータが残っている状態でDevContainerをRebuildしてもパスワードは更新されません。
> パスワード認証に失敗した場合は、ホスト側から以下でリセットしてください（Unixソケット経由のため認証不要）：
> ```bash
> docker exec home-lab-postgres-vsc psql -U postgres -c "ALTER USER postgres WITH PASSWORD 'postgres';"
> ```

### テーブル一覧表示

```psql
\dt
```

### DB初期化

```bash
dropdb -U test_user -h test-postgres test_db
createdb -U test_user -h test-postgres test_db
```

## Drizzleによるマイグレーションのやり直し

特定の migration（例：0055）だけを「なかったことにする」ための最小手順。

### 🎯 目的

例：**0054 までは残したいが、0055 を取り消したい**  
→ DB と migration を「0054 の状態」に戻す。

### 1. migration ファイルを削除する

```bash
rm db/migrations/0055_*.sql
```

### 2. DB の管理テーブルから該当 migration を削除する

PostgreSQL に入って実行：

```sql
DELETE FROM __drizzle_migrations WHERE id = 55;
-- または
DELETE FROM __drizzle_migrations WHERE name LIKE '0055%';
```

### 3. 0055 が DB に変更を加えていた場合は手動で戻す

例：テーブルを作っていた場合

```sql
DROP TABLE IF EXISTS common.hoge;
```

※ 変更内容に応じて適切に戻す。

### 4. これで 0054 の状態に戻る

- migration ファイル：0055 が削除される  
- DB の管理テーブル：0055 の記録が削除される  
- DB の実データ：0055 の変更を手動で戻すことで整合性が取れる

### 📝 注意点

- Drizzle は **down migration を自動生成しない**  
- 巻き戻しは  
  - migration ファイル削除  
  - DB の管理テーブルから該当行削除  
  - 必要なら DB の変更を手動で戻す  
  の 3 ステップで行う  
- チーム開発では「間違った migration は削除して再生成」が最も安全


## seedファイルの実行

```bash
## prod
PGPASSWORD='<your-password>' PGSSLMODE=require psql -h <session-pooler-host> -U <supabase-user> -d postgres -f db/seeds/standard_growth_data.sql
## dev
PGPASSWORD=postgres psql -h postgres -U postgres -d postgres -f db/seeds/standard_growth_data.sql
## test
PGPASSWORD=test_password psql -h test-postgres -U test_user -d test_db -f db/seeds/standard_growth_data.sql
```