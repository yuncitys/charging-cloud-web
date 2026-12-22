# 云快充运维指令 Web 实施计划

> 配套 SPEC：[`docs/superpowers/specs/ykc-ops-commands/2026-12-22-ykc-ops-commands-web-design.md`](../../specs/ykc-ops-commands/2026-12-22-ykc-ops-commands-web-design.md)

**Goal：** 汽车控制页能对云快充桩做工作参数、空闲/立即重启和对时，并隐藏无效查询按钮。

## Task 1: 接口封装

- [x] `deviceList.js` 增加 `setCarWorkParams`、`syncDeviceTime`
- [x] `restartDevice` 继续复用，云快充调用时带 `exeType`

## Task 2: 控制页

- [x] `setCarDevice.vue` 按 `deviceSender` 显隐云快充按钮和蔚嘉查询按钮
- [x] 工作参数弹窗、重启方式选择、同步时间
- [x] 充电中默认空闲重启，立即重启二次确认

## Task 3: 验证

- [x] 云快充控制页走通四项动作，通讯日志出现中文应答
- [x] 蔚汽车桩仍显示三个查询按钮
