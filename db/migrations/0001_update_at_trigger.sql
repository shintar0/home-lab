-- drizzleコマンドではなく、自前実装（drizzleにはupdate_atの自動更新のような機能はなかったため。）
-- タイムスタンプ更新用の関数
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- settings テーブル用のトリガー
CREATE TRIGGER update_settings_timestamp
BEFORE UPDATE ON common.settings
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();
