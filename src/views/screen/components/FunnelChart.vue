<template>
  <div class="funnel-wrap">
    <div class="funnel" :style="{ flex: 1 }">
      <div v-for="seg in segments" :key="seg.label" class="fseg">
        <div class="row">
          <span>{{ seg.label }}</span><b>{{ seg.value }}</b>
        </div>
        <div class="bar">
          <i :style="{ width: seg.pct + '%' }" />
          <span class="rate">{{ seg.rate }}</span>
        </div>
      </div>
    </div>
    <div v-if="notes.length" class="fnote">
      <span v-for="(n, i) in notes" :key="i">{{ n }}</span>
    </div>
  </div>
</template>

<script>
export default {
  name: 'FunnelChart',
  props: {
    /** [{ label, value, pct, rate }] */
    segments: { type: Array, default: () => [] },
    notes: { type: Array, default: () => [] }
  }
}
</script>

<style lang="scss" scoped>
.funnel-wrap {
	display: flex;
	flex-direction: column;
	height: 100%;
}
.funnel {
	padding: 12px 14px 6px;
	display: flex;
	flex-direction: column;
	justify-content: space-evenly;
	gap: 9px;

	.fseg .row {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		font-size: 11px;
		color: var(--sc-text-dim);
		margin-bottom: 5px;

		b {
			font-family: var(--sc-mono);
			font-size: 13px;
			color: var(--sc-text);
			font-weight: 500;
		}
	}
	.bar {
		position: relative;
		height: 22px;
		border-radius: 2px;
		background: var(--sc-hair-soft);
		overflow: hidden;

		i {
			position: absolute;
			inset: 0 auto 0 0;
			background: var(--sc-accent);
			opacity: 0.85;
		}
		.rate {
			position: absolute;
			right: 8px;
			top: 50%;
			transform: translateY(-50%);
			font-family: var(--sc-mono);
			font-size: 10px;
			color: var(--sc-text);
		}
	}
	.fseg:nth-child(2) .bar i {
		opacity: 0.68;
	}
	.fseg:nth-child(3) .bar i {
		opacity: 0.5;
	}
	.fseg:nth-child(4) .bar i {
		opacity: 0.34;
	}
}
.fnote {
	padding: 8px 14px 12px;
	display: flex;
	justify-content: space-between;
	font-size: 10px;
	color: var(--sc-text-mute);
	font-family: var(--sc-mono);
	border-top: 1px dashed var(--sc-hair-soft);
	margin-top: 4px;
}
</style>
