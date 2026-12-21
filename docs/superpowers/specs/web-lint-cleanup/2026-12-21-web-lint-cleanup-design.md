# Web 前端 Lint 债务清理

日期：2026-12-21  
Slug：`web-lint-cleanup`  
仓库：`charging-cloud-web`  
工作分支：`chore/web-lint-cleanup-main`（从当前 `origin/main` 新切）  
旧分支：`chore/web-lint-cleanup`（保留不动，仅作历史快照）  
任务草稿：`docs/lint-cleanup-task.md`（数字与批次已过时，以本文为准）

## 背景

功能分支提交时，husky 1.3.1 的 `pre-commit` 会跑 `lint-staged`，对改动过的 `src/**/*.{js,vue}` 执行 `eslint --fix`。当前主干上这会带来三件事：

1. 业务提交夹带大量格式化 diff，review 困难。
2. 碰到历史 error 时 hook 失败，只能 `--no-verify`。
3. 全仓 `--fix` 不适合混进业务分支。

仓库已有先例：`69601cd chore(web): 清除订单列表页 lint 债务，恢复 husky 预检可过`。本次要把同一标准扩到全仓 `src`。

`lintOnSave` 为 `false`，开发服不会因 lint 失败而阻断编译；真正卡住日常提交的是 husky。

## 现状（2026-12-21 实测）

| 项 | 值 |
|---|---|
| 当前清理分支 | `chore/web-lint-cleanup` @ `f30752e` |
| 旧基线 | `c355132`（已落后） |
| 当前 `origin/main` / 本地 `main` | `4c59069` |
| 分支相对 `origin/main` | ahead 2 / behind 165 |
| 旧分支格式化提交 | `7c12f4e`（基于旧 main，含 376 个文件） |
| 旧分支剩余 | 2376 errors / 139 warnings（与任务草稿一致） |
| **当前 `origin/main` 未格式化** | **99564 errors / 17788 warnings** |
| **当前 `origin/main` 执行 `eslint --fix` 后** | **1930 errors / 127 warnings，231 个文件仍有 error** |

旧任务草稿里的 `invoiceConf`、`goods`、`ChannelPanel.vue`、`addOperatorPage.vue` 已不在当前 `origin/main`。`platformInvoice`、`invoiceChannel`、`screen`、`chargingFleet` 等新目录在 `--fix` 后没有剩余 error。继续在旧分支上清 2376 个 error，再 rebase 165 个提交，会把格式化提交和业务改动缠在一起。

`origin/main` `--fix` 后剩余 error 按规则：

| 规则 | 数量 | 处理原则 |
|---|---|---|
| `no-mixed-spaces-and-tabs` | 731 | 缩进统一为 2 空格；禁止改字符串字面量里的 tab |
| `eqeqeq` | 685 | 逐处判断类型后再改 `===` / `!==` |
| `no-unused-vars` | 242 | 只删纯声明；模板用到的 import 保留 |
| `vue/multi-word-component-names` | 57 | 见下方 keep-alive 约定 |
| `no-irregular-whitespace` | 37 | 全角空格改普通空格 |
| `vue/no-mutating-props` | 27 | 改为本地副本 + emit，或 `.sync` / `input` |
| `vue/no-unused-components` | 27 | 删除未使用注册 |
| `no-labels` | 24 | 全部在 `src/components/Crontab/result.vue`，改写成函数 |
| `no-sequences` | 21 | 逗号表达式拆成多条语句 |
| `no-dupe-keys` / `vue/no-dupe-keys` | 13 + 4 | 重复键以后写的为准还是前写的为准，按运行时实际生效值保留一份 |
| `handle-callback-err` | 12 | 未使用的 `err` 改为不接收，或 `console.log(err)` |
| `vue/no-unused-vars` | 12 | 删模板未使用变量 |
| `vue/no-parsing-error` | 7 | 真实模板 bug，优先修 |
| `vue/valid-v-on` | 6 | 空的 `@click=""` / `@abort=""` 删掉 |
| `vue/no-side-effects-in-computed-properties` | 5 | `Crontab/week.vue` 计算属性里的赋值挪到 method / watch |
| `no-redeclare` | 4 | `utils/common.js`、`utils/index.js` |
| `vue/require-v-for-key` | 3 | 补 `:key` |
| `no-undef` | 3 | 真实运行时 bug，优先修 |
| 其余单条 | 各 1–2 | `no-empty`、`brace-style`、`prefer-const`、`vue/valid-template-root`、`vue/require-valid-default-prop`、`no-constant-condition`、`vue/no-useless-template-attributes`、失效的 `eslint-disable` |

警告（`vue/prop-name-casing`、`vue/require-default-prop` 等）不在本次范围。`npm run lint` 以 **0 error** 为通过；warning 允许保留。

## 目标

1. 在**当前** `origin/main` 上把 `eslint --ext .js,.vue src` 清到 **0 error**。
2. 恢复 husky / lint-staged 正常预检，业务提交不再需要 `--no-verify`。
3. 清理过程只改 lint 与被 lint 暴露的真实 bug，不借机改交互、接口或视觉。
4. 之后功能提交只含业务改动。

## 方案

采用：**从当前 `origin/main` 新切 `chore/web-lint-cleanup-main` → 一次全仓 `--fix` → 按目录小步清剩余 error**。

不采用：

- 继续在落后 165 提交的旧清理分支上修 2376 个 error，再 rebase。
- 重置或改写旧分支 `chore/web-lint-cleanup`。
- 放宽 `.eslintrc.js` 把 error 降成 warning / off。
- 在业务分支上做全仓格式化。

开工时分支步骤：

1. 旧分支 `chore/web-lint-cleanup` 保持原样，不 reset、不 rebase、不删除。
2. `git fetch origin main`。
3. 从当时最新的 `origin/main` 新切 `chore/web-lint-cleanup-main`。
4. 把本 spec / plan 以及 README 索引带到新分支。
5. 再跑一次 `npx eslint --ext .js,.vue src --fix`，作为新的格式化起点提交。

清理期间不把新分支合并进业务分支。若清理过程中 `main` 又前进，收尾前再 rebase 一次并补清新引入的 error。

## 非目标

- 清 warning，或把 warning 升成 error。
- 改 ESLint 规则、换 lint 工具、上 CI。
- Vue 3 / Element Plus / 页面重构。
- 后端、小程序、客户远程 `codeup-cld`。
- 把 `docs/lint-cleanup-task.md` 里过时批次继续当执行清单。

## 修复约定

### `eqeqeq`

- `res.code == 200`：后端 `code` 为数字，改为 `===`。本仓 `request.js` 已用 `res.code === 501`。
- 两侧类型已一致（同为 number、同为 string、同为 boolean）：改为 `===` / `!==`。
- `status`、字典值、开关值：先看赋值来源。字典页已有「值统一为字符串」的写法（如开票记录 `invoiceState`）。类型可能混用时，改成显式转换后再严格比较，例如 `String(row.status) === '1'` 或 `Number(row.status) === 1`，转换方向与现有分支判断保持一致。
- 无法在不改语义的前提下改写时：保留原比较，加  
  `// eslint-disable-next-line eqeqeq -- <原因>`。  
  禁止无注释 disable，禁止为了过 lint 改变真值判断。

### `vue/multi-word-component-names` 与 keep-alive

`AppMain.vue` 使用 `<keep-alive :include="cachedViews">`，`cachedViews` 存的是**路由 `name`**。组件 `name` 必须与路由 `name` 一致，缓存才会命中。先例：`scanOrderList.vue` 保持 camelCase 路由名，并对 `vue/name-property-casing` 加行内豁免。

规则：

1. 页面组件若已有路由 `name`：组件 `name` 改成与路由完全一致。若该名字不是多词 PascalCase，加  
   `// eslint-disable-next-line vue/multi-word-component-names -- 与路由 name 保持一致，keep-alive include 才能命中`。
2. 无路由的子组件：改成多词 PascalCase，例如 `Map` → `LargeScreenMap`，`index` → `AppBreadcrumb`，并同步所有 import / `components` 注册。
3. 中文 `name`（`支付流水信息`、`支付日志`、`退款流水`）改成与路由一致的英文名：`billPaymentInfo`、`billPaymentLog`、`billRefundInfo`，再按第 1 条决定是否豁免。
4. `Login`、`Layout`、`Navbar` 等无 keep-alive 冲突的，改为多词 PascalCase（`LoginPage`、`AppLayout`、`AppNavbar`）。

### `vue/no-mutating-props`

- 显隐类：`$emit('update:visible', false)`，父级 `.sync`。参考现有 `paymentChannel/components/edit.vue`。
- `v-model` 值：`$emit('input', next)`。
- 父级持有的表单对象（`DeviceTypeFormPanel` 的 `formData`、`ActivityInitiatorFields` 的 `form`）：子组件继续改同一对象字段时，改为对字段 `$emit`，或父级传入可写副本；提交仍读父级那份数据。禁止为过 lint 复制一份后父子各改各的。
- `DragSelect`：`this.value.splice` 改为复制数组后 `$emit('input', next)`。

### 真实 bug（lint 暴露，必须修行为）

| 文件 | 问题 | 修法 |
|---|---|---|
| `charge/.../powerCharge/editPage.vue` 等 4 个编辑按钮 | 重复 `@click`，前一个是空字符串 | 删空 `@click=""`，保留真正的处理方法 |
| `command/commandList.vue` | 多余 `</el-table-column>`；`del` 调用未定义的 `deleteUser` | 修正闭合标签；删除按钮目前在注释里。删掉这段从用户页拷来的死代码 `del`，不新做删除接口 |
| `order/components/powerCharts.vue` | 多余 `</div>` | 去掉多余闭合 |
| `netWorkDot/components/chargeStationForm.vue` | `!isDetail"type="primary"` 缺空格 | 补空格 |
| `charge/.../electricCharge/addPage.vue` | `electricityList` 未定义，data 里是 `this.electricityList` | 改为 `this.electricityList` |
| `invoiceRecord/index.vue` | 方法 `summaryAmount` 调用未导入的 `summaryAmount`；模板未使用 `stat` | 删除该死方法与未使用的 `stat`，不补新汇总接口 |
| `finance/record.vue` | `resetForm` 定义两次 | 留一份 |
| `payment/billRefundInfo/index.vue` | `search` 定义两次 | 留一份 |
| `interconnection/.../chargeStationPushDialog.vue` | `searchKey` / `defaultProps` 重复，后写覆盖前写 | 保留运行时生效的后一份，删前一份 |
| `merchant/components/merchantDialog.vue` | 表单初始值字段重复 | 去重，保留后写值 |
| `common/echart/index.vue` | 两个 `data()` | 合并为带 `chart: null` 的那份 |
| `business/businessStatisticsOther.vue` | `<template />` 空根 | 改成带一个空根元素的合法模板，或确认无引用后删文件；有路由/引用则保留页面 |
| `device/components/downExcel.vue` | `exportKeys` 默认值是 `{}` | 改为 `[]` |
| `Common/uploadFile.vue` | `@abort=""` | 删除空指令 |
| `App.vue` | 样式块 tab/空格混用 | 缩进改 2 空格 |

`no-undef`、parsing error、duplicate key 修完后，对应页面要能打开，不能只求 lint 通过。

### 其它

- `no-unused-vars`：`args: 'none'`，函数参数未使用不算 error。删除 import 后确认模板未引用。
- `no-mixed-spaces-and-tabs`：只替换行首缩进中的 tab 为 2 空格。
- `no-labels`：把 `Crontab/result.vue` 的标签循环改成等价函数，保持 cron 预览结果不变。
- `handle-callback-err`：空 catch 改为 `.catch(() => {})` 或补 `console.log(err)`，不吞掉原先会提示的错误。
- 禁止新增无注释的 `eslint-disable`；禁止改 `.eslintrc.js` 放宽规则。
- 注释用中文，写原因。

## 分批

`--fix` 之后按目录清剩余 error。数字以新分支切出并 `--fix` 后的实测为准；下表是 2026-12-21 对 `origin/main` `4c59069` 的预估值。

| 批次 | 范围 | 预估 error | 风险 |
|---|---|---|---|
| B0 | 从 main 新切分支 + 全仓 `--fix` | 99564 → 1930 | 中（大 diff，单独提交） |
| B1 | 全仓 parsing / undef / dupe-keys / 空模板 / 空 `v-on` | ~40 | 高（真 bug） |
| B2 | `src/api` `src/utils` `src/common` `src/lang` `src/store` `App.vue` | 128 | 低 |
| B3 | `src/components` `src/layout` | 194 | 中（Crontab 标签、props 突变） |
| B4 | `src/views/device` | 333 | 中 |
| B5 | `src/views/business` `src/views/charge` | 520 | 中（报表与计费方案） |
| B6 | `interconnection` `netWorkDot` `agent` | 272 | 中 |
| B7 | 资金票据：`finance` `invoiceRecord` `invoiceChannel` `platformInvoice` `customerInvoice` `payment*` `recharge` `card` `tradeEntry` | 199 | 中（金额与状态比较） |
| B8 | 其余 views：`order` `permission` `iotCard` `monitor` `log` `command` `report` `merchant` `user` `largeScreen` `screen` `dashboard` `login` 等 | 284 | 中 |

B1 先做，避免后续批次在坏模板上继续改。B1 的约 40 个 error 是 B2–B8 目录计数的子集，不要加总成 1930+40。B2–B8 若某文件已在 B1 清零，不再重复改。

每批完成标准：

1. 该批路径 `eslint` 0 error。
2. `npm run dev` 出现 `Compiled successfully`（`lintOnSave: false`，以编译为准）。
3. 打开该批 1–2 个主页面，确认不是白屏。B1 / B5 / B7 必须点到被修的页面。
4. 单批提交，信息：`chore(web): 清理 <范围> lint 债务`。仅在用户明确要求提交时执行。

## 验收

```bash
cd /Users/guanzilan/DevelopProject/charging-cloud-web
npx eslint --ext .js,.vue src
# 期望：0 error；warning 可残留；exit code 0

npm run lint
# 期望：exit code 0

npm run dev
# 期望：Compiled successfully
```

再做一个不真正落地的 hook 预检：对任意已清理文件跑 `npx eslint --fix <file>`，应 0 error。用户要求提交时，正常 `git commit`（不用 `--no-verify`）应能通过 husky。

手工回归最小集：登录、首页、设备列表、经营统计、充电方案、站点、订单列表、开票记录、支付渠道。

## 风险与回退

| 风险 | 处理 |
|---|---|
| 旧清理分支被误改 | 旧分支保持不动；全部清理工作只在 `chore/web-lint-cleanup-main` 上做 |
| `--fix` 大 diff 难 review | 单独成提交，后续批次不再全仓 `--fix` |
| `eqeqeq` 改坏状态判断 | 按类型约定改；吃不准就显式转换或带注释 disable |
| 改组件 `name` 导致 keep-alive 失效 | 页面组件 name 跟路由 name |
| 修 mutating props 导致表单不回写 | 提交路径仍读父级数据，打开新增/编辑抽屉验证 |
| 清理中 main 继续前进 | 收尾 rebase，只补新 error |
| 误推客户远程 | 禁止 `git push codeup-cld` |

回退：回到 `origin/main`，丢弃 `chore/web-lint-cleanup-main` 未合并提交即可。旧分支 `chore/web-lint-cleanup` 本来就没改。不把半成品合进 `main`。
