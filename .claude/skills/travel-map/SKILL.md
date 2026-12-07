---
name: travel-map
description: 在本仓库的 travel-map/ 旅行地图中记录旅行、整理照片和同行朋友、调整地图贴纸，或导出可离线编辑并转发给朋友的单文件 HTML。用户提到记录旅行、旅行地图、加照片、加朋友、导出/保存地图时使用。
---

# 旅行地图（本仓库）

地图项目位于仓库的 `travel-map/` 目录，模板来自 https://github.com/lan1177/travel-map （MIT）。

- 所有操作都以 `travel-map/` 为工作目录。
- 完整流程见 `travel-map/.agents/skills/travel-map/SKILL.md`，其中的 `references/...` 链接都相对于 `travel-map/.agents/skills/travel-map/`。
- 首次运行：在 `travel-map/` 执行 `npm ci`，再 `npm run dev`（默认 http://127.0.0.1:4175/ ）。
- 修改数据后执行 `npm run check` 与 `npm run build`；要发给朋友时交付 `travel-map/dist/travel-map.html`。

## 发布网页

- 网页版由 GitHub Pages 从 `main` 分支根目录发布，地图在仓库根目录的 `map/`，地址为 https://jas1229.github.io/zaohua/map/ 。
- 每次更新旅行或相册后，在 `travel-map/` 执行 `npm run publish`（校验 + 构建到 `../map`），再提交 `travel-map/` 与 `map/` 的改动并推送到 `main`。
- 仓库和网页都是公开的：发布前提醒用户，`public/travel-journal/` 里的照片、朋友头像和留言会被任何人看到，只放大家同意公开的内容。

## 网页上的「＋ 添加地点」

- 首页左下角的「＋ 添加地点」可以点亮已有地点，或新建地点，并填写年月和同行朋友。新地点可输入地名点「自动定位」、用「用我现在的位置」，或在地球上轻点；后两种会自动识别地名。地名查询走 OpenStreetMap Nominatim（`travel-map/geocode.js`），需要联网，限每秒一次。
- 网页版：添加的内容只存在那台设备的浏览器里；点「保存地图」导出的文件会带上它们。
- 单文件地图：添加的内容写进文件本身，地图会立刻刷新，之后照常「保存地图」再转发。
- 用户把导出的文件发回来时，在 `travel-map/` 运行 `npm run import-additions -- <文件路径>`，把新地点和旅行并入 `data/destinations.json` 和 `data/trips.json`（重复导入会自动跳过），再 `npm run publish` 并推送到 `main`。照片和留言目前不会随这个命令导入。
- 新地点默认使用通用地点标记，需要专属贴纸时按 `travel-map/.agents/skills/travel-map/references/map-art.md` 处理。
