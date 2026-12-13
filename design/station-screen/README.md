# 电站大屏 · 视觉方案 v1（Graphite Instrument / 石墨仪表）

- 预览图：`preview.png`（1920×1080）、`preview@2x.png`（3840×2160）
- 源码：`index.html`（零依赖，双击即可在浏览器看，改完用 Chrome headless 重新截图）
- 数据为**示意数据**，命名/量级参考本地库（`t_network_dot` 28 站点、深圳为主）

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu \
  --hide-scrollbars --force-device-scale-factor=2 --window-size=1920,1080 \
  --screenshot=preview@2x.png --virtual-time-budget=3000 "file://$PWD/index.html"
sips -Z 1920 preview@2x.png --out preview.png
```

## 与现有大屏的区别

| 维度 | 现有 largeScreen | 本方案 |
| --- | --- | --- |
| 底色 | 蓝色渐变贴图（Slice438.png） | 纯石墨底 `#0A0C0F` + 48px 极细网格 |
| 容器 | 圆角卡片 + 装饰边角 + 发光 | 直角 3px 圆角 + 1px 发丝线，无阴影无发光 |
| 强调色 | 蓝紫青 | 平台同源青绿 `#2FCB77`（+ 红/琥珀仅表示故障与预警） |
| 数字 | 普通无衬线 | 等宽表格数字（tabular-nums），字号 34px 起 |
| 结构 | 左中右三栏堆模块 | 左侧 84px 导航轨道（多屏体系）+ 顶部 64px 工具条 + 6 格 KPI + 3 栏数据网格 |
| 地图 | 静态图片地图 | 高德 dark 底图 + DOM 自定义站点 Marker（按健康度着色） |
| 信息密度 | 装饰多、有效信息少 | 屏上每一块都能下钻：地图→选中站→枪位矩阵→工单 |

## 设计令牌（后续三屏直接复用）

```css
--bg        #0A0C0F   页面底
--panel     #11151A   面板
--panel-hi  #151A20   面板内分区（页脚/表头）
--hair      #222A33   发丝线（强）
--hair-soft #1A2128   发丝线（弱，面板描边用）
--text      #E6ECF2   主文字
--text-dim  #8B98A6   次要文字
--text-mute #5A6572   标签/单位
--accent    #2FCB77   主强调（正常 / 充电中 / 主数据线）—— 平台品牌青绿
--accent-hi #5BE39B   亮态（hover / 高亮数值 / 选中环）
--red       #FF5C3D   故障 / 下降
--amber     #FFC24B   预警 / 掉量 / 零收入
--blue      #5EA9FF   次数据线（收入）
半径 3px；字号 9/10/11/12/13/34；等宽字体 JetBrains Mono（无则 SF Mono / Menlo）
```

### 主色来源（与平台一致）

平台品牌绿来自 `src/styles/_palette.scss`：

```scss
$menuActiveText: #51c53b;
$menuActiveBg: linear-gradient(45deg, #32b946, #51c53b, #62cc35, #7ad52c);
```

深色底上直接铺 `#51c53b` 偏草绿、发黄，因此取**同色相偏青 +8°**取得青绿 `#2FCB77`，亮态 `#5BE39B`。
若要 100% 咬死平台色，把 `--accent` 换成 `#51C53B`、`--accent-hi` 换成 `#7AD52C` 即可（只改这两个变量，其余全派生）。

规则：

1. **一种强调色**。青绿只给"正常且重要"的东西，红色只给故障，琥珀只给预警，不要三色混用做装饰。
2. **不用发光/渐变贴图**。层级靠 1px 描边 + `--panel-hi` 分区 + 字号对比。
3. **数字必须等宽**，带单位用 `<u>` 弱化（`1,842 把`）。
4. 面板标题 12px + 左侧 3px 竖条；右上角永远放时间/口径/筛选，让人知道这块数据是什么时候的。
5. 每块面板都要有出口：地图选中 → 枪位矩阵、告警流 → 工单、排行 → 站点详情、面板页脚"查看全部"。

## 布局栅格（1920×1080）

```
rail 84 | content 1788（左右 padding 24）
topbar 64 / KPI 128（6 × 288，gap 12）/ 主网格 420 + 384，列 552 · 688 · 516
```

- 左列：站点健康分布（地图）→ 站点排行
- 中列：枪位矩阵（跟随地图选中站）→ 今日功率/收入曲线
- 右列：告警与待办（含"查看全部"页脚）→ 枪状态时长占比 + 零收入 / 故障构成

## 地图实现（高德）

复用仓库已有能力，不引新依赖：

| 事项 | 做法 |
| --- | --- |
| 加载 | `src/utils/loadMap.js`（AMap JSAPI，`v=1.4.14`），Key 来自 `window.BaseConfig.VUE_MAP_KEY`，参考 `src/views/monitor/stationMap.vue` 的用法 |
| 底图风格 | **不用** `amap://styles/dark`（1.4.14 下该自定义样式取不到，瓦片不出图，只剩灰底）。改为默认底图 + 瓦片层 CSS 滤镜压成深色：`filter: invert(1) hue-rotate(180deg) brightness(.78) contrast(1.05) saturate(0)`；滤镜只套瓦片容器，站点标记放独立 DOM 覆盖层，不会被一起反色 |
| 站点标记 | 不用 AMap.Marker，直接在覆盖层渲染绝对定位 DOM：`map.lngLatToContainer` 把经纬度换成容器坐标，`moveend/zoomend` 重算；点击 → 选中站点。这样圆点尺寸/光环/选中态完全由 CSS 控制 |
| 联动 | `marker.on('click', …)` → 设置选中站点 → 中间枪位矩阵与悬浮卡同步；`map.setFitView()` 做初始视野 |
| 坐标 | `t_network_dot.network_longitude/network_latitude` 按 GCJ-02 直接用（现有 `stationMap.vue` 即如此），若后续接入非高德来源的坐标需 `AMap.convertFrom(..., 'gps')` |
| 性能 | 当前 28 站点直接 Marker 即可；站点上千时换 `AMap.MassMarks` + `AMap.MarkerCluster`，不要用上千个 DOM Marker |
| 选中的悬浮卡 | 用 `InfoWindow` 会被地图裁剪，本方案改成面板内的绝对定位卡片（跟随 marker 屏幕坐标），更容易做样式 |

预览图（`preview.png`）里的地图是**手绘示意**；实际实现见 `vue-implementation.png`（默认底图 + 反色滤镜 + DOM 站点层）。
