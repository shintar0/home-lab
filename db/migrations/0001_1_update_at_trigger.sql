-- recipe.histories テーブル用のトリガー
CREATE TRIGGER update_recipe_histories_timestamp
BEFORE UPDATE ON recipe.histories
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- recipe.menus テーブル用のトリガー
CREATE TRIGGER update_recipe_menus_timestamp
BEFORE UPDATE ON recipe.menus
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- recipe.stores テーブル用のトリガー
CREATE TRIGGER update_recipe_stores_timestamp
BEFORE UPDATE ON recipe.stores
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();