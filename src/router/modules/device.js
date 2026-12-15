/**
 * 扁平页面表（方案 B）。buildRoutes 按 URL 第一段自动包 Layout。
 * URL prefixes keep historical paths; sidebar/menu tree comes from backend.
 */
// 站点设备（含站点管理 netWorkDot）

export default [
{
      path: '/device/undeviceList',
      component: () => import('@/views/device/undeviceList'),
      name: 'undeviceList',
      meta: {
        title: '生成设备',
        icon: 'el-icon-goods',
      }
    },
{
      path: '/device/deviceList',
      component: () => import('@/views/device/deviceList'),
      name: 'deviceList',
      meta: {
        title: '设备列表',
        icon: 'el-icon-goods',
      }
    },
{
      path: '/device/stationMonitor',
      component: () => import('@/views/monitor/stationMonitor'),
      name: 'stationMonitor',
      meta: {
        title: '电站监控',
        icon: 'el-icon-view',
      }
    },
{
      path: '/device/faultMonitor',
      component: () => import('@/views/monitor/faultMonitor'),
      name: 'faultMonitor',
      meta: {
        title: '故障监控',
        icon: 'el-icon-warning-outline',
      }
    },
{
      path: '/device/faultWorkOrders',
      component: () => import('@/views/monitor/faultWorkOrderList'),
      name: 'faultWorkOrders',
      meta: {
        title: '故障工单',
        icon: 'el-icon-tickets',
      }
    },
  {
    path: '/device/stationMap',
    component: () => import('@/views/monitor/stationMap'),
    name: 'stationMap',
    meta: {
      title: '站点地图',
      icon: 'el-icon-map-location'
    }
  },
{
      path: '/device/warehousing',
      component: () => import('@/views/device/warehousing'),
      name: 'warehousing',
      meta: {
        title: '分配设备',
        icon: 'el-icon-goods',
      }
    },
{
      path: '/device/delivery',
      component: () => import('@/views/device/delivery'),
      name: 'delivery',
      meta: {
        title: '安装设备',
        icon: 'el-icon-goods',
      }
    },
{
      path: '/device/upgrade',
      component: () => import('@/views/device/upgrade'),
      name: 'upgrade',
      meta: {
        title: '远程OTA升级',
        icon: 'el-icon-goods',
      }
    },
{
      path: '/device/setDevice',
      component: () => import('@/views/device/setDevice'),
      name: 'setDevice',
      hidden: true,
      meta: {
        title: '设备控制',
        icon: 'el-icon-goods',
      }
    },
{
      path: '/device/setCarDevice',
      component: () => import('@/views/device/setCarDevice'),
      name: 'setCarDevice',
      hidden: true,
      meta: {
        title: '设备控制',
        icon: 'el-icon-goods',
      }
    },
{
      path: '/device/deliveryType',
      component: () => import('@/views/device/deliveryType'),
      name: 'deliveryType',
      hidden: true,
      meta: {
        title: '设备类型',
        icon: 'el-icon-setting',
      }
    },
{
      path: '/device/deviceQrcode',
      component: () => import('@/views/device/deviceQrcode'),
      name: 'deviceQrcode',
      hidden: true,
      meta: {
        title: '设备二维码',
        icon: 'el-icon-setting',
      }
    },
{
      path: '/device/chargingPileSimulator',
      component: () => import('@/views/device/chargingPileSimulator'),
      name: 'chargingPileSimulator',
      hidden: true,
      meta: {
        title: '充电桩模拟器',
        icon: 'el-icon-setting',
      }
    },
{
      path: '/device/virtualDeviceList',
      component: () => import('@/views/device/virtualDeviceList'),
      name: 'virtualDeviceList',
      hidden: true,
      meta: {
        title: '虚拟设备',
        icon: 'el-icon-setting',
      }
    },
{
      path: '/netWorkDot/netWorkDotList',
      component: () => import('@/views/netWorkDot/netWorkDotList'),
      name: 'netWorkDotList',
      meta: {
        title: '站点管理',
        icon: 'el-icon-help',
      }
    },
{
      path: '/netWorkDot/stationPricingList',
      component: () => import('@/views/netWorkDot/stationPricingList'),
      name: 'stationPricingList',
      meta: {
        title: '电价管理',
        icon: 'el-icon-coin',
      }
    },
{
      path: '/netWorkDot/stationPricingScheduleList',
      component: () => import('@/views/netWorkDot/stationPricingScheduleList'),
      name: 'stationPricingScheduleList',
      meta: {
        title: '调价任务',
        icon: 'el-icon-time',
      }
    },
{
      path: '/netWorkDot/stationPricingCarAdd',
      component: () => import('@/views/netWorkDot/stationPricingCarAdd'),
      name: 'stationPricingCarAdd',
      hidden: true,
      meta: {
        title: '电价设置',
        noCache: true,
        activeMenu: '/netWorkDot/stationPricingList',
        authFollow: '/netWorkDot/stationPricingList'
      }
    },
{
      path: '/netWorkDot/stationPricingDetail',
      component: () => import('@/views/netWorkDot/stationPricingDetail'),
      name: 'stationPricingDetail',
      hidden: true,
      meta: {
        title: '电价详情',
        noCache: true,
        activeMenu: '/netWorkDot/stationPricingList',
        authFollow: '/netWorkDot/stationPricingList'
      }
    },
{
      path: '/netWorkDot/setting/:id',
      component: () => import('@/views/netWorkDot/netWorkDotSetting'),
      name: 'netWorkDotSetting',
      hidden: true,
      meta: {
        title: '站点设置',
        noCache: true,
        // 站点管理已按模块拆成单车站点/汽车站点，命中任一即可访问
        authFollow: ['/netWorkDot/bikeStation', '/netWorkDot/carStation'],
        // 面包屑/高亮按 query.ruleId 精确跟随对应模块的站点列表
        authFollowBy: { query: 'ruleId', map: { '1': '/netWorkDot/bikeStation', '2': '/netWorkDot/carStation' }}
      }
    },
{
      path: '/netWorkDot/chargeStationForm',
      component: () => import('@/views/netWorkDot/components/chargeStationForm.vue'),
      name: 'chargeStationForm',
      hidden: true,
      meta: {
        title: '添加站点',
        noCache: true,
        activeMenu: ['/netWorkDot/bikeStation', '/netWorkDot/carStation'],
        authFollow: ['/netWorkDot/bikeStation', '/netWorkDot/carStation'],
        authFollowBy: { query: 'ruleId', map: { '1': '/netWorkDot/bikeStation', '2': '/netWorkDot/carStation' }}
      }
    }
]
