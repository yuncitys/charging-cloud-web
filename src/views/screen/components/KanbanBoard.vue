<template>
  <div class="kanban" :style="{ gridTemplateColumns: `repeat(${columns.length}, 1fr)` }">
    <div v-for="col in columns" :key="col.title" class="kb-col">
      <div class="kb-head">
        <span>{{ col.title }}</span><b>{{ col.count }}</b>
      </div>
      <div class="kb-body">
        <div v-for="(card, i) in col.cards" :key="i" :class="['kb-card', card.tone]">
          <div class="t">{{ card.title }}</div>
          <div class="m"><span>{{ card.meta }}</span></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
/**
 * 工单流转看板
 * columns = [{ title, count, cards: [{ title, meta, tone?: 'f' }] }]
 */
export default {
  name: 'KanbanBoard',
  props: {
    columns: { type: Array, default: () => [] }
  }
}
</script>

<style lang="scss" scoped>
.kanban {
	display: grid;
	gap: 8px;
	padding: 12px 14px 10px;
	height: 100%;
}
.kb-col {
	border: 1px solid var(--sc-hair-soft);
	border-radius: 2px;
	background: #0d1116;
	display: flex;
	flex-direction: column;
	min-height: 0;
}
.kb-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 7px 9px;
	border-bottom: 1px solid var(--sc-hair-soft);
	font-size: 11px;
	color: var(--sc-text-dim);

	b {
		font-family: var(--sc-mono);
		font-size: 13px;
		color: var(--sc-text);
		font-weight: 500;
	}
}
.kb-body {
	padding: 7px 9px;
	display: flex;
	flex-direction: column;
	gap: 6px;
	overflow: hidden;
}
.kb-card {
	background: var(--sc-panel-hi);
	border: 1px solid var(--sc-hair-soft);
	border-left: 2px solid var(--sc-warn);
	border-radius: 2px;
	padding: 6px 7px;

	&.f {
		border-left-color: var(--sc-danger);
	}
	.t {
		font-size: 11px;
		line-height: 1.35;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.m {
		font-family: var(--sc-mono);
		font-size: 9px;
		color: var(--sc-text-mute);
		margin-top: 3px;
		display: flex;
		justify-content: space-between;
	}
}
</style>
