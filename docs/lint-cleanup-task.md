# 任务：Web 前端 Lint 债务清理

> 状态：**待启动（等业务空档）**
> 旧专分支：`chore/web-lint-cleanup`（基于旧 `main`，保留不动）
> 实际工作分支：`chore/web-lint-cleanup-main`（从当前 `origin/main` 新切）
> 关联记录：`charging-cloud/docs/code-wiki/发票配置/开票主体与票通渠道说明.md`（发票配置功能）
> 执行依据以 `docs/superpowers/specs/web-lint-cleanup/2026-12-21-web-lint-cleanup-design.md` 与 `docs/superpowers/plans/web-lint-cleanup/2026-12-21-web-lint-cleanup.md` 为准。下文数字与批次是旧分支快照，清理分支已落后当前 `origin/main`。

---

## 一、为什么要做

功能分支提交时，husky 的 `lint-staged` 会对**改动过的文件**跑 `eslint --fix`，导致：

1. 一个业务提交里夹带几百上千行格式化 diff，review 困难；
2. 一旦碰到历史遗留文件，hook 直接失败（仓库当前有 2376 个历史 error），只能用 `--no-verify` 绕过；
3. 全仓自动格式化（本次 376 个文件）不适合混在业务分支里。

目标：把 lint 债务清到 **`eslint --ext .js,.vue src` 0 error**，恢复 husky 正常预检，之后功能提交只含业务改动。

---

## 二、分支与现状

| 项 | 值 |
|---|---|
| 清理分支 | `chore/web-lint-cleanup` |
| 基线 | `origin/main`（`c355132`） |
| 起点提交 | `7c12f4e style(web): ESLint 自动格式化（lint 清理分支起点）` |
| 已做 | `eslint --fix` 全仓自动修复（缩进/引号/逗号/属性顺序/自闭合标签） |
| 剩余 | **2376 errors / 139 warnings**（不可自动修复） |
| 业务分支 | `feature/platform-invoice`（已回退掉格式化提交，保持干净） |

> 注意：`chore/web-lint-cleanup` 是从 `main` 切的，不含业务功能；等 `feature/platform-invoice` 合并后再 `git rebase main` 一次即可。

---

## 三、剩余问题分布（基于 `chore/web-lint-cleanup` 当前状态）

### 按规则

| 规则 | 数量 | 处理方式 |
|---|---|---|
| `no-mixed-spaces-and-tabs` | 1026 | 文件内 tab 与空格混排，统一为 2 空格（可用编辑器批量替换） |
| `eqeqeq` | 771 | `==` → `===`，**必须逐个判断类型**（后端返回 `code` 是数字；`status` 可能是字符串） |
| `no-unused-vars` | 290 | 删除未使用变量/导入/方法（注意别删有副作用的调用） |
| `vue/multi-word-component-names` | 59 | 组件 `name` 改多词（如 `Map` → `LargeScreenMap`），同步 `import` |
| `no-irregular-whitespace` | 37 | 中文全角空格混入代码，替换为普通空格 |
| `vue/no-mutating-props` | 27 | 改为 `emit('update:xxx')` 或本地副本 |
| `vue/no-unused-components` | 27 | 删除注册但未使用的组件 |
| `no-labels` | 24 | 移除 label 语法或用函数重构 |
| `no-sequences` | 22 | 逗号表达式拆成多条语句 |
| `handle-callback-err` | 14 | `catch(err =>` 未使用 err，改为 `catch(() =>` 或打印日志 |
| `vue/no-parsing-error` | 9 | 模板语法错误（重复属性、错误闭合标签），**可能存在真实 bug，优先修** |

### 按目录

| 目录 | error 数 | 建议批次 |
|---|---|---|
| `src/views/**` | 2006 | 按业务模块拆多批（invoice、order、payment、permission、iotCard…） |
| `src/components/**` | 181 | 第 2 批 |
| `src/api/**` | 152 | **第 1 批**（低风险，纯格式/未使用变量） |
| `src/layout/**` | 14 | 随 components 批 |
| `src/utils/**` | 11 | 第 1 批 |
| 其他（common/store/lang） | 12 | 第 1 批 |

---

## 四、分批计划（建议）

| 批次 | 范围 | 预估 | 风险 |
|---|---|---|---|
| B1 | `src/api` + `src/utils` + `src/common` + `src/store` + `src/lang` | 0.5 天 | 低 |
| B2 | `src/components` + `src/layout` | 0.5 天 | 低 |
| B3 | `src/views/invoice*` + `src/views/finance` + `src/views/platformInvoice` | 0.5 天 | 中（涉及金额展示，需回归） |
| B4 | `src/views/order` + `src/views/payment*` + `src/views/recharge` | 1 天 | 中（`==` 类型判断要细） |
| B5 | `src/views/permission` + `src/views/iotCard` + `src/views/monitor` + `src/views/log` | 0.5 天 | 低 |
| B6 | 其余 `src/views/**`（largeScreen、interconnection、netWorkDot 等） | 1 天 | 中（存在 `parse-error`，可能藏 bug） |

每批完成标准：
1. 该目录 `eslint <dir>` 0 error；
2. `npm run dev` 编译通过；
3. 手动点一遍该目录主页面；
4. 单批提交，提交信息 `chore(web): 清理 <范围> lint 债务`。

---

## 五、验收标准

```bash
cd charging-cloud-web
npx eslint --ext .js,.vue src        # 期望：0 problems
npx vue-cli-service lint             # 期望：通过
git commit                            # 期望：husky 不再报错，无需 --no-verify
```

---

## 六、操作指引与注意事项

1. **不要直接 `eslint --fix` 全仓再提交**：本次已做过（`7c12f4e`），后续按目录小步修，避免大 diff。
2. **`eqeqeq` 不能无脑替换**：
   - `res.code == 200` → `===`（后端 `code` 是数字，安全）；
   - `row.status == '1'` 要先确认 `status` 是字符串还是数字，类型不一致会改变逻辑；
   - 遇到不确定的，保持 `==` 并加 `// eslint-disable-next-line eqeqeq` + 注释说明。
3. **`no-unused-vars` 删除前确认**：只删纯声明；`import` 删除后跑一次编译，避免模板里用到。
4. **`vue/no-parsing-error` 优先处理**：重复属性/错误闭合标签往往意味着页面实际渲染异常。
5. **`vue/no-mutating-props`** 统一改成 `this.$emit('update:visible', false)` 模式（参考 `ChannelPanel.vue`）。
6. 每批提交前跑一次 `npm run dev`，确认 `Compiled successfully`。
7. 清理期间**不要**把 `chore/web-lint-cleanup` 合并进业务分支；等业务分支合入 `main` 后再 rebase 清理分支。

---

## 七、相关记录

- 本次回滚的格式化提交：`73b44be style(web): 全仓 ESLint 自动格式化`（已从 `feature/platform-invoice` 移除，成果保留在 `chore/web-lint-cleanup` 的 `7c12f4e`）
- 仓库内既有先例：`chore/order-list-lint`（`69601cd chore(web): 清除订单列表页 lint 债务，恢复 husky 预检可过`）
