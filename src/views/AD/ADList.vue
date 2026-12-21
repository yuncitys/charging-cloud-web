<template>
  <div class="app-container">
    <!-- 筛选区：与系统其它列表页一致（无 label，控件 + 绿色主按钮） -->
    <div class="filter-container">
      <el-select
        v-model="listQuery.placementCode"
        clearable
        placeholder="全部展示位"
        style="width: 220px;margin-right: 20px;"
        class="filter-item"
        @change="handleFilter"
      >
        <el-option
          v-for="item in placementOptions"
          :key="item.placementCode"
          :label="item.placementName ? `${item.placementName}（${item.placementCode}）` : item.placementCode"
          :value="item.placementCode"
        />
      </el-select>
      <el-select
        v-model="listQuery.itemStatus"
        clearable
        placeholder="上线状态"
        style="width: 160px;margin-right: 20px;"
        class="filter-item"
        @change="handleFilter"
      >
        <el-option label="已上线" :value="1" />
        <el-option label="已下线" :value="0" />
      </el-select>
      <el-select
        v-model="listQuery.effectiveStatus"
        clearable
        placeholder="生效状态"
        style="width: 160px;margin-right: 20px;"
        class="filter-item"
        @change="handleFilter"
      >
        <el-option v-for="item in effectiveOptions" :key="item.value" :label="item.label" :value="item.value" />
      </el-select>
      <el-button type="primary" icon="el-icon-search" class="filter-item" style="margin-right: 20px;" @click="handleFilter">查询</el-button>
      <el-button type="primary" icon="el-icon-refresh" class="filter-item" style="margin-right: 20px;" @click="resetFilter">重置</el-button>

      <div style="margin: 15px 0;">
        <el-button
          v-if="canEdit"
          type="primary"
          icon="el-icon-plus"
          class="filter-item"
          style="margin-right: 20px;"
          @click="onAdd"
        >新增内容</el-button>
      </div>

      <el-table
        id="tableBox"
        v-loading="listLoading"
        :data="list"
        element-loading-text="拼命加载中......"
        :header-cell-style="headerCellStyle"
        fit
        highlight-current-row
        style="width: 100%;"
        align="center"
      >
        <el-table-column type="index" width="50" label="序号" align="center">
          <template slot-scope="scope"><span>{{ scope.$index + (listQuery.page - 1) * listQuery.limit + 1 }}</span></template>
        </el-table-column>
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
        <el-table-column prop="itemTitle" label="标题" align="center" min-width="110" :show-overflow-tooltip="true" />
        <el-table-column label="展示位" align="center" min-width="110">
          <template slot-scope="scope">
            <el-tag
              v-for="code in placementCodesOf(scope.row)"
              :key="code"
              size="mini"
              type="info"
              class="placement-tag"
            >{{ placementName(code) }}</el-tag>
            <span v-if="!placementCodesOf(scope.row).length">—</span>
          </template>
        </el-table-column>
        <el-table-column label="跳转" align="center" min-width="130" :show-overflow-tooltip="true">
          <template slot-scope="scope">
            <template v-if="scope.row.linkType === 'NONE' || !scope.row.linkType">
              <span class="text-muted">不跳转</span>
            </template>
            <template v-else>
              <span>{{ linkTypeLabel(scope.row.linkType) }}</span>
              <span v-if="scope.row.linkType === 'ACTIVITY' && scope.row.activityName" class="text-muted">
                · {{ scope.row.activityName }}
              </span>
              <span v-else-if="scope.row.linkValue" class="text-muted">· {{ scope.row.linkValue }}</span>
            </template>
          </template>
        </el-table-column>
        <el-table-column label="生效时间" align="center" min-width="172">
          <template slot-scope="scope">
            <div class="time-cell">
              <div>{{ scope.row.startTime || '立即生效' }}</div>
              <div class="time-cell__end">至 {{ scope.row.endTime || '长期有效' }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="sorting" label="排序" align="center" width="60" />
        <el-table-column label="生效状态" align="center" width="96">
          <template slot-scope="scope">
            <el-tag size="mini" :type="effectiveType(resolveStatus(scope.row))">
              {{ effectiveLabel(resolveStatus(scope.row)) }}
            </el-tag>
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
        <el-table-column label="操作" align="center" width="210" fixed="right">
          <template slot-scope="scope">
            <div class="op-btns">
              <el-button size="mini" type="primary" @click="onPreview(scope.row)">预览</el-button>
              <el-button v-if="canEdit" size="mini" type="primary" @click="onEdit(scope.row)">编辑</el-button>
              <el-button v-if="canDelete" size="mini" type="danger" @click="onDelete(scope.row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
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
      headerCellStyle: { background: '#f2f2f2', color: '#333' },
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
.placement-tag {
  margin: 2px;
}
.text-muted {
  color: #909399;
  font-size: 12px;
}
.time-cell {
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
}
.time-cell__end {
  color: #909399;
}
.op-btns {
  display: flex;
  align-items: center;
  justify-content: center;
}
.op-btns ::v-deep .el-button {
  padding: 7px 9px;
}
.op-btns ::v-deep .el-button + .el-button {
  margin-left: 6px;
}
.pagination-container {
  padding: 20px 0 0;
  text-align: right;
}
</style>
