# 云快充工作参数弹窗回填（Web PLAN）

> 配套 SPEC：[`docs/superpowers/specs/ykc-ops-commands/2026-12-22-ykc-work-params-store-web-design.md`](../../specs/ykc-ops-commands/2026-12-22-ykc-work-params-store-web-design.md)

- [x] `deviceList.js` 增加 `getCarWorkParams`
- [x] `setCarDevice.vue` 打开弹窗查询并回填；无记录不默认 100%
- [x] 浏览器验证：首次打开提示无记录；成功下发后再打开能回填
