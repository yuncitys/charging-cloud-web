<template>
  <div style="display: inline-block;">
    <el-dialog
      :visible.sync="showqrCode"
      :before-close="qrCodeHandleClose"
      :append-to-body="true"
      width="30%"
      @opened="qrCodeCreate"
    >
      <div v-if="showqrCode">
        <div style="text-align: center;font-weight: bold;margin-bottom: 20px;font-size: 30px;">
          {{ titleStr }}
        </div>
        <div style="text-align: center;width: 150px;margin: 0 auto;">
          <div style="width: 150px;height: 150px;">
            <!-- :logoSrc="logoSrc"  -->
            <vue-qr
              v-if="codeUrl"
              id="qrCode0"
              ref="qrCode0"
              :size="150"
              :text="codeUrl"
              :margin="0"
              :logo-scale="0.3"
              :callback="codeCallback"
              :correct-level="3"
              qid="0"
              :title="codeUrl"
            />
          </div>
          <div class="portText">插座二维码</div>
          <div style="justify-content: space-between;display: flex;margin-top: 20px;">
            <div style="margin-top: 0px;">
              <el-button type="primary" @click="print('trueBtn')">打印</el-button>
              <button id="trueBtn" v-print="'#qrCode0'" style="display: none">
                打印
              </button>
            </div>
            <div style="margin-top: 0px;">
              <el-button type="primary" @click="loadImg(0)">下载</el-button>
            </div>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import vueQr from 'vue-qr'
export default {
  components: {
    vueQr
  },
  props: {

  },
  data() {
    return {
      codeWidth: 150,
      codeHeight: 150,
      showqrCode: false,
      titleStr: '',

      codeUrl: '',
      // logoSrc:logoSrc,
      base64Arr: []
    }
  },
  mounted() {

  },
  created() {

  },
  methods: {
    // 生产二维码回调(base64)
    codeCallback(dataUrl, qid) {
      // console.log(dataUrl, qid)
      this.base64Arr[qid] = dataUrl
    },
    // 获取图片的base64地址和文件名
    loadImg(index) {
      const deviceCode = this.deviceCode
      let imgName = `${deviceCode}.png`
      const base64Url = this.base64Arr[index]
      if (parseInt(index) === 0) {
        imgName = `插座二维码${deviceCode}.png`
      }
      this.loadBase64Img(base64Url, imgName)
    },
    // 下载base64图片
    loadBase64Img(url, imgName) {
      let canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const img = new Image()
      img.crossOrigin = 'Anonymous' // 允许跨域
      img.src = url
      img.onload = () => {
        canvas.height = 150
        canvas.width = 150
        ctx.drawImage(img, 0, 0, 150, 150)
        const dataURL = canvas.toDataURL('image/png')
        canvas = null
        const elink = document.createElement('a')
        elink.href = dataURL
        elink.download = imgName
        elink.click()
      }
    },
    // 关闭弹窗回调
    qrCodeHandleClose() {
      this.showqrCode = false
      this.urls = []
      this.codeUrl = ''
    },
    // 打开弹窗回调
    qrCodeCreate() {

    },
    // 显示二维码
    showQrcode(deviceCode, domainName) {
      this.showqrCode = true
      this.titleStr = deviceCode
      this.deviceCode = deviceCode
      this.domainName = domainName || ''
      this.codeUrl = domainName
      // this.$nextTick(() => {
      // 	this.getCodeUrl()
      // })
    },
    // 生成二维码内容
    getCodeUrl() {
      let domainName = this.domainName
      domainName = this.getFormat(domainName)
      const baseUrl = domainName + 'weixin1/miniprogram'
      const url = baseUrl + '?qrcode=' + this.deviceCode + '&qrType=1'
      this.codeUrl = url
    },
    getFormat(str) {
      let url = ''
      const lastStr = str.substr(-1)
      if (lastStr !== '/') {
        url = str + '/'
      } else {
        url = str
      }
      return url
    },
    // 打印
    print(str) {
      console.log(str)
      document.getElementById(str).click()
    }
  }
}
</script>

<style scoped="scoped">
  .portText {
    font-weight: bold;
    color: #000000;
    margin-top: 20px;
  }
</style>
