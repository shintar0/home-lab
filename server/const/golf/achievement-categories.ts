/**
 * ゴルフ実績カテゴリの定義ファイル
 * 各実績の条件・ラベル・説明を一元管理する
 */

/** 実績判定で使用するホール単位のデータ */
export type AchievementHoleRow = {
	round_id: number;
	strokes: number;
	putters: number;
	par: number;
	hole_number: number;
};

/** 実績判定で使用するラウンド単位のデータ */
export type RoundAchievementData = {
	id: number;
	played_at: Date;
	total_strokes: number;
	max_over_par: number;
	max_putts: number;
	holes: AchievementHoleRow[];
	club_name: string | null;
	course_names: string | null;
};

/** 実績項目の定義型 */
export type AchievementItemDefinition = {
	id: string;
	label: string;
	description: string;
	/** ラウンド全体を対象とした達成条件 */
	checkRound?: (round: RoundAchievementData) => boolean;
	/** ホール単位の達成条件（最初にマッチしたホールを記録） */
	checkHole?: (
		round: RoundAchievementData,
		hole: AchievementHoleRow,
	) => boolean;
	/** 達成時の詳細テキスト生成（例：「45打」「ホール1（par4）」） */
	detailFormatter?: (params: {
		round: RoundAchievementData;
		hole?: AchievementHoleRow;
	}) => string;
};

/** 実績カテゴリの定義型 */
export type AchievementCategoryDefinition = {
	id: string;
	label: string;
	hint: string;
	items: AchievementItemDefinition[];
};

export const ACHIEVEMENT_CATEGORIES: AchievementCategoryDefinition[] = [
	{
		id: "score-18",
		label: "Pace Scores",
		hint: "スコア（18刻み）",
		items: [
			{
				id: "score-126",
				label: "126切り（トリペース）",
				description: "1ラウンドで126打以下",
				checkRound: (round) => round.total_strokes <= 126,
				detailFormatter: ({ round }) => `${round.total_strokes}打`,
			},
			{
				id: "score-108",
				label: "108切り（ダボペース）",
				description: "1ラウンドで108打以下",
				checkRound: (round) => round.total_strokes <= 108,
				detailFormatter: ({ round }) => `${round.total_strokes}打`,
			},
			{
				id: "score-90",
				label: "90切り（ボギーペース）",
				description: "1ラウンドで90打以下",
				checkRound: (round) => round.total_strokes <= 90,
				detailFormatter: ({ round }) => `${round.total_strokes}打`,
			},
			{
				id: "score-72",
				label: "72切り（パープレー）",
				description: "1ラウンドで72打以下",
				checkRound: (round) => round.total_strokes <= 72,
				detailFormatter: ({ round }) => `${round.total_strokes}打`,
			},
		],
	},
	{
		id: "score-round",
		label: "Milestone Scores",
		hint: "スコア（10刻み）",
		items: [
			{
				id: "score-120",
				label: "120切り",
				description: "1ラウンドで120打以下",
				checkRound: (round) => round.total_strokes <= 120,
				detailFormatter: ({ round }) => `${round.total_strokes}打`,
			},
			{
				id: "score-110",
				label: "110切り",
				description: "1ラウンドで110打以下",
				checkRound: (round) => round.total_strokes <= 110,
				detailFormatter: ({ round }) => `${round.total_strokes}打`,
			},
			{
				id: "score-100",
				label: "100切り",
				description: "1ラウンドで100打以下",
				checkRound: (round) => round.total_strokes <= 100,
				detailFormatter: ({ round }) => `${round.total_strokes}打`,
			},
			{
				id: "score-80",
				label: "80切り",
				description: "1ラウンドで80打以下",
				checkRound: (round) => round.total_strokes <= 80,
				detailFormatter: ({ round }) => `${round.total_strokes}打`,
			},
		],
	},
	{
		id: "hole",
		label: "First-Time Scores",
		hint: "ホールスコア（初めて）",
		items: [
			{
				id: "hole-par",
				label: "初のパー",
				description: "初めてパーを取ったホール",
				checkHole: (_round, hole) => hole.strokes === hole.par,
				detailFormatter: ({ hole }) =>
					`ホール${hole?.hole_number ?? "?"}（par${hole?.par ?? "?"}）`,
			},
			{
				id: "hole-birdie",
				label: "初のバーディー",
				description: "初めてバーディーを取ったホール",
				checkHole: (_round, hole) => hole.strokes === hole.par - 1,
				detailFormatter: ({ hole }) =>
					`ホール${hole?.hole_number ?? "?"}（par${hole?.par ?? "?"}）`,
			},
			{
				id: "hole-eagle",
				label: "初のイーグル",
				description: "初めてイーグルを取ったホール",
				checkHole: (_round, hole) => hole.strokes === hole.par - 2,
				detailFormatter: ({ hole }) =>
					`ホール${hole?.hole_number ?? "?"}（par${hole?.par ?? "?"}）`,
			},
			{
				id: "hole-hole-in-one",
				label: "初のホールインワン",
				description: "初めて1打でカップに入ったホール",
				checkHole: (_round, hole) => hole.strokes === 1,
				detailFormatter: ({ hole }) =>
					`ホール${hole?.hole_number ?? "?"}（par${hole?.par ?? "?"}）`,
			},
		],
	},
	{
		id: "stability",
		label: "Score Stability",
		hint: "安定したスコア",
		items: [
			{
				id: "stability-no-3putt",
				label: "3パットなし",
				description: "1ラウンドで3パットを1度も記録しなかった",
				checkRound: (round) => round.max_putts <= 2,
				detailFormatter: ({ round }) => `最大 ${round.max_putts}パット`,
			},
			{
				id: "stability-plus-5",
				label: "初の+5以上なし",
				description: "+5以上を1ホールも出さなかったラウンド",
				checkRound: (round) => round.max_over_par < 5,
				detailFormatter: ({ round }) => `最大 +${round.max_over_par}`,
			},
			{
				id: "stability-plus-4",
				label: "初の+4以上なし",
				description: "+4以上を1ホールも出さなかったラウンド",
				checkRound: (round) => round.max_over_par < 4,
				detailFormatter: ({ round }) => `最大 +${round.max_over_par}`,
			},
			{
				id: "stability-plus-3",
				label: "初の+3以上なし",
				description: "+3以上を1ホールも出さなかったラウンド",
				checkRound: (round) => round.max_over_par < 3,
				detailFormatter: ({ round }) => `最大 +${round.max_over_par}`,
			},
			{
				id: "stability-double-par",
				label: "ダブルパー無し",
				description: "すべてのホールでダブルパー未満を達成",
				checkRound: (round) =>
					round.holes.every((hole) => hole.strokes < hole.par * 2),
				detailFormatter: ({ round }) => `最大 +${round.max_over_par}`,
			},
			{
				id: "stability-no-double-bogey",
				label: "初のダボなし",
				description: "+2以上を1ホールも出さなかったラウンド",
				checkRound: (round) => round.max_over_par < 2,
				detailFormatter: ({ round }) => `最大 +${round.max_over_par}`,
			},
		],
	},
];
