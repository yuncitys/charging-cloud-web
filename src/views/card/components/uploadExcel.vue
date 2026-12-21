<template>
  <div style="display: inline-block;">
    <el-button
      v-if="btnAuthen.permsVerifAuthention(':card:cardList:allAdd')"
      style="margin-right: 20px ;"
      type="primary"
      class="filter-item"
      icon="el-icon-upload"
      @click="showExcel=true"
    >
      导入Excel
    </el-button>
    <!-- 导入excel -->
    <el-dialog :visible.sync="showExcel" title="导入Excel" :append-to-body="true" @close="showExcel = false">
      <el-upload
        v-loading.fullscreen.lock="fullscreenLoading"
        drag
        :multiple="false"
        :show-file-list="false"
        :http-request="upload"
        accept=".xls,.xlsx"
        action=""
      >
        <i class="el-icon-upload" />
        <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
      </el-upload>
    </el-dialog>
  </div>
</template>

<script>
import {
  uploadExcel
} from '@/api/card/cardList.js'
export default {
  data() {
    return {
      fullscreenLoading: false,
      showExcel: false
    }
  },
  created() {

  },
  mounted() {

  },
  methods: {
    // 导入
    upload(file) {
      // console.log(file.file)
      // 创建FormData对象
      const param = new FormData()
      // 将得到的文件流添加到FormData对象
      param.append('file', file.file)
      console.log(param, '11111')
      this.fullscreenLoading = true
      uploadExcel(param).then(res => {
        this.fullscreenLoading = false
        if (res.code === 200) {
          this.$message.success('上传成功')
          this.showExcel = false
          this.$emit('getLists')
        } else {
          this.$message.error('上传失败，原因' + res.msg)
        }
      }).catch(() => {
        this.$message.error('上传失败，请重试')
        this.fullscreenLoading = false
      })
    }
  }
}
</script>

<style lang="scss">

</style>
