/**
 * 扁平页面表（方案 B）。buildRoutes 按 URL 第一段自动包 Layout。
 * URL prefixes keep historical paths; sidebar/menu tree comes from backend.
 */
// 订单管理

export default [
  {
    path: '/order/scanOrderList',
    component: () => import('@/views/order/scanOrderList'),
    name: 'scanOrderList',
    meta: {
      title: '扫码订单',
      icon: 'el-icon-full-screen'
    }
  },
  {
    path: '/order/cardOrderList',
    component: () => import('@/views/order/cardOrderList'),
    name: 'cardOrderList',
    meta: {
      title: '刷卡订单',
      icon: 'el-icon-postcard'
    }
  },
  {
    path: '/order/freeOrderList',
    component: () => import('@/views/order/freeOrderList'),
    name: 'freeOrderList',
    meta: {
      title: '免费订单',
      icon: 'el-icon-connection'
    }
  },
  {
    path: '/order/monthOrderList',
    component: () => import('@/views/order/monthOrderList'),
    name: 'monthOrderList',
    meta: {
      title: '包月订单',
      icon: 'el-icon-connection'
    }
  },
  {
    path: '/order/interconnectionOrderList',
    component: () => import('@/views/order/interconnectionOrderList'),
    name: 'interconnectionOrderList',
    meta: {
      title: '互联互通订单',
      icon: 'el-icon-connection'
    }
  },
  {
    path: '/order/fleetOrderList',
    component: () => import('@/views/order/fleetOrderList'),
    name: 'fleetOrderList',
    meta: {
      title: '车队订单',
      icon: 'el-icon-truck'
    }
  },
  {
    path: '/order/abnormalOrderList',
    component: () => import('@/views/order/abnormalOrderList'),
    name: 'abnormalOrderList',
    meta: {
      title: '异常订单',
      icon: 'el-icon-warning-outline'
    }
  },
  {
    path: '/order/abnormalLogList',
    component: () => import('@/views/order/abnormalLogList'),
    name: 'abnormalLogList',
    meta: {
      title: '异常处理记录',
      icon: 'el-icon-document'
    }
  },
  {
    path: '/order/orderDetail',
    component: () => import('@/views/order/components/orderDetail.vue'),
    name: 'orderDetail',
    hidden: true,
    meta: {
      title: '订单详情',
      noCache: true,
      // 订单列表已按模块拆成单车/汽车入口，任一订单列表授权即可看详情；
      // 面包屑/高亮优先按 query.from（来源列表路径）精确跟随，未授权/缺省时回退 authFollow 候选
      activeMenu: [
        '/order/bikeScanOrderList', '/order/carScanOrderList',
        '/order/bikeCardOrderList', '/order/carCardOrderList',
        '/order/bikeFreeOrderList', '/order/carFreeOrderList',
        '/order/bikeMonthOrderList', '/order/carMonthOrderList'
      ],
      authFollow: [
        '/order/bikeScanOrderList', '/order/carScanOrderList',
        '/order/bikeCardOrderList', '/order/carCardOrderList',
        '/order/bikeFreeOrderList', '/order/carFreeOrderList',
        '/order/bikeMonthOrderList', '/order/carMonthOrderList'
      ],
      authFollowBy: {
        query: 'from',
        map: {
          '/order/bikeScanOrderList': '/order/bikeScanOrderList',
          '/order/carScanOrderList': '/order/carScanOrderList',
          '/order/bikeCardOrderList': '/order/bikeCardOrderList',
          '/order/carCardOrderList': '/order/carCardOrderList',
          '/order/bikeFreeOrderList': '/order/bikeFreeOrderList',
          '/order/carFreeOrderList': '/order/carFreeOrderList',
          '/order/bikeMonthOrderList': '/order/bikeMonthOrderList',
          '/order/carMonthOrderList': '/order/carMonthOrderList'
        }
      }
    }
  }
]
