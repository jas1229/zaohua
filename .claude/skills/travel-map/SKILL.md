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
