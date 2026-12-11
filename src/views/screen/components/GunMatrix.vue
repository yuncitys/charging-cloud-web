<template>
  <div class="gun-wrap">
    <div class="gun-matrix">
      <div v-for="gun in guns" :key="gun.code" :class="['gun', gun.status]">
        <span class="gid">{{ gun.code }}</span>
        <span class="gv">{{ gun.value }}</span>
        <span class="gt">{{ gun.note }}</span>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'GunMatrix',
  props: {
    /** [{ code, status: 'busy'|'idle'|'fault'|'off', value, note }] */
    guns: { type: Array, default: () => [] }
  }
}
</script>

<style lang="scss" scoped>
.gun-matrix {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 9px;
  padding: 14px 14px 12px;
}
.gun {
  height: 84px;
  border: 1px solid var(--sc-hair);
  border-radius: 2px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  background: #0d1116;

  .gid {
    font-family: var(--sc-mono);
    font-size: 9px;
    color: var(--sc-text-mute);
    letter-spacing: 0.02em;
  }
  .gv {
    font-family: var(--sc-mono);
    font-size: 13px;
  }
  .gt {
    font-family: var(--sc-mono);
    font-size: 9px;
    color: var(--sc-text-mute);
    letter-spacing: 0.02em;
  }

  &.busy {
    background: rgba(47, 203, 119, 0.13);
    border-color: rgba(47, 203, 119, 0.5);

    .gv {
      color: var(--sc-accent);
    }
    .gid,
    .gt {
      color: rgba(47, 203, 119, 0.62);
    }
  }
  &.fault {
    background: var(--sc-danger-soft);
    border-color: rgba(255, 92, 61, 0.55);

    .gv {
      color: var(--sc-danger);
    }
  }
  &.off {
    border-style: dashed;
    border-color: #2c3540;

    .gv {
      color: var(--sc-text-mute);
    }
  }
}
</style>
