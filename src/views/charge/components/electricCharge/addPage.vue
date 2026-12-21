<template>
  <div style="display: inline-block;">
    <el-button
      v-if="btnAuthen.permsVerifAuthention(':netWorkDot:charge:electricCharge:add')"
      style="margin-right: 20px ;"
      type="primary"
      class="filter-item"
      @click="btnAdd"
    >新增方案</el-button>
    <el-drawer
      :visible.sync="showAdd"
      title="新增方案"
      custom-class="charge-scheme-drawer"
      direction="rtl"
      size="760px"
      :append-to-body="true"
    >
      <div class="charge-scheme-drawer__body">
        <el-form ref="addData" :model="addData" label-position="left" label-width="80px" class="charge-scheme-form">
          <el-form-item :label="'方案名称'" prop="feeName">
            <el-input
              v-model="addData.feeName"
              placeholder="请输入方案名称"
              clearable
              class="feeName"
            />
          </el-form-item>
          <el-form-item :label="'收费说明'" prop="remark">
            <el-input
              v-model="addData.remark"
              placeholder="请输入收费说明"
              clearable
              type="textarea"
              :rows="2"
            />
          </el-form-item>
          <!-- <el-form-item :label="'计费周期'" prop="realTimeCharging">
          <div id="">
            <el-radio-group v-model="addData.realTimeCharging">
              <el-radio v-for="item in chargeBillingCycleOptions" :key="item.value" :label="item.value">{{ item.label }}</el-radio>
            </el-radio-group>
          </div>
        </el-form-item> -->
          <div style="border: 1px solid #eee;padding: 10px;border-radius: 10px;">
            <h2>收费标准</h2>
            <div style="margin-left: 20px;">
              <div class="flex" style="align-items: center;">
                <div>
                  <el-button type="primary" @click="addForm">添加详情</el-button>
                </div>
                <div class="flex" style="align-items: center;margin-left:30px">
                  <div style="margin-right: 10px;">电费单价</div>
                  <el-input
                    v-model="addData.electricityPrice"
                    placeholder="请输入电费单价"
                    clearable
                    style="width:240px;"
                    type="number"
                  >
                    <template slot="append">元/度</template>
                  </el-input>
                </div>
              </div>
              <div style="margin: 30px 0;">
                <div v-for="(item, index) in formArr" :key="index" style="margin: 5px 0;">
                  <div v-if="isPc" class="flex" style="align-items: center;">
                    <div class="flex" style="align-items: center;">
                      <div style="margin-right: 20px;">电量</div>
                      <div>
                        <el-select
                          v-model="addData.duration[index]"
                          style="min-width: 100px;margin-right: 20px ;"
                          class="filter-item"
                          placeholder="请选择电量"
                          clearable
                          @keyup.enter.native="handleFilter"
                        >
                          <el-option
                            v-for="item in tags"
                            :key="item.id"
                            :label="item.title"
                            :value="item.id"
                          />
                        </el-select>
                      </div>
                    </div>
                    <div class="flex" style="align-items: center;">
                      <div style="margin-right: 20px;">收费金额</div>
                      <div>
                        <el-input
                          v-model="addData.money[index]"
                          placeholder="请输入收费金额"
                          clearable
                          type="number"
                          style="min-width: 100px;"
                        />
                      </div>
                    </div>
                    <!-- <div class="flex" style="align-items: center;margin-left: 20px;">
                    <div style="margin-right: 20px;">电价金额</div>
                    <div>
                      <el-input v-model="addData.electricityPrice[index]" placeholder="请输入电价金额"
                        clearable type="number" style="min-width: 100px;" />
                    </div>
                  </div> -->
                    <div style="margin-left: 20px;">
                      <el-button type="danger" @click="delForm(index)">删除</el-button>
                    </div>
                  </div>

                  <div v-if="!isPc">
                    <div class="flex" style="align-items: center;">
                      <div style="margin-right: 20px;">电量</div>
                      <div>
                        <el-select
                          v-model="addData.duration[index]"
                          style="min-width: 100px;margin-right: 20px ;"
                          class="filter-item"
                          placeholder="请选择电量"
                          clearable
                          @keyup.enter.native="handleFilter"
                        >
                          <el-option
                            v-for="item in tags"
                            :key="item.id"
                            :label="item.title"
                            :value="item.id"
                          />
                        </el-select>
                      </div>
                    </div>
                    <div class="flex" style="align-items: center;margin-top: 10px;">
                      <div style="margin-right: 20px;">收费金额</div>
                      <div>
                        <el-input
                          v-model="addData.money[index]"
                          placeholder="请输入收费金额"
                          clearable
                          type="number"
                          style="min-width: 100px;"
                        />
                      </div>
                    </div>
                    <!-- <div class="flex" style="align-items: center;margin-top: 10px;">
                    <div style="margin-right: 20px;">电价金额</div>
                    <div>
                      <el-input v-model="addData.electricityPrice[index]" placeholder="请输入电价金额"
                        clearable type="number" style="min-width: 100px;" />
                    </div>
                  </div> -->
                    <div style="margin-top: 10px;">
                      <el-button type="danger" @click="delForm(index)">删除</el-button>
                    </div>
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
                  placeholder="请输入正整数"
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
              v-if="pageType === 1"
              style="display: flex;align-items: center;flex-wrap: wrap;margin-left: 20px;width: 100%;"
            >
              <div v-for="(item,index) in electricityList" :key="index" style="width: 30%;">
                <el-input
                  v-model="item.id"
                  placeholder="请输入正整数"
                  type="number"
                  min="1"
                  oninput="this.value=this.value.replace(/[^0-9]/g,'').replace(/^0/g,'')"
                  style="width: 200px;margin-bottom: 10px;"
                >
                  <template slot="append">度</template>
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
                  placeholder="请输入正整数"
                  type="number"
                  min="1"
                  oninput="this.value=this.value.replace(/[^0-9]/g,'').replace(/^0/g,'')"
                  style="width: 200px;margin-bottom: 10px;"
                >
                  <template slot="append">小时</template>
                </el-input>
              </div>
            </div>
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
                <div v-if="pageType===2 || pageType===1" class="charge-scheme-settings__row">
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
                    <el-input v-model="maxChargeTime" class="charge-scheme-settings__input" placeholder="请输入整数" type="number" min="1" oninput="this.value=this.value.replace(/[^0-9]/g,'').replace(/^0/g,'')">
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

        </el-form>
        <div class="charge-scheme-drawer__footer">
          <el-button type="primary" @click="onaddData('addData')">确定</el-button>
          <el-button @click="showAdd = false">取消</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import {
  batchDevicePrices
} from '@/api/netWorkDot/charge/chargeList.js'
export default {
  data() {
    return {
      showAdd: false,
      addData: {
        ruleId: 1,
        feeName: '',
        priceType: 1,
        realTimeCharging: 0,
        remark: '',

        priceView: '',
        config: '',
        electricityPrice: 0,
        duration: [1],
        money: [0]
      },
      formArr: [''],
      tags: [],
      chargeBillingCycleOptions: [],
      chargeCollectOptions: [],
      chargeModeOptions: [],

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
      electricityList: [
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
      isAutostop: false,
      chco: 0,
      fixedMoney: 5,
      maxChargeTime: 12
    }
  },
  created() {
    const tags = []
    for (let i = 1; i <= 1; i++) {
      const obj = {
        id: i,
        title: i + '度'
      }
      tags.push(obj)
    }
    this.tags = tags
    this.$dict.getChargeBillingCycleOptions().then(list => { this.chargeBillingCycleOptions = list || [] })
    this.$dict.getChargeCollectTypeOptions().then(list => { this.chargeCollectOptions = list || [] })
    this.$dict.getChargeModeOptions().then(list => { this.chargeModeOptions = list || [] })
  },
  mounted() {

  },
  methods: {
    addForm(type) {
      if (type === 'edit') {
        this.formArr.push('')
        this.editData.duration.push(1)
        this.editData.money.push(0)
      } else {
        this.formArr.push('')
        this.addData.duration.push(1)
        this.addData.money.push(0)
      }
    },
    delForm(index, type) {
      if (type === 'edit') {
        this.formArr.splice(index, 1)
        this.editData.duration.splice(index, 1)
        this.editData.money.splice(index, 1)
      } else {
        this.formArr.splice(index, 1)
        this.addData.duration.splice(index, 1)
        this.addData.money.splice(index, 1)
      }
    },
    btnAdd() {
      this.formArr = ['']
      this.addData.money = [0]
      this.addData.duration = [1]
      this.showAdd = true
      console.log('测试新增')
    },
    onaddData(formName) {
      console.log(this.addData)
      if (this.addData.feeName === '') {
        this.$message.error('请输入方案名称')
        return false
      }
      if (Array.isArray(this.addData.duration) ? this.addData.duration.length === 0 : this.addData.duration === '') {
        this.$message.error('请至少添加一种方案')
        return false
      }
      if (this.isAutostop && Number(this.fixedMoney) <= 0) {
        this.$message.error((this.$dict.formatChargeCollectType(this.chco) || '金额') + '必须大于0')
        return false
      }
      if (this.isAutostop && Number(this.maxChargeTime) <= 0) {
        this.$message.error('最长充电时长不能小于0')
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
      this.addData.config = configJson

      var priceView = {}
      const priceViewArr = []
      const priceUnit = this.pageType
      const moneyList = this.moneyList
      const timeList = this.timeList
      if (priceUnit === 0) {
        timeList.forEach((item, index) => {
          priceViewArr.push(item.id)
        })
      } else if (priceUnit === 1) {
        this.electricityList.forEach((item, index) => {
          priceViewArr.push(item.id)
        })
      } else if (priceUnit === 2) {
        moneyList.forEach((item, index) => {
          priceViewArr.push(item.id)
        })
      }
      const priceViewStr = priceViewArr.join(',')
      priceView['view'] = priceViewStr
      priceView['unit'] = priceUnit
      priceView['preMoney'] = fixedMoney
      var priceViewJson = JSON.stringify(priceView)
      console.log('充电档位：', priceViewJson)
      this.addData.priceView = priceViewJson

      const resultData = {
        feeName: this.addData.feeName,
        priceType: this.addData.priceType,
        duration: this.addData.duration,
        money: this.addData.money
      }
      resultData.electricityPrice = this.addData.electricityPrice
      resultData.realTimeCharging = this.addData.realTimeCharging
      resultData.priceView = this.addData.priceView
      resultData.config = this.addData.config
      resultData.remark = this.addData.remark || ''
      resultData.ruleId = this.addData.ruleId

      this.$refs[formName].validate(valid => {
        console.log(valid)
        if (valid) {
          console.log('通过')
          batchDevicePrices(resultData).then(res => {
            if (res.code === 200) {
              this.showAdd = false
              this.resetForm(formName)
              this.$message.success(res.msg)
              this.formArr = ['']
              this.addData.money = [0]
              this.addData.duration = [1]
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

<style lang="scss">
  .flex {
    display: flex;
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
