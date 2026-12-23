# 云快充工作参数弹窗回填（Web SPEC）

配套后端 SPEC：`charging-cloud/docs/superpowers/specs/ykc-ops-commands/2026-12-22-ykc-work-params-store-design.md`

## 交互

1. 打开工作参数弹窗时请求 `GET /api/message/device/car/workParams`。
2. 有上次成功值：回填允许/锁定和功率，并显示成功时间。文案标明这是平台上次下发成功值，协议无法回读桩上当前值。
3. 没有成功记录：不默认允许工作 / 100%，提示「尚无平台成功下发记录，请确认后再下发。」
4. 提交前必须选择是否允许工作，功率仍须 30–100。
