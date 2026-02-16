# home-lab

![Node.js](https://img.shields.io/badge/Node.js-20-green?logo=node.js)
![pnpm](https://img.shields.io/badge/pnpm-10.26.0-F69220?logo=pnpm)
![Vue](https://img.shields.io/badge/Vue-3.4.15-42b883?logo=vue.js)
![Express](https://img.shields.io/badge/Express-4.18.2-000000?logo=express)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4.1-38B2AC?logo=tailwind-css)
![daisyUI](https://img.shields.io/badge/daisyUI-4.6.0-5A0EF8?logo=daisyui)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791?logo=postgresql)
![drizzle](https://img.shields.io/badge/drizzle-0.45.1-0A7EA4)
![Biome](https://img.shields.io/badge/Biome-2.3.10-60A5FA)
![Lefthook](https://img.shields.io/badge/Lefthook-2.0.13-orange)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3.3-3178C6?logo=typescript)
![Vite](https://img.shields.io/badge/Vite-5.0.11-646CFF?logo=vite)
![VSCode](https://img.shields.io/badge/VSCode-IDE-007ACC?logo=visualstudiocode)
![DevContainer](https://img.shields.io/badge/DevContainer-Node%2020-blue?logo=docker)

<img src="assets/image/sample-top-image.png" />

## Feature

- Money: 家計簿管理
- Golf: ゴルフスコア管理
- Growth: 成長曲線
- Recipe: レシピ管理

## DB

### PSQLコマンドによるコマンドラインからの操作

```bash
## DEV
psql -U postgres -d postgres -h postgres
## TEST
psql -U test_user -d test_db -h test-postgres
```

```psql
-- テーブル一覧表示
\dt
```

### DB初期化

```bash
dropdb -U test_user -h test-postgres test_db
createdb -U test_user -h test-postgres test_db

### Drizzleによるマイグレーションのやり直しについて

[メモ](docs/drizzle-memo.md)
