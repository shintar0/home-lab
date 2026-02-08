# template-ts-boilerplate

![Node.js](https://img.shields.io/badge/Node.js-20-green?logo=node.js)
![pnpm](https://img.shields.io/badge/pnpm-10.26.0-F69220?logo=pnpm)
![Vue](https://img.shields.io/badge/Vue-3.4.15-42b883?logo=vue.js)
![Express](https://img.shields.io/badge/Express-4.18.2-000000?logo=express)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4.1-38B2AC?logo=tailwind-css)
![daisyUI](https://img.shields.io/badge/daisyUI-4.6.0-5A0EF8?logo=daisyui)
![SQLite](https://img.shields.io/badge/SQLite-better--sqlite3%209.2.2-003B57?logo=sqlite)
![Biome](https://img.shields.io/badge/Biome-2.3.10-60A5FA)
![Lefthook](https://img.shields.io/badge/Lefthook-2.0.13-orange)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3.3-3178C6?logo=typescript)
![Vite](https://img.shields.io/badge/Vite-5.0.11-646CFF?logo=vite)
![VSCode](https://img.shields.io/badge/VSCode-IDE-007ACC?logo=visualstudiocode)
![DevContainer](https://img.shields.io/badge/DevContainer-Node%2020-blue?logo=docker)

## カスタマイズ

1. `ReplaceME`の箇所を修正してください。

## DEPLOY

## rebuild

```bash
cd ~/Documents/ReplaceME/
docker compose up --build -d
```

### migrate

```bash
docker compose run --rm ReplaceME pnpm db:migrate:prod v2_0_0
```