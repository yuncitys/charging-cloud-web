<template>
  <div class="app-container">
    <!-- 筛选区：与系统其它列表页一致（无 label，控件 + 绿色主按钮） -->
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="展示位">
          <el-select v-model="listQuery.placementCode" clearable placeholder="全部" style="width: 200px" @change="handleFilter">
            <el-option
              v-for="item in placementOptions"
              :key="item.placementCode"
              :label="item.placementName ? `${item.placementName}（${item.placementCode}）` : item.placementCode"
              :value="item.placementCode"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="上线状态">
          <el-select v-model="listQuery.itemStatus" clearable placeholder="全部" style="width: 130px" @change="handleFilter">
            <el-option label="已上线" :value="1" />
            <el-option label="已下线" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item label="生效状态">
          <el-select v-model="listQuery.effectiveStatus" clearable placeholder="全部" style="width: 130px" @change="handleFilter">
            <el-option v-for="item in effectiveOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="canEdit" type="primary" icon="el-icon-plus" @click="onAdd">新增内容</el-button>
        </el-form-item>
      </el-form>

      <el-table
        id="tableBox"
        v-loading="listLoading"
        :data="list"
        element-loading-text="加载中..."
        fit
        highlight-current-row
        style="width: 100%;"
      >
        <el-table-column label="素材" align="center" width="100">
          <template slot-scope="scope">
            <div class="thumb-box" @click="onPreview(scope.row)">
              <img
                v-if="mediaKindOf(scope.row) === 'image'"
                :src="mediaUrlOf(scope.row.mediaUrl)"
                class="thumb"
                alt=""
              >
              <div v-else-if="mediaKindOf(scope.row) === 'video'" class="thumb thumb--video">
                <video :src="mediaUrlOf(scope.row.mediaUrl)" muted preload="metadata" />
                <i class="el-icon-video-play thumb__play" />
              </div>
              <div v-else class="thumb thumb--empty">未配置</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="itemTitle" label="标题 / 展示位" min-width="210" show-overflow-tooltip>
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.itemTitle || '-' }}</div>
            <div class="cell-meta">
              <span v-for="code in placementCodesOf(scope.row)" :key="code" class="cell-meta__item">
                <em>展示位</em>{{ placementName(code) }}
              </span>
              <span v-if="!placementCodesOf(scope.row).length" class="cell-meta__item">—</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="跳转" min-width="180" show-overflow-tooltip>
          <template slot-scope="scope">
            <template v-if="scope.row.linkType === 'NONE' || !scope.row.linkType">
              <span class="cell-sub">不跳转</span>
            </template>
            <template v-else>
              <div class="cell-normal">{{ linkTypeLabel(scope.row.linkType) }}</div>
              <div v-if="scope.row.linkType === 'ACTIVITY' && scope.row.activityName" class="cell-meta">
                <span class="cell-meta__item"><em>活动</em>{{ scope.row.activityName }}</span>
              </div>
              <div v-else-if="scope.row.linkValue" class="cell-meta">
                <span class="cell-meta__item"><em>目标</em>{{ scope.row.linkValue }}</span>
              </div>
            </template>
          </template>
        </el-table-column>
        <el-table-column label="生效时间" min-width="190">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.startTime || '立即生效' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>结束</em>{{ scope.row.endTime || '长期有效' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="sorting" label="排序" align="center" width="70">
          <template slot-scope="scope"><span class="cell-normal">{{ scope.row.sorting }}</span></template>
        </el-table-column>
        <el-table-column label="生效状态" align="center" width="100">
          <template slot-scope="scope">
            <span :class="['cell-normal', effectiveType(resolveStatus(scope.row)) === 'danger' ? 'text-danger' : '']">
              {{ effectiveLabel(resolveStatus(scope.row)) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="上线" align="center" width="70">
          <template slot-scope="scope">
            <el-switch
              :value="scope.row.itemStatus === 1"
              :disabled="!canStatus || scope.row._switching"
              @change="val => onSwitch(scope.row, val)"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" align="right" width="210" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button size="mini" type="primary" @click="onPreview(scope.row)">预览</el-button>
              <el-button v-if="canEdit" size="mini" type="primary" @click="onEdit(scope.row)">编辑</el-button>
              <el-button v-if="canDelete" size="mini" type="danger" @click="onDelete(scope.row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无运营内容</p>
          </div>
        </template>
      </el-table>
      <div class="pagination-container">
        <el-pagination
          :current-page="listQuery.page"
          :page-sizes="[10, 20, 30, 50]"
          :page-size="listQuery.limit"
          :total="total"
          background
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>

    <content-form ref="contentForm" @saved="getLists" />
    <content-preview ref="contentPreview" />
  </div>
</template>

<script>
import { page as pageContentItem, status as updateStatus, remove as deleteContentItem } from '@/api/AD/contentItem.js'
import { list as listPlacement } from '@/api/AD/contentPlacement.js'
import ContentForm from './components/contentForm.vue'
import ContentPreview from './components/contentPreview.vue'
import {
  LINK_TYPE_LABEL,
  EFFECTIVE_STATUS_OPTIONS,
  CONTENT_PERMS,
  effectiveStatusLabel,
  effectiveStatusType,
  resolveEffectiveStatus,
  rowPlacementCodes,
  mediaKindOf,
  mediaUrlOf
} from './constants.js'

export default {
  name: 'ADList',
  components: { ContentForm, ContentPreview },
  data() {
    return {
      CONTENT_PERMS,
      listLoading: false,
      list: [],
      total: 0,
      placementOptions: [],
      effectiveOptions: EFFECTIVE_STATUS_OPTIONS,
      listQuery: {
        page: 1,
        limit: 10,
        placementCode: '',
        itemStatus: '',
        effectiveStatus: ''
      }
    }
  },
  computed: {
    canStatus() {
      return this.btnAuthen.permsVerifAuthention(CONTENT_PERMS.status)
    },
    canEdit() {
      return this.btnAuthen.permsVerifAuthention(CONTENT_PERMS.edit)
    },
    canDelete() {
      return this.btnAuthen.permsVerifAuthention(CONTENT_PERMS.delete)
    }
  },
  created() {
    this.loadPlacements()
    this.getLists()
  },
  methods: {
    // 模板只能访问实例方法，因此把映射函数包装成 method 暴露给模板
    resolveStatus(row) {
      return resolveEffectiveStatus(row)
    },
    effectiveLabel(code) {
      return effectiveStatusLabel(code)
    },
    effectiveType(code) {
      return effectiveStatusType(code)
    },
    mediaKindOf(row) {
      return mediaKindOf(row)
    },
    mediaUrlOf(url) {
      return mediaUrlOf(url)
    },
    linkTypeLabel(type) {
      return LINK_TYPE_LABEL[type] || type || '—'
    },
    placementName(code) {
      const hit = this.placementOptions.find(i => i.placementCode === code)
      return hit && hit.placementName ? hit.placementName : code
    },
    placementCodesOf(row) {
      return rowPlacementCodes(row)
    },
    loadPlacements() {
      listPlacement().then(res => {
        if (res && res.code === 200) this.placementOptions = res.data || []
      })
    },
    getLists() {
      this.listLoading = true
      // effectiveStatus 不是后端筛选参数，由前端对当前页结果做过滤
      const { effectiveStatus, ...serverQuery } = this.listQuery
      pageContentItem(serverQuery).then(res => {
        this.listLoading = false
        if (res && res.code === 200) {
          const rows = res.data || []
          this.list = effectiveStatus
            ? rows.filter(row => resolveEffectiveStatus(row) === effectiveStatus)
            : rows
          this.total = res.count || 0
        } else {
          this.$message.error((res && res.msg) || '列表加载失败')
        }
      }).catch(() => {
        // 错误已由请求层 toast 提示，这里只收起加载态，避免未捕获的 Uncaught 错误
        this.listLoading = false
      })
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getLists()
    },
    resetFilter() {
      this.listQuery = { ...this.listQuery, page: 1, placementCode: '', itemStatus: '', effectiveStatus: '' }
      this.getLists()
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.listQuery.page = 1
      this.getLists()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getLists()
    },
    onAdd() {
      this.$refs.contentForm.open()
    },
    onEdit(row) {
      this.$refs.contentForm.open(row)
    },
    onPreview(row) {
      this.$refs.contentPreview.open(row, { placementOptions: this.placementOptions })
    },
    onSwitch(row, val) {
      const itemStatus = val ? 1 : 0
      const text = val ? '上线' : '下线'
      this.$confirm(`确认${text}该内容？`, '提示', { type: 'warning' }).then(() => {
        this.$set(row, '_switching', true)
        return updateStatus({ id: row.id, itemStatus })
      }).then(res => {
        if (res && res.code === 200) {
          this.$message.success(res.msg || `${text}成功`)
          this.getLists()
        } else {
          this.$message.error((res && res.msg) || `${text}失败`)
        }
      }).catch(() => {}).finally(() => {
        this.$set(row, '_switching', false)
      })
    },
    onDelete(row) {
      this.$confirm('删除后该内容将不再展示，确定删除吗？', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => deleteContentItem({ id: row.id })).then(res => {
        if (res && res.code === 200) {
          this.$message.success(res.msg || '删除成功')
          this.getLists()
        } else {
          this.$message.error((res && res.msg) || '删除失败')
        }
      }).catch(() => {})
    }
  }
}
</script>

<style scoped>
.thumb-box {
  cursor: pointer;
}
.thumb {
  width: 80px;
  height: 36px;
  object-fit: cover;
  border-radius: 4px;
  display: block;
  margin: 0 auto;
  background: #f5f7fa;
}
.thumb--video {
  position: relative;
  overflow: hidden;
}
.thumb--video video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.thumb__play {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  color: #fff;
  font-size: 20px;
  text-shadow: 0 0 6px rgba(0, 0, 0, 0.5);
}
.thumb--empty {
  line-height: 36px;
  font-size: 12px;
  color: #c0c4cc;
  border: 1px dashed #dcdfe6;
  box-sizing: border-box;
}
.pagination-container {
  padding: 20px 0 0;
  text-align: right;
}
</style>
