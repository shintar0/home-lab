## [7.8.3](https://github.com/shintar0/home-lab/compare/v7.8.2...v7.8.3) (2026-12-20)

### 🔥 コード削除

* money を単独アプリ（shintar0/money）に切り出して削除 ([#232](https://github.com/shintar0/home-lab/issues/232)) ([fef6ade](https://github.com/shintar0/home-lab/commit/fef6aded0380d288de3a54eb586dc5629ec39b81))

## [7.8.2](https://github.com/shintar0/home-lab/compare/v7.8.1...v7.8.2) (2026-12-20)

### ⚡️ 改善

* 本番イメージを alpine ベースにして 1.26GB → 575MB に削減 ([#231](https://github.com/shintar0/home-lab/issues/231)) ([d899268](https://github.com/shintar0/home-lab/commit/d89926823a1225e657ff2f0d53b26b745116c08e))

## [7.8.1](https://github.com/shintar0/home-lab/compare/v7.8.0...v7.8.1) (2026-12-20)

### 🔥 コード削除

* home-lab の golf 機能を削除（standalone golf に一本化） ([#230](https://github.com/shintar0/home-lab/issues/230)) ([2da475d](https://github.com/shintar0/home-lab/commit/2da475d435d98d2216deb96e4dc7d4bf3ac9cdaf))

## [7.8.0](https://github.com/shintar0/home-lab/compare/v7.7.2...v7.8.0) (2026-12-19)

### ✨ 新機能

* FEAT: cronジョブの実行結果をDozzleで追いやすくする ([868fcda](https://github.com/shintar0/home-lab/commit/868fcda082f9d87ffc5fa7c5f46f4730d87b904f))

## [7.7.2](https://github.com/shintar0/home-lab/compare/v7.7.1...v7.7.2) (2026-12-18)

### 🔥 コード削除

* 自宅サーバ移行に伴いSupabase依存を削除 ([effb3c6](https://github.com/shintar0/home-lab/commit/effb3c6aaa18edd270346a69bf25123b4963c1f9))

## [7.7.1](https://github.com/shintar0/home-lab/compare/v7.7.0...v7.7.1) (2026-11-14)

### 🐛 バグ修正

* FIX: swiper/cssのside-effect importの型エラーを解消 ([6116c78](https://github.com/shintar0/home-lab/commit/6116c7824a21b9459a006654544730ed63aa982b))

### 🔥 コード削除

* Check bun package updatesの停止 [no-deploy] ([a517298](https://github.com/shintar0/home-lab/commit/a5172980f46f0eb99914d6acd02f1f90a966b72b))
* Gmail連携とMail機能の削除 ([d351ca5](https://github.com/shintar0/home-lab/commit/d351ca547a6db3ef7caaf9ba0dd5c664553c1e08))

## [7.7.0](https://github.com/shintar0/home-lab/compare/v7.6.3...v7.7.0) (2026-11-13)

### ✨ 新機能

* FEAT: dev起動時にモバイルURLとQRコードを表示 ([1586e0e](https://github.com/shintar0/home-lab/commit/1586e0e5a0f115d4ce28c849ae20a0e487124792))

### 🐛 バグ修正

* FIX: DevContainerのポート転送設定を修正 ([93d82fc](https://github.com/shintar0/home-lab/commit/93d82fca7325ad9e57711aa85670b48802e66830))
* FIX: PR220レビュー指摘を反映 ([d93232b](https://github.com/shintar0/home-lab/commit/d93232b9f144e134b7f140d5d385c28c90dfc3e4))
* FIX: パスキー認証の失敗要因を解消 ([4d3608f](https://github.com/shintar0/home-lab/commit/4d3608faf97d80306d10bb61549233e1972ca0c8))
* FIX: 未使用のopenModeを削除しtypecheckエラーを解消 ([8cbb0f5](https://github.com/shintar0/home-lab/commit/8cbb0f53d05b864abd051cb1d659274610b7c9bd))

### 🔥 コード削除

* password機能の削除 ([b7db09c](https://github.com/shintar0/home-lab/commit/b7db09cc99db08d6a7371a89aff61f7c851923fb))
* 通知の停止: 投資信託下落・クラウド請求・バックアップ通知の廃止 ([52dcaaa](https://github.com/shintar0/home-lab/commit/52dcaaa77c5f525e4bcadfe96fdca1427699a473))

## [7.6.3](https://github.com/shintar0/home-lab/compare/v7.6.2...v7.6.3) (2026-05-02)

### 🐛 バグ修正

* FIX: Fly OOM対策 - --smol フラグ追加とフロントエンド依存の整理 ([62535ed](https://github.com/shintar0/home-lab/commit/62535ede25f9955b400ba9b18f9ea92dbdb3711e))
* FIX: チェーン店アイコン登録時にドメインのパスがカットされる問題を修正 ([#206](https://github.com/shintar0/home-lab/issues/206)) ([#209](https://github.com/shintar0/home-lab/issues/209)) ([17a9189](https://github.com/shintar0/home-lab/commit/17a91892e0779b8131ac82664b1db9b12cce0f6d))

## [7.6.2](https://github.com/shintar0/home-lab/compare/v7.6.1...v7.6.2) (2026-05-01)

### 🐛 バグ修正

* 前半のみ登録したラウンドの編集画面でスコア未入力コースが編集できない問題を修正 ([#205](https://github.com/shintar0/home-lab/issues/205)) ([7baea99](https://github.com/shintar0/home-lab/commit/7baea9973cac48c11c3675a3994968a283579731))

## [7.6.1](https://github.com/shintar0/home-lab/compare/v7.6.0...v7.6.1) (2026-05-01)

## [7.6.0](https://github.com/shintar0/home-lab/compare/v7.5.1...v7.6.0) (2026-05-01)

### ✨ 新機能

* ブックマークを指定アプリで開く機能を追加 ([#179](https://github.com/shintar0/home-lab/issues/179)) ([#201](https://github.com/shintar0/home-lab/issues/201)) ([699efa1](https://github.com/shintar0/home-lab/commit/699efa1c8c23f18c228a20cde0ff651d0587d79f))

## [7.5.1](https://github.com/shintar0/home-lab/compare/v7.5.0...v7.5.1) (2026-05-01)

## [7.5.0](https://github.com/shintar0/home-lab/compare/v7.4.0...v7.5.0) (2026-05-01)

### ✨ 新機能

* カラオケ曲にキーシフト（Key±）入力を追加 ([#194](https://github.com/shintar0/home-lab/issues/194)) ([cb8f4f0](https://github.com/shintar0/home-lab/commit/cb8f4f0340c444e1e7d75df515df976cb7887fa4))
* クラウド請求通知のON/OFF設定を追加し、通知定義をtypesに集約 ([#196](https://github.com/shintar0/home-lab/issues/196)) ([2e73fb7](https://github.com/shintar0/home-lab/commit/2e73fb7f6a48e8af8e10084d8f0127b1eb0ba341))
* サムネイルプレビューに×ボタンを追加・共通化 ([a19b5dc](https://github.com/shintar0/home-lab/commit/a19b5dc3d15e70e5fa2bf140ea31764b9dff922a))
* 投資信託下落通知機能の追加 ([bebdd1c](https://github.com/shintar0/home-lab/commit/bebdd1cbe3f6daba3c20448cb2fc82c78b4b85b6))

### 🐛 バグ修正

* FIX: fetch-tags を追加して semantic-release のタグ取得問題を防止 ([5010085](https://github.com/shintar0/home-lab/commit/50100851eb36c6f2aab8cccab9aeaee056bcb9e9))

## [7.5.0](https://github.com/shintar0/home-lab/compare/v7.4.0...v7.5.0) (2026-05-01)

### ✨ 新機能

* カラオケ曲にキーシフト（Key±）入力を追加 ([#194](https://github.com/shintar0/home-lab/issues/194)) ([cb8f4f0](https://github.com/shintar0/home-lab/commit/cb8f4f0340c444e1e7d75df515df976cb7887fa4))
* クラウド請求通知のON/OFF設定を追加し、通知定義をtypesに集約 ([#196](https://github.com/shintar0/home-lab/issues/196)) ([2e73fb7](https://github.com/shintar0/home-lab/commit/2e73fb7f6a48e8af8e10084d8f0127b1eb0ba341))
* サムネイルプレビューに×ボタンを追加・共通化 ([a19b5dc](https://github.com/shintar0/home-lab/commit/a19b5dc3d15e70e5fa2bf140ea31764b9dff922a))

### 🐛 バグ修正

* FIX: fetch-tags を追加して semantic-release のタグ取得問題を防止 ([5010085](https://github.com/shintar0/home-lab/commit/50100851eb36c6f2aab8cccab9aeaee056bcb9e9))

## [7.5.0](https://github.com/shintar0/home-lab/compare/v7.4.0...v7.5.0) (2026-05-01)

### ✨ 新機能

* カラオケ曲にキーシフト（Key±）入力を追加 ([#194](https://github.com/shintar0/home-lab/issues/194)) ([cb8f4f0](https://github.com/shintar0/home-lab/commit/cb8f4f0340c444e1e7d75df515df976cb7887fa4))
* クラウド請求通知のON/OFF設定を追加し、通知定義をtypesに集約 ([#196](https://github.com/shintar0/home-lab/issues/196)) ([2e73fb7](https://github.com/shintar0/home-lab/commit/2e73fb7f6a48e8af8e10084d8f0127b1eb0ba341))
* サムネイルプレビューに×ボタンを追加・共通化 ([a19b5dc](https://github.com/shintar0/home-lab/commit/a19b5dc3d15e70e5fa2bf140ea31764b9dff922a))

## [7.5.0](https://github.com/shintar0/home-lab/compare/v7.4.0...v7.5.0) (2026-05-01)

### ✨ 新機能

* カラオケ曲にキーシフト（Key±）入力を追加 ([#194](https://github.com/shintar0/home-lab/issues/194)) ([cb8f4f0](https://github.com/shintar0/home-lab/commit/cb8f4f0340c444e1e7d75df515df976cb7887fa4))
* サムネイルプレビューに×ボタンを追加・共通化 ([a19b5dc](https://github.com/shintar0/home-lab/commit/a19b5dc3d15e70e5fa2bf140ea31764b9dff922a))

## [7.5.0](https://github.com/shintar0/home-lab/compare/v7.4.0...v7.5.0) (2026-04-30)

### ✨ 新機能

* カラオケ曲にキーシフト（Key±）入力を追加 ([#194](https://github.com/shintar0/home-lab/issues/194)) ([cb8f4f0](https://github.com/shintar0/home-lab/commit/cb8f4f0340c444e1e7d75df515df976cb7887fa4))
* サムネイルプレビューに×ボタンを追加・共通化 ([a19b5dc](https://github.com/shintar0/home-lab/commit/a19b5dc3d15e70e5fa2bf140ea31764b9dff922a))

## [7.5.0](https://github.com/shintar0/home-lab/compare/v7.4.0...v7.5.0) (2026-04-30)

### ✨ 新機能

* カラオケ曲にキーシフト（Key±）入力を追加 ([#194](https://github.com/shintar0/home-lab/issues/194)) ([cb8f4f0](https://github.com/shintar0/home-lab/commit/cb8f4f0340c444e1e7d75df515df976cb7887fa4))
* サムネイルプレビューに×ボタンを追加・共通化 ([a19b5dc](https://github.com/shintar0/home-lab/commit/a19b5dc3d15e70e5fa2bf140ea31764b9dff922a))

## [7.5.0](https://github.com/shintar0/home-lab/compare/v7.4.0...v7.5.0) (2026-04-30)

### ✨ 新機能

* サムネイルプレビューに×ボタンを追加・共通化 ([e73de63](https://github.com/shintar0/home-lab/commit/e73de630ee981fef2ec40c5b7eeffab046f28c33))

## [7.4.0](https://github.com/shintar0/home-lab/compare/v7.3.2...v7.4.0) (2026-04-30)

### ✨ 新機能

* 通知のオンオフ機能 ([56fdb04](https://github.com/shintar0/home-lab/commit/56fdb04b2011398c36b0e190cbc2cc7a6bb6a2c9))

### 🐛 バグ修正

* 検証環境のデフォルトポートを10110に指定 ([9c0c8da](https://github.com/shintar0/home-lab/commit/9c0c8da600675b612aa1bcffa6c37e7bbfe727d6))

## [7.3.2](https://github.com/shintar0/home-lab/compare/v7.3.1...v7.3.2) (2026-04-30)

### ⚡️ 改善

* TypeScript 6対応: verbatimModuleSyntax を有効化 ([dcf4c4b](https://github.com/shintar0/home-lab/commit/dcf4c4b7a68b0d92af737fc05c2a6f69eb80b796))

### 🔥 コード削除

* dotfilesを削除 ([644fae4](https://github.com/shintar0/home-lab/commit/644fae4c5c2b26d8c4b3c8d3b294cbf14b190140))

## [7.3.1](https://github.com/shintar0/home-lab/compare/v7.3.0...v7.3.1) (2026-04-30)

### ⚡️ 改善

* カラオケの編集画面で画像の登録・削除を可能にする ([71fd37f](https://github.com/shintar0/home-lab/commit/71fd37f7ac0a46f1dc261c4701ee7343f1377d02))

## [7.3.0](https://github.com/shintar0/home-lab/compare/v7.2.4...v7.3.0) (2026-04-30)

### ✨ 新機能

* クラウド請求情報監視機能を実装 ([2264e23](https://github.com/shintar0/home-lab/commit/2264e230a3e4b34c729157e88e960be8182ad4ff))

### 🐛 バグ修正

* バックアップ処理でのDB接続エラー対応とエラーハンドリング改善 ([493b72d](https://github.com/shintar0/home-lab/commit/493b72de1cedd8351aecb420608faa4f7ec3116b)), closes [#181](https://github.com/shintar0/home-lab/issues/181)

## [7.2.4](https://github.com/shintar0/home-lab/compare/v7.2.3...v7.2.4) (2026-04-28)

## [7.2.3](https://github.com/shintar0/home-lab/compare/v7.2.2...v7.2.3) (2026-04-28)

### 🐛 バグ修正

* Dockerビルドエラーの修正 ([ccf56da](https://github.com/shintar0/home-lab/commit/ccf56da063961be5ca1d16691c115cbd3b022118))
* FIX: レビュー対応 - Dockerビルドエラーの修正方法を改善 ([fdc4d54](https://github.com/shintar0/home-lab/commit/fdc4d54095a274c855bb558c4b15e6100f756ba1))

## [7.2.2](https://github.com/shintar0/home-lab/compare/v7.2.1...v7.2.2) (2026-04-26)

### 🐛 バグ修正

* bunユーザーのUID重複とstartスクリプトのnode残存を修正 ([b9d176e](https://github.com/shintar0/home-lab/commit/b9d176e7262e1aed2c5280ff614fa934cfc09357))

## [7.2.1](https://github.com/shintar0/home-lab/compare/v7.2.0...v7.2.1) (2026-04-25)

### 🐛 バグ修正

* FIX: DockerfileのロックファイルをBun新形式に対応 ([3fb3be0](https://github.com/shintar0/home-lab/commit/3fb3be07baf11fdb32616693b3631a1316141387))
* vitestの起動コマンドをnpx -> bun に修正 ([1b5d2a1](https://github.com/shintar0/home-lab/commit/1b5d2a13bb3b9779c0baf0a9092606b64708a13b))

## [7.2.0](https://github.com/shintar0/home-lab/compare/v7.1.4...v7.2.0) (2026-04-21)

### ✨ 新機能

* pnpm -> bun への移行 ([683ff61](https://github.com/shintar0/home-lab/commit/683ff6190c5cd245a9ca44b7a38a482538bca55d))

### 🐛 バグ修正

* bunfig.toml のコピータイミング修正 ([ca9db81](https://github.com/shintar0/home-lab/commit/ca9db81dc3b7680dc4b33c73384e04b9d5899511))

## [7.1.4](https://github.com/shintar0/home-lab/compare/v7.1.3...v7.1.4) (2026-04-21)

### 🐛 バグ修正

* FIX: devcontainerでSSHエイリアスが解決できずPushが失敗する問題の修正 ([9492089](https://github.com/shintar0/home-lab/commit/94920891aeb5261704a40bb7aa435eda7be05bce)), closes [#158](https://github.com/shintar0/home-lab/issues/158)

## [7.1.3](https://github.com/shintar0/home-lab/compare/v7.1.2...v7.1.3) (2026-04-16)

## [7.1.2](https://github.com/shintar0/home-lab/compare/v7.1.1...v7.1.2) (2026-04-12)

### 🐛 バグ修正

* karaoke 画像保存時のPaloadTooLargeErrorを修正 ([80c3581](https://github.com/shintar0/home-lab/commit/80c3581bfd2751961d99376e6e8c5de848aa7886))

## [7.1.1](https://github.com/shintar0/home-lab/compare/v7.1.0...v7.1.1) (2026-04-11)

### 🩹 簡易修正

* [#153](https://github.com/shintar0/home-lab/issues/153)レビュー修正 ([ae1c920](https://github.com/shintar0/home-lab/commit/ae1c92028de105fac5758d1f280a2ad47f151b63))

### ⚡️ 改善

* [#151anniversary](https://github.com/shintar0/home-lab/issues/151anniversary):編集機能を追加 ([da30a90](https://github.com/shintar0/home-lab/commit/da30a9043fc9b4ac0b97245e8e4ccff5aaa5ee25))

## [7.1.0](https://github.com/shintar0/home-lab/compare/v7.0.0...v7.1.0) (2026-04-11)

### ✨ 新機能

* karaoke: カラオケ持ち曲機能を追加 ([51bcf3b](https://github.com/shintar0/home-lab/commit/51bcf3b726e0fbda65576cea735f3b79d15bc12d))

### 🩹 簡易修正

* [#150](https://github.com/shintar0/home-lab/issues/150)レビュー修正 ([485804f](https://github.com/shintar0/home-lab/commit/485804f1229081770b80d55bab6f8e252d79d7fc))

## [7.0.0](https://github.com/shintar0/home-lab/compare/v6.1.10...v7.0.0) (2026-04-10)

### 💥 破壊的変更

* SemanticReleaseへの置き換え ([a36f6ad](https://github.com/shintar0/home-lab/commit/a36f6adbe0717b8dc418a39e0f4145d11a14cc82))

### 🐛 バグ修正

* LEFTHOOK: 0 を環境変数に追加することで、semantic-release が行う git commit の際だけ lefthook を無効化 ([6e1e3e0](https://github.com/shintar0/home-lab/commit/6e1e3e02ddff3055e77146069ac84734e83f17e2))

### 🩹 簡易修正

* [#148](https://github.com/shintar0/home-lab/issues/148) レビュー修正 ([580623f](https://github.com/shintar0/home-lab/commit/580623f70475267b6ced444df3c56ba473d980df))
