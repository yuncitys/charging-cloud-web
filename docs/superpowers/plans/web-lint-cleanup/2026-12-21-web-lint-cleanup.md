# Web 前端 Lint 债务清理 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在当前 `origin/main` 上把 `charging-cloud-web` 的 `eslint --ext .js,.vue src` 清到 0 error，恢复 husky / lint-staged 预检。

**Architecture:** 旧分支 `chore/web-lint-cleanup` 保持不动；从最新 `origin/main` 新切 `chore/web-lint-cleanup-main`，单独提交一次全仓 `eslint --fix`；再按 B1–B8 清剩余不可自动修复的 error。页面组件 `name` 跟随路由 `name` 以保住 keep-alive。不放宽 `.eslintrc.js`，不清 warning。

**Tech Stack:** Vue 2.6、ESLint 7、eslint-plugin-vue 8、husky 1.3.1、lint-staged 8.1.5、Node 22

**Spec:** `docs/superpowers/specs/web-lint-cleanup/2026-12-21-web-lint-cleanup-design.md`

**Branch:** `chore/web-lint-cleanup-main`（从当时最新 `origin/main` 新切；旧分支 `chore/web-lint-cleanup` 不改写；禁止在业务分支上做全仓格式化）

## Global Constraints

- 验收口径：`npx eslint --ext .js,.vue src` **0 error**；warning 可残留；`npm run lint` exit code 0
- 不改 `.eslintrc.js`，不把 error 降级
- `eqeqeq` 禁止无脑替换；吃不准就显式类型转换，或 `// eslint-disable-next-line eqeqeq -- <原因>`
- 有路由的页面组件 `name` 必须等于路由 `name`；非多词时加 keep-alive 豁免注释
- 清理期间不把本分支合并进业务分支
- 禁止 `git push codeup-cld`
- 仅在用户明确要求时 commit / push；下文 Commit 步骤执行前仍须确认用户意图
- Node：`nvm use` 后应为 22.x；仓库根目录执行命令

## File Map

本次不新增业务模块。会改到的是 lint 失败文件，外加文档：

| 路径 | 职责 |
|---|---|
| `docs/superpowers/specs/web-lint-cleanup/2026-12-21-web-lint-cleanup-design.md` | 设计 |
| `docs/superpowers/plans/web-lint-cleanup/2026-12-21-web-lint-cleanup.md` | 本计划 |
| `docs/superpowers/specs/README.md`、`docs/superpowers/plans/README.md` | 索引 |
| `docs/lint-cleanup-task.md` | 任务草稿，文首指向 spec |
| `src/**/*.{js,vue}` 中当前仍有 error 的文件 | 按批次修复 |

2026-12-21 对 `origin/main` `4c59069` 执行 `--fix` 后，剩余 **1930 error / 231 文件**。新切分支后若 `main` 已前进，以当场实测清单为准，批次划分不变。

## 共用命令

在仓库根目录：

```bash
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
nvm use
node -v   # v22.x
```

按路径看 error（把路径换成当前批次）：

```bash
npx eslint --ext .js,.vue src/api src/utils src/common src/lang src/store src/App.vue
```

只打印 error、忽略 warning：

```bash
npx eslint --ext .js,.vue src --quiet
```

编译冒烟（`lintOnSave: false`，以 Compiled successfully 为准）：

```bash
npm run dev
```

看到编译成功后停掉进程。后端未起时接口失败可以接受。

## 共用改法

每个批次都按这个顺序处理该批文件，不要跳到下一批：

1. 跑该批 eslint，保存输出。
2. 先修 parsing / undef / dupe-keys（若该文件还在）。
3. 行首 tab 改 2 空格；全角空格改普通空格。
4. 按 spec 处理 `eqeqeq`。
5. 删未使用变量 / import / 组件注册；删完确认模板。
6. 按 spec 处理组件 `name`、mutating props、labels、sequences、空 catch。
7. 再跑该批 eslint，直到 0 error。
8. `npm run dev` 编译通过；打开该批主页面。

`eqeqeq` 示例：

```js
// 后端 code 是数字
if (res.code == 200) {
}
// 改为
if (res.code === 200) {
}

// status 可能是字符串或数字时，先对一下赋值来源，再显式转换
if (String(row.status) === '1') {
}
```

页面组件 name 示例（路由 `name` 为 `record`）：

```js
export default {
  // eslint-disable-next-line vue/multi-word-component-names -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'record',
```

子组件 name 示例：

```js
export default {
  name: 'LargeScreenMap',
```

---

### Task 1: 从 main 新切工作分支

**Files:**
- Carry: `docs/superpowers/specs/web-lint-cleanup/`
- Carry: `docs/superpowers/plans/web-lint-cleanup/`
- Modify: `docs/superpowers/specs/README.md`
- Modify: `docs/superpowers/plans/README.md`
- Carry: `docs/lint-cleanup-task.md`

**Interfaces:**
- Produces: 新分支 `chore/web-lint-cleanup-main` 指向最新 `origin/main`；旧分支 `chore/web-lint-cleanup` 仍停在 `f30752e`

- [ ] **Step 1: 确认工作区与文档还在**

```bash
cd /Users/guanzilan/DevelopProject/charging-cloud-web
git status
git branch --show-current
git rev-parse HEAD origin/main
test -f docs/superpowers/specs/web-lint-cleanup/2026-12-21-web-lint-cleanup-design.md
test -f docs/superpowers/plans/web-lint-cleanup/2026-12-21-web-lint-cleanup.md
```

Expected: 旧分支可仍为 `chore/web-lint-cleanup`。未跟踪文件（`.claude/`、`AGENTS.md`、`dist.bak-*`、`nginx/`、`src/assets/logo-cld.png`）不要加入本次提交。

- [ ] **Step 2: 确认旧分支不被改写**

```bash
git rev-parse chore/web-lint-cleanup
```

Expected: 仍为旧指针（写本文时为 `f30752e`）。后续步骤禁止 `git checkout -B chore/web-lint-cleanup`、禁止对该分支 `reset` / `rebase`。

- [ ] **Step 3: 把 spec / plan 拷到临时目录**

`docs/lint-cleanup-task.md` 只存在于旧分支，切到 `origin/main` 后会被 git 拿掉，必须先备份。

```bash
mkdir -p /tmp/web-lint-cleanup-docs/specs /tmp/web-lint-cleanup-docs/plans
cp -R docs/superpowers/specs/web-lint-cleanup /tmp/web-lint-cleanup-docs/specs/
cp -R docs/superpowers/plans/web-lint-cleanup /tmp/web-lint-cleanup-docs/plans/
cp docs/lint-cleanup-task.md /tmp/web-lint-cleanup-docs/lint-cleanup-task.md
cp docs/superpowers/specs/README.md /tmp/web-lint-cleanup-docs/specs-README.md
cp docs/superpowers/plans/README.md /tmp/web-lint-cleanup-docs/plans-README.md
```

- [ ] **Step 4: 从最新 origin/main 新切工作分支**

```bash
git fetch origin main
git checkout -b chore/web-lint-cleanup-main origin/main
git rev-parse HEAD origin/main
git rev-parse chore/web-lint-cleanup
```

Expected: `HEAD` 与 `origin/main` 相同；`chore/web-lint-cleanup` 仍指向旧提交。工作区业务代码与当时 `origin/main` 一致。

- [ ] **Step 5: 把文档放回新分支并更新索引**

```bash
mkdir -p docs/superpowers/specs docs/superpowers/plans
cp -R /tmp/web-lint-cleanup-docs/specs/web-lint-cleanup docs/superpowers/specs/
cp -R /tmp/web-lint-cleanup-docs/plans/web-lint-cleanup docs/superpowers/plans/
cp /tmp/web-lint-cleanup-docs/lint-cleanup-task.md docs/lint-cleanup-task.md
cp /tmp/web-lint-cleanup-docs/specs-README.md docs/superpowers/specs/README.md
cp /tmp/web-lint-cleanup-docs/plans-README.md docs/superpowers/plans/README.md
```

`docs/superpowers/specs/README.md` 与 `docs/superpowers/plans/README.md` 各保留一行：

```markdown
| `web-lint-cleanup/` | chore/web-lint-cleanup-main | 1 |
```

`docs/lint-cleanup-task.md` 文首保留指向：

```markdown
> 执行依据以 `docs/superpowers/specs/web-lint-cleanup/2026-12-21-web-lint-cleanup-design.md` 与对应 plan 为准。下文数字是旧分支快照。
```

- [ ] **Step 6: 记录新分支基线**

```bash
npx eslint --ext .js,.vue src -f unix | tail -5
npx eslint --ext .js,.vue src --quiet | tail -3
```

Expected: 未 `--fix` 前 error 数量级在数万（`4c59069` 上为 99564）。把当场数字记到本任务备注，供 Task 2 对照。

---

### Task 2: 全仓 `--fix` 作为格式化起点

**Files:**
- Modify: `src/**/*.{js,vue}` 中可被 `--fix` 修好的文件
- 不改: `.eslintrc.js`、`package.json` lint 脚本

**Interfaces:**
- Consumes: Task 1 新切出的工作区
- Produces: 仅剩不可自动修复 error 的工作区；后续批次禁止再全仓 `--fix`

- [ ] **Step 1: 全仓自动修复**

```bash
npx eslint --ext .js,.vue src --fix
```

Expected: 命令因仍有不可修复 error 而以非 0 退出。这是预期结果。

- [ ] **Step 2: 统计剩余 error**

```bash
npx eslint --ext .js,.vue src -f json -o /tmp/eslint-after-fix.json
node -e '
const r=require("/tmp/eslint-after-fix.json");
let err=0,warn=0,files=0;
const byRule={};
for (const f of r) {
  if (f.errorCount) files++;
  err+=f.errorCount; warn+=f.warningCount;
  for (const m of f.messages) if (m.severity===2) byRule[m.ruleId||"(fatal)"]=(byRule[m.ruleId||"(fatal)"]||0)+1;
}
console.log({err,warn,files});
Object.entries(byRule).sort((a,b)=>b[1]-a[1]).forEach(([k,v])=>console.log(v+"\t"+k));
'
```

Expected: `4c59069` 上约为 `{ err: 1930, warn: 127, files: 231 }`。若 `main` 已前进，以本次输出为后续批次清单，并按同一目录规则归入 B1–B8。

- [ ] **Step 3: 确认没有把规则文件改掉**

```bash
git diff -- .eslintrc.js package.json
```

Expected: 无 diff。

- [ ] **Step 4: 编译冒烟**

```bash
npm run dev
```

Expected: `Compiled successfully`。然后停掉。

- [ ] **Step 5: 用户确认后提交格式化起点**

```bash
git add src docs/superpowers/specs/web-lint-cleanup docs/superpowers/plans/web-lint-cleanup docs/superpowers/specs/README.md docs/superpowers/plans/README.md docs/lint-cleanup-task.md
git commit -m "$(cat <<'EOF'
style(web): 在当前 main 上做 ESLint 自动格式化

Cut the lint cleanup branch from current main and apply eslint --fix
so later commits only contain non-auto-fixable debt.

EOF
)"
```

提交时不要加 `--no-verify`。此时 hook 仍可能因剩余 error 失败；若失败，先确认失败文件属于尚未清理的历史 error，再请用户决定是否暂用 `--no-verify` **仅这一次格式化提交**。后续批次提交必须能通过 hook 对**本批已改文件**的检查。

---

### Task 3: B1 全仓真实 bug

**Files:**
- Modify: `src/views/charge/components/powerCharge/editPage.vue`
- Modify: `src/views/charge/components/timeCharge/editPage.vue`
- Modify: `src/views/recharge/components/editPage.vue`
- Modify: `src/views/recharge/components/monthCard/editPage.vue`
- Modify: `src/views/command/commandList.vue`
- Modify: `src/views/order/components/powerCharts.vue`
- Modify: `src/views/netWorkDot/components/chargeStationForm.vue`
- Modify: `src/views/charge/components/electricCharge/addPage.vue`
- Modify: `src/views/invoiceRecord/index.vue`
- Modify: `src/views/finance/record.vue`
- Modify: `src/views/payment/billRefundInfo/index.vue`
- Modify: `src/views/interconnection/components/chargeStationPushDialog.vue`
- Modify: `src/views/merchant/components/merchantDialog.vue`
- Modify: `src/common/echart/index.vue`
- Modify: `src/views/business/businessStatisticsOther.vue`
- Modify: `src/views/device/components/downExcel.vue`
- Modify: `src/components/Common/uploadFile.vue`
- Modify: `src/views/charge/components/timeCharge/editPage.vue`（重复键 `realTimeCharging`）

**Interfaces:**
- Consumes: Task 2 之后的源码
- Produces: 上表文件不再报 `vue/no-parsing-error`、`no-undef`、`no-dupe-keys`、`vue/no-dupe-keys`、`vue/valid-template-root`、`vue/valid-v-on`、`vue/require-valid-default-prop`

先列出当前仍命中这些规则的文件，若新切分支后清单有增减，以实测为准：

```bash
npx eslint --ext .js,.vue src --quiet | rg "Parsing error|is not defined|Duplicate key|Duplicated key|template requires|v-on|default value"
```

- [ ] **Step 1: 修重复 `@click` 与空 `v-on`**

四个编辑按钮都是这种结构，删掉空的那一行，保留真正的处理方法：

```vue
<!-- 修改前 -->
@click=""
@click="showDidlaoformData()"

<!-- 修改后 -->
@click="showDidlaoformData()"
```

对应关系：

- `src/views/charge/components/powerCharge/editPage.vue` → `showDidlaoformData()`
- `src/views/charge/components/timeCharge/editPage.vue` → `showDidlaoEditData()`
- `src/views/recharge/components/editPage.vue` → `showDidlaoEditData()`
- `src/views/recharge/components/monthCard/editPage.vue` → `showDidlaoEditData()`

`src/components/Common/uploadFile.vue` 两处 `@abort=""` 整行删除。

- [ ] **Step 2: 修错误闭合与缺空格**

`src/views/command/commandList.vue`：删掉 `commandDesc` 列后面多余的 `</el-table-column>`。

`src/views/order/components/powerCharts.vue`：模板末尾两个 `</div>` 只保留包裹根节点所需的那一层，保证标签配对。

`src/views/netWorkDot/components/chargeStationForm.vue` 第 283 行附近：

```vue
<el-button v-if="currentStep === 3 && !isDetail" type="primary" @click="onformData('formData')">保 存</el-button>
```

- [ ] **Step 3: 修 `no-undef`**

`src/views/charge/components/electricCharge/addPage.vue`：

```js
} else if (priceUnit === 1) {
  this.electricityList.forEach((item, index) => {
    priceViewArr.push(item.id)
  })
}
```

`src/views/command/commandList.vue`：删除按钮已在注释中，删除整个 `del(id)` 方法（内部调用了不存在的 `deleteUser`）。不要新增删除接口。

`src/views/invoiceRecord/index.vue`：`summaryAmount` 方法调用了未导入函数，模板也不读 `stat`。删除 `summaryAmount` 方法、`data.stat`。不要补汇总 API。

- [ ] **Step 4: 修重复键**

- `src/common/echart/index.vue`：删空的那个 `data()`，保留 `chart: null`。
- `src/views/finance/record.vue`：两处 `resetForm` 留一处。
- `src/views/payment/billRefundInfo/index.vue`：两处 `search()` 留一处。
- `src/views/interconnection/components/chargeStationPushDialog.vue`：`searchKey`、`defaultProps` 各留后写的那份（运行时生效值）。
- `src/views/merchant/components/merchantDialog.vue`：去掉重复的 `businessLicenceExpire`、`displayName`、`partnerType`、`settleMode`、`financeContactName`、`financeContactPhone`、`financeContactEmail`。
- `src/views/charge/components/timeCharge/editPage.vue`：`realTimeCharging: 0` 留一处。

- [ ] **Step 5: 修空模板与错误默认值**

```bash
rg -n "businessStatisticsOther" src
```

若无引用：删除 `src/views/business/businessStatisticsOther.vue`。  
若有引用：把 `<template />` 改成：

```vue
<template>
  <div class="app-container" />
</template>
```

`src/views/device/components/downExcel.vue`：

```js
exportKeys: {
  type: Array,
  default() {
    return []
  }
}
```

- [ ] **Step 6: 验证 B1**

```bash
npx eslint --ext .js,.vue \
  src/views/charge/components/powerCharge/editPage.vue \
  src/views/charge/components/timeCharge/editPage.vue \
  src/views/recharge/components/editPage.vue \
  src/views/recharge/components/monthCard/editPage.vue \
  src/views/command/commandList.vue \
  src/views/order/components/powerCharts.vue \
  src/views/netWorkDot/components/chargeStationForm.vue \
  src/views/charge/components/electricCharge/addPage.vue \
  src/views/invoiceRecord/index.vue \
  src/views/finance/record.vue \
  src/views/payment/billRefundInfo/index.vue \
  src/views/interconnection/components/chargeStationPushDialog.vue \
  src/views/merchant/components/merchantDialog.vue \
  src/common/echart/index.vue \
  src/views/device/components/downExcel.vue \
  src/components/Common/uploadFile.vue
```

Expected: 这些文件可以仍有其它规则 error（留给后续批次），但 Step 1–5 对应规则必须消失。

```bash
npx eslint --ext .js,.vue src --quiet | rg "Parsing error|is not defined|Duplicate key|Duplicated key|template requires|v-on directives|default value for 'exportKeys'"
```

Expected: 无输出。

打开：功率方案编辑、分时方案编辑、充值方案编辑、指令列表、订单功率图、站点表单、电价方案新增、开票记录、财务记录、退款流水。确认编辑按钮能点开，页面不是白屏。

- [ ] **Step 7: 用户确认后提交**

```bash
git add src/views/charge src/views/recharge src/views/command/commandList.vue \
  src/views/order/components/powerCharts.vue \
  src/views/netWorkDot/components/chargeStationForm.vue \
  src/views/invoiceRecord/index.vue src/views/finance/record.vue \
  src/views/payment/billRefundInfo/index.vue \
  src/views/interconnection/components/chargeStationPushDialog.vue \
  src/views/merchant/components/merchantDialog.vue \
  src/common/echart/index.vue src/views/business/businessStatisticsOther.vue \
  src/views/device/components/downExcel.vue src/components/Common/uploadFile.vue
git commit -m "$(cat <<'EOF'
chore(web): 清理模板解析与未定义变量等 lint 真 bug

EOF
)"
```

---

### Task 4: B2 基础设施目录

**Files:**
- Modify: `src/api/monitor/job.js`
- Modify: `src/api/device/deviceList.js`
- Modify: `src/api/monitor/jobLog.js`
- Modify: `src/api/finance/refundCenter.js`
- Modify: `src/api/opsAgent/chatStream.js`
- Modify: `src/App.vue`
- Modify: `src/utils/common.js`
- Modify: `src/utils/index.js`
- Modify: `src/utils/buttonVerifAuthention.js`
- Modify: `src/utils/request.js`
- Modify: `src/utils/websocket.js`
- Modify: `src/common/echart/index.vue`
- Modify: `src/common/chart.vue`
- Modify: `src/lang/zh.js`

**Interfaces:**
- Produces: 上述路径 `eslint` 0 error

- [ ] **Step 1: 列出本批剩余 error**

```bash
npx eslint --ext .js,.vue src/api src/utils src/common src/lang src/store src/App.vue --quiet
```

- [ ] **Step 2: 按共用改法清完**

额外定点：

- `src/utils/common.js`：`hour` / `minute` 在不同分支用 `var` 重复声明。改成每个分支独立 `let`，或提到函数顶部只声明一次。
- `src/utils/index.js`：`now_time` / `end_time` 已在前面比较过，后面的 `var` 改成赋值，不要再声明。
- `src/common/chart.vue`：`name: 'chart'` 改为 `name: 'CommonChart'`。
- `src/common/echart/index.vue`：`name: 'Echart'` 改为 `name: 'CommonEchart'`，并搜引用。
- `src/api/opsAgent/chatStream.js`：`while (true)` 是读流循环。改成 `for (;;)` 或在循环条件使用 `done` 标志，保持读到 `done` 才退出。
- `src/App.vue`：`<style>` 里行首 tab 改 2 空格。
- `src/utils/request.js`：清掉仍报 mixed spaces 的注释缩进。

- [ ] **Step 3: 验证**

```bash
npx eslint --ext .js,.vue src/api src/utils src/common src/lang src/store src/App.vue --quiet
npm run dev
```

Expected: eslint 无输出；Compiled successfully。登录页能打开。

- [ ] **Step 4: 用户确认后提交**

```bash
git add src/api src/utils src/common src/lang src/store src/App.vue
git commit -m "$(cat <<'EOF'
chore(web): 清理 api/utils/common/lang lint 债务

EOF
)"
```

---

### Task 5: B3 组件与布局

**Files:**
- Modify: `src/components/Crontab/*.vue`（尤其 `result.vue`、`week.vue`、`index.vue`）
- Modify: `src/components/JsonView/JsonView.vue`
- Modify: `src/components/Common/uploadFile.vue`
- Modify: `src/components/Common/downloadProgress.vue`
- Modify: `src/components/DndList/index.vue`
- Modify: `src/components/DragSelect/index.vue`
- Modify: `src/components/ImageCropper/index.vue`
- Modify: `src/layout/index.vue` 及 `src/layout/components/**`
- Modify: 其余本批仍有 error 的 `src/components/**`（Breadcrumb、Charts、Countdown、Dropzone、Hamburger、LangSelect、Pagination、Screenfull、SizeSelect、Sticky、TextHoverEffect、ThemePicker、Tinymce、UploadExcel、editor/video.js、SelectTime）

**Interfaces:**
- Produces: `src/components` 与 `src/layout` 0 error

- [ ] **Step 1: 列出本批剩余 error**

```bash
npx eslint --ext .js,.vue src/components src/layout --quiet
```

- [ ] **Step 2: 改 Crontab**

`src/components/Crontab/result.vue` 的 24 处 `no-labels`：把 `goYear` / `goMonth` / `goDay` 标签循环改成具名函数或普通 `for` + `break`/`continue`，cron 预览字符串保持原样。改完后在定时任务页打开 Crontab，切换秒/分/时/日/月/周，确认「最近 5 次运行时间」仍能算出来。

`src/components/Crontab/week.vue`：`cycleTotal` / `averageTotal` / `weekdayCheck` 里对 `this.cycle01` 等赋值挪到对应 radio/input 的 change 处理函数；computed 只返回展示字符串。

`src/components/Crontab/index.vue`：`name: 'Vcrontab'` 改为 `name: 'CronTab'`。

- [ ] **Step 3: 改 mutating props**

`src/components/DragSelect/index.vue` 的 `onEnd`：

```js
onEnd: evt => {
  const next = [...this.value]
  const targetRow = next.splice(evt.oldIndex, 1)[0]
  next.splice(evt.newIndex, 0, targetRow)
  this.$emit('input', next)
}
```

`src/components/DndList/index.vue`：不要 `this.list1.splice` / `this.list2.unshift`。复制数组后 `$emit('update:list1', next1)`、`$emit('update:list2', next2)`。搜谁在用；当前 `origin/main` 无业务引用，仍按 emit 修好。

`src/components/ImageCropper/index.vue`：`this.imgFormat = tempImgFormat` 改为局部变量 `tempImgFormat`，后面读局部变量，不写回 prop。

- [ ] **Step 4: 改组件 name**

无路由的子组件改为多词 PascalCase，并同步 import：

| 文件 | 新 name |
|---|---|
| `src/components/Breadcrumb/index.vue` | `AppBreadcrumb` |
| `src/components/Charts/Keyboard.vue` | `KeyboardChart` |
| `src/components/Countdown/index.vue` | `CountDown` |
| `src/components/Dropzone/index.vue` | `FileDropzone` |
| `src/components/GithubCorner/index.vue` | `GithubCorner` |
| `src/components/Hamburger/index.vue` | `NavHamburger` |
| `src/components/ImageCropper/index.vue` | `ImageCropper` |
| `src/components/LangSelect/index.vue` | `LangSelect` |
| `src/components/Pagination/index.vue` | `TablePagination` |
| `src/components/Screenfull/index.vue` | `ScreenFull` |
| `src/components/SizeSelect/index.vue` | `SizeSelect` |
| `src/components/Sticky/index.vue` | `StickyBlock` |
| `src/components/TextHoverEffect/Mallki.vue` | `MallkiText` |
| `src/components/ThemePicker/index.vue` | `ThemePicker` |
| `src/components/Tinymce/index.vue` | `TinymceEditor` |
| `src/components/UploadExcel/index.vue` | `UploadExcel` |
| `src/layout/index.vue` | `AppLayout` |
| `src/layout/components/Navbar.vue` | `AppNavbar` |
| `src/layout/components/Settings/index.vue` | `LayoutSettings` |
| `src/layout/components/Sidebar/Link.vue` | `SidebarLink` |
| `src/layout/components/Sidebar/subMenu.vue` | `SidebarSubMenu` |
| `src/layout/components/TagsView/index.vue` | `TagsView` |

`subMenu.vue` 的 `v-for` 补 `:key`。`JsonView.vue` 的全角空格改普通空格。`editor/video.js` 删掉找不到规则的 `eslint-disable-line import/no-named-as-default-member`。

- [ ] **Step 5: 其余 error 按共用改法清完并验证**

```bash
npx eslint --ext .js,.vue src/components src/layout --quiet
npm run dev
```

Expected: 无输出；Compiled successfully。登录后看侧边栏、面包屑、TagsView、分页（若页面仍用该组件）。

- [ ] **Step 6: 用户确认后提交**

```bash
git add src/components src/layout
git commit -m "$(cat <<'EOF'
chore(web): 清理 components/layout lint 债务

EOF
)"
```

---

### Task 6: B4 设备模块

**Files:**
- Modify: `src/views/device/virtualDeviceList.vue`
- Modify: `src/views/device/deviceList.vue`
- Modify: `src/views/device/undeviceList.vue`
- Modify: `src/views/device/warehousing.vue`
- Modify: `src/views/device/components/deliveryType/DeviceTypeFormPanel.vue`
- Modify: `src/views/device/components/deliveryType/addPage.vue`
- Modify: `src/views/device/components/deliveryType/editPage.vue`
- Modify: `src/views/device/components/deliveryType/deviceTypeFormMixin.js`
- Modify: `src/views/device/components/deviceBind.vue`
- Modify: `src/views/device/components/downExcel.vue`
- Modify: `src/views/device/components/upgrade/addPage.vue`
- Modify: `src/views/device/components/upgrade/editPage.vue`
- Modify: `src/views/device/delivery.vue`
- Modify: `src/views/device/upgrade.vue`
- Modify: 其余 `src/views/device/**` 仍有 error 的文件

**Interfaces:**
- Consumes: `DeviceTypeFormPanel` 的 `formData` 由 add/edit 父组件持有，保存时父组件读自己的 `formData`
- Produces: `src/views/device` 0 error；设备类型新增/编辑保存仍提交父级表单

- [ ] **Step 1: 列出剩余 error**

```bash
npx eslint --ext .js,.vue src/views/device --quiet
```

- [ ] **Step 2: 修 DeviceTypeFormPanel 的 props 突变**

父组件现在是 `:form-data="formData"`，子组件 `v-model="formData.xxx"`。改为子组件对每个字段：

```js
onField(key, value) {
  this.$emit('update:formData', { ...this.formData, [key]: value })
}
```

模板改为 `:value="formData.deviceTypeId"` + `@input="onField('deviceTypeId', $event)"`（`el-radio-group` / `el-select` 用 `@input` 或 `@change`，与 Element UI 2 一致）。父组件改为 `:form-data.sync="formData"`。add/edit 两个父组件都要改。保存仍读父组件 `this.formData`。

- [ ] **Step 3: 页面组件 name 对齐路由**

先查路由：

```bash
rg -n "views/device" src/router
```

`Delivery` / `Upgrade` / `Warehousing` 若路由 `name` 不同，把组件 `name` 改成路由 `name`；若路由名不是多词 PascalCase，加 keep-alive 豁免。`allocation` 改为 `DeviceAllocation`。`Upgrade1` 改为 `DeviceUpgradeAdd` / `DeviceUpgradeEdit`。

- [ ] **Step 4: 其余 error 按共用改法清完并验证**

```bash
npx eslint --ext .js,.vue src/views/device --quiet
npm run dev
```

打开设备列表、虚拟设备列表、设备类型新增抽屉，改一个字段后保存，确认请求体带上新值。

- [ ] **Step 5: 用户确认后提交**

```bash
git add src/views/device
git commit -m "$(cat <<'EOF'
chore(web): 清理 device 模块 lint 债务

EOF
)"
```

---

### Task 7: B5 经营统计与充电方案

**Files:**
- Modify: `src/views/business/**` 仍有 error 的文件（含 `businessStatistics*.vue` 与 `components/Down*.vue`）
- Modify: `src/views/charge/**` 仍有 error 的文件

**Interfaces:**
- Produces: `src/views/business` 与 `src/views/charge` 0 error

- [ ] **Step 1: 列出剩余 error**

```bash
npx eslint --ext .js,.vue src/views/business src/views/charge --quiet
```

- [ ] **Step 2: 按共用改法清理**

本批 mixed tabs 集中在 `businessStatistics*.vue`、`powerCharge/addPage.vue`、`powerCharge/editPage.vue`。`eqeqeq` 多，状态/类型比较按 spec 转换。`carCharge.vue` 的 `v-for` 补 `:key`。`timeCharge/addPage.vue` 的 `chco` 若不再赋值，改为 `const`。

- [ ] **Step 3: 验证**

```bash
npx eslint --ext .js,.vue src/views/business src/views/charge --quiet
npm run dev
```

打开经营统计首页、功率方案列表、分时方案列表、电价方案列表。新增/编辑抽屉能打开。

- [ ] **Step 4: 用户确认后提交**

```bash
git add src/views/business src/views/charge
git commit -m "$(cat <<'EOF'
chore(web): 清理 business/charge lint 债务

EOF
)"
```

---

### Task 8: B6 互联互通、站点、代理商

**Files:**
- Modify: `src/views/interconnection/**` 仍有 error 的文件
- Modify: `src/views/netWorkDot/**` 仍有 error 的文件
- Modify: `src/views/agent/**` 仍有 error 的文件

**Interfaces:**
- Produces: 上述三目录 0 error

- [ ] **Step 1: 列出剩余 error**

```bash
npx eslint --ext .js,.vue src/views/interconnection src/views/netWorkDot src/views/agent --quiet
```

- [ ] **Step 2: 按共用改法清理**

`organizationList.vue` 的页面 `name` 改成路由 `organizationList`，并加 keep-alive 豁免。`stationPricingCarAdd.vue` 的 `v-for` 补 `:key`。`chargePileList.vue` 的 mixed tabs 优先清。

- [ ] **Step 3: 验证**

```bash
npx eslint --ext .js,.vue src/views/interconnection src/views/netWorkDot src/views/agent --quiet
npm run dev
```

打开互联桩列表、站点列表、代理商列表。站点新增/编辑走到保存按钮可见。

- [ ] **Step 4: 用户确认后提交**

```bash
git add src/views/interconnection src/views/netWorkDot src/views/agent
git commit -m "$(cat <<'EOF'
chore(web): 清理 interconnection/netWorkDot/agent lint 债务

EOF
)"
```

---

### Task 9: B7 资金与票据

**Files:**
- Modify: `src/views/finance/**` 仍有 error 的文件
- Modify: `src/views/invoiceRecord/**` 仍有 error 的文件
- Modify: `src/views/customerInvoice/**` 仍有 error 的文件
- Modify: `src/views/payment/**` 仍有 error 的文件
- Modify: `src/views/paymentChannel/**` 仍有 error 的文件
- Modify: `src/views/paymentChannelInfo/**` 仍有 error 的文件
- Modify: `src/views/recharge/**` 仍有 error 的文件
- Modify: `src/views/card/**` 仍有 error 的文件
- Modify: `src/views/tradeEntry/**` 仍有 error 的文件
- Check: `src/views/invoiceChannel/**`、`src/views/platformInvoice/**`（`4c59069` `--fix` 后为 0 error；若新切分支后有 error 一并清）

**Interfaces:**
- Produces: 上述目录 0 error；金额、支付状态、开票状态判断语义不变

- [ ] **Step 1: 列出剩余 error**

```bash
npx eslint --ext .js,.vue \
  src/views/finance src/views/invoiceRecord src/views/invoiceChannel \
  src/views/platformInvoice src/views/customerInvoice src/views/payment \
  src/views/paymentChannel src/views/paymentChannelInfo src/views/recharge \
  src/views/card src/views/tradeEntry --quiet
```

- [ ] **Step 2: 按共用改法清理，金额页逐条看 eqeqeq**

页面 `name`：

- `finance/record.vue` → 路由 `record` + keep-alive 豁免
- `payment/billPaymentInfo/index.vue` → `billPaymentInfo`
- `payment/billPaymentLog/index.vue` → `billPaymentLog`
- `payment/billRefundInfo/index.vue` → `billRefundInfo`
- `recharge/components/addPage.vue` / `editPage.vue` 的 `Recharge1` → `RechargeSchemeAdd` / `RechargeSchemeEdit`

`tradeEntry/entry.vue` 两处 `brace-style` 改成 `1tbs`（`else` 与前面的 `}` 同行）。

- [ ] **Step 3: 验证**

```bash
npx eslint --ext .js,.vue \
  src/views/finance src/views/invoiceRecord src/views/invoiceChannel \
  src/views/platformInvoice src/views/customerInvoice src/views/payment \
  src/views/paymentChannel src/views/paymentChannelInfo src/views/recharge \
  src/views/card src/views/tradeEntry --quiet
npm run dev
```

打开财务记录、退款中心、开票记录、支付渠道、充值方案、卡列表。开票状态 tab 切换后列表仍按状态过滤。

- [ ] **Step 4: 用户确认后提交**

```bash
git add src/views/finance src/views/invoiceRecord src/views/invoiceChannel \
  src/views/platformInvoice src/views/customerInvoice src/views/payment \
  src/views/paymentChannel src/views/paymentChannelInfo src/views/recharge \
  src/views/card src/views/tradeEntry
git commit -m "$(cat <<'EOF'
chore(web): 清理资金与票据页面 lint 债务

EOF
)"
```

---

### Task 10: B8 其余 views

**Files:**
- Modify: `src/views/order/**`、`src/views/permission/**`、`src/views/iotCard/**`、`src/views/monitor/**`、`src/views/log/**`、`src/views/command/**`、`src/views/report/**`、`src/views/configAdmin/**`、`src/views/merchant/**`、`src/views/user/**`、`src/views/dashboard/**`、`src/views/login/**`、`src/views/error-page/**`、`src/views/join/**`、`src/views/marketing/**`、`src/views/largeScreen/**`、`src/views/platformConfig/**`
- Check: `src/views/screen/**`、`src/views/AD/**`、`src/views/chargingFleet/**`、`src/views/opsAgent/**`、`src/views/operations/**`（`4c59069` `--fix` 后无剩余 error；有则一并清）

**Interfaces:**
- Produces: 全部 `src/views` 0 error

- [ ] **Step 1: 用全仓剩余文件反查漏网目录**

```bash
npx eslint --ext .js,.vue src --quiet
```

把仍报错的文件归入本批。不允许留到验收再发现漏目录。

- [ ] **Step 2: 定点项**

- `src/views/marketing/components/ActivityInitiatorFields.vue`：`v-model="form.activityInitiator"` 改为 `:value="form.activityInitiator"` + `@input="$emit('update:form', { ...form, activityInitiator: $event })"`，父组件 `.sync` 接住。改完打开活动表单，切换发起方，保存请求仍带新值。
- `src/views/dashboard/index.vue`：路由 `name` 是 `Dashboard`，组件保持 `Dashboard` 并加 keep-alive 豁免。
- `src/views/login/index.vue`：`name: 'LoginPage'`。
- `src/views/error-page/401.vue` / `404.vue`：`ErrorPage401` / `ErrorPage404`。
- `src/views/log/logininfor.vue`：路由 `name` 为 `logininfor`，组件改成 `logininfor` 并豁免。
- `src/views/log/system.vue`：路由 `name` 为 `system`，组件改成 `system` 并豁免。
- `src/views/monitor/job/index.vue`：路由 `jobList`，组件改成 `jobList` 并豁免。
- `src/views/monitor/task/index.vue`：路由 `taskList`，组件改成 `taskList` 并豁免。
- `src/views/permission/role.vue`：路由 `role`，组件改成 `role` 并豁免。
- `src/views/permission/dictionary/index.vue`：路由 `dictionary`，组件改成 `dictionary` 并豁免。
- `src/views/largeScreen/components/*.vue`：`Daily` → `LargeScreenDaily`，`Device` → `LargeScreenDevice`，`Map` → `LargeScreenMap`，`Rank` → `LargeScreenRank`，`Recharge` → `LargeScreenRecharge`，`Statistics` → `LargeScreenStatistics`，`Title` → `LargeScreenTitle`。同步 `largeScreen.vue` 的 import。
- `src/views/permission/setPwd.vue`、`src/views/merchant/merchantTradeEntryDetail.vue`：空 `catch` / 空块补注释或删掉空块，不改变成功路径。
- `src/views/order/components/powerCharts.vue`：B1 已修 parsing 的话，本批清剩余 mixed tabs / eqeqeq / unused。

- [ ] **Step 3: 按共用改法清完并验证**

```bash
npx eslint --ext .js,.vue src/views --quiet
npm run dev
```

打开订单列表、角色权限、定时任务、登录日志、用户列表、商户弹窗。大屏若本批改了组件名，打开 `/largeScreen` 确认不是空白。

- [ ] **Step 4: 用户确认后提交**

```bash
git add src/views
git commit -m "$(cat <<'EOF'
chore(web): 清理其余 views lint 债务

EOF
)"
```

---

### Task 11: 全仓验收

**Files:**
- Verify: 整个 `src`
- Modify: 仅当 rebase 后冒出新 error 时才改代码

**Interfaces:**
- Consumes: Task 3–10 的 0 error 目录
- Produces: 全仓 0 error 的清理分支

- [ ] **Step 1: 若 origin/main 已前进，先 rebase**

```bash
git fetch origin main
git rebase origin/main
```

冲突只允许出现在本分支改过的 lint 文件。解决后重新跑本 Task。

- [ ] **Step 2: 全仓 lint**

```bash
npx eslint --ext .js,.vue src --quiet
npm run lint
echo EXIT:$?
```

Expected: `--quiet` 无输出；`npm run lint` 打印 warning 可以，但 `EXIT:0`。

- [ ] **Step 3: 编译与单测**

```bash
npm run dev
npm run test:unit
```

Expected: Compiled successfully。单测若有历史失败，只修本次 lint 改动引入的失败。

- [ ] **Step 4: 手工回归最小集**

登录 → 首页 → 设备列表 → 经营统计 → 充电方案 → 站点 → 订单列表 → 开票记录 → 支付渠道。每页确认能查出数据或空表，无白屏。

- [ ] **Step 5: hook 预检**

```bash
npx eslint --fix src/views/order/scanOrderList.vue
npx eslint src/App.vue src/utils/request.js
```

Expected: 0 error。用户要求提交收尾文档时，正常 `git commit`，不用 `--no-verify`。

- [ ] **Step 6: 需要推送时只推 origin**

```bash
git push -u origin chore/web-lint-cleanup-main
```

禁止 `git push codeup-cld`。

---

## Spec coverage

| Spec 项 | Task |
|---|---|
| 从当前 origin/main 新切工作分支，旧分支不动 | Task 1 |
| 全仓 `--fix` 单独提交 | Task 2 |
| parsing / undef / dupe-keys 真 bug | Task 3 |
| api/utils/common/lang/App | Task 4 |
| components/layout、Crontab、mutating props、组件 name | Task 5 |
| device + DeviceTypeFormPanel | Task 6 |
| business/charge | Task 7 |
| interconnection/netWorkDot/agent | Task 8 |
| 资金票据 | Task 9 |
| 其余 views、keep-alive name、ActivityInitiatorFields | Task 10 |
| 0 error、编译、回归、husky | Task 11 |
| 不清 warning、不放宽规则、不推 codeup-cld | Global Constraints |

## Placeholder scan

无 TBD。批次文件清单以 Task 2 实测为准；上文列出的是 `4c59069` `--fix` 后仍有 error 的文件。
