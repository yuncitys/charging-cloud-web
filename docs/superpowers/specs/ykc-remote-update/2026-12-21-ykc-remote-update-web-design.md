# 云快充远程升级 Web 设计规格

配套后端 SPEC：`charging-cloud/docs/superpowers/specs/ykc-remote-update/2026-12-21-ykc-remote-update-design.md`

## 页面

- 路由 `/device/carYkcRemoteUpdate`，组件名 `carYkcRemoteUpdate`
- 菜单挂「新能源汽车」，按钮权限：
  - `:device:car:ykcRemoteUpdate:list`
  - `:device:car:ykcRemoteUpdate:send`
  - `:device:car:ykcRemoteUpdate:record`

## 交互

1. FTP 默认参数写在 Nacos 公共配置 `system-config.yaml`，页面只读展示主机、端口、用户名和密码是否已配置。
2. 设备表只列云快充汽车桩，可按设备号、在线状态筛选；仅在线桩可勾选。
3. 下发使用右侧抽屉（约 720px），按「下发设备 / FTP 配置 / 升级参数」分组展示；带出 Nacos 默认路径和超时，以及执行方式；单台可改桩型号和功率，批量时按各桩自动推断。路径仅支持 ASCII，并显示剩余字节（上限 32）。
4. 立即执行需二次确认。
5. 设备操作栏提供「下发记录」按钮，按 `:device:car:ykcRemoteUpdate:record` 显隐；记录列表和详情都用右侧抽屉。详情按「升级结果 / 下发参数 / FTP 快照 / 时间」分组。
6. 汽车桩控制页提供「远程升级」入口，跳转本页并带 `deviceCode`。

旧页 `/device/upgrade` 不改。
