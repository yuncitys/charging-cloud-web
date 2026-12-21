<template>
  <div style="display: inline-block;">
    <el-button
      v-if="btnAuthen.permsVerifAuthention(':netWorkDot:charge:powerCharge:edit')"
      type="primary"
      style="margin-left: 10px;"
      size="mini"
      @click="showDidlaoformData()"
    >编辑
    </el-button>
    <el-drawer
      :visible.sync="showDialog"
      title="编辑方案"
      custom-class="charge-scheme-drawer"
      direction="rtl"
      size="760px"
      :append-to-body="true"
    >
      <div class="charge-scheme-drawer__body">
        <el-form ref="formData" :model="formData" label-position="left" label-width="80px" class="charge-scheme-form">
          <el-form-item :label="'方案名称'" prop="feeName">
            <el-input
              v-model="formData.feeName"
              placeholder="请输入方案名称"
              clearable
              class="feeName"
            />
          </el-form-item>
          <el-form-item :label="'收费说明'" prop="remark">
            <el-input
              v-model="formData.remark"
              placeholder="请输入收费说明"
              clearable
              type="textarea"
              :rows="2"
            />
          </el-form-item>
          <el-form-item :label="'计时类型'" prop="realTimeCharging">
            <div id="">
              <el-radio-group v-model="formData.realTimeCharging">
                <el-radio v-for="item in chargeBillingCycleOptions" :key="item.value" :label="item.value">{{ item.label }}</el-radio>
              </el-radio-group>
            </div>
          </el-form-item>
          <el-form-item :label="'功率类型'" prop="chargeType">
            <div id="">
              <el-radio-group v-model="formData.chargeType">
                <el-radio v-for="item in chargeTypeList" :key="item.value" :label="item.value">
                  {{ item.label }}
                </el-radio>
              </el-radio-group>
            </div>
          </el-form-item>
          <div style="border: 1px solid #eee;padding: 10px;border-radius: 10px;">
            <h2>收费标准</h2>
            <div style="margin-left: 20px;">
              <div class="flex" style="align-items: center;">
                <div>
                  <el-button type="primary" @click="addForm('add')">添加详情</el-button>
                </div>
                <div class="flex" style="align-items: center;margin-left:30px">
                  <div style="margin-right: 10px;">电费单价</div>
                  <el-input
                    v-model="formData.electricityPrice"
                    placeholder="请输入电费单价"
                    clearable
                    style="width:240px;"
                    type="number"
                  >
                    <template slot="append">元/度</template>
                  </el-input>
                </div>
              </div>
            </div>
            <div style="margin: 30px 0;margin-left: 20px;">
              <div v-for="(item, index) in formData.duration" :key="index" class="formItem">
                <div style="display: flex;align-items: center;">
                  <div class="power-charge-form__group">
                    <div class="flex inputBoxx1" style="align-items: center;">
                      <div class="inputCom">
                        <el-input
                          v-model="formData.duration[index].left"
                          clearable
                          type="number"
                          disabled
                        >
                          <template slot="append">W</template>
                        </el-input>
                      </div>
                      <div style="width: 20px;text-align: center;">~</div>
                      <div class="inputCom">
                        <el-input v-model="formData.duration[index].right" clearable type="number">
                          <template slot="append">W</template>
                        </el-input>
                      </div>
                    </div>
                    <div class="flex inputBoxx2" style="align-items: center;">
                      <div class="inputCom">
                        <el-input v-model="formData.money[index].hour" clearable type="number">
                          <template slot="append">小时</template>
                        </el-input>
                      </div>
                      <div style="width: 20px;text-align: center;">/</div>
                      <div class="inputCom">
                        <el-input v-model="formData.money[index].money" clearable type="number">
                          <template slot="append">元</template>
                        </el-input>
                      </div>
                    </div>
                  </div>
                  <!-- <div class="flex" style="align-items: center;margin-left: 20px;">
                  <div style="margin-right: 20px;">电价金额</div>
                  <div>
                    <el-input v-model="formData.electricityPrice[index]" placeholder="请输入电价金额"
                      clearable type="number" style="min-width: 100px;" />
                  </div>
                </div> -->
                  <div class="inputBtnn" style="margin-left: 30px;">
                    <el-button type="danger" @click="delForm(index,'add')">删除</el-button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div style="border: 1px solid #eee;padding: 10px;border-radius: 10px;margin-bottom: 30px;margin-top: 10px;">
            <h2>车主显示档位 (充电车主选择支付金额的页面)</h2>
            <div style="display: flex;align-items: center;margin-left: 20px;">
              <div>
                <h3>档位显示方式</h3>
              </div>
              <div style="margin-left: 30px;">
                <el-radio-group v-model="pageType">
                  <el-radio v-for="item in chargeModeOptions" :key="item.value" :label="item.value">{{ item.label }}</el-radio>
                </el-radio-group>
              </div>
            </div>
            <div
              v-if="pageType === 2"
              style="display: flex;align-items: center;flex-wrap: wrap;margin-left: 20px;width: 100%;"
            >
              <div v-for="(item,index) in moneyList" :key="index" style="width: 30%;">
                <el-input
                  v-model="item.id"
                  placeholder="请输入金额"
                  type="number"
                  min="1"
                  oninput="this.value=this.value.replace(/[^0-9]/g,'').replace(/^0/g,'')"
                  style="width: 200px;margin-bottom: 10px;"
                >
                  <template slot="append">元</template>
                </el-input>
              </div>
            </div>
            <div
              v-if="pageType === 0"
              style="display: flex;align-items: center;flex-wrap: wrap;margin-left: 20px;width: 100%;"
            >
              <div v-for="(item,index) in timeList" :key="index" style="width: 30%;">
                <el-input
                  v-model="item.id"
                  placeholder="请输入时间"
                  type="number"
                  min="1"
                  oninput="this.value=this.value.replace(/[^0-9]/g,'').replace(/^0/g,'')"
                  style="width: 200px;margin-bottom: 10px;"
                >
                  <template slot="append">小时</template>
                </el-input>
              </div>
            </div>
            <div>
              <div class="charge-scheme-settings__title">更多设置</div>
              <div class="charge-scheme-settings__content">
                <div v-if="pageType === 0" class="charge-scheme-settings__row">
                  <div class="charge-scheme-settings__label">预收金额</div>
                  <div class="charge-scheme-settings__control">
                    <el-input v-model="fixedMoney" class="charge-scheme-settings__input" placeholder="请输入金额" type="number">
                      <template slot="append">元</template>
                    </el-input>
                  </div>
                </div>
                <div class="charge-scheme-settings__switch">
                  <div class="charge-scheme-settings__switch-row">
                    <span class="charge-scheme-settings__switch-label">充满自停档位</span>
                    <el-switch v-model="isAutostop" />
                  </div>
                  <div class="charge-scheme-settings__hint charge-scheme-settings__hint--switch">
                    <i class="el-icon-warning" />车主可选择该档位进行充电，需支付设置金额，设备根据设定的最大时间给车主开电，尽可能保证充满
                  </div>
                </div>
                <div v-if="isAutostop">
                  <div class="charge-scheme-settings__row">
                    <div class="charge-scheme-settings__label">收费方式</div>
                    <div class="charge-scheme-settings__control">
                      <el-radio-group v-model="chco" class="charge-scheme-settings__radio">
                        <el-radio v-for="item in chargeCollectOptions" :key="item.value" :label="item.value">{{ item.label }}</el-radio>
                      </el-radio-group>
                      <div v-if="chco===0" class="charge-scheme-settings__hint">
                        <i class="el-icon-warning" />充满后剩余金额将退回车主
                      </div>
                      <div v-if="chco===1" class="charge-scheme-settings__hint">
                        <i class="el-icon-warning" />确保车主充满，不退余额
                      </div>
                    </div>
                  </div>
                  <div v-if="pageType===2" class="charge-scheme-settings__row">
                    <div class="charge-scheme-settings__label">
                      <span>{{ $dict.formatChargeCollectType(chco) }}</span>
                    </div>
                    <div class="charge-scheme-settings__control">
                      <el-input v-model="fixedMoney" class="charge-scheme-settings__input" placeholder="请输入金额" type="number">
                        <template slot="append">元</template>
                      </el-input>
                    </div>
                  </div>
                  <div v-if="pageType===0 && chco===1" class="charge-scheme-settings__row">
                    <div class="charge-scheme-settings__label">
                      <span>{{ $dict.formatChargeCollectType(chco) }}</span>
                    </div>
                    <div class="charge-scheme-settings__control">
                      <el-input v-model="fixedMoney" class="charge-scheme-settings__input" placeholder="请输入金额" type="number">
                        <template slot="append">元</template>
                      </el-input>
                    </div>
                  </div>
                  <div class="charge-scheme-settings__row">
                    <div class="charge-scheme-settings__label">最长充电时长</div>
                    <div class="charge-scheme-settings__control">
                      <el-input v-model="maxChargeTime" class="charge-scheme-settings__input" placeholder="请输入时间" type="number">
                        <template slot="append">小时</template>
                      </el-input>
                      <div class="charge-scheme-settings__hint">
                        <i class="el-icon-warning" />设置该档位针对单个端口车主允许最长可充电
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </el-form>
        <div class="charge-scheme-drawer__footer">
          <el-button type="primary" @click="onformData('formData')">确定</el-button>
          <el-button @click="showDialog = false">取消</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import {
  updateDevicePrice
} from '@/api/netWorkDot/charge/chargeList.js'
export default {
  props: {
    row_data: {
      type: Object
    }
  },
  data() {
    return {
      showDialog: false,
      formData: {
        ruleId: 1,
        feeName: '',
        remark: '',
        priceType: 2,
        electricityPrice: 0,
        realTimeCharging: 0,
        chargeType: 0,
        priceView: '',
        config: '',
        duration: [{
          left: 0,
          right: ''
        }],
        money: [{
          hour: 1,
          money: 1
        }]
      },
      formArr: [''],
      chargeBillingCycleOptions: [],
      chargeCollectOptions: [],
      chargeModeOptions: [],
      chargeTypeList: [],

      pageType: 0,
      moneyList: [
        {
          id: 1
        },
        {
          id: 2
        },
        {
          id: 3
        },
        {
          id: 4
        },
        {
          id: 5
        },
        {
          id: 6
        }
      ],
      timeList: [
        {
          id: 2
        },
        {
          id: 4
        },
        {
          id: 6
        },
        {
          id: 8
        },
        {
          id: 10
        },
        {
          id: 12
        }
      ],
      isAutostop: false,
      chco: 0,
      fixedMoney: 5,
      maxChargeTime: 12
    }
  },
  created() {
    this.$dict.getChargeBillingCycleOptions().then(list => { this.chargeBillingCycleOptions = list || [] })
    this.$dict.getChargeCollectTypeOptions().then(list => { this.chargeCollectOptions = list || [] })
    this.$dict.getChargeModeOptions().then(list => { this.chargeModeOptions = list || [] })
    this.$dict.getPowerChargeTypeOptions().then(list => { this.chargeTypeList = list || [] })
  },
  methods: {
    showDidlaoformData() {
      this.moneyList = [{
        id: 1
      }, {
        id: 2
      }, {
        id: 3
      }, {
        id: 4
      }, {
        id: 5
      }, {
        id: 6
      }]
      this.timeList = [{
        id: 2
      }, {
        id: 4
      }, {
        id: 6
      }, {
        id: 8
      }, {
        id: 10
      }, {
        id: 12
      }]
      const item = this.row_data
      console.log('编辑数据：', item)
      this.formData.tdpId = item.id
      this.formData.feeName = item.feeName
      this.formData.realTimeCharging = item.realTimeCharging
      this.formData.remark = item.remark || ''
      this.formData.chargeType = item.chargeType
      const ids = []
      const duration = []
      const money = []
      if (Array.isArray(item.priceContents) && item.priceContents.length !== 0) {
        item.priceContents.forEach((val, index) => {
          ids.push(val.id)
          const obj = {
            left: val.powerSectionBefore,
            right: val.powerSectionAfter
          }
          const obj1 = {
            hour: val.duration,
            money: val.serviceChargePrice
            // money: val.money
          }
          duration.push(obj)
          money.push(obj1)
        })
      }
      this.formData.duration = duration
      this.formData.money = money
      this.formData.electricityPrice = item.electricityPrice

      if (item.priceView !== '') {
        let priceViewDetail = {}
        if (typeof (item.priceView) === 'string') {
          priceViewDetail = JSON.parse(item.priceView)
        } else {
          priceViewDetail = item.priceView
        }
        item.priceView = priceViewDetail
        console.log('充电档位配置：', priceViewDetail)
        const priceViewArr = item.priceView.view.split(',')
        console.log('充电档位：', priceViewArr)
        const priceViewObj = []
        priceViewArr.forEach((item, index) => {
          const obj = { id: item }
          priceViewObj.push(obj)
        })
        const priceUnit = item.priceView.unit
        if (priceUnit === 0) {
          this.timeList = priceViewObj
        } else if (priceUnit === 2) {
          this.moneyList = priceViewObj
        }
        this.pageType = priceUnit
      }
      if (item.config !== '') {
        const autostopConfigDetail = item.config
        console.log('充满自停配置：{}', autostopConfigDetail)
        this.isAutostop = !!autostopConfigDetail.AutostopConfig.isAutostop
        this.chco = autostopConfigDetail.AutostopConfig.details.chco
        this.fixedMoney = autostopConfigDetail.AutostopConfig.details.money
        this.maxChargeTime = autostopConfigDetail.AutostopConfig.details.maxChargeTime
      }
      this.$forceUpdate()
      this.showDialog = true
    },
    addForm(type) {
      const index = this.formData.duration.length - 1
      console.log(index)
      const duration = this.formData.duration[index]
      console.log(duration)
      let right = duration.right
      console.log(right)
      const index_money = this.formData.money.length - 1
      const money = this.formData.money[index_money]
      console.log(money)
      if (right === '') {
        this.$message.error('请输入最大功率值')
        return false
      }
      if (Number(right) <= Number(duration.left)) {
        this.$message.error('功率范围值异常')
        return false
      }
      if (money.hour === '') {
        this.$message.error('时长不能为空')
        return false
      }
      if (Number(money.hour) <= 0) {
        this.$message.error('时长不能小于0')
        return false
      }
      if (money.money === '') {
        this.$message.error('金额不能为空')
        return false
      }
      if (Number(money.money) < 0) {
        this.$message.error('金额不能小于0')
        return false
      }
      // right = parseInt(right) + 1
      right = parseInt(right)
      console.log(duration, right)
      this.formArr.push('')
      const obj = {
        left: right,
        right: ''
      }
      console.log(obj)
      this.formData.duration.push(obj)
      this.formData.money.push({
        hour: 1,
        money: 1
      })
      // this.formData.electricityPrice.push(1)
    },
    onBlur(index, type) {
      console.log(index)
      const dIndex = this.formData.duration.length - 1
      const nextIndex = parseInt(index) + 1
      if (dIndex !== index) {
        const right = this.formData.duration[index].right
        this.formData.duration[nextIndex].left = parseInt(right) + 1
      }
    },
    delForm(index, type) {
      const duration = this.formData.duration || []
      if (duration.length === 1) {
        this.$message.error('至少有一个收费标准')
        return false
      }
      this.formArr.splice(index, 1)
      this.formData.duration.splice(index, 1)
      this.formData.money.splice(index, 1)
      // this.formData.electricityPrice.splice(index, 1)
    },
    onformData(formName) {
      if (this.formData.feeName === '') {
        this.$message.error('请输入方案名称')
        return false
      }
      if (this.formData.duration.length === 0) {
        this.$message.error('请至少添加一种方案')
        return false
      }
      const endDuration = this.formData.duration.slice(-1)[0]
      const endMoney = this.formData.money.slice(-1)[0]
      if (endDuration.right === '') {
        this.$message.error('最大功率范围不能为空')
        return false
      }
      if (Number(endDuration.right) <= Number(endDuration.left)) {
        this.$message.error('功率范围值异常')
        return false
      }
      if (endMoney.hour === '') {
        this.$message.error('时长不能为空')
        return false
      }
      if (Number(endMoney.hour) <= 0) {
        this.$message.error('时长不能小于0')
        return false
      }
      if (endMoney.money === '') {
        this.$message.error('金额不能为空')
        return false
      }
      if (Number(endMoney.money) < 0) {
        this.$message.error('金额不能小于0')
        return false
      }
      // 原判断是 == ''，默认数字 0 会被当成未填
      if (this.formData.electricityPrice === '' || this.formData.electricityPrice === 0) {
        this.$message.error('请输入电费单价')
        return false
      }
      let {
        isAutostop,
        fixedMoney
      } = this
      isAutostop = isAutostop ? 1 : 0
      fixedMoney = fixedMoney || 5

      var config = {}
      var isAutostopConfig = {}
      isAutostopConfig['isAutostop'] = isAutostop
      config['AutostopConfig'] = isAutostopConfig
      var detailsConfig = {}
      detailsConfig['chco'] = this.chco
      detailsConfig['money'] = this.fixedMoney
      detailsConfig['maxChargeTime'] = this.maxChargeTime
      isAutostopConfig['details'] = detailsConfig
      var configJson = JSON.stringify(config)
      console.log('充满自停配置：', configJson)
      this.formData.config = configJson

      var priceView = {}
      let priceViewArr = []
      const priceUnit = this.pageType
      const moneyList = this.moneyList
      const timeList = this.timeList
      if (priceUnit === 0) {
        timeList.forEach((item, index) => {
          priceViewArr.push(item.id)
        })
      } else if (priceUnit === 2) {
        moneyList.forEach((item, index) => {
          priceViewArr.push(item.id)
        })
      }
      priceViewArr = priceViewArr.join(',')
      priceView['view'] = priceViewArr
      priceView['unit'] = priceUnit
      priceView['preMoney'] = fixedMoney
      var priceViewJson = JSON.stringify(priceView)
      console.log('充电档位：', priceViewJson)
      this.formData.priceView = priceViewJson

      const formData = this.formData
      const powerSectionBeforeArr = []
      let powerSectionBefore = ''
      const powerSectionAfterArr = []
      let powerSectionAfter = ''
      const durationArr = []
      let duration = ''
      const moneyArr = []
      let money = ''
      const resultData = {
        tdpId: formData.tdpId,
        feeName: formData.feeName,
        priceType: formData.priceType
      }
      formData.duration.forEach((item, index2) => {
        powerSectionBeforeArr.push(item.left)
        powerSectionAfterArr.push(item.right)
      })
      formData.money.forEach((item, index2) => {
        durationArr.push(item.hour)
        moneyArr.push(item.money)
      })
      duration = durationArr.join(',')
      money = moneyArr.join(',')
      powerSectionBefore = powerSectionBeforeArr.join(',')
      powerSectionAfter = powerSectionAfterArr.join(',')
      resultData.duration = duration
      resultData.money = money
      resultData.powerSectionBefore = powerSectionBefore
      resultData.powerSectionAfter = powerSectionAfter
      resultData.realTimeCharging = formData.realTimeCharging
      resultData.chargeType = formData.chargeType
      resultData.electricityPrice = formData.electricityPrice
      resultData.remark = formData.remark
      resultData.ruleId = formData.ruleId
      resultData.priceView = formData.priceView
      resultData.config = formData.config

      this.$refs[formName].validate(valid => {
        console.log(valid)
        if (valid) {
          console.log('通过')
          updateDevicePrice(resultData).then(res => {
            if (res.code === 200) {
              this.showDialog = false
              this.resetForm(formName)
              this.$message.success(res.msg)
              this.formArr = ['']
              this.formData.feeName = ''
              this.formData.money = [{
                hour: 1,
                money: 1
              }]
              this.formData.duration = [{
                left: 0,
                right: ''
              }]
              this.$emit('getLists')
            } else {
              this.$message.error(res.msg)
            }
          })
        } else {
          console.log('不通过')
          return false
        }
      })
    },
    resetForm(formName) {
      if (this.$refs[formName]) {
        this.$refs[formName].resetFields()
      }
    }
  }
}
</script>

<style>
  .flex {
    display: flex;
  }

  .left {
    margin-right: 20px;
  }

  .inputBoxx2 {
    margin-top: 10px !important;
    width: 100%;
  }

  .inputBoxx1 {
    width: 100%;
  }

  .inputBoxx1 .inputCom,
  .inputBoxx2 .inputCom {
    flex: 1;
    min-width: 0;
  }

  .inputBoxx1 .el-input,
  .inputBoxx2 .el-input {
    width: 100%;
  }

  .inputBtnn {
    margin-top: 10px !important;
  }

  .formItem {
    margin-bottom: 25px;
  }

  .power-charge-form__group {
    width: 720px;
    max-width: 100%;
  }

  .charge-scheme-drawer .el-drawer__body {
    height: 100%;
    padding: 0;
    overflow: hidden;
  }

  .charge-scheme-drawer__body {
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  .charge-scheme-form {
    flex: 1;
    overflow-y: auto;
    padding: 0 20px;
  }

  .charge-scheme-drawer__footer {
    padding: 16px 20px;
    border-top: 1px solid #ebeef5;
    background: #fff;
  }

  .charge-scheme-settings__title {
    font-size: 18px;
    font-weight: 600;
    line-height: 26px;
    color: #303133;
  }

  .charge-scheme-settings__content {
    margin-left: 20px;
  }

  .charge-scheme-settings__row {
    display: flex;
    align-items: flex-start;
    margin-top: 16px;
  }

  .charge-scheme-settings__label,
  .charge-scheme-settings__switch-label {
    width: 112px;
    flex-shrink: 0;
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
    color: #303133;
  }

  .charge-scheme-settings__label {
    padding-top: 5px;
  }

  .charge-scheme-settings__control {
    flex: 1;
    min-width: 0;
  }

  .charge-scheme-settings__input {
    width: 250px;
    max-width: 100%;
  }

  .charge-scheme-settings__switch {
    margin-top: 16px;
  }

  .charge-scheme-settings__switch-row {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }

  .charge-scheme-settings__radio .el-radio {
    margin-right: 24px;
    margin-bottom: 8px;
  }

  .charge-scheme-settings__radio .el-radio__label {
    font-size: 14px;
  }

  .charge-scheme-settings__hint {
    margin-top: 8px;
    font-size: 13px;
    line-height: 20px;
    color: #909399;
  }

  .charge-scheme-settings__hint--switch {
    padding-left: 124px;
  }

  .charge-scheme-settings__hint .el-icon-warning {
    margin-right: 4px;
  }
</style>
