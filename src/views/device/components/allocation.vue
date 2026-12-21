<template>
  <div>
    <el-dialog :visible.sync="showAllocation" title="分配设备" @close="showAllocation = false">
      <el-form ref="allocation" :model="allocation" :rules="chooseRules" label-position="left" label-width="100px" style="width: 600px; margin-left:50px;">
        <!-- <el-form-item :label="'代理商户'" prop="dealerId">
          <el-autocomplete class="filter-item" v-model="allocation.adminName" :fetch-suggestions="querySearch"
            placeholder="请选择代理商" @select="changeDealer" clearable :debounce='0' style="width: 100%;"
            @change="changeName" :disabled="showAdmin"></el-autocomplete>
        </el-form-item> -->
        <el-form-item :label="'归属商户'" prop="merchantId">
          <el-select v-model="allocation.merchantId" style="width: 100%" class="filter-item" filterable placeholder="请选择归属商户" @change="changeDealer">
            <el-option
              v-for="item in merchantList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="'设备名称'" prop="deviceName">
          <el-input v-model="allocation.deviceName" clearable placeholder="请输入设备名称" />
        </el-form-item>
        <!-- <el-form-item :label="'站点类型'" prop="ruleId">
          <el-radio-group v-model="ruleId" @change="ruleIdChange" disabled>
            <el-radio :label="1">单车充电站</el-radio>
            <el-radio :label="2">汽车充电站</el-radio>
          </el-radio-group>
        </el-form-item> -->
        <el-form-item :label="'充电站点'" prop="networkDotId">
          <el-select v-model="allocation.networkDotId" style="width: 100%" class="filter-item" placeholder="请选择充电站点" clearable :disabled="showNetwork">
            <el-option v-for="item in dotList" :key="item.id" :label="item.networkName" :value="item.id" />
          </el-select>
          <!-- <el-autocomplete style="width: 100%;" v-model="allocation.networkDotName"
            :fetch-suggestions="querySearchDot" placeholder="请选择充电站点" @select="handleDot" clearable
            :debounce='0' @change="changeDot" :disabled="showNetwork">
          </el-autocomplete> -->
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="onallocation('allocation')">确定</el-button>
          <el-button @click="showAllocation = false">取消</el-button>
        </el-form-item>
      </el-form>
    </el-dialog>
  </div>
</template>

<script>
import {
  findNetworkList,
  deviceAllocation,
  batchUpdateNetworkDot
} from '@/api/device/deviceList.js'
import { getMerchant } from '@/api/merchant/merchant'
export default {
  name: 'DeviceAllocation',
  data() {
    return {
      merchantList: [],
      dotList: [],
      showAllocation: false,
      allocation: {
        deviceId: '',
        networkDotId: '',
        merchantId: '',
        deviceName: ''
      },
      showNetwork: true,
      chooseRules: {
        merchantId: [{
          required: true,
          message: '请选择归属商户',
          trigger: 'change'
        }],
        deviceName: [{
          required: true,
          message: '请输入设备名称',
          trigger: 'change'
        }],
        ruleId: [{
          required: true,
          message: '请选择代理商',
          trigger: 'change'
        }],
        networkDotId: [{
          required: true,
          message: '请选择充电站点',
          trigger: 'change'
        }]
      },
      ids: '',
      delType: '',
      showAdmin: true,
      ruleId: 1
    }
  },
  methods: {
    querySearchDot(queryString, cb) {
      var restaurants = this.dotList
      const restaurantsText = []
      if (restaurants.length !== 0) {
        restaurants.forEach((item, index) => {
          const obj = {
            value: item.networkName,
            networkDotId: item.id
          }
          restaurantsText.push(obj)
        })
      }
      var results = queryString ? restaurantsText.filter(this.createFilter(queryString)) : restaurantsText
      // 调用 callback 返回建议列表的数据
      cb(results)
    },
    handleDot(item) {
      this.allocation.networkDotId = item.networkDotId
    },
    changeDot() {
      this.allocation.networkDotId = ''
    },
    querySearch(queryString, cb) {
      var restaurants = this.restaurants
      const restaurantsText = []
      if (restaurants.length !== 0) {
        restaurants.forEach((item, index) => {
          const obj = {
            value: '',
            dealerId: ''
          }
          const value = item.adminName + '(' + item.adminFullname + ')'
          obj.value = value
          obj.dealerId = item.id
          restaurantsText.push(obj)
        })
      }
      var results = queryString ? restaurantsText.filter(this.createFilter(queryString)) : restaurantsText
      // 调用 callback 返回建议列表的数据
      cb(results)
    },
    createFilter(queryString) {
      return (restaurant) => {
        return (restaurant.value.toLowerCase().indexOf(queryString.toLowerCase()) > -1)
      }
    },
    changeName() {
      this.allocation.merchantId = ''
      this.allocation.networkDotId = ''
    },
    // 选择代理商
    changeDealer(id) {
      this.showNetwork = false
      this.allocation.merchantId = id
      this.allocation.networkDotId = ''
      this.dotList = []
      this.findNetworkList(id)
    },
    // 代理商列表
    getMerchantList() {
      getMerchant().then(res => {
        if (res && res.code === 200) {
          this.merchantList = res.data || []
          this.showAdmin = false
        } else {
          this.merchantList = []
        }
      }).catch(() => {
        this.merchantList = []
      })
    },
    ruleIdChange() {
      this.allocation.networkDotId = ''
      this.findNetworkList(this.allocation.merchantId)
    },
    // 充电站列表
    findNetworkList(id) {
      const data = {
        merchantId: id,
        ruleId: this.ruleId
      }
      findNetworkList(data).then(res => {
        if (res.code === 200) {
          this.dotList = res.data || []
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    // 显示批量分配弹窗
    batchUpdate(ids, activeName) {
      this.ids = ids
      if (this.ids === '' || this.ids == null || this.ids === undefined) {
        this.$message.error('请选择要分配的设备')
        return false
      }
      this.dotList = []
      this.showAllocation = true
      this.showNetwork = true
      this.delType = 'more'
      this.allocation.networkDotId = ''
      this.allocation.merchantId = ''
      this.allocation.deviceName = ''
      this.ruleId = Number(activeName)
      this.getMerchantList()
    },
    // 显示单个分配弹窗
    showallocation(item) {
      console.log('单个分配')
      this.dotList = []
      this.showAllocation = true
      this.showNetwork = false
      this.delType = 'one'
      this.ruleId = item.ruleId
      this.getMerchantList()
      this.allocation.deviceId = item.id
      this.allocation.deviceName = item.deviceName
      this.allocation.merchantId = item.merchantId || item.adminId || item.dealerId
      this.allocation.networkDotId = item.networkDotId
      this.findNetworkList(this.allocation.merchantId)
    },
    // 确定分配
    onallocation(formName) {
      console.log(this.allocation)
      this.$refs[formName].validate(valid => {
        console.log(valid)
        if (valid) {
          console.log('通过')
          if (this.delType === 'more') {
            const data = {
              ids: this.ids,
              networkDotId: this.allocation.networkDotId,
              merchantId: this.allocation.merchantId,
              deviceName: this.allocation.deviceName
            }
            console.log(data)
            batchUpdateNetworkDot(data).then(res => {
              if (res.code === 200) {
                this.showAllocation = false
                this.allocation.merchantId = ''
                this.resetForm(formName)
                this.$message.success(res.msg)
                this.$emit('getLists')
              } else {
                this.$message.error(res.msg)
              }
            })
          } else {
            console.log(this.allocation)
            deviceAllocation(this.allocation).then(res => {
              if (res.code === 200) {
                this.showAllocation = false
                this.allocation.merchantId = ''
                this.resetForm(formName)
                this.$message.success(res.msg)
                this.$emit('getLists')
              } else {
                this.$message.error(res.msg)
              }
            })
          }
        } else {
          console.log('不通过')
          return false
        }
      })
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
    }
  }
}
</script>

<style>

</style>
