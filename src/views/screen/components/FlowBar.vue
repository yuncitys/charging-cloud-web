<template>
  <div class="flow">
    <div class="sum">
      <span>{{ totalLabel }}</span><b>{{ total }}</b>
    </div>
    <div class="full">100%</div>
    <div class="seg-bar">
      <div
        v-for="seg in segments"
        :key="seg.label"
        :class="{ dark: seg.dark }"
        :style="{ width: seg.pct + '%', background: seg.color }"
      >{{ seg.pct >= 9 ? seg.pct + '%' : '' }}</div>
    </div>
    <div class="rows">
      <div v-for="seg in segments" :key="seg.label" class="frow">
        <i :style="{ background: seg.color }" />
        <span>{{ seg.label }}</span>
        <b>{{ seg.value }}</b>
        <em>{{ seg.pct }}%</em>
      </div>
    </div>
  </div>
</template>

<script>
/**
 * 分账流向：一条总额 + 一条拆分占比 + 明细
 * segments = [{ label, value, pct, color, dark? }]
 */
export default {
  name: 'FlowBar',
  props: {
    totalLabel: { type: String, default: '用户实付合计' },
    total: { type: String, default: '' },
    segments: { type: Array, default: () => [] }
  }
}
</script>

<style lang="scss" scoped>
.flow {
	display: flex;
	flex-direction: column;
	height: 100%;
	padding: 12px 14px 10px;

	.sum {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		font-size: 11px;
		color: var(--sc-text-dim);
		margin-bottom: 7px;

		b {
			font-family: var(--sc-mono);
			font-size: 16px;
			color: var(--sc-text);
			font-weight: 500;
		}
	}
	.full {
		height: 26px;
		border-radius: 2px;
		background: var(--sc-accent);
		display: flex;
		align-items: center;
		justify-content: center;
		font-family: var(--sc-mono);
		font-size: 10px;
		color: #0a0c0f;
		margin-bottom: 10px;
	}
	.seg-bar {
		display: flex;
		height: 26px;
		border-radius: 2px;
		overflow: hidden;
		gap: 2px;
		margin-bottom: 12px;

		div {
			display: flex;
			align-items: center;
			justify-content: center;
			font-family: var(--sc-mono);
			font-size: 10px;
			color: #0a0c0f;

			&.dark {
				color: #a9b4c0;
			}
		}
	}
	.rows {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: space-around;
	}
	.frow {
		display: grid;
		grid-template-columns: 10px 1fr 96px 46px;
		align-items: center;
		gap: 9px;
		padding: 7px 0;
		border-top: 1px dashed var(--sc-hair-soft);

		i {
			width: 7px;
			height: 7px;
			border-radius: 1px;
		}
		span {
			font-size: 11px;
			color: var(--sc-text-dim);
		}
		b {
			text-align: right;
			font-family: var(--sc-mono);
			font-size: 12px;
			font-weight: 500;
		}
		em {
			text-align: right;
			font-style: normal;
			font-family: var(--sc-mono);
			font-size: 10px;
			color: var(--sc-text-mute);
		}
	}
}
</style>
