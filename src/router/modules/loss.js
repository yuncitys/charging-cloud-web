/**
 * 电损结算（独立菜单一级）
 * 页面：站点电损配置 / 关口表抄表 / 站点电损对账 / 电损对账报表
 * URL 前缀 /loss；侧边栏由后端菜单「电损结算」提供。
 */
export default [
  {
    path: '/loss/stationLossConfig',
    component: () => import('@/views/finance/stationLossConfig/index'),
    name: 'stationLossConfig',
    meta: {
      title: '站点电损配置',
      icon: 'el-icon-setting'
    }
  },
  {
    path: '/loss/stationLossMeter',
    component: () => import('@/views/finance/stationLossMeter/index'),
    name: 'stationLossMeter',
    meta: {
      title: '关口表抄表',
      icon: 'el-icon-edit-outline'
    }
  },
  {
    path: '/loss/stationLossBill',
    component: () => import('@/views/finance/stationLossBill/index'),
    name: 'stationLossBill',
    meta: {
      title: '站点电损对账',
      icon: 'el-icon-s-finance'
    }
  },
  {
    path: '/loss/stationLossReport',
    component: () => import('@/views/finance/stationLossReport/index'),
    name: 'stationLossReport',
    meta: {
      title: '电损对账报表',
      icon: 'el-icon-s-data'
    }
  }
]
