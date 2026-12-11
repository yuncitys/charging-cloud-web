<template>
  <ScreenShell active="merchant" title="商户经营" :en="en" :segments="segments" :active-segment="segment" @segment="segment = $event">
    <section class="placeholder">
      <div class="t">商户经营 大屏</div>
      <p>视觉稿已完成：design/merchant-screen/preview.png</p>
      <p>当前为占位页，接口与面板实现中。</p>
      <p class="hint">复用电站屏同一套组件：ScreenPanel / KpiTile / RankList / AlertStream / PowerTrendChart</p>
    </section>
  </ScreenShell>
</template>

<script>
import ScreenShell from '../components/ScreenShell'

export default {
  name: 'ScreenMerchant',
  components: { ScreenShell },
  data() {
    return {
      en: 'merchant operations',
      segments: ['今日', '近 7 天', '近 30 天'],
      segment: '今日'
    }
  }
}
</script>

<style lang="scss" scoped>
.placeholder {
	flex: 1;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 10px;
	color: var(--sc-text-dim);

	.t {
		font-size: 20px;
		color: var(--sc-text);
	}
	p {
		font-size: 12px;
		color: var(--sc-text-mute);
		margin: 0;
	}
	.hint {
		font-family: var(--sc-mono);
		font-size: 10px;
	}
}
</style>
