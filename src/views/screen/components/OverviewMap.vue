<template>
  <div ref="mapEl" class="overview-map" />
</template>

<script>
import echarts from 'echarts'
import '@/common/map/china.js'
import { getProvinceByDevice } from '@/api/largeScreen/largeScreen'

/**
 * 平台总览：自绘中国省级设备分布。
 * 不依赖旧 mapChart / 高德地图，使用 ECharts 地图 + 新主题 token 重绘。
 */
export default {
  name: 'OverviewMap',
  props: {
    theme: { type: String, default: 'dark' }
  },
  data() {
    return {
      chart: null,
      values: [],
      destroyed: false
    }
  },
  watch: {
    theme() {
      this.render()
    }
  },
  mounted() {
    window.addEventListener('resize', this.resize)
    this.$nextTick(this.init)
  },
  beforeDestroy() {
    this.destroyed = true
    window.removeEventListener('resize', this.resize)
    if (this.chart) {
      this.chart.dispose()
      this.chart = null
    }
  },
  methods: {
    async init() {
      const el = this.$refs.mapEl
      if (!el) return
      this.chart = echarts.init(el)
      await this.loadData()
      this.render()
    },
    async loadData() {
      const data = await getProvinceByDevice()
        .then(res => (res && res.code === 200 ? res.data : null))
        .catch(() => null)
      if (this.destroyed) return
      this.values = Array.isArray(data) ? data : []
    },
    render() {
      if (!this.chart) return
      const dark = this.theme === 'dark'
      const max = Math.max(1, ...this.values.map(item => Number(item.totalDevice) || 0))
      const seriesData = this.values.map(item => ({
        name: item.networkProvince,
        value: Number(item.totalDevice) || 0
      }))
      this.chart.setOption({
        animationDuration: 350,
        tooltip: {
          trigger: 'item',
          borderWidth: 1,
          borderColor: dark ? '#2c3540' : '#c8d4e1',
          backgroundColor: dark ? '#11151a' : '#ffffff',
          padding: [7, 10],
          textStyle: { color: dark ? '#e6ecf2' : '#1b2a3a', fontSize: 12 },
          formatter: params => {
            const value = Number(params.value) || 0
            return `${params.name}<br/>终端 ${value} 台`
          }
        },
        visualMap: {
          show: false,
          min: 0,
          max,
          inRange: {
            color: dark
              ? ['#12251c', '#1c7a4a', '#2fcb77']
              : ['#e4f6ec', '#66c997', '#14965a']
          }
        },
        series: [{
          name: '终端数',
          type: 'map',
          map: '全国',
          roam: false,
          zoom: 1.12,
          layoutCenter: ['50%', '52%'],
          layoutSize: '94%',
          label: { show: false },
          itemStyle: {
            areaColor: dark ? '#111a16' : '#f1f7f4',
            borderColor: dark ? '#2b4a3b' : '#c8d8d0',
            borderWidth: 0.8
          },
          emphasis: {
            label: {
              show: true,
              color: dark ? '#ffffff' : '#10251a',
              fontSize: 11,
              fontWeight: 500
            },
            itemStyle: {
              areaColor: dark ? '#2fcb77' : '#7bd7a8',
              borderColor: dark ? '#5be39b' : '#14965a',
              borderWidth: 1
            }
          },
          data: seriesData
        }]
      }, true)
    },
    resize() {
      if (this.chart) this.chart.resize()
    }
  }
}
</script>

<style lang="scss" scoped>
.overview-map {
	position: absolute;
	inset: 0;
}
</style>
