# 控制页协议按钮收敛与重启弹窗提示优化（SPEC）

配套一期前端 SPEC：`docs/superpowers/specs/ykc-ops-commands/2026-12-22-ykc-ops-commands-web-design.md`  
配套后端端口检测 SPEC：`charging-cloud/docs/superpowers/specs/ykc-ops-commands/2026-12-22-ykc-ops-readdata-and-error-message-design.md`

## 1. 结论

1. 汽车控制页（`/device/setCarDevice`）的「端口检测」和「远程升级」按钮改为仅云快充汽车桩（`isYkcPile`）显示，与「工作参数」「同步时间」保持一致。
2. 远程重启弹窗去掉行内灰字提示，改为与工作参数弹窗一致的 `el-tooltip` 风格，挂在「执行方式」标签旁。
3. 后端接口、权限点、远程重启提交逻辑与工作参数弹窗均不改。

## 2. 按钮显示规则

在 `src/views/device/setCarDevice.vue`「检测与维护」分组中：

| 按钮 | 显示条件 |
| --- | --- |
| 端口检测 | `isYkcPile && btnAuthen.permsVerifAuthention(rulePerm(':device:controller:query', 2))` |
| 远程重启 | `btnAuthen.permsVerifAuthention(rulePerm(':device:controller:restart', 2))`（不变） |
| 工作参数 | `isYkcPile && btnAuthen.permsVerifAuthention(rulePerm(':device:controller:set', 2))`（不变） |
| 同步时间 | `isYkcPile && btnAuthen.permsVerifAuthention(rulePerm(':device:controller:set', 2))`（不变） |
| 远程升级 | `isYkcPile && btnAuthen.permsVerifAuthention(':device:car:ykcRemoteUpdate:send')` |

## 3. 远程重启弹窗提示

- 移除 `<div class="work-params-note">有枪正在充电时默认空闲执行。立即重启会中断当前充电。</div>` 所在表单项。
- 在「执行方式」`<template slot="label">` 中使用 `<el-tooltip effect="dark" placement="top" content="有枪正在充电时默认空闲执行。立即重启会中断当前充电。"><i class="el-icon-warning-outline hint-icon" /></el-tooltip>`。
- `.work-params-note` 样式仍用于工作参数弹窗的 `workParamsHint`，保留不删。

## 4. 验证

- `npx eslint src/views/device/setCarDevice.vue` 无报错。
- 云快充汽车桩控制页显示：端口检测、远程重启、工作参数、同步时间、远程升级；点击远程重启弹窗，「执行方式」旁展示 tooltip 图标，不再有行内灰字。
- 非云快充汽车桩控制页隐藏：端口检测、工作参数、同步时间、远程升级；保留远程重启及蔚嘉参数查询按钮。
