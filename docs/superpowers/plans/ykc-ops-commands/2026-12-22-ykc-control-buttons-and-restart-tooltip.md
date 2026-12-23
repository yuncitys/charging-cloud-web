# 控制页协议按钮收敛与重启弹窗提示优化（PLAN）

> 配套 SPEC：[`docs/superpowers/specs/ykc-ops-commands/2026-12-22-ykc-control-buttons-and-restart-tooltip-design.md`](../../specs/ykc-ops-commands/2026-12-22-ykc-control-buttons-and-restart-tooltip-design.md)

**Goal：** 控制页「端口检测」「远程升级」仅云快充可见；远程重启弹窗提示统一为 tooltip 风格。

## Task 1: 文档

- [x] 写出 SPEC / PLAN

## Task 2: 前端改动

- [x] `src/views/device/setCarDevice.vue`：「端口检测」和「远程升级」按钮的 `v-if` 增加 `isYkcPile &&`
- [x] `src/views/device/setCarDevice.vue`：远程重启弹窗移除行内 `.work-params-note`，改为「执行方式」标签旁的 `el-tooltip`

## Task 3: 验证

- [x] `npx eslint src/views/device/setCarDevice.vue` 通过
- [x] 页面核对云快充桩与非云快充桩控制页按钮及重启弹窗 tooltip（2026-12-22 浏览器核对：云快充桩 7 个按钮、非云快充桩 4 个按钮、重启弹窗 tooltip 悬停可见）
