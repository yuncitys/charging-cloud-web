<!--
 * 内容预览抽屉：左侧按展示位真实比例模拟用户端效果，右侧展示后台配置与生效信息。
 * - 数据来源：列表行数据（标题/素材/跳转/时间/排序）+ /contentItem/preview（生效状态与原因）
 * - 轮播：展示位为轮播时，同展示位的其它已生效内容会一起参与模拟轮播（当前项高亮定位）
 -->
<template>
  <el-drawer
    :visible.sync="visible"
    direction="rtl"
    size="920px"
    append-to-body
    custom-class="content-preview-drawer"
    @closed="onClosed"
  >
    <div slot="title" class="drawer-title">
      <span>内容预览</span>
      <span class="drawer-title__sub">{{ title }}</span>
      <div class="drawer-title__tools">
        <el-button size="mini" icon="el-icon-refresh" :loading="loading" @click="reload">刷新</el-button>
        <el-button v-if="mediaUrl" size="mini" icon="el-icon-view" @click="openMedia">原图</el-button>
        <el-button v-if="mediaUrl" size="mini" icon="el-icon-document-copy" @click="copyMedia">复制链接</el-button>
      </div>
    </div>

    <div v-loading="loading" class="preview">
      <template v-if="data">
        <!-- 左：用户端模拟 -->
        <div class="preview__stage">
          <div class="phone">
            <div class="phone__status">
              <span>9:41</span>
              <span class="phone__icons"><i /><i /><i /><i /></span>
            </div>
            <div class="phone__nav">
              <i class="el-icon-arrow-left" />
              <span>{{ sceneTitle }}</span>
              <i class="el-icon-more" />
            </div>

            <div class="phone__body">
              <!-- 展示位区域：按真实比例 700:180 等 -->
              <div class="slot" :style="slotStyle">
                <div
                  v-for="(item, index) in slides"
                  :key="item.id || index"
                  class="slide"
                  :class="{ 'is-active': index === activeIndex }"
                >
                  <img v-if="kindOf(item) === 'image'" :src="urlOf(item.mediaUrl)" alt="">
                  <video
                    v-else-if="kindOf(item) === 'video'"
                    :src="urlOf(item.mediaUrl)"
                    :controls="index === activeIndex"
                    :autoplay="index === activeIndex"
                    muted
                    playsinline
                    preload="metadata"
                  />
                  <div v-else class="slide__placeholder">未配置素材</div>
                  <div v-if="!isEffectiveOf(item)" class="slide__mask">
                    {{ effectiveLabelOf(item) }}
                  </div>
                  <div v-if="isCarousel && index === activeIndex" class="slide__flag">当前预览</div>
                </div>

                <template v-if="slides.length > 1">
                  <div class="slot__arrow slot__arrow--prev" @click="prevSlide"><i class="el-icon-arrow-left" /></div>
                  <div class="slot__arrow slot__arrow--next" @click="nextSlide"><i class="el-icon-arrow-right" /></div>
                  <div class="slot__dots">
                    <i
                      v-for="(item, index) in slides"
                      :key="'dot' + index"
                      class="slot__dot"
                      :class="{ 'is-active': index === activeIndex }"
                      @click="activeIndex = index"
                    />
                  </div>
                </template>
              </div>

              <div class="card">
                <div class="card__title">{{ data.itemTitle || '（未填写标题）' }}</div>
                <div v-if="hasJump" class="card__jump">
                  <span class="card__jump-text">前往{{ jumpText }}</span>
                  <i class="el-icon-arrow-right" />
                </div>
                <div v-else class="card__jump card__jump--none">仅展示，不跳转</div>
              </div>

              <div class="skeleton">
                <span class="skeleton__bar skeleton__bar--long" />
                <span class="skeleton__bar" />
                <span class="skeleton__bar skeleton__bar--short" />
              </div>
            </div>
          </div>
          <div class="preview__caption">
            <span>{{ placementLabels }}</span>
            <span class="preview__caption-tip">按小程序实际比例渲染（{{ ratioText }}），以线上为准</span>
          </div>
        </div>

        <!-- 右：配置信息 -->
        <div class="preview__info">
          <div class="info-status" :class="`info-status--${effectiveType}`">
            <i :class="statusIcon" />
            <div class="info-status__body">
              <div class="info-status__title">{{ effectiveLabel }}</div>
              <div class="info-status__desc">{{ statusDesc }}</div>
            </div>
          </div>

          <div class="info-section">
            <div class="info-section__title">内容信息</div>
            <div class="info-row">
              <span class="info-row__label">标题</span>
              <span class="info-row__value">{{ data.itemTitle || '—' }}</span>
            </div>
            <div class="info-row">
              <span class="info-row__label">素材</span>
              <span class="info-row__value">
                {{ mediaTypeText }}
                <template v-if="mediaSizeText">· {{ mediaSizeText }}</template>
                <el-tag
                  v-if="mediaRatioTag"
                  size="mini"
                  :type="mediaRatioTag.type"
                  class="info-row__tag"
                >{{ mediaRatioTag.text }}</el-tag>
              </span>
            </div>
            <div class="info-row">
              <span class="info-row__label">来源</span>
              <span class="info-row__value">{{ sourceText }}</span>
            </div>
            <div v-if="mediaUrl" class="info-row">
              <span class="info-row__label">素材地址</span>
              <span class="info-row__value info-row__value--mono">{{ mediaUrl }}</span>
            </div>
          </div>

          <div class="info-section">
            <div class="info-section__title">展示位</div>
            <div class="info-row">
              <span class="info-row__label">展示位</span>
              <span class="info-row__value">
                <el-tag v-for="code in placementCodes" :key="code" size="mini" type="info" class="info-row__tag">
                  {{ placementNameOf(code) }}
                </el-tag>
                <span v-if="!placementCodes.length">—</span>
              </span>
            </div>
            <div class="info-row">
              <span class="info-row__label">轮播规则</span>
              <span class="info-row__value">{{ carouselRuleText }}</span>
            </div>
            <div class="info-row">
              <span class="info-row__label">排序</span>
              <span class="info-row__value">{{ data.sorting == null ? '—' : data.sorting }}（数值越小越靠前）</span>
            </div>
            <div class="info-row">
              <span class="info-row__label">上线状态</span>
              <span class="info-row__value">{{ data.itemStatus === 1 ? '已上线' : '已下线' }}</span>
            </div>
          </div>

          <div class="info-section">
            <div class="info-section__title">跳转与生效</div>
            <div class="info-row">
              <span class="info-row__label">跳转</span>
              <span class="info-row__value">{{ jumpSummary }}</span>
            </div>
            <div class="info-row">
              <span class="info-row__label">生效时间</span>
              <span class="info-row__value">{{ rangeText }}</span>
            </div>
            <div v-if="!isEffective" class="preview__tip preview__tip--warn">
              不生效原因：{{ data.reason || effectiveLabel }}。满足生效条件后会自动在用户端展示。
            </div>
            <div v-else-if="mediaKind === 'none'" class="preview__tip preview__tip--warn">
              当前未配置素材，线上展示位将为空白，请先补充素材。
            </div>
          </div>
        </div>
      </template>
      <div v-else-if="!loading" class="preview__empty">暂无预览数据</div>
    </div>
  </el-drawer>
</template>

<script>
import { preview as previewContentItem, page as pageContentItem } from '@/api/AD/contentItem.js'
import {
  LINK_TYPE_LABEL,
  SOURCE_LABEL,
  effectiveStatusLabel,
  effectiveStatusType,
  resolveEffectiveStatus,
  rowPlacementCodes,
  mediaKindOf,
  mediaUrlOf,
  placementMeta
} from '../constants.js'

export default {
  name: 'ContentPreview',
  data() {
    return {
      visible: false,
      loading: false,
      row: null,
      data: null,
      placementOptions: [],
      siblings: [],
      activeIndex: 0,
      mediaNatural: null,
      timer: null
    }
  },
  computed: {
    title() {
      return (this.data && this.data.itemTitle) || '用户端效果'
    },
    status() {
      return this.row ? resolveEffectiveStatus(this.row) : ''
    },
    isEffective() {
      return this.status === 'EFFECTIVE'
    },
    effectiveLabel() {
      return effectiveStatusLabel(this.status)
    },
    effectiveType() {
      return effectiveStatusType(this.status)
    },
    statusIcon() {
      return {
        success: 'el-icon-success',
        info: 'el-icon-info',
        warning: 'el-icon-warning',
        danger: 'el-icon-circle-close'
      }[this.effectiveType] || 'el-icon-info'
    },
    statusDesc() {
      if (this.isEffective) return '当前内容已满足上线与时间条件，用户端可见'
      return this.data && this.data.reason ? `不生效原因：${this.data.reason}` : '当前内容不会在用户端展示'
    },
    placementCodes() {
      return rowPlacementCodes(this.row)
    },
    placementLabels() {
      return this.placementCodes.map(code => this.placementNameOf(code)).join('、') || '—'
    },
    primaryPlacement() {
      return this.placementOptions.find(i => i.placementCode === this.placementCodes[0]) || null
    },
    isCarousel() {
      // 以展示位配置为准；未取到配置时按多条内容视为轮播
      if (this.primaryPlacement) return this.primaryPlacement.isCarousel === 1
      return this.slides.length > 1
    },
    meta() {
      return placementMeta(this.placementCodes[0])
    },
    slotStyle() {
      return { paddingTop: `${(1 / this.meta.ratio) * 100}%` }
    },
    ratioText() {
      const r = this.meta.ratio
      return r >= 1 ? `${r.toFixed(2)} : 1` : `1 : ${(1 / r).toFixed(2)}`
    },
    sceneTitle() {
      const hit = this.placementOptions.find(i => i.placementCode === this.placementCodes[0])
      const name = hit && hit.placementName ? hit.placementName : this.placementCodes[0]
      return (name || '首页').replace(/轮播|单图/g, '') || '首页'
    },
    mediaUrl() {
      return this.data && this.data.mediaUrl ? mediaUrlOf(this.data.mediaUrl) : ''
    },
    mediaKind() {
      return mediaKindOf(this.data)
    },
    mediaTypeText() {
      return { image: '图片', video: '视频', none: '未配置' }[this.mediaKind]
    },
    mediaSizeText() {
      if (!this.mediaNatural) return ''
      return `${this.mediaNatural.width}×${this.mediaNatural.height}`
    },
    mediaRatioTag() {
      if (this.mediaKind !== 'image' || !this.mediaNatural) return null
      const want = this.meta.ratio
      const real = this.mediaNatural.width / this.mediaNatural.height
      const diff = Math.abs(real - want) / want
      if (diff <= 0.06) return { type: 'success', text: '比例匹配' }
      if (diff <= 0.25) return { type: 'warning', text: `比例偏差 ${(diff * 100).toFixed(0)}%` }
      return { type: 'danger', text: `比例不符（建议 ${this.ratioText}）` }
    },
    sourceText() {
      const src = this.data && this.data.source
      return SOURCE_LABEL[src] || '手动创建'
    },
    slides() {
      const list = this.siblings.length ? this.siblings : (this.data ? [this.data] : [])
      // 当前内容始终排在最前，便于一眼看到正在预览的这一条
      const currentId = this.data && this.data.id
      const sorted = [...list].sort((a, b) => {
        if (a.id === currentId) return -1
        if (b.id === currentId) return 1
        const sa = a.sorting == null ? 0 : Number(a.sorting)
        const sb = b.sorting == null ? 0 : Number(b.sorting)
        return sa - sb
      })
      return this.isCarouselFallback(sorted)
    },
    carouselRuleText() {
      const p = this.primaryPlacement
      if (!p) return '—'
      const carousel = p.isCarousel === 1 ? '轮播' : '单图'
      const max = p.maxCount && p.maxCount > 0 ? `最多展示 ${p.maxCount} 条` : '条数不限'
      return `${carousel} · ${max}`
    },
    hasJump() {
      if (!this.data || this.data.linkType === 'NONE' || !this.data.linkType) return false
      return !!(this.data.linkValue || this.data.activityName)
    },
    linkLabel() {
      if (!this.data) return '—'
      return LINK_TYPE_LABEL[this.data.linkType] || this.data.linkType || '—'
    },
    jumpText() {
      if (!this.hasJump) return ''
      if (this.data.linkType === 'ACTIVITY') {
        return `营销活动「${this.data.activityName || this.data.linkValue}」`
      }
      return `${this.linkLabel}${this.data.linkValue ? `（${this.data.linkValue}）` : ''}`
    },
    jumpSummary() {
      return this.hasJump ? this.jumpText : '不跳转'
    },
    rangeText() {
      if (!this.data) return '—'
      return `${this.data.startTime || '立即生效'} ~ ${this.data.endTime || '长期有效'}`
    }
  },
  beforeDestroy() {
    this.stopTimer()
  },
  methods: {
    kindOf(item) {
      return mediaKindOf(item)
    },
    urlOf(url) {
      return mediaUrlOf(url)
    },
    isEffectiveOf(item) {
      return resolveEffectiveStatus(item) === 'EFFECTIVE'
    },
    effectiveLabelOf(item) {
      return effectiveStatusLabel(resolveEffectiveStatus(item))
    },
    placementNameOf(code) {
      const hit = this.placementOptions.find(i => i.placementCode === code)
      return hit && hit.placementName ? hit.placementName : code
    },
    /** 单图展示位只留当前内容 */
    isCarouselFallback(list) {
      if (!list.length) return list
      const single = this.primaryPlacement && this.primaryPlacement.isCarousel === 0
      if (single) return list.slice(0, 1)
      const max = this.primaryPlacement && this.primaryPlacement.maxCount
      return max && max > 0 ? list.slice(0, max) : list
    },
    open(row, meta = {}) {
      this.visible = true
      this.row = row
      this.data = { ...row }
      this.placementOptions = meta.placementOptions || []
      this.siblings = []
      this.activeIndex = 0
      this.mediaNatural = null
      this.stopTimer()
      this.loadPreview(row.id)
      this.loadSiblings(row)
    },
    reload() {
      if (!this.row) return
      this.mediaNatural = null
      this.loadPreview(this.row.id)
      this.loadSiblings(this.row)
    },
    loadPreview(id) {
      this.loading = true
      previewContentItem({ id }).then(res => {
        this.loading = false
        if (res && res.code === 200 && res.data) {
          // 后端 preview 只返回部分字段，其余以列表行为准
          this.data = { ...this.row, ...res.data }
          if (this.data.itemTitle === undefined) this.data.itemTitle = this.row.itemTitle
          this.$nextTick(this.measureMedia)
        } else {
          this.$message.error((res && res.msg) || '预览失败')
        }
      }).catch(() => {
        this.loading = false
      })
    },
    /** 拉取同展示位的其它内容，用于模拟真实轮播 */
    loadSiblings(row) {
      const code = rowPlacementCodes(row)[0]
      if (!code) return
      pageContentItem({ placementCode: code, itemStatus: 1, page: 1, limit: 10 }).then(res => {
        if (!res || res.code !== 200) return
        const rows = (res.data || []).map(item => (item.id === row.id ? { ...item, ...row } : item))
        this.siblings = rows.filter(item => resolveEffectiveStatus(item) === 'EFFECTIVE')
        this.$nextTick(() => {
          this.activeIndex = 0
          this.startTimer()
        })
      }).catch(() => {})
    },
    measureMedia() {
      if (this.mediaKind !== 'image' || !this.mediaUrl) return
      const img = new Image()
      img.onload = () => {
        this.mediaNatural = { width: img.naturalWidth, height: img.naturalHeight }
      }
      img.src = this.mediaUrl
    },
    startTimer() {
      this.stopTimer()
      if (!this.isCarousel || this.slides.length < 2) return
      this.timer = setInterval(() => {
        this.activeIndex = (this.activeIndex + 1) % this.slides.length
      }, 4000)
    },
    stopTimer() {
      if (this.timer) {
        clearInterval(this.timer)
        this.timer = null
      }
    },
    prevSlide() {
      this.stopTimer()
      this.activeIndex = (this.activeIndex - 1 + this.slides.length) % this.slides.length
      this.startTimer()
    },
    nextSlide() {
      this.stopTimer()
      this.activeIndex = (this.activeIndex + 1) % this.slides.length
      this.startTimer()
    },
    openMedia() {
      if (this.mediaUrl) window.open(this.mediaUrl, '_blank')
    },
    copyMedia() {
      const input = document.createElement('textarea')
      input.value = this.mediaUrl
      document.body.appendChild(input)
      input.select()
      try {
        document.execCommand('copy')
        this.$message.success('素材地址已复制')
      } catch (e) {
        this.$message.error('复制失败，请手动复制')
      }
      document.body.removeChild(input)
    },
    onClosed() {
      this.stopTimer()
      this.row = null
      this.data = null
      this.siblings = []
      this.activeIndex = 0
      this.mediaNatural = null
    }
  }
}
</script>

<style scoped>
.drawer-title {
  display: flex;
  align-items: center;
  gap: 10px;
}
.drawer-title__sub {
  color: #909399;
  font-size: 13px;
  font-weight: 400;
  max-width: 360px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.drawer-title__tools {
  margin-left: auto;
}

.preview {
  display: flex;
  gap: 26px;
  min-height: 600px;
  padding: 0 24px 24px;
}
.preview__stage {
  flex: 0 0 336px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.preview__caption {
  margin-top: 14px;
  text-align: center;
  color: #606266;
  font-size: 13px;
  line-height: 1.7;
}
.preview__caption-tip {
  display: block;
  color: #a8abb2;
  font-size: 12px;
}
.preview__info {
  flex: 1;
  min-width: 0;
  padding-left: 24px;
  border-left: 1px solid #ebeef5;
}
.preview__tip {
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 6px;
  background: #f5f7fa;
  color: #606266;
  font-size: 13px;
  line-height: 1.6;
}
.preview__tip--warn {
  background: #fdf6ec;
  color: #b88230;
}
.preview__empty {
  color: #909399;
  padding: 60px 0;
  text-align: center;
  width: 100%;
}

/* 手机框 */
.phone {
  width: 336px;
  height: 640px;
  border-radius: 34px;
  border: 9px solid #1d1e1f;
  background: #f5f6f7;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.16);
}
.phone__status {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 18px 2px;
  background: #2fbd4f;
  color: #fff;
  font-size: 12px;
}
.phone__icons {
  display: flex;
  align-items: flex-end;
  gap: 3px;
}
.phone__icons i {
  display: block;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #fff;
}
.phone__icons i:nth-child(2) {
  height: 8px;
  border-radius: 2px;
}
.phone__icons i:nth-child(3) {
  height: 10px;
  border-radius: 2px;
}
.phone__icons i:nth-child(4) {
  width: 14px;
  height: 8px;
  border-radius: 2px;
}
.phone__nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 40px;
  padding: 0 14px;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  background: #2fbd4f;
}
.phone__body {
  flex: 1;
  padding: 10px;
  overflow: hidden;
  background: #f5f6f7;
}

/* 展示位（按真实比例，padding-top 撑高） */
.slot {
  position: relative;
  width: 100%;
  border-radius: 8px;
  overflow: hidden;
  background: #e4e7ed;
}
.slide {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.35s ease;
}
.slide.is-active {
  opacity: 1;
  visibility: visible;
}
.slide img,
.slide video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.slide__placeholder {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
  font-size: 12px;
  background: repeating-linear-gradient(45deg, #f2f3f5, #f2f3f5 8px, #e9ebef 8px, #e9ebef 16px);
}
.slide__mask {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 10px;
  color: #fff;
  font-size: 12px;
  text-align: center;
  background: rgba(0, 0, 0, 0.45);
}
.slide__flag {
  position: absolute;
  left: 6px;
  top: 6px;
  padding: 0 6px;
  height: 18px;
  line-height: 18px;
  border-radius: 9px;
  background: rgba(47, 189, 79, 0.92);
  color: #fff;
  font-size: 11px;
}
.slot__arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 22px;
  height: 22px;
  line-height: 22px;
  text-align: center;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.28);
  color: #fff;
  font-size: 12px;
  cursor: pointer;
  opacity: 0.75;
  transition: opacity 0.2s, background 0.2s;
}
.slot__arrow:hover {
  opacity: 1;
  background: rgba(0, 0, 0, 0.45);
}
.slot__arrow--prev {
  left: 6px;
}
.slot__arrow--next {
  right: 6px;
}
.slot__dots {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 6px;
  display: flex;
  justify-content: center;
  gap: 5px;
  z-index: 3;
}
.slot__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.75);
  box-shadow: 0 0 3px rgba(0, 0, 0, 0.45);
  cursor: pointer;
}
.slot__dot.is-active {
  width: 13px;
  border-radius: 3px;
  background: #fff;
}

/* 标题卡片 */
.card {
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #fff;
}
.card__title {
  font-size: 14px;
  font-weight: 600;
  color: #1d1e1f;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.card__jump {
  margin-top: 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: #409eff;
}
.card__jump-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.card__jump--none {
  color: #909399;
}

/* 骨架：让预览更像真实页面 */
.skeleton {
  margin-top: 12px;
}
.skeleton__bar {
  display: block;
  height: 10px;
  margin-bottom: 8px;
  border-radius: 5px;
  background: #e9ebef;
  width: 100%;
}
.skeleton__bar--long {
  width: 80%;
}
.skeleton__bar--short {
  width: 55%;
}

/* 右侧信息 */
.info-status {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 8px;
  margin-bottom: 18px;
  background: #f0f9eb;
  color: #529b2e;
}
.info-status--info {
  background: #f4f4f5;
  color: #909399;
}
.info-status--warning {
  background: #fdf6ec;
  color: #b88230;
}
.info-status--danger {
  background: #fef0f0;
  color: #c45656;
}
.info-status i {
  font-size: 18px;
  line-height: 20px;
}
.info-status__title {
  font-size: 14px;
  font-weight: 600;
}
.info-status__desc {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.6;
  opacity: 0.9;
}
.info-section {
  padding-bottom: 14px;
  margin-bottom: 14px;
  border-bottom: 1px dashed #ebeef5;
}
.info-section:last-child {
  border-bottom: none;
}
.info-section__title {
  font-size: 13px;
  font-weight: 600;
  color: #1f2d3d;
  margin-bottom: 10px;
  padding-left: 8px;
  border-left: 3px solid #07b161;
  line-height: 1.2;
}
.info-row {
  display: flex;
  align-items: flex-start;
  margin-bottom: 10px;
  font-size: 13px;
  line-height: 20px;
}
.info-row:last-child {
  margin-bottom: 0;
}
.info-row__label {
  flex: 0 0 76px;
  color: #909399;
}
.info-row__value {
  flex: 1;
  min-width: 0;
  color: #303133;
  word-break: break-all;
}
.info-row__value--mono {
  font-family: Menlo, Consolas, monospace;
  font-size: 12px;
  color: #606266;
}
.info-row__tag {
  margin-left: 6px;
}
</style>
