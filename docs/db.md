# データベース設計

## 概要

SQLiteを使用したリレーショナルデータベース設計です。第三正規化まで実施し、データの整合性を保ちます。

## テーブル一覧

### settings（設定）

アプリケーションの設定値を保存します。

| カラム名 | データ型 | 制約 | 説明 |
|----------|----------|------|------|
| key | TEXT | PRIMARY KEY | 設定キー |
| value | TEXT | NOT NULL | 設定値 |
| created_at | TEXT | NOT NULL | 作成日時 |
| updated_at | TEXT | NOT NULL | 更新日時 |

**インデックス:**
- PRIMARY KEY (key)

**サンプルデータ:**
```sql
INSERT INTO settings (key, value) VALUES ('theme', 'light');
```

## ER図

```
┌──────────┐
│ settings │
└──────────┘
```

## 初期化スクリプト

データベースの初期化は `scripts/init-db.js` で実行します。

```bash
pnpm db:init
```

## バックアップ

将来的に定期バックアップ機能を実装予定です（v1.0.0では未実装）。

## パフォーマンス考慮事項

- 各テーブルの主キーに自動的にインデックスが作成されます
- 外部キー制約により参照整合性を保証します
- eaten_atカラムにインデックスを作成し、日付検索を高速化します
