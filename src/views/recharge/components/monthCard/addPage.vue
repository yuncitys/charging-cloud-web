<template>
  <div style="display: inline-block;">
    <el-button
      v-if="btnAuthen.permsVerifAuthention(':sys:month:card:add')"
      style="margin-right: 20px ;"
      type="primary"
      class="filter-item"
      @click="showAdd=true"
    >
      新增套餐
    </el-button>
    <!-- 新增方案-->
    <el-dialog :visible.sync="showAdd" title="新增月卡套餐" :append-to-body="true" @close="showAdd = false">
      <el-form ref="addData" :model="addData" label-position="left" label-width="100px" :rules="rules">
        <el-form-item :label="'套餐名称'" prop="name">
          <el-input v-model="addData.name" placeholder="请输入套餐名称" clearable style="width: 100%;" class="name" />
        </el-form-item>
        <el-form-item :label="'运营商户'" prop="tenantId">
          <el-select v-model="addData.tenantId" style="width: 100%;" class="filter-item" filterable clearable placeholder="请选择运营商" @change="handleChange">
            <el-option
              v-for="item in operatorList"
              :key="item.operatorId"
              :label="item.name"
              :value="item.operatorId"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="'运营站点'" prop="chargingStationId">
          <el-select
            v-model="addData.chargingStationId"
            style="width: 100%;"
            class="filter-item"
            filterable
            clearable
            :disabled="isDisabled"
            placeholder="请选择充电站"
          >
            <el-option
              v-for="item in chargingStationList"
              :key="item.id"
              :label="item.networkName"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="'月卡类型'" prop="monthCardType">
          <el-radio-group v-model="addData.monthCardType">
            <el-radio v-for="(item,index) in monthCardTypeList" :key="index" :label="index">
              {{ item.title }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <div style="border: 1px solid #eee;padding: 10px;border-radius: 10px;">
          <h2 v-if="addData.monthCardType === 0">
            仅充电
          </h2>
          <h2 v-if="addData.monthCardType === 1">
            仅停车
          </h2>
          <el-form-item :label="'包月方式'" prop="chargingMonthType">
            <el-radio-group v-model="addData.chargingMonthType">
              <el-radio :label="1">限次数包月</el-radio>
              <el-radio :label="2">限时长包月</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="addData.chargingMonthType === 1">
            <div style="display: flex;align-items: center;justify-content: space-between">
              <div style="display: flex;">
                <span>单月总次数</span>
                <div style="margin-left: 10px">
                  <el-input v-model="addData.monthTotal" placeholder="请输入次数" type="number">
                    <template slot="append">次</template>
                  </el-input>
                </div>
              </div>
              <div style="display: flex;">
                <span>单日总次数</span>
                <div style="margin-left: 10px">
                  <el-input v-model="addData.dayTotal" placeholder="请输入次数" type="number">
                    <template slot="append">次</template>
                  </el-input>
                </div>
              </div>
            </div>
          </el-form-item>
          <el-form-item v-if="addData.chargingMonthType === 2">
            <div style="display: flex;align-items: center;justify-content: space-between">
              <div style="display: flex;">
                <span>单月总时长</span>
                <div style="margin-left: 10px">
                  <el-input v-model="addData.monthTotal" placeholder="请输入时长" type="number">
                    <template slot="append">分钟</template>
                  </el-input>
                </div>
              </div>
              <div style="display: flex;">
                <span>单日总时长</span>
                <div style="margin-left: 10px">
                  <el-input v-model="addData.dayTotal" placeholder="请输入时长" type="number">
                    <template slot="append">分钟</template>
                  </el-input>
                </div>
              </div>
            </div>
          </el-form-item>
        </div>

        <el-form-item :label="'购买权限'" prop="buyLimit">
          <el-radio-group v-model="addData.buyLimit">
            <el-radio :label="0">无限制</el-radio>
            <!-- <el-radio :label="1">仅小区用户</el-radio> -->
          </el-radio-group>
        </el-form-item>
        <el-form-item :label="'续费规则'" prop="renewType">
          <el-radio-group v-model="addData.renewType">
            <el-radio :label="0">常规续费</el-radio>
            <el-radio :label="1">从过期时间开始续</el-radio>
          </el-radio-group>
          <span v-if="addData.renewType === 0" style="display: inline-block;line-height: 20px;color: #999;">
            <i class="el-icon-warning" />常规续费：用户选择续费时长(月数X)，若当前已过期则从当前时间开始续费X个月，若当前未过期则按实际过期时间开始续费X个月。
          </span>
          <span v-if="addData.renewType === 1" style="display: inline-block;line-height: 20px;color: #999;">
            <i class="el-icon-warning" />从过期开始续费：从月卡当前的过期时间续费X个月（该方式相当于收取了空白期费用）
          </span>
        </el-form-item>
        <el-form-item label-width="120px" label="是否开通虚拟卡" prop="virtualCardEnabled">
          <el-switch
            v-model="addData.virtualCardEnabled"
            active-text="开启"
            inactive-text="关闭"
            active-color="#67c23a"
          />
          <span v-if="!addData.virtualCardEnabled" style="display: inline-block;margin-left: 10px;color: #999;">
            <i class="el-icon-warning" />关闭后购买该月卡需填写实体卡卡号
          </span>
        </el-form-item>

        <div style="border: 1px solid #eee;padding: 10px;border-radius: 10px;margin-bottom: 30px;margin-top: 10px;">
          <h2>收费标准</h2>
          <div style="margin-left: 20px;">
            <div class="flex" style="align-items: center;">
              <div>
                <el-button type="primary" @click="addForm('add')">添加标准</el-button>
              </div>
            </div>
          </div>
          <div style="margin: 30px 0;margin-left: 20px;">
            <div v-for="(item, index) in addData.monthPriceConfigObj.priceConfig" :key="index" class="formItem">
              <div style="display: flex;align-items: center;">
                <div>
                  <div class="flex inputBoxx" style="align-items: center;">
                    <div class="inputCom">
                      <el-input v-model="addData.monthPriceConfigObj.priceConfig[index].month" placeholder="每月按30天计算" type="number" clearable>
                        <template slot="append">月</template>
                      </el-input>
                    </div>
                    <div style="width: 20px;text-align: center;">/</div>
                    <div class="inputCom">
                      <el-input v-model="addData.monthPriceConfigObj.priceConfig[index].money" placeholder="请输入正整数" type="number" clearable>
                        <template slot="append">元</template>
                      </el-input>
                    </div>
                  </div>
                </div>
                <div class="inputBtnn" style="margin-left: 30px; margin-top: 20px !important;">
                  <el-button type="danger" @click="delForm(index,'add')">删除</el-button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <el-form-item>
          <el-button type="primary" @click="onaddData('addData')">确定</el-button>
          <el-button @click="showAdd = false">取消</el-button>
        </el-form-item>
      </el-form>
    </el-dialog>
  </div>
</template>

<script>
import {
  add
} from '@/api/monthCard/monthCardList.js'
import {
  getOperator
} from '@/api/operator/operator.js'
import {
  getChargingStationList
} from '@/api/netWorkDot/netWorkDotList.js'
export default {
  name: 'AddMonthCard',
  data() {
    return {
      showAdd: false,
      isDisabled: true,
      operatorList: [],
      chargingStationList: [],
      addData: {
        name: '',
        tenantId: '',
        virtualCardEnabled: true,
        monthCardType: 0,
        chargingMonthType: 1,
        monthTotal: '',
        dayTotal: '',
        buyLimit: 0,
        renewType: 1,
        monthPriceConfig: '',
        monthPriceConfigObj: {
          'priceConfig': [{
            month: '',
            money: ''
          }]
        },
        chargingStationId: ''
      },
      rules: {
        name: [{
          required: true,
          message: '请输入套餐名称',
          trigger: 'blur'
        }],
        tenantId: [{
          required: true,
          message: '请选择运营商户',
          trigger: 'blur'
        }],
        monthCardType: [{
          required: true,
          message: '请选择月卡类型',
          trigger: 'blur'
        }],
        chargingMonthType: [{
          required: true,
          message: '请选择包月方式',
          trigger: 'blur'
        }],
        buyLimit: [{
          required: true,
          message: '请选择购买权限',
          trigger: 'blur'
        }],
        renewType: [{
          required: true,
          message: '请选择续费规则',
          trigger: 'blur'
        }],
        virtualCardEnabled: [{
          required: true,
          message: '请确认是否开通虚拟卡',
          trigger: 'blur'
        }],
        chargingStationId: [{
          required: true,
          message: '请选择运营站点',
          trigger: 'blur'
        }]
      },
      monthCardTypeList: [{
        id: 1,
        monthCardType: 0,
        title: '仅充电'
      }
        // {
        // 	id: 2,
        // 	monthCardType: 1,
        // 	title: "仅停车"
        // }
      ]
    }
  },
  created() {
    this.getOperator()
  },
  methods: {
    // querySearch(queryString, cb) {
    // 	var restaurants = this.restaurants;
    // 	let restaurantsText = []
    // 	if (restaurants.length != '') {
    // 		restaurants.forEach((item, index) => {
    // 			let obj = {
    // 				value: '',
    // 				dealerId: ''
    // 			}
    // 			let value = item.adminName + "(" + item.adminFullname + ")"
    // 			obj.value = value
    // 			obj.dealerId = item.id
    // 			restaurantsText.push(obj)
    // 		})
    // 	}
    // 	var results = queryString ? restaurantsText.filter(this.createFilter(queryString)) : restaurantsText;
    // 	// 调用 callback 返回建议列表的数据
    // 	cb(results);
    // },
    // changeName() {
    // 	if (this.addData.netWorkDotName == '') {
    // 		this.addData.netWorkDotId = ''
    // 	}
    // },
    // changeNetworkDot(item) {
    // 	this.addData.netWorkDotId = item.id
    // 	this.addData.netWorkDotName = item.netWorkDotName + ''
    // },
    // queryNetwoekDot(){
    // 	queryNetwoekDot().then(res => {
    // 		if (res.code === 200) {
    // 			this.dealerList = res.data
    // 			this.restaurants = this.dealerList;
    // 		} else {
    // 			this.$message.error(res.msg)
    // 		}
    // 	})
    // },
    onaddData(formName) {
      this.$refs[formName].validate(valid => {
        console.log(valid)
        if (this.addData.name === '') {
          this.$message.error('请输入套餐名称')
          return false
        }
        if (this.addData.chargingMonthType === '') {
          this.$message.error('包月类型不能为空')
          return false
        }
        // 原判断是 == ''，数字 0 视为未填，字符串 '0' 不算
        if (this.addData.monthTotal === '' || this.addData.monthTotal === 0) {
          this.$message.error('必填项不能为空')
          return false
        }
        if (this.addData.dayTotal === '' || this.addData.dayTotal === 0) {
          this.$message.error('必填项不能为空')
          return false
        }
        if (this.addData.monthPriceConfigObj.priceConfig.length === 0) {
          this.$message.error('最少添加一项收费标准')
          return false
        }
        console.log(this.addData, '请求参数')
        this.addData.monthPriceConfig = JSON.stringify(this.addData.monthPriceConfigObj)
        console.log(this.addData, '请求参数')
        if (valid) {
          console.log('通过')
          add(this.addData).then(res => {
            if (res.code === 200) {
              this.showAdd = false
              this.resetForm(formName)
              this.$emit('getLists')
              this.$message.success(res.msg)
            } else {
              this.$message.error(res.msg)
            }
            console.log(this.addData)
          })
        } else {
          console.log('不通过')
          return false
        }
      })
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
    },
    // 添加标准
    addForm(type) {
      const length = this.addData.monthPriceConfigObj.priceConfig.length
      if (length >= 6) {
        this.$message.error('最多添加6个收费标准')
        return false
      }
      const index = length - 1
      const duration = this.addData.monthPriceConfigObj.priceConfig[index]
      if (duration.month === '') {
        this.$message.error('月数不能为空')
        return false
      }
      if (duration.money === '') {
        this.$message.error('金额不能为空')
        return false
      }
      if (duration.month <= 0) {
        this.$message.error('月数必须大于0')
        return false
      }
      if (duration.money <= 0) {
        this.$message.error('金额不能低于0')
        return false
      }
      const obj = {
        month: '',
        money: ''
      }
      console.log(obj)
      this.addData.monthPriceConfigObj.priceConfig.push(obj)
    },
    // 删除标准
    delForm(index, type) {
      const duration = this.addData.monthPriceConfigObj.priceConfig || []
      if (duration.length === 1) {
        this.$message.error('至少有一个收费标准')
        return false
      }
      this.addData.monthPriceConfigObj.priceConfig.splice(index, 1)
      this.addData.monthPriceConfigObj.priceConfig.splice(index, 1)
    },
    handleChange(value) {
      console.log('选中的值是:', value)
      this.isDisabled = false
      this.getChargingStationList(value)
    },
    getOperator() {
      getOperator().then(res => {
        if (res.code === 200) {
          this.operatorList = res.data
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    getChargingStationList(tenantId) {
      const data = {
        ruleId: 1,
        tenantId: tenantId
      }
      getChargingStationList(data).then(res => {
        if (res.code === 200) {
          this.chargingStationList = res.data
        } else {
          this.$message.error(res.msg)
        }
      })
    }
  }
}
</script>

<style scoped="scoped">
  .flex {
    display: flex;
  }
  .inputBoxx {
    margin-top: 20px !important;
    width: 100%;
  }
  /deep/ .el-alert__title {
    font-size: 14px; /* 调整为你需要的字体大小 */
  }
</style>
