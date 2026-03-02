-- Custom SQL migration file, put your code below! --
-- 初回パスキー登録に必要な管理者コードをsettingsテーブルに格納する
INSERT INTO common.settings (key, value, created_at, updated_at)
VALUES ('admin_code', '0147', NOW(), NOW())
ON CONFLICT (key) DO NOTHING;
