# 云快充运维指令 Web 设计规格

配套后端 SPEC：`charging-cloud/docs/superpowers/specs/ykc-ops-commands/2026-12-22-ykc-ops-commands-design.md`

## 页面

- 入口仍是汽车控制页 `/device/setCarDevice`，不新增菜单
- `/api/web/device/get` 已返回 `deviceSender`，用 `YKC_CAR_TCP_CLIENT` 判断云快充专用按钮
- 权限沿用现有控制页按钮：
  - 工作参数、同步时间：`rulePerm(':device:controller:set', 2)`
  - 远程重启：`rulePerm(':device:controller:restart', 2)`

## 交互

1. 「检测与维护」在云快充桩上增加「工作参数」：选择允许工作或锁定，填写功率百分比 `30–100`。下发成功只提示帧已发出；`0x51` 成败看左侧通讯日志。弹窗内说明统一用字段旁 tooltip：平台停用与桩锁定是两件事，本操作不改列表停用状态；功率单位与范围；下发成功仅表示指令已发出。
2. 云快充「远程重启」改为选择立即执行或空闲执行。有枪处于充电中时默认空闲；若仍选立即重启，需二次确认。蔚汽车桩保持原来的一键重启。
3. 云快充增加「同步时间」，调用已有 `POST /api/message/device/set/syncTime`。`0x55` 结果写入通讯日志。
4. `deviceSender === 'YKC_CAR_TCP_CLIENT'` 时隐藏「查询费率 / 查询刷卡模式 / 查询设备参数」。蔚汽车桩仍保留。云快充实况继续用「端口检测」`0x12`。
5. 列表「停用/启用设备」不改，也不从控制页联动下发 `0x52`。

## 接口

| 动作 | 方法 | 路径 |
| --- | --- | --- |
| 工作参数 | POST | `/api/message/device/set/car/workParams` |
| 远程重启 | POST | `/api/message/device/restart`（云快充带 `exeType`） |
| 同步时间 | POST | `/api/message/device/set/syncTime` |

请求沿用控制页现有 `application/x-www-form-urlencoded`。
