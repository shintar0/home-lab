/**
 * key_shift の値を表示用ラベルに変換する
 * - 0    → "原曲キー"
 * - -12  → "1oct↓"
 * - 正数 → "+N"
 * - 負数 → "-N"
 */
export function formatKeyShift(keyShift: number): string {
	if (keyShift === 0) return "原曲キー";
	if (keyShift === -12) return "1oct↓";
	return keyShift > 0 ? `+${keyShift}` : String(keyShift);
}

/**
 * key_shift の値をバッジ用ラベルに変換する（一覧表示用）
 * - -12  → "1oct↓"
 * - 正数 → "Key+N"
 * - 負数 → "KeyN"
 */
export function formatKeyShiftBadge(keyShift: number): string {
	if (keyShift === -12) return "1oct↓";
	return keyShift > 0 ? `Key+${keyShift}` : `Key${keyShift}`;
}
