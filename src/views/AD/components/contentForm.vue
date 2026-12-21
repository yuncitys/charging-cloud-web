<!--
 * 运营内容表单：新增与编辑共用（替代原 addPage / editPage）
 * 用法：ref 调用 open() 新增，open(row) 编辑
 * 布局：抽屉内按「基础信息 / 素材 / 展示与跳转 / 生效与排序」分组，与系统其它抽屉表单一致
 -->
<template>
  <el-drawer
    :visible.sync="visible"
    :title="isEdit ? '编辑内容' : '新增内容'"
    direction="rtl"
    size="740px"
    :close-on-press-escape="false"
    :wrapper-closable="false"
    custom-class="content-form-drawer"
    append-to-body
    @closed="onClosed"
  >
    <div class="content-form-drawer__body">
      <el-form
        ref="form"
        v-loading="submitting"
        :model="form"
        :rules="rules"
        label-width="96px"
        label-position="left"
        class="cf-form"
      >
        <!-- 基础信息 -->
        <section class="cf-section">
          <div class="cf-section__title">基础信息</div>
          <el-form-item label="标题" prop="itemTitle">
            <el-input v-model="form.itemTitle" placeholder="请输入内容标题" maxlength="60" show-word-limit clearable />
          </el-form-item>
          <el-form-item label="素材类型" prop="itemType">
            <el-radio-group v-model="form.itemType" @change="onItemTypeChange">
              <el-radio-button :label="1">图片</el-radio-button>
              <el-radio-button :label="2">视频</el-radio-button>
            </el-radio-group>
            <span class="cf-inline-tip">切换类型会清空已上传素材</span>
          </el-form-item>
        </section>

        <!-- 素材 -->
        <section class="cf-section">
          <div class="cf-section__title">素材</div>
          <el-form-item label="上传素材" prop="mediaUrl">
            <div class="cf-media">
              <div
                class="cf-media__box"
                :class="{ 'is-empty': !form.mediaUrl, 'is-uploading': uploading }"
                @click="pickFile"
              >
                <!-- 按首个展示位真实比例撑高，便于判断裁切 -->
                <div class="cf-media__spacer" :style="spacerStyle" />
                <template v-if="form.mediaUrl">
                  <img v-if="form.itemType === 1" :src="mediaUrl(form.mediaUrl)" alt="">
                  <video v-else :src="mediaUrl(form.mediaUrl)" controls preload="metadata" />
                  <div class="cf-media__mask">
                    <el-button size="mini" type="primary" icon="el-icon-refresh" @click.stop="pickFile">更换</el-button>
                    <el-button size="mini" icon="el-icon-view" @click.stop="openMedia">查看</el-button>
                    <el-button size="mini" type="danger" icon="el-icon-delete" @click.stop="removeMedia">移除</el-button>
                  </div>
                </template>
                <div v-else class="cf-media__placeholder">
                  <i :class="form.itemType === 1 ? 'el-icon-picture-outline' : 'el-icon-video-camera'" />
                  <span>{{ uploading ? '上传中…' : (form.itemType === 1 ? '点击上传图片' : '点击上传视频') }}</span>
                </div>
                <div v-if="uploading" class="cf-media__loading"><i class="el-icon-loading" /></div>
              </div>
              <input ref="fileInput" type="file" class="cf-media__input" :accept="acceptText" @change="onFileChange">
              <div class="cf-media__side">
                <p class="cf-media__side-title">推荐规格</p>
                <p>{{ currentMeta.recommend }}</p>
                <p v-if="mediaNatural" class="cf-media__side-ok">
                  当前素材：{{ mediaNatural.width }}×{{ mediaNatural.height }}
                  <el-tag v-if="ratioTag" size="mini" :type="ratioTag.type">{{ ratioTag.text }}</el-tag>
                </p>
                <p class="cf-media__side-hint">{{ uploadHint }}</p>
              </div>
            </div>
          </el-form-item>
        </section>

        <!-- 展示与跳转 -->
        <section class="cf-section">
          <div class="cf-section__title">展示与跳转</div>
          <el-form-item label="展示位" prop="placementCodes">
            <div class="cf-chips">
              <div
                v-for="item in placementOptions"
                :key="item.placementCode"
                class="cf-chip"
                :class="{ 'is-active': form.placementCodes.includes(item.placementCode) }"
                @click="togglePlacement(item.placementCode)"
              >
                <i :class="form.placementCodes.includes(item.placementCode) ? 'el-icon-check' : 'el-icon-plus'" />
                <span class="cf-chip__name">{{ item.placementName || item.placementCode }}</span>
                <span class="cf-chip__meta">
                  {{ item.isCarousel === 1 ? '轮播' : '单图' }}{{ item.maxCount > 0 ? ` · 最多 ${item.maxCount} 条` : '' }}
                </span>
              </div>
            </div>
            <div class="cf-tip">同一条内容可投放到多个展示位，各展示位按自身规则展示</div>
          </el-form-item>

          <el-form-item label="跳转类型" prop="linkType">
            <el-select v-model="form.linkType" placeholder="请选择跳转类型" style="width: 100%;" @change="onLinkTypeChange">
              <el-option v-for="item in linkTypes" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>

          <template v-if="form.linkType === 'ACTIVITY'">
            <el-form-item label="活动类型">
              <el-select
                v-model="activityType"
                clearable
                placeholder="全部类型（可选）"
                style="width: 100%;"
                @change="onActivityTypeChange"
              >
                <el-option v-for="item in ACTIVITY_BIND_TYPES" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="营销活动" prop="activityId">
              <el-select
                v-model="form.activityId"
                filterable
                remote
                clearable
                reserve-keyword
                placeholder="输入活动名称搜索"
                :remote-method="searchActivity"
                :loading="activityLoading"
                style="width: 100%;"
                @visible-change="onActivitySelectOpen"
              >
                <el-option
                  v-for="item in activityList"
                  :key="item.activityId"
                  :label="activityLabel(item)"
                  :value="item.activityId"
                />
              </el-select>
              <div class="cf-tip">可搜索充值领取、充电领取、电站折扣、用户折扣四类活动</div>
            </el-form-item>
          </template>

          <el-form-item
            v-else-if="['STATION', 'GOODS'].includes(form.linkType)"
            :label="form.linkType === 'STATION' ? '电站 ID' : '商品 ID'"
            prop="linkValue"
          >
            <el-input
              v-model="form.linkValue"
              :placeholder="form.linkType === 'STATION' ? '请输入电站 ID' : '请输入商品 ID'"
              clearable
            />
          </el-form-item>

          <el-form-item v-else-if="form.linkType === 'PAGE'" label="页面路径" prop="linkValue">
            <el-input v-model="form.linkValue" placeholder="如 /pages/xxx/xxx" clearable />
          </el-form-item>

          <el-form-item v-else-if="form.linkType === 'H5'" label="外链地址" prop="linkValue">
            <el-input v-model="form.linkValue" placeholder="须以 http:// 或 https:// 开头" clearable />
          </el-form-item>
        </section>

        <!-- 生效与排序 -->
        <section class="cf-section">
          <div class="cf-section__title">生效与排序</div>
          <el-form-item label="生效方式">
            <el-radio-group v-model="effectiveMode" @change="onEffectiveModeChange">
              <el-radio label="immediate">立即生效 · 长期有效</el-radio>
              <el-radio label="custom">指定时间段</el-radio>
            </el-radio-group>
          </el-form-item>

          <template v-if="effectiveMode === 'custom'">
            <el-form-item label="开始时间">
              <el-date-picker
                v-model="form.startTime"
                type="datetime"
                value-format="yyyy-MM-dd HH:mm:ss"
                placeholder="留空表示立即生效"
                style="width: 100%;"
                clearable
                @change="onTimeChange"
              />
            </el-form-item>
            <el-form-item label="结束时间" prop="endTime">
              <el-date-picker
                v-model="form.endTime"
                type="datetime"
                value-format="yyyy-MM-dd HH:mm:ss"
                placeholder="留空表示长期有效"
                style="width: 100%;"
                clearable
                @change="onTimeChange"
              />
            </el-form-item>
            <el-form-item label="快捷设置">
              <div class="cf-quick">
                <el-button size="mini" @click="quickRange(7)">7 天</el-button>
                <el-button size="mini" @click="quickRange(30)">30 天</el-button>
                <el-button size="mini" @click="quickRange(90)">90 天</el-button>
                <el-button size="mini" @click="clearEndTime">设为长期有效</el-button>
              </div>
            </el-form-item>
          </template>

          <el-form-item label="排序" prop="sorting">
            <el-input-number v-model="form.sorting" :min="0" :max="99999" controls-position="right" style="width: 160px;" />
            <span class="cf-inline-tip">数值越小越靠前</span>
          </el-form-item>

          <el-form-item label="状态">
            <el-switch v-model="form.itemStatus" :active-value="1" :inactive-value="0" active-text="上线" inactive-text="下线" />
            <span class="cf-inline-tip">下线后用户端立即不可见，可随时重新上线</span>
          </el-form-item>
        </section>
      </el-form>
    </div>

    <div class="content-form-drawer__footer">
      <span class="content-form-drawer__footer-tip">保存后按生效规则在用户端展示</span>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="submit">保存</el-button>
    </div>
  </el-drawer>
</template>

<script>
import { save as saveContentItem, activityOptions } from '@/api/AD/contentItem.js'
import { list as listPlacement } from '@/api/AD/contentPlacement.js'
import { uploadImg } from '@/api/AD/ADList.js'
import {
  LINK_TYPES,
  ACTIVITY_BIND_TYPES,
  DEFAULT_PLACEMENT_CODE,
  rowPlacementCodes,
  mediaUrlOf,
  placementMeta
} from '../constants.js'

const HTTP_URL_REG = /^https?:\/\/.+/i
const IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif']
const VIDEO_TYPES = ['video/mp4', 'video/mov', 'video/m4v', 'video/3gp', 'video/avi', 'video/webm']

function emptyForm() {
  return {
    id: undefined,
    itemTitle: '',
    itemType: 1,
    mediaUrl: '',
    placementCodes: [],
    linkType: 'NONE',
    linkValue: '',
    activityId: '',
    startTime: '',
    endTime: '',
    sorting: 0,
    itemStatus: 1
  }
}

export default {
  name: 'ContentForm',
  data() {
    const validateLinkValue = (rule, value, callback) => {
      if (this.form.linkType === 'H5') {
        if (!value || !HTTP_URL_REG.test(value)) {
          callback(new Error('H5 外链必须以 http:// 或 https:// 开头'))
          return
        }
      } else if (['STATION', 'GOODS', 'PAGE'].includes(this.form.linkType) && !value) {
        callback(new Error('请填写跳转目标'))
        return
      }
      callback()
    }
    const validateActivity = (rule, value, callback) => {
      if (this.form.linkType === 'ACTIVITY' && !value) {
        callback(new Error('请选择营销活动'))
        return
      }
      callback()
    }
    const validateEndTime = (rule, value, callback) => {
      if (this.form.startTime && this.form.endTime && this.form.endTime <= this.form.startTime) {
        callback(new Error('结束时间必须晚于开始时间'))
        return
      }
      callback()
    }
    return {
      ACTIVITY_BIND_TYPES,
      visible: false,
      isEdit: false,
      submitting: false,
      uploading: false,
      form: emptyForm(),
      effectiveMode: 'immediate',
      activityType: '',
      placementOptions: [],
      activityList: [],
      activityLoading: false,
      mediaNatural: null,
      linkTypes: LINK_TYPES,
      rules: {
        itemTitle: [{ required: true, message: '请输入标题', trigger: 'blur' }],
        mediaUrl: [{ required: true, message: '请上传素材', trigger: 'change' }],
        placementCodes: [{ type: 'array', required: true, message: '请至少选择一个展示位', trigger: 'change' }],
        linkType: [{ required: true, message: '请选择跳转类型', trigger: 'change' }],
        linkValue: [{ validator: validateLinkValue, trigger: 'blur' }],
        activityId: [{ validator: validateActivity, trigger: 'change' }],
        endTime: [{ validator: validateEndTime, trigger: 'change' }],
        sorting: [{ required: true, message: '请输入排序', trigger: 'blur' }]
      }
    }
  },
  computed: {
    currentMeta() {
      return placementMeta(this.form.placementCodes[0])
    },
    spacerStyle() {
      // padding-top 百分比相对父元素宽度生效，因此用内层占位元素按首个展示位比例撑高
      return { paddingTop: `${Math.min(1 / this.currentMeta.ratio, 1) * 100}%` }
    },
    acceptText() {
      return this.form.itemType === 1 ? '.jpg,.jpeg,.png,.gif' : '.mp4,.mov,.m4v,.3gp,.avi,.webm'
    },
    uploadHint() {
      const sizeTip = this.form.itemType === 1 ? '图片支持 jpg/png/gif，不超过 10MB' : '视频支持 mp4/mov/m4v/3gp/avi/webm，不超过 60MB'
      const ratioTip = this.form.itemType === 1 ? '非推荐比例会按 aspectFill 居中裁切' : '建议 15 秒内，首帧即封面'
      return `${sizeTip}；${ratioTip}`
    },
    ratioTag() {
      if (this.form.itemType !== 1 || !this.mediaNatural) return null
      const want = this.currentMeta.ratio
      const real = this.mediaNatural.width / this.mediaNatural.height
      const diff = Math.abs(real - want) / want
      if (diff <= 0.06) return { type: 'success', text: '比例匹配' }
      if (diff <= 0.25) return { type: 'warning', text: `比例偏差 ${(diff * 100).toFixed(0)}%` }
      return { type: 'danger', text: '比例不符，会被裁切' }
    }
  },
  methods: {
    mediaUrl(url) {
      return mediaUrlOf(url)
    },
    /** 打开表单：无参为新增，传入行数据为编辑 */
    open(row) {
      this.visible = true
      this.isEdit = !!row
      this.form = row ? this.fromRow(row) : { ...emptyForm(), placementCodes: [DEFAULT_PLACEMENT_CODE] }
      this.effectiveMode = this.form.startTime || this.form.endTime ? 'custom' : 'immediate'
      this.activityType = ''
      this.activityList = []
      this.mediaNatural = null
      if (this.form.linkType === 'ACTIVITY' && this.form.activityId) {
        // 编辑回显：先放入已绑定的活动，避免远程下拉显示为空
        this.activityList = [{ activityId: this.form.activityId, activityName: row.activityName || this.form.activityId }]
      }
      this.loadPlacements()
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate()
        this.measureMedia()
      })
    },
    fromRow(row) {
      return {
        id: row.id,
        itemTitle: row.itemTitle || '',
        itemType: row.itemType || 1,
        mediaUrl: row.mediaUrl || '',
        placementCodes: rowPlacementCodes(row),
        linkType: row.linkType || 'NONE',
        linkValue: row.linkValue || '',
        activityId: row.linkType === 'ACTIVITY' ? (row.activityId || row.linkValue || '') : '',
        startTime: row.startTime || '',
        endTime: row.endTime || '',
        sorting: row.sorting == null ? 0 : row.sorting,
        itemStatus: row.itemStatus == null ? 1 : row.itemStatus
      }
    },
    loadPlacements() {
      listPlacement().then(res => {
        if (res && res.code === 200) {
          this.placementOptions = res.data || []
        } else {
          this.$message.error((res && res.msg) || '展示位加载失败')
        }
      })
    },
    togglePlacement(code) {
      const index = this.form.placementCodes.indexOf(code)
      if (index > -1) this.form.placementCodes.splice(index, 1)
      else this.form.placementCodes.push(code)
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.validateField('placementCodes')
        this.measureMedia()
      })
    },
    onItemTypeChange(type) {
      // 切换素材类型时清空素材，避免图片/视频混用
      this.form.mediaUrl = ''
      this.mediaNatural = null
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate('mediaUrl')
      })
    },
    pickFile() {
      if (this.uploading) return
      this.$refs.fileInput.click()
    },
    onFileChange(event) {
      const file = event.target.files && event.target.files[0]
      event.target.value = ''
      if (!file) return
      const isImage = this.form.itemType === 1
      const allowTypes = isImage ? IMAGE_TYPES : VIDEO_TYPES
      if (allowTypes.indexOf(file.type) === -1) {
        this.$message.error(isImage ? '只能上传 jpg/png/gif 格式的图片' : '只能上传 mp4/mov/m4v/3gp/avi/webm 格式的视频')
        return
      }
      const limit = isImage ? 10 : 60
      if (file.size / 1024 / 1024 >= limit) {
        this.$message.error(`文件大小不能超过 ${limit}MB`)
        return
      }
      const param = new FormData()
      param.append('file', file)
      this.uploading = true
      uploadImg('WebAnnexFile', param).then(res => {
        this.uploading = false
        if (res && res.code === 200 && res.data && res.data.url) {
          this.form.mediaUrl = res.data.url
          this.$nextTick(() => {
            if (this.$refs.form) this.$refs.form.validateField('mediaUrl')
            this.measureMedia()
          })
        } else {
          this.$message.error((res && res.msg) || '素材上传失败')
        }
      }).catch(() => {
        this.uploading = false
      })
    },
    removeMedia() {
      this.form.mediaUrl = ''
      this.mediaNatural = null
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate('mediaUrl')
      })
    },
    openMedia() {
      const url = mediaUrlOf(this.form.mediaUrl)
      if (url) window.open(url, '_blank')
    },
    /** 读取图片真实尺寸，用于提示比例是否匹配 */
    measureMedia() {
      this.mediaNatural = null
      if (this.form.itemType !== 1 || !this.form.mediaUrl) return
      const img = new Image()
      img.onload = () => {
        this.mediaNatural = { width: img.naturalWidth, height: img.naturalHeight }
      }
      img.src = mediaUrlOf(this.form.mediaUrl)
    },
    onLinkTypeChange() {
      // 切换跳转类型时清空旧目标，防止残留脏数据
      this.form.linkValue = ''
      this.form.activityId = ''
      this.activityList = []
      this.$nextTick(() => this.$refs.form && this.$refs.form.clearValidate(['linkValue', 'activityId']))
    },
    onActivityTypeChange() {
      this.form.activityId = ''
      this.activityList = []
      this.searchActivity('')
    },
    onActivitySelectOpen(open) {
      // 首次展开时加载一批候选活动
      if (open && !this.activityList.length) this.searchActivity('')
    },
    searchActivity(keyword) {
      this.activityLoading = true
      const params = { keyword: keyword || '' }
      if (this.activityType) params.type = this.activityType
      activityOptions(params).then(res => {
        this.activityLoading = false
        if (res && res.code === 200) {
          // 保留已选中的活动，避免搜索后回显丢失
          const list = res.data || []
          const current = this.form.activityId && this.activityList.find(i => i.activityId === this.form.activityId)
          this.activityList = current && !list.find(i => i.activityId === current.activityId) ? [current, ...list] : list
        } else {
          this.$message.error((res && res.msg) || '活动搜索失败')
        }
      }).catch(() => {
        this.activityLoading = false
      })
    },
    activityLabel(item) {
      const typeLabel = (ACTIVITY_BIND_TYPES.find(t => t.value === String(item.activityType)) || {}).label
      const name = item.activityName || item.activityId
      return typeLabel ? `[${typeLabel}] ${name}` : name
    },
    /** 生效方式切换：立即生效即清空时间，指定时间段则保留已选时间 */
    onEffectiveModeChange() {
      if (this.effectiveMode === 'immediate') {
        this.form.startTime = ''
        this.form.endTime = ''
      }
      this.$nextTick(() => this.$refs.form && this.$refs.form.clearValidate('endTime'))
    },
    onTimeChange() {
      this.$nextTick(() => this.$refs.form && this.$refs.form.validateField('endTime'))
    },
    pad(num) {
      return num < 10 ? `0${num}` : `${num}`
    },
    formatTime(date) {
      const d = date
      return `${d.getFullYear()}-${this.pad(d.getMonth() + 1)}-${this.pad(d.getDate())} ${this.pad(d.getHours())}:${this.pad(d.getMinutes())}:${this.pad(d.getSeconds())}`
    },
    /** 快捷有效期：从现在起 N 天 */
    quickRange(days) {
      const start = new Date()
      const end = new Date(start.getTime() + days * 24 * 60 * 60 * 1000)
      this.form.startTime = this.formatTime(start)
      this.form.endTime = this.formatTime(end)
      this.onTimeChange()
    },
    clearEndTime() {
      this.form.endTime = ''
      this.onTimeChange()
    },
    buildPayload() {
      const f = this.form
      const isActivity = f.linkType === 'ACTIVITY'
      const payload = {
        id: f.id,
        itemTitle: f.itemTitle,
        itemType: f.itemType,
        mediaUrl: f.mediaUrl,
        placementCodes: f.placementCodes,
        linkType: f.linkType,
        // ACTIVITY 类型的 linkValue 即 activityId，两者保持一致
        linkValue: isActivity ? f.activityId : (f.linkType === 'NONE' ? '' : f.linkValue),
        activityId: isActivity ? f.activityId : '',
        startTime: f.startTime || '',
        endTime: f.endTime || '',
        sorting: f.sorting,
        itemStatus: f.itemStatus
      }
      if (payload.id === undefined) delete payload.id
      return payload
    },
    submit() {
      this.$refs.form.validate(valid => {
        if (!valid) {
          this.$message.warning('请先完善必填项')
          // 校验失败时滚到第一个错误项，避免用户在抽屉底部看不到提示
          this.$nextTick(() => {
            const errEl = document.querySelector('.content-form-drawer .el-form-item.is-error')
            if (errEl && errEl.scrollIntoView) errEl.scrollIntoView({ block: 'center', behavior: 'smooth' })
          })
          return false
        }
        this.submitting = true
        saveContentItem(this.buildPayload()).then(res => {
          this.submitting = false
          if (res && res.code === 200) {
            this.$message.success(res.msg || '保存成功')
            this.visible = false
            this.$emit('saved')
          } else {
            this.$message.error((res && res.msg) || '保存失败')
          }
        }).catch(() => {
          this.submitting = false
        })
      })
    },
    onClosed() {
      this.form = emptyForm()
      this.effectiveMode = 'immediate'
      this.activityList = []
      this.activityType = ''
      this.mediaNatural = null
      this.uploading = false
    }
  }
}
</script>

<style scoped>
.cf-form {
  padding-top: 4px;
}
.cf-section {
  margin-bottom: 8px;
  padding: 0 0 8px;
}
.cf-section__title {
  margin: 6px 0 16px;
  padding-left: 9px;
  border-left: 3px solid #07b161;
  font-size: 14px;
  font-weight: 600;
  color: #1f2d3d;
  line-height: 1.2;
}
.cf-inline-tip {
  margin-left: 10px;
  color: #909399;
  font-size: 12px;
}
.cf-tip {
  margin-top: 6px;
  color: #909399;
  font-size: 12px;
  line-height: 1.6;
}

/* 素材上传 */
.cf-media {
  display: flex;
  gap: 16px;
  width: 100%;
}
.cf-media__box {
  position: relative;
  flex: 0 0 58%;
  border-radius: 8px;
  overflow: hidden;
  background: #f5f7fa;
  border: 1px dashed #dcdfe6;
  cursor: pointer;
  transition: border-color 0.2s;
  align-self: flex-start;
}
.cf-media__spacer {
  width: 100%;
}
.cf-media__box:hover {
  border-color: #07b161;
}
.cf-media__box.is-empty {
  background: #fafbfc;
}
.cf-media__box img,
.cf-media__box video {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.cf-media__placeholder {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #a8abb2;
  font-size: 13px;
}
.cf-media__placeholder i {
  font-size: 26px;
}
.cf-media__mask {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: rgba(0, 0, 0, 0.42);
  opacity: 0;
  transition: opacity 0.2s;
}
.cf-media__box:hover .cf-media__mask {
  opacity: 1;
}
.cf-media__loading {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.72);
  color: #07b161;
  font-size: 24px;
}
.cf-media__input {
  display: none;
}
.cf-media__side {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  color: #909399;
  line-height: 1.7;
}
.cf-media__side p {
  margin: 0 0 6px;
}
.cf-media__side-title {
  color: #606266;
  font-size: 13px;
  font-weight: 600;
}
.cf-media__side-ok {
  color: #529b2e;
}
.cf-media__side-hint {
  color: #a8abb2;
}

/* 展示位多选 */
.cf-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.cf-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  color: #606266;
  background: #fff;
  transition: all 0.2s;
}
.cf-chip:hover {
  border-color: #07b161;
  color: #07b161;
}
.cf-chip.is-active {
  border-color: #07b161;
  background: #f0faf5;
  color: #07b161;
}
.cf-chip i {
  font-size: 12px;
}
.cf-chip__name {
  font-weight: 500;
}
.cf-chip__meta {
  color: #a8abb2;
  font-size: 12px;
}
.cf-chip.is-active .cf-chip__meta {
  color: #55b184;
}

.cf-quick {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>

<style>
/* 抽屉：内容区可滚动，底部按钮固定，与项目其它抽屉风格一致 */
.content-form-drawer {
  display: flex;
  flex-direction: column;
}
.content-form-drawer .el-drawer__body {
  flex: 1;
  overflow-y: auto;
  padding: 0 20px 16px;
}
.content-form-drawer__body {
  padding-top: 8px;
}
.content-form-drawer__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 20px;
  border-top: 1px solid #ebeef5;
  background: #fff;
}
.content-form-drawer__footer-tip {
  margin-right: auto;
  color: #909399;
  font-size: 12px;
}
.content-form-drawer .el-form-item {
  margin-bottom: 18px;
}
</style>
