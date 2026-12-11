# 多维度大屏 · 设计与实现对照

四块屏共用一套设计语言（Graphite Instrument / 石墨仪表）：石墨底 + 发丝线面板 + 单一青绿强调色 + 等宽数字。
设计令牌见 `_shared/base.css`，Vue 侧令牌见 `src/views/screen/styles/screen.scss`（`--sc-*` 变量）。

| 屏 | 设计稿 | 实现 | 路由 |
| --- | --- | --- | --- |
| 电站运营 | `station-screen/preview.png` | ✅ 已实现 | `/screen/station` |
| 商户经营 | `merchant-screen/preview.png` | ✅ 已实现 | `/screen/merchant` |
| 运维值班 | `ops-screen/preview.png` | ✅ 已实现 | `/screen/ops` |
| 收益结算 | `finance-screen/preview.png` | ✅ 已实现 | `/screen/finance` |

每屏目录下：

- `index.html` 静态设计稿（零依赖，可直接双击打开比对样式）
- `preview.png` 设计稿截图（1920×1080）
- `vue-implementation.png` 落地后真实页面截图（1920×1080）
- `README.md`（电站屏有完整说明：令牌、栅格、高德地图实现方式）

`vm-implementation` 截图里的数据是**演示数据**（面板右上角会标 `DEMO · 接口未就绪`），
真实接口路径见 `src/api/screen/{station,merchant,ops,finance}.js`。

公共素材：

- `_shared/base.css` 设计令牌与外壳样式（rail / topbar / panel / chip / table…）
- `_shared/map-bg.js` 静态设计稿用的深色地图底图（真实实现由高德渲染）
