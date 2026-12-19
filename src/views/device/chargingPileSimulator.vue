<template>
  <div class="app-container simulator-page">
    <div class="simulator-statusbar" :style="{ top: stickyTop + 'px' }">
      <div class="simulator-statusbar__main">
        <span class="simulator-statusbar__label">模拟设备</span>
        <span class="simulator-statusbar__code">{{ deviceCode() || '未填写设备号' }}</span>
        <el-tag :type="connected ? 'success' : (reconnecting ? 'warning' : 'info')" size="small" effect="dark">
          {{ connected ? '已连接' : (reconnecting ? '自动重连中' : '未连接') }}
        </el-tag>
        <el-tag v-if="connected" type="success" size="small" effect="plain">
          <i class="el-icon-circle-check" /> 登录认证成功
        </el-tag>
        <el-tag v-if="reconnecting" type="warning" size="small" effect="plain">
          第 {{ reconnectAttempt }}/{{ reconnectMaxAttempts }} 次
        </el-tag>
        <el-tag v-if="chargingStates.length" type="warning" size="small" effect="plain">
          充电中 {{ chargingStates.length }} 枪
        </el-tag>
        <el-tag v-if="faultGunCount" type="danger" size="small" effect="plain">
          故障枪 {{ faultGunCount }}
        </el-tag>
        <span v-if="statusError" class="simulator-statusbar__error" :title="statusError">{{ statusError }}</span>
      </div>
      <div class="simulator-statusbar__actions">
        <el-button size="mini" icon="el-icon-s-grid" @click="goSimulatorList">模拟设备总览</el-button>
      </div>
    </div>
    <el-alert
      class="simulator-page__tip"
      type="info"
      :closable="false"
      show-icon
      title="基于云快充（YKC）汽车桩 TCP 协议模拟；离开页面不会断开后台连接，可在「模拟设备总览」中批量管理。"
    />
    <el-alert
      v-if="!simulatorEnabled"
      class="simulator-page__tip"
      type="error"
      :closable="false"
      show-icon
      :title="'模拟器当前不可用：' + (simulatorDisabledReason || '服务端未启用模拟桩（transport.simulator.enabled=false）')"
    />
    <el-row :gutter="20">
      <el-col :xs="24" :lg="14">
        <el-tabs v-model="activeTab" type="card" class="simulator-tabs">
          <!-- 连接设置 -->
          <el-tab-pane label="连接设置" name="connection">
            <el-card shadow="never">
              <el-form ref="form" :model="form" label-width="110px" size="medium">
                <el-form-item label="连接地址">
                  <el-input
                    v-model="form.chargePointServer"
                    placeholder="例如 127.0.0.1:5003"
                    :disabled="connected || connecting"
                    @input="deviceDirty = true"
                  >
                    <template slot="prepend">tcp://</template>
                  </el-input>
                  <div class="simulator-page__hint">仅允许后端 transport.simulator.allowed-endpoints 白名单内的地址</div>
                </el-form-item>
                <el-form-item label="设备编号">
                  <el-input
                    v-model="form.chargePointId"
                    placeholder="请输入 14 位数字设备号"
                    maxlength="14"
                    :disabled="connected || connecting"
                    @input="deviceDirty = true"
                  />
                </el-form-item>
                <el-form-item label="设备型号">
                  <el-select
                    v-model="form.chargePointModel"
                    placeholder="请选择型号"
                    style="width: 100%"
                    :disabled="connected || connecting"
                    @change="changeType"
                  >
                    <el-option
                      v-for="item in chargePointModelOptions"
                      :key="item.value"
                      :label="item.label"
                      :value="item.value"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="设备类型">
                  <el-select
                    v-model="form.chargingPointTypeId"
                    placeholder="请选择类型"
                    style="width: 100%"
                    :disabled="connected || connecting"
                    @change="onDeviceTypeChange"
                  >
                    <el-option
                      v-for="item in chargingPointModels"
                      :key="item.deviceTypeId"
                      :label="item.deviceTypeName"
                      :value="item.deviceTypeId + ''"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="通信协议版本">
                  <el-input v-model.number="form.chargePointVersion" disabled>
                    <template slot="prepend">YKC V</template>
                  </el-input>
                </el-form-item>
                <el-form-item label="固件版本">
                  <el-input
                    v-model="form.firmwareVersion"
                    placeholder="最多 8 个 ASCII 字符"
                    maxlength="8"
                    :disabled="connected || connecting"
                    @input="deviceDirty = true"
                  />
                </el-form-item>
                <el-form-item label="模拟参数">
                  <el-row :gutter="10">
                    <el-col :span="12">
                      <el-input v-model.number="simParams.simulatedPowerKw" :disabled="connected || connecting" @input="simParamsDirty = true">
                        <template slot="prepend">功率</template>
                        <template slot="append">kW</template>
                      </el-input>
                    </el-col>
                    <el-col :span="12">
                      <el-input v-model.number="simParams.batteryCapacityKwh" :disabled="connected || connecting" @input="simParamsDirty = true">
                        <template slot="prepend">电池</template>
                        <template slot="append">kWh</template>
                      </el-input>
                    </el-col>
                    <el-col :span="12" style="margin-top: 8px;">
                      <el-input v-model.number="simParams.initialSoc" :disabled="connected || connecting" @input="simParamsDirty = true">
                        <template slot="prepend">初始SOC</template>
                        <template slot="append">%</template>
                      </el-input>
                    </el-col>
                    <el-col :span="12" style="margin-top: 8px;">
                      <el-input v-model.number="simParams.targetSoc" :disabled="connected || connecting" @input="simParamsDirty = true">
                        <template slot="prepend">目标SOC</template>
                        <template slot="append">%</template>
                      </el-input>
                    </el-col>
                    <el-col :span="12" style="margin-top: 8px;">
                      <el-input v-model.number="simParams.unitPrice" :disabled="connected || connecting" @input="simParamsDirty = true">
                        <template slot="prepend">单价</template>
                        <template slot="append">元/kWh</template>
                      </el-input>
                    </el-col>
                  </el-row>
                  <div class="simulator-page__hint">按设备持久化为默认模拟配置（连接成功自动保存）；获取到计费模型 0x0A 后优先按当前时段真实费率计费</div>
                  <div class="simulator-page__sim-actions">
                    <el-button size="mini" type="primary" plain :loading="savingConfig" :disabled="connected || connecting || reconnecting" @click="onSaveDefaultConfig">保存为默认配置</el-button>
                    <el-button size="mini" :loading="resettingConfig" :disabled="connected || connecting || reconnecting" @click="onResetDefaultConfig">恢复默认配置</el-button>
                  </div>
                  <div class="simulator-page__template-row">
                    <el-select
                      v-model="selectedConfigTemplate"
                      size="mini"
                      placeholder="选择配置模板"
                      :disabled="connected || connecting"
                      style="width: 158px"
                    >
                      <el-option
                        v-for="tpl in configTemplates"
                        :key="tpl.value"
                        :label="tpl.label"
                        :value="tpl.value"
                      />
                    </el-select>
                    <el-button
                      size="mini"
                      type="primary"
                      plain
                      :loading="savingConfig"
                      :disabled="connected || connecting || reconnecting || !selectedConfigTemplate"
                      @click="onApplyConfigTemplate(true)"
                    >
                      应用并保存模板
                    </el-button>
                    <el-input
                      v-model="copySourceCode"
                      size="mini"
                      maxlength="14"
                      clearable
                      placeholder="源设备号（复制配置）"
                      :disabled="connected || connecting"
                      style="width: 136px"
                    />
                    <el-button
                      size="mini"
                      :loading="copyingConfig"
                      :disabled="connected || connecting || !copySourceCode"
                      @click="onCopyConfigFromDevice"
                    >
                      复制配置
                    </el-button>
                  </div>
                  <div class="simulator-page__hint">模板：{{ currentTemplateDescription }}</div>
                </el-form-item>
                <el-form-item>
                  <el-button
                    type="primary"
                    :loading="savingDevice"
                    :disabled="connected || connecting"
                    @click="onSaveDevice"
                  >
                    保存设备信息
                  </el-button>
                </el-form-item>
              </el-form>
            </el-card>
          </el-tab-pane>

          <!-- 充电桩 -->
          <el-tab-pane label="充电桩" name="chargingPile">
            <el-card shadow="never">
              <el-form label-width="110px" size="medium">
                <el-form-item label="连接状态">
                  <el-tag :type="connected ? 'success' : (reconnecting ? 'warning' : 'info')" size="small">
                    {{ connected ? '已连接' : (reconnecting ? '自动重连中' : '未连接') }}
                  </el-tag>
                  <el-tag v-if="connected" type="success" size="small" style="margin-left: 8px;">登录认证成功</el-tag>
                  <el-tag v-if="reconnecting" type="warning" size="small" style="margin-left: 8px;">
                    第 {{ reconnectAttempt }}/{{ reconnectMaxAttempts }} 次
                  </el-tag>
                </el-form-item>
                <el-form-item v-if="reconnecting" label="自动重连">
                  <el-alert type="warning" :closable="false" show-icon :title="reconnectMessage" />
                </el-form-item>
                <el-form-item v-if="statusError" label="最近错误">
                  <el-alert type="error" :closable="false" :title="statusError" show-icon />
                </el-form-item>
                <el-form-item label="设备状态">
                  <el-select
                    v-model="chargePointStatus"
                    placeholder="请选择设备状态"
                    style="width: 100%"
                    :disabled="connected || connecting"
                    @change="onChargePointStatusChange"
                  >
                    <el-option
                      v-for="item in chargePointStatusOptions"
                      :key="item.value"
                      :label="item.label"
                      :value="item.value"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="模拟充电">
                  <simulator-telemetry-panel
                    v-if="chargingStates.length"
                    ref="telemetryPanel"
                    :device-code="form.chargePointId"
                    :charging-states="chargingStates"
                  />
                  <div v-else class="simulator-empty-hint">
                    <i class="el-icon-lightning" /> 当前没有进行中的模拟充电，可在平台发起远程/刷卡启充
                  </div>
                </el-form-item>
                <el-form-item>
                  <el-button
                    :type="connected ? 'danger' : 'primary'"
                    :loading="connecting"
                    :disabled="!connected && !simulatorEnabled"
                    @click="toggleConnection"
                  >
                    {{ connected ? '断开' : '连接' }}
                  </el-button>
                </el-form-item>
              </el-form>
            </el-card>
          </el-tab-pane>

          <!-- 动态充电枪 -->
          <el-tab-pane
            v-for="gun in guns"
            :key="'gun-' + gun.gunNumber"
            :label="gunLabel(gun)"
            :name="'gun-' + gun.gunNumber"
          >
            <el-card shadow="never">
              <el-form label-width="110px" size="medium">
                <el-form-item label="枪号">
                  <span>{{ gun.gunNumber }}{{ gun.gunName ? '（' + gun.gunName + '）' : '' }}</span>
                </el-form-item>
                <el-form-item label="枪状态">
                  <el-select
                    v-model="gun.status"
                    placeholder="请选择枪状态"
                    style="width: 100%"
                    @change="onGunStatusChange(gun)"
                  >
                    <el-option
                      v-for="item in gunStatusOptions"
                      :key="item.value"
                      :label="item.label"
                      :value="item.value"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="故障位">
                  <el-select
                    v-model="gun.faultHex"
                    style="width: 100%"
                    :disabled="!connected"
                    @change="setGunFault(gun)"
                  >
                    <el-option
                      v-for="item in faultOptions"
                      :key="item.value"
                      :label="item.label"
                      :value="item.value"
                    />
                  </el-select>
                  <div class="simulator-page__hint">通过 0x13 硬件故障 Bit 位上报，可触发平台设备告警链路</div>
                </el-form-item>
                <el-form-item v-if="chargingForPort(gun.gunNumber)" label="充电遥测">
                  <div class="telemetry-grid telemetry-grid--compact">
                    <div><span>功率</span><b>{{ formatNumber((chargingForPort(gun.gunNumber).powerWatts || 0) / 1000, 2) }} kW</b></div>
                    <div><span>电压</span><b>{{ formatNumber(chargingForPort(gun.gunNumber).outVoltage, 1) }} V</b></div>
                    <div><span>电流</span><b>{{ formatNumber(chargingForPort(gun.gunNumber).outCurrent, 1) }} A</b></div>
                    <div><span>SOC</span><b>{{ chargingForPort(gun.gunNumber).soc || 0 }}%</b></div>
                    <div><span>电量</span><b>{{ formatNumber(chargingForPort(gun.gunNumber).chargingEle, 4) }} kWh</b></div>
                    <div><span>金额</span><b>{{ formatNumber(chargingForPort(gun.gunNumber).money, 2) }} 元</b></div>
                    <div><span>时长</span><b>{{ chargingForPort(gun.gunNumber).chargingDuration || 0 }} 分钟</b></div>
                  </div>
                </el-form-item>
                <el-form-item>
                  <el-button
                    type="primary"
                    :loading="!!gun.loading"
                    :disabled="!connected"
                    @click="statusNotification(gun)"
                  >
                    状态通知
                  </el-button>
                  <el-button
                    :loading="!!gun.controlLoading"
                    :disabled="!connected"
                    @click="togglePlug(gun)"
                  >
                    {{ gun.inserted === false ? '插枪' : '拔枪' }}
                  </el-button>
                  <template v-if="chargingForPort(gun.gunNumber)">
                    <el-button
                      type="warning"
                      :loading="!!gun.controlLoading"
                      :disabled="!connected"
                      @click="controlGun(gun, chargingForPort(gun.gunNumber).paused ? 'resume' : 'pause')"
                    >
                      {{ chargingForPort(gun.gunNumber).paused ? '恢复充电' : '暂停充电' }}
                    </el-button>
                    <el-button
                      type="danger"
                      :loading="!!gun.controlLoading"
                      :disabled="!connected"
                      @click="controlGun(gun, 'stopCharging')"
                    >
                      停止充电
                    </el-button>
                  </template>
                  <el-button
                    :loading="!!gun.controlLoading"
                    :disabled="!connected"
                    @click="controlGun(gun, 'reportError')"
                  >
                    上报错误
                  </el-button>
                </el-form-item>
                <el-form-item label="主动启充">
                  <el-input
                    v-model="cardNo"
                    placeholder="16位十六进制逻辑卡号"
                    maxlength="16"
                    style="width: 220px; margin-right: 8px;"
                  />
                  <el-button
                    type="primary"
                    plain
                    :loading="!!gun.cardLoading"
                    :disabled="!connected || gun.inserted === false || !!chargingForPort(gun.gunNumber)"
                    @click="cardStart(gun)"
                  >
                    模拟刷卡启充
                  </el-button>
                  <span class="simulator-page__hint" style="margin-left: 10px;">设备上行 0x31 申请，平台 0x32 确认后开始充电</span>
                </el-form-item>
                <div class="simulator-page__hint" style="margin-left: 110px; margin-bottom: 12px;">
                  状态通知通过 0x13 报文上报；拔枪后平台远程启机会返回 0x05 未插枪
                </div>
              </el-form>
            </el-card>
          </el-tab-pane>

          <!-- 计费模型与异常场景 -->
          <el-tab-pane label="计费与异常" name="billing">
            <el-card shadow="never">
              <div class="simulator-section-title">计费模型（0x0A）</div>
              <template v-if="billModel">
                <div class="simulator-billing-summary">
                  <span>模型编号：{{ billModel.billCode }}</span>
                  <span>计损比例：{{ billModel.lossRatio == null ? 0 : billModel.lossRatio }}%</span>
                  <span>
                    当前时段：
                    <el-tag size="mini" type="warning">{{ billModel.currentPeriodName }}</el-tag>
                  </span>
                  <span>当前单价：<b>{{ formatNumber(billModel.currentUnitPrice, 4) }}</b> 元/kWh</span>
                </div>
                <el-table :data="billModel.periods || []" size="mini" border style="width: 100%">
                  <el-table-column label="时段" width="92" align="center">
                    <template slot-scope="scope">
                      <el-tag v-if="scope.row.current" size="mini" type="warning">{{ scope.row.name }}</el-tag>
                      <span v-else>{{ scope.row.name }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="电费(元/kWh)" align="right">
                    <template slot-scope="scope">{{ formatNumber(scope.row.elecPrice, 4) }}</template>
                  </el-table-column>
                  <el-table-column label="服务费(元/kWh)" align="right">
                    <template slot-scope="scope">{{ formatNumber(scope.row.servicePrice, 4) }}</template>
                  </el-table-column>
                  <el-table-column label="合计(元/kWh)" align="right">
                    <template slot-scope="scope">
                      <b>{{ formatNumber(scope.row.totalPrice, 4) }}</b>
                    </template>
                  </el-table-column>
                  <el-table-column label="收费时间段" min-width="130">
                    <template slot-scope="scope">
                      <span v-if="scope.row.timeRangesText">{{ scope.row.timeRangesText }}</span>
                      <span v-else-if="scope.row.beginTime || scope.row.endTime">
                        {{ scope.row.beginTime || '-' }} ~ {{ scope.row.endTime || '-' }}
                      </span>
                      <span v-else class="simulator-page__hint">按当前时段</span>
                    </template>
                  </el-table-column>
                </el-table>
                <div v-if="billModel.feePeriods && billModel.feePeriods.length" class="simulator-billing-periods">
                  <el-tag
                    v-for="(period, idx) in billModel.feePeriods"
                    :key="idx"
                    size="mini"
                    :type="period.current ? 'warning' : 'info'"
                  >
                    {{ period.beginTime }}-{{ period.endTime }} {{ period.name }}
                  </el-tag>
                </div>
              </template>
              <el-alert v-else type="info" :closable="false" show-icon title="尚未获取计费模型 0x0A，暂按配置单价计费" />

              <div class="simulator-section-title">最近交易记录（0x3B / 0x40）</div>
              <el-table :data="transactionStatuses" size="mini" border style="width: 100%" empty-text="暂无交易记录，完成一次模拟充电后展示">
                <el-table-column label="订单号 / 时间" min-width="170">
                  <template slot-scope="scope">
                    <div class="simulator-tx-order" :title="scope.row.orderCode">{{ scope.row.orderCode }}</div>
                    <div class="simulator-tx-time">{{ formatTxTime(scope.row.updatedAt) }}</div>
                  </template>
                </el-table-column>
                <el-table-column label="状态" width="80" align="center">
                  <template slot-scope="scope">
                    <el-tag size="mini" :type="txStatusTagType(scope.row.status)">{{ txStatusLabel(scope.row.status) }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="重试" width="64" align="center">
                  <template slot-scope="scope">{{ scope.row.retryCount || 0 }}/{{ scope.row.maxRetries || 0 }}</template>
                </el-table-column>
                <el-table-column label="归集" width="64" align="center">
                  <template slot-scope="scope">{{ scope.row.periodName || '-' }}</template>
                </el-table-column>
                <el-table-column label="电量 / 金额" min-width="116" align="right">
                  <template slot-scope="scope">
                    <div>{{ formatNumber(scope.row.periodEle || scope.row.totalEle, 4) }} kWh</div>
                    <div class="simulator-tx-money">{{ formatNumber(scope.row.periodMoney || scope.row.money, 4) }} 元</div>
                  </template>
                </el-table-column>
                <el-table-column label="停止原因" min-width="118" show-overflow-tooltip>
                  <template slot-scope="scope">{{ stopCauseText(scope.row.causeHex) }}</template>
                </el-table-column>
              </el-table>

              <div class="simulator-section-title">异常场景模拟</div>
              <div class="simulator-scenario-toolbar">
                <span>目标枪：</span>
                <el-select v-model="scenarioPort" size="mini" style="width: 110px">
                  <el-option
                    v-for="gun in guns"
                    :key="'scenario-' + gun.gunNumber"
                    :label="'枪' + gun.gunNumber"
                    :value="gun.gunNumber"
                  />
                </el-select>
                <span class="simulator-page__hint">先连接模拟桩后触发；测试卡需已执行 e2e 种子 SQL（仅本地/测试库）</span>
              </div>
              <div class="simulator-scenario-group">
                <span class="simulator-scenario-group__label">启动失败原因码（刷卡 0x31→0x32）</span>
                <el-button size="mini" :loading="scenarioLoading" @click="scenarioCardStart('00000000E2E00099')">
                  不存在卡（原因1）
                </el-button>
                <el-button size="mini" :loading="scenarioLoading" @click="scenarioCardStart('00000000E2E00002')">
                  冻结卡（原因2）
                </el-button>
                <el-button size="mini" :loading="scenarioLoading" @click="scenarioCardStart('00000000E2E00003')">
                  余额不足卡（原因3）
                </el-button>
                <el-button size="mini" :loading="savingDevice" @click="toggleScenarioDeviceStop">
                  {{ Number(chargePointStatus) === 1 ? '恢复设备可用（原因5）' : '设为桩停用（原因5）' }}
                </el-button>
              </div>
              <div class="simulator-scenario-group">
                <span class="simulator-scenario-group__label">充电与结算异常</span>
                <el-button size="mini" type="warning" plain :loading="scenarioLoading" :disabled="!connected" @click="runScenarioControl('reportError')">
                  上报 0x1B 错误
                </el-button>
                <el-button size="mini" type="warning" plain :loading="scenarioLoading" :disabled="!connected" @click="runScenarioControl('simulateTxReject')">
                  模拟 0x40 拒绝并重试
                </el-button>
                <el-button size="mini" type="danger" plain :loading="scenarioLoading" :disabled="!connected" @click="runScenarioControl('simulateDisconnect')">
                  模拟断链并自动重连
                </el-button>
              </div>
              <div class="simulator-scenario-group">
                <span class="simulator-scenario-group__label">远程启机 0x33 失败原因</span>
                <el-select v-model="scenarioRemoteFailCause" size="mini" style="width: 150px">
                  <el-option label="01 设备编号不匹配" value="01" />
                  <el-option label="02 枪已在充电" value="02" />
                  <el-option label="03 设备故障" value="03" />
                  <el-option label="04 设备离线/不可用" value="04" />
                  <el-option label="05 未插枪" value="05" />
                </el-select>
                <el-button
                  size="mini"
                  type="primary"
                  plain
                  :loading="scenarioLoading"
                  :disabled="!connected"
                  @click="runScenarioControl('setNextRemoteStartFailCause', { cause: scenarioRemoteFailCause })"
                >
                  设置下一次远程启机失败
                </el-button>
                <span class="simulator-page__hint">设置后下一次平台远程启机（startPort）返回 0x33 失败原因，只生效一次</span>
              </div>
              <div class="simulator-page__hint">
                说明：0x40 拒绝针对最近一笔交易记录重发 0x3B（按重试策略多次重试）；断链会关闭当前 TCP 连接并触发自动重连；桩停用通过设备状态更新实现，验证后请恢复。
              </div>
            </el-card>
          </el-tab-pane>
        </el-tabs>
      </el-col>

      <!-- 交互日志 -->
      <el-col :xs="24" :lg="10">
        <simulator-log-panel :logs="logs" :device-code="form.chargePointId" @clear="clearLogs" />
      </el-col>
    </el-row>
  </div>
</template>

<script>
import {
  saveOrUpdate,
  listDeviceTypeSelectOptions,
  findDeviceInfoById
} from '@/api/device/deviceList.js'
import {
  connect,
  disconnect,
  connectStatus,
  trigger,
  syncGunStatus,
  controlSimulator,
  saveSimulatorConfig,
  resetSimulatorConfig,
  cardStartSimulator
} from '@/api/device/chargingPileSimulator.js'
import { parseTime } from '@/utils/index'
import {
  buildGunsByCount,
  mergeGunList,
  parseYkcCommand,
  parseRemarksText,
  decodeYkcMessage,
  extractOrderCode,
  extractSimulatorConfigFromStatus,
  getSimulatorConfigTemplate,
  SIMULATOR_CONFIG_TEMPLATES,
  describeStopCause
} from './chargingPileSimulatorHelpers'
import SimulatorLogPanel from './components/SimulatorLogPanel.vue'
import SimulatorTelemetryPanel from './components/SimulatorTelemetryPanel.vue'
import Stomp from 'stompjs'
import SockJS from 'sockjs-client'

const DEVICE_CODE_REGEX = /^\d{14}$/
const DEFAULT_SERVER = process.env.VUE_APP_SIMULATOR_SERVER || '127.0.0.1:5003'
const LOG_STORAGE_PREFIX = 'chargingPileSimulatorLogs:'
const PERSIST_LOG_LIMIT = 300

export default {
  name: 'ChargingPileSimulator',
  components: {
    SimulatorLogPanel,
    SimulatorTelemetryPanel
  },
  data() {
    return {
      activeTab: 'connection',
      connected: false,
      connecting: false,
      savingDevice: false,
      savingConfig: false,
      resettingConfig: false,
      reconnecting: false,
      reconnectAttempt: 0,
      reconnectMaxAttempts: 0,
      nextReconnectTime: null,
      statusLoading: false,
      statusError: '',
      simulatorEnabled: true,
      simulatorDisabledReason: '',
      deviceDirty: false,
      deviceExists: false,
      deviceIdFromRoute: '',
      savedOnce: false,
      simParamsDirty: false,
      chargingStates: [],
      billModel: null,
      transactionStatuses: [],
      scenarioPort: 1,
      scenarioRemoteFailCause: '04',
      scenarioLoading: false,
      stickyTop: 0,
      configTemplates: SIMULATOR_CONFIG_TEMPLATES,
      selectedConfigTemplate: 'demo',
      copySourceCode: '',
      copyingConfig: false,
      cardNo: '00000000E2E00001',
      faultOptions: [
        { label: '无故障', value: '0000' },
        { label: '急停按钮动作故障', value: '0001' },
        { label: '无可用整流模块', value: '0002' },
        { label: '出风口温度过高', value: '0004' },
        { label: '交流防雷故障', value: '0008' },
        { label: 'DC20通信中断', value: '0010' },
        { label: 'FC08通信中断', value: '0020' },
        { label: '电度表通信中断', value: '0040' },
        { label: '读卡器通信中断', value: '0080' },
        { label: 'RC10通信中断', value: '0100' },
        { label: '风扇调速板故障', value: '0200' },
        { label: '直流熔断器故障', value: '0400' },
        { label: '高压接触器故障', value: '0800' },
        { label: '门打开', value: '1000' }
      ],
      simParams: {
        simulatedPowerKw: 7,
        batteryCapacityKwh: 20,
        initialSoc: 30,
        targetSoc: 100,
        unitPrice: 1.00
      },
      form: {
        chargePointServer: DEFAULT_SERVER,
        chargePointId: '',
        chargePointModel: 1,
        chargingPointTypeId: '',
        chargePointVersion: 1.6,
        firmwareVersion: 'J1.9M107',
        chargePointAvailability: 'Operative'
      },
      chargePointStatus: 0,
      chargePointModelOptions: [
        { label: '直流电', value: 1 },
        { label: '交流电', value: 0 }
      ],
      chargePointStatusOptions: [
        { label: '可用', value: 0 },
        { label: '不可用', value: 1 },
        { label: '故障', value: 2 }
      ],
      gunStatusOptions: [
        { label: '空闲', value: 0 },
        { label: '充电中', value: 1 },
        { label: '不可用', value: 2 },
        { label: '故障', value: 3 }
      ],
      chargingPointModels: [],
      guns: [],
      logs: [],
      maxLogs: 2000
    }
  },
  computed: {
    faultGunCount() {
      if (!Array.isArray(this.guns)) {
        return 0
      }
      return this.guns.filter(gun => gun && (
        (gun.faultHex && String(gun.faultHex) !== '0000') || Number(gun.status) === 3
      )).length
    },
    currentTemplateDescription() {
      const tpl = this.configTemplates.find(item => item.value === this.selectedConfigTemplate)
      return tpl ? tpl.description : '选择模板后可一键填入并保存模拟参数'
    },
    reconnectMessage() {
      const total = this.reconnectMaxAttempts || 0
      let message = '连接已断开，正在自动重连'
      if (total > 0) {
        message += '（第 ' + this.reconnectAttempt + '/' + total + ' 次）'
      }
      if (this.nextReconnectTime) {
        message += '，下次重试 ' + this.formatClock(this.nextReconnectTime)
      }
      return message
    },
    logCommandOptions() {
      const map = {}
      this.logs.forEach(item => {
        if (item && item.commandCode) {
          map[item.commandCode] = {
            code: item.commandCode,
            name: item.commandName || ('指令 0x' + item.commandCode)
          }
        }
      })
      return Object.keys(map).sort().map(code => map[code])
    }
  },
  watch: {
    activeTab(val) {
      if (val === 'chargingPile') {
        this.$nextTick(() => {
          const panel = this.$refs.telemetryPanel
          if (panel && typeof panel.resizeChart === 'function') {
            panel.resizeChart()
          }
        })
      }
    }
  },
  created() {
    this._pageDestroyed = false
    this._statusTimer = null
    this._wsReconnectTimer = null
    this._wsReconnectAttempts = 0
    this._wsConnecting = false
    this._stompClient = null
    this._subscription = null
    this._subscribedDeviceCode = ''

    this.deviceIdFromRoute = this.$route.query.id ? String(this.$route.query.id) : ''
    const routeDeviceCode = this.$route.query.deviceCode ? String(this.$route.query.deviceCode).trim() : ''
    if (routeDeviceCode) {
      this.form.chargePointId = routeDeviceCode
    }
    this.applyGuns([])
    if (routeDeviceCode) {
      this.loadPersistedLogs(routeDeviceCode)
    }
    this.getDeviceTypeModels()
    this.loadDeviceInfo()
    this.getConnectStatus()
    this.initStatusPolling()
    this.stompConnection()
  },
  mounted() {
    this.setupStickyStatusBar()
  },
  activated() {
    this.setupStickyStatusBar()
  },
  deactivated() {
    this.teardownStickyStatusBar()
  },
  beforeDestroy() {
    this.teardownStickyStatusBar()
    this._pageDestroyed = true
    if (this._statusTimer) {
      clearInterval(this._statusTimer)
      this._statusTimer = null
    }
    if (this._wsReconnectTimer) {
      clearTimeout(this._wsReconnectTimer)
      this._wsReconnectTimer = null
    }
    if (this._persistTimer) {
      clearTimeout(this._persistTimer)
      this._persistTimer = null
    }
    this.flushPersistLogs()
    this.stompDisconnect()
  },
  methods: {
    gunLabel(gun) {
      return gun.gunName ? `充电枪${gun.gunNumber}·${gun.gunName}` : `充电枪${gun.gunNumber}`
    },
    setupStickyStatusBar() {
      this.$nextTick(() => {
        const page = this.$el
        if (!page || !page.closest) {
          return
        }
        const appMain = page.closest('.app-main')
        if (appMain && !this._stickyAppMain) {
          this._stickyAppMain = appMain
          this._stickyOriginalOverflow = appMain.style.overflow
          // AppMain 默认 overflow:hidden 会让 position:sticky 失效，进入本页时临时放开
          appMain.style.overflow = 'visible'
        }
        this.updateStickyTop()
        if (!this._stickyResizeHandler) {
          this._stickyResizeHandler = () => this.updateStickyTop()
          window.addEventListener('resize', this._stickyResizeHandler)
        }
        if (!this._unwatchFixedHeader && this.$store && this.$store.watch) {
          this._unwatchFixedHeader = this.$store.watch(
            state => state.settings && state.settings.fixedHeader,
            () => {
              this.$nextTick(() => {
                this.updateStickyTop()
              })
            }
          )
        }
      })
    },
    updateStickyTop() {
      const header = document.querySelector('.fixed-header')
      const height = header ? Math.ceil(header.getBoundingClientRect().height) : 0
      this.stickyTop = height > 0 ? height : 0
    },
    teardownStickyStatusBar() {
      if (this._stickyAppMain) {
        this._stickyAppMain.style.overflow = this._stickyOriginalOverflow || ''
        this._stickyAppMain = null
        this._stickyOriginalOverflow = ''
      }
      if (this._stickyResizeHandler) {
        window.removeEventListener('resize', this._stickyResizeHandler)
        this._stickyResizeHandler = null
      }
      if (this._unwatchFixedHeader) {
        this._unwatchFixedHeader()
        this._unwatchFixedHeader = null
      }
    },
    deviceCode() {
      return (this.form.chargePointId || '').trim()
    },
    goSimulatorList() {
      this.$router.push({ name: 'simulatorDeviceList' })
    },
    onApplyConfigTemplate(save) {
      const config = getSimulatorConfigTemplate(this.selectedConfigTemplate)
      if (!config) {
        this.$message.warning('请选择配置模板')
        return
      }
      this.applySimConfigMap(config)
      this.simParamsDirty = true
      if (save) {
        this.onSaveDefaultConfig()
      } else {
        this.$message.success('已应用模板，点击“保存为默认配置”生效')
      }
    },
    onCopyConfigFromDevice() {
      if (this.copyingConfig) {
        return
      }
      const source = (this.copySourceCode || '').trim()
      if (!DEVICE_CODE_REGEX.test(source)) {
        this.$message.error('源设备号必须为 14 位数字')
        return
      }
      if (source === this.deviceCode()) {
        this.$message.error('源设备不能是当前设备')
        return
      }
      this.copyingConfig = true
      connectStatus(source).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '读取源设备配置失败')
          return
        }
        const config = extractSimulatorConfigFromStatus(res.data)
        if (!config) {
          this.$message.warning('源设备尚未保存模拟配置，无法复制')
          return
        }
        this.applySimConfigMap(config)
        this.simParamsDirty = true
        this.$message.success('已复制设备 ' + source + ' 的模拟配置，点击“保存为默认配置”生效')
      }).catch(() => {}).finally(() => {
        this.copyingConfig = false
      })
    },
    logsStorageKey(code) {
      return LOG_STORAGE_PREFIX + code
    },
    loadPersistedLogs(code) {
      if (!code || !DEVICE_CODE_REGEX.test(code) || !window.localStorage) {
        return
      }
      const key = this.logsStorageKey(code)
      if (this._logStoreKey === key) {
        return
      }
      this._logStoreKey = key
      try {
        const raw = window.localStorage.getItem(key)
        if (!raw || this.logs.length) {
          return
        }
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed)) {
          return
        }
        const restored = parsed.filter(item => item && typeof item === 'object').map(item => {
          if (!item.orderCode) {
            const orderCode = extractOrderCode(item)
            if (orderCode) {
              item.orderCode = orderCode
            }
          }
          return item
        }).slice(-this.maxLogs)
        if (restored.length) {
          this.logs = restored
        }
      } catch (e) {
        // 本地缓存损坏时忽略，不影响实时日志
      }
    },
    persistLogs() {
      if (this._persistTimer) {
        clearTimeout(this._persistTimer)
      }
      this._persistTimer = setTimeout(() => {
        this._persistTimer = null
        this.flushPersistLogs()
      }, 400)
    },
    flushPersistLogs() {
      const code = this.deviceCode()
      if (!code || !DEVICE_CODE_REGEX.test(code) || !window.localStorage) {
        return
      }
      const key = this.logsStorageKey(code)
      try {
        if (!this.logs.length) {
          window.localStorage.removeItem(key)
          return
        }
        window.localStorage.setItem(key, JSON.stringify(this.logs.slice(-PERSIST_LOG_LIMIT)))
      } catch (e) {
        try {
          window.localStorage.setItem(key, JSON.stringify(this.logs.slice(-100)))
        } catch (e2) {
          // 超出 localStorage 配额时放弃持久化
        }
      }
    },
    formatClock(epochMillis) {
      if (!epochMillis) {
        return ''
      }
      const date = new Date(Number(epochMillis))
      if (isNaN(date.getTime())) {
        return ''
      }
      return date.toTimeString().slice(0, 8)
    },
    formatNumber(value, digits) {
      const num = Number(value || 0)
      return isNaN(num) ? '0' : num.toFixed(digits)
    },
    formatPowerKw(watts) {
      const num = Number(watts || 0)
      return isNaN(num) ? '0.00' : (num / 1000).toFixed(2)
    },
    chargingForPort(port) {
      if (!Array.isArray(this.chargingStates)) {
        return null
      }
      for (let i = 0; i < this.chargingStates.length; i++) {
        if (Number(this.chargingStates[i].port) === Number(port)) {
          return this.chargingStates[i]
        }
      }
      return null
    },
    validateSimParams() {
      const powerKw = Number(this.simParams.simulatedPowerKw)
      if (isNaN(powerKw) || powerKw < 1 || powerKw > 500) {
        this.$message.error('模拟功率需在 1~500 kW 之间')
        return false
      }
      const battery = Number(this.simParams.batteryCapacityKwh)
      if (isNaN(battery) || battery < 1 || battery > 1000) {
        this.$message.error('模拟电池容量需在 1~1000 kWh 之间')
        return false
      }
      const soc = Number(this.simParams.initialSoc)
      if (isNaN(soc) || soc < 0 || soc > 99) {
        this.$message.error('模拟初始 SOC 需在 0~99% 之间')
        return false
      }
      const targetSoc = Number(this.simParams.targetSoc)
      if (isNaN(targetSoc) || targetSoc < 1 || targetSoc > 100) {
        this.$message.error('模拟目标 SOC 需在 1~100% 之间')
        return false
      }
      if (targetSoc <= soc) {
        this.$message.error('模拟目标 SOC 需大于初始 SOC')
        return false
      }
      const price = Number(this.simParams.unitPrice)
      if (isNaN(price) || price < 0 || price > 100) {
        this.$message.error('模拟单价需在 0~100 元/kWh 之间')
        return false
      }
      return true
    },
    buildSimParamsPayload() {
      return {
        simulatedPowerWatts: Math.round(Number(this.simParams.simulatedPowerKw) * 1000),
        batteryCapacityKwh: Math.round(Number(this.simParams.batteryCapacityKwh)),
        initialSoc: Math.round(Number(this.simParams.initialSoc)),
        targetSoc: Math.round(Number(this.simParams.targetSoc)),
        unitPrice: Number(this.simParams.unitPrice)
      }
    },
    validateForm() {
      const code = this.deviceCode()
      if (!DEVICE_CODE_REGEX.test(code)) {
        this.$message.error('设备号必须为 14 位数字')
        return false
      }
      if (this.form.chargingPointTypeId === '' || this.form.chargingPointTypeId === undefined || this.form.chargingPointTypeId === null) {
        this.$message.error('请选择设备类型')
        return false
      }
      const firmware = (this.form.firmwareVersion || '').trim()
      if (!firmware || firmware.length > 8) {
        this.$message.error('固件版本不能为空且不超过 8 个字符')
        return false
      }
      const server = (this.form.chargePointServer || '').trim().replace(/^tcp:\/\//i, '')
      if (!/^[^\s:]+:\d+$/.test(server)) {
        this.$message.error('连接地址格式应为 ip:port')
        return false
      }
      return true
    },
    loadDeviceInfo() {
      if (!this.deviceIdFromRoute) {
        return
      }
      findDeviceInfoById({ deviceId: this.deviceIdFromRoute }).then(res => {
        if (res.code !== 200 || !res.data) {
          return
        }
        const device = res.data
        this.deviceExists = true
        if (device.deviceCode) {
          this.form.chargePointId = device.deviceCode
          this.loadPersistedLogs(device.deviceCode)
        }
        if (device.deviceTypeId) {
          this.form.chargingPointTypeId = String(device.deviceTypeId)
        }
        if (device.deviceVersion) {
          this.form.firmwareVersion = device.deviceVersion
        }
        if (device.operationState !== undefined && device.operationState !== null) {
          this.chargePointStatus = device.operationState
        }
        this.deviceDirty = false
        this.getDeviceTypeModels()
      }).catch(() => {})
    },
    getDeviceTypeModels() {
      listDeviceTypeSelectOptions({
        ruleId: 2,
        electricOut: this.form.chargePointModel
      }).then(res => {
        if (res.code === 200) {
          this.chargingPointModels = res.data || []
          const exists = this.chargingPointModels.some(item => (item.deviceTypeId + '') === (this.form.chargingPointTypeId + ''))
          if (!exists && this.deviceDirty) {
            this.form.chargingPointTypeId = ''
          }
        } else {
          this.$message.error(res.msg || '获取设备类型失败')
        }
      }).catch(() => {})
    },
    changeType() {
      this.form.chargingPointTypeId = ''
      this.deviceDirty = true
      this.guns = buildGunsByCount(2, [], false)
      this.getDeviceTypeModels()
    },
    onDeviceTypeChange() {
      this.deviceDirty = true
      const selected = this.chargingPointModels.find(item =>
        String(item.deviceTypeId) === String(this.form.chargingPointTypeId))
      const count = selected && Number(selected.portCount) > 0 ? Number(selected.portCount) : 2
      this.guns = buildGunsByCount(count, this.guns, true)
    },
    onChargePointStatusChange() {
      this.deviceDirty = true
    },
    onGunStatusChange(gun) {
      gun.dirty = true
    },
    applyGuns(list) {
      const merged = mergeGunList(list, this.guns)
      if (merged) {
        this.guns = merged
      } else if (!this.guns.length) {
        // 未保存的新设备默认展示 2 把枪，保存后由后端按设备类型枪数返回
        this.guns = buildGunsByCount(2, [], false)
      }
      const exists = this.guns.some(gun => Number(gun.gunNumber) === Number(this.scenarioPort))
      if (!exists && this.guns.length) {
        this.scenarioPort = this.guns[0].gunNumber
      }
    },
    applySimParamsFromStatus(data) {
      if (!data) {
        return
      }
      // 在线/已连接时优先当前会话参数；离线且无会话参数时读取按设备保存的默认配置
      const hasSessionParams = data.simulatedPowerWatts !== undefined && data.simulatedPowerWatts !== null
      const source = hasSessionParams
        ? {
          simulatedPowerWatts: data.simulatedPowerWatts,
          batteryCapacityKwh: data.batteryCapacityKwh,
          initialSoc: data.initialSoc,
          targetSoc: data.targetSoc,
          unitPrice: data.configuredUnitPrice
        }
        : (data.savedConfig || null)
      if (!source) {
        return
      }
      this.applySimConfigMap(source)
    },
    applySimConfigMap(config) {
      if (!config) {
        return
      }
      if (config.simulatedPowerWatts !== undefined && config.simulatedPowerWatts !== null) {
        this.simParams.simulatedPowerKw = Number((Number(config.simulatedPowerWatts) / 1000).toFixed(2))
      } else if (config.simulatedPowerKw !== undefined && config.simulatedPowerKw !== null) {
        this.simParams.simulatedPowerKw = Number(config.simulatedPowerKw)
      }
      if (config.batteryCapacityKwh !== undefined && config.batteryCapacityKwh !== null) {
        this.simParams.batteryCapacityKwh = Number(config.batteryCapacityKwh)
      }
      if (config.initialSoc !== undefined && config.initialSoc !== null) {
        this.simParams.initialSoc = Number(config.initialSoc)
      }
      if (config.targetSoc !== undefined && config.targetSoc !== null) {
        this.simParams.targetSoc = Number(config.targetSoc)
      }
      if (config.unitPrice !== undefined && config.unitPrice !== null) {
        this.simParams.unitPrice = Number(config.unitPrice)
      } else if (config.configuredUnitPrice !== undefined && config.configuredUnitPrice !== null) {
        this.simParams.unitPrice = Number(config.configuredUnitPrice)
      }
    },
    onSaveDefaultConfig() {
      if (this.savingConfig) {
        return
      }
      if (!this.validateSimParams()) {
        return
      }
      const code = this.deviceCode()
      if (!DEVICE_CODE_REGEX.test(code)) {
        this.$message.error('设备号必须为 14 位数字')
        return
      }
      this.savingConfig = true
      saveSimulatorConfig({
        chargePointId: code,
        ...this.buildSimParamsPayload()
      }).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '保存默认配置失败')
          return
        }
        if (res.data) {
          this.applySimConfigMap(res.data)
        }
        this.simParamsDirty = false
        this.$message.success(res.msg || '已保存默认配置')
      }).catch(() => {}).finally(() => {
        this.savingConfig = false
      })
    },
    onResetDefaultConfig() {
      if (this.resettingConfig) {
        return
      }
      const code = this.deviceCode()
      if (!DEVICE_CODE_REGEX.test(code)) {
        this.$message.error('设备号必须为 14 位数字')
        return
      }
      this.$confirm('确认恢复该设备的默认模拟配置吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.resettingConfig = true
        resetSimulatorConfig({ chargePointId: code }).then(res => {
          if (res.code !== 200) {
            this.$message.error(res.msg || '恢复默认配置失败')
            return
          }
          if (res.data) {
            this.applySimConfigMap(res.data)
          }
          this.simParamsDirty = false
          this.$message.success(res.msg || '已恢复默认配置')
        }).catch(() => {}).finally(() => {
          this.resettingConfig = false
        })
      }).catch(() => {})
    },
    refreshGunsFromServer(code) {
      return connectStatus(code).then(res => {
        if (this.deviceCode() !== code) {
          return
        }
        if (res.code === 200 && res.data && Array.isArray(res.data.guns)) {
          this.applyGuns(res.data.guns)
        }
      }).catch(() => {})
    },
    getConnectStatus() {
      const code = this.deviceCode()
      if (!DEVICE_CODE_REGEX.test(code)) {
        return
      }
      connectStatus(code).then(res => {
        if (this.deviceCode() !== code) {
          return
        }
        if (res.code !== 200) {
          this.statusError = res.msg || '获取连接状态失败'
          return
        }
        this.applyStatusData(res.data)
      }).catch(() => {
        // HTTP 兜底轮询失败保持静默（优先依赖 WebSocket 状态推送）
      })
    },
    applyStatusData(data) {
      const code = this.deviceCode()
      if (data && data.deviceCode && data.deviceCode !== code) {
        return
      }
      if (!data) {
        this.connected = false
        this.simulatorEnabled = true
        this.simulatorDisabledReason = ''
        this.reconnecting = false
        this.reconnectAttempt = 0
        this.reconnectMaxAttempts = 0
        this.nextReconnectTime = null
        this.statusError = ''
        this.updateChargingStates([])
        this.billModel = null
        this.transactionStatuses = []
        this.applyGuns([])
        return
      }
      this.deviceExists = true
      if (data.simulatorEnabled !== undefined && data.simulatorEnabled !== null) {
        this.simulatorEnabled = !!data.simulatorEnabled
      }
      this.simulatorDisabledReason = data.simulatorDisabledReason || ''
      this.connected = !!data.connectStatus
      this.statusError = data.lastError || ''
      this.reconnecting = !!data.reconnecting
      this.reconnectAttempt = data.reconnectAttempt || 0
      this.reconnectMaxAttempts = data.reconnectMaxAttempts || 0
      this.nextReconnectTime = data.nextReconnectTime || null
      this.updateChargingStates(Array.isArray(data.chargingStates) ? data.chargingStates : [])
      this.billModel = data.billModel || null
      this.transactionStatuses = Array.isArray(data.transactionStatuses) ? data.transactionStatuses : []
      if (!this.simParamsDirty) {
        this.applySimParamsFromStatus(data)
      }
      if (this.connected || !this.deviceDirty) {
        if (data.chargePointServer) {
          this.form.chargePointServer = data.chargePointServer
        }
        if (data.chargePointModel !== undefined && data.chargePointModel !== null && data.chargePointModel !== '') {
          const model = parseInt(data.chargePointModel, 10)
          if (!isNaN(model)) {
            this.form.chargePointModel = model
          }
        }
        if (data.firmwareVersion) {
          this.form.firmwareVersion = data.firmwareVersion
        }
        if (data.chargePointVersion) {
          this.form.chargePointVersion = data.chargePointVersion
        }
        if (data.deviceTypeId !== undefined && data.deviceTypeId !== null) {
          this.form.chargingPointTypeId = String(data.deviceTypeId)
        }
        if (data.chargePointStatus !== undefined && data.chargePointStatus !== null) {
          this.chargePointStatus = data.chargePointStatus
        }
      }
      this.applyGuns(data.guns)
    },
    initStatusPolling() {
      if (this._statusTimer) {
        clearInterval(this._statusTimer)
      }
      // WebSocket 已推送实时状态，HTTP 轮询仅作断线兜底
      this._statusTimer = setInterval(() => {
        if (!this._pageDestroyed) {
          this.getConnectStatus()
        }
      }, 30000)
    },
    onSaveDevice() {
      if (this.savingDevice) {
        return Promise.resolve(false)
      }
      if (!this.validateForm()) {
        return Promise.resolve(false)
      }
      this.savingDevice = true
      const code = this.deviceCode()
      return saveOrUpdate({
        ruleId: 2,
        deviceCode: code,
        deviceTypeId: this.form.chargingPointTypeId,
        deviceVersion: this.form.firmwareVersion,
        operationState: this.chargePointStatus,
        devicePurpose: 'VIRTUAL_CONNECTION'
      }).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '保存失败')
          return false
        }
        // 保存后按后端实际枪数刷新枪列表，避免设备类型切换后携带越界枪号
        return this.refreshGunsFromServer(code).then(() => {
          const gunsPayload = this.guns.map(gun => ({ gunNumber: gun.gunNumber, status: gun.status }))
          if (!gunsPayload.length) {
            return true
          }
          return syncGunStatus({ chargePointId: code, guns: gunsPayload }).then(gunRes => {
            if (gunRes.code !== 200) {
              this.$message.error(gunRes.msg || '枪口状态同步失败')
              return false
            }
            return true
          })
        })
      }).then(saved => {
        if (saved) {
          this.deviceDirty = false
          this.deviceExists = true
          this.savedOnce = true
          this.guns.forEach(gun => { gun.dirty = false })
          this.$message.success('保存成功')
        }
        return saved
      }).catch(err => {
        this.$message.error((err && err.message) || '保存失败')
        return false
      }).finally(() => {
        this.savingDevice = false
      })
    },
    toggleConnection() {
      if (this.connected) {
        this.$confirm('确认要断开模拟器连接吗？断开后将无法继续使用该模拟器！', '警告', {
          confirmButtonText: '是',
          cancelButtonText: '否',
          type: 'warning'
        }).then(() => {
          this.disconnectDevice()
        }).catch(() => {})
        return
      }
      this.connectDevice()
    },
    connectDevice() {
      if (this.connecting) {
        return
      }
      if (!this.simulatorEnabled) {
        const reason = this.simulatorDisabledReason || '模拟器当前不可用'
        this.statusError = reason
        this.$message.error(reason)
        return
      }
      if (!this.validateForm() || !this.validateSimParams()) {
        return
      }
      this.connecting = true
      const needSave = !this.deviceExists || this.deviceDirty
      const prepare = needSave ? this.onSaveDevice() : Promise.resolve(true)
      prepare.then(saved => {
        if (!saved) {
          return Promise.reject(new Error('请先完成设备信息保存'))
        }
        const code = this.deviceCode()
        const simPayload = this.buildSimParamsPayload()
        return connect({
          chargePointServer: (this.form.chargePointServer || '').trim().replace(/^tcp:\/\//i, ''),
          chargePointId: code,
          chargePointModel: this.form.chargePointModel,
          chargePointVersion: this.form.chargePointVersion,
          firmwareVersion: (this.form.firmwareVersion || '').trim(),
          chargePointAvailability: this.form.chargePointAvailability,
          chargePointStatus: this.chargePointStatus,
          simulatedPowerWatts: simPayload.simulatedPowerWatts,
          batteryCapacityKwh: simPayload.batteryCapacityKwh,
          initialSoc: simPayload.initialSoc,
          targetSoc: simPayload.targetSoc,
          unitPrice: simPayload.unitPrice
        }).then(res => {
          if (res.code !== 200) {
            this.statusError = res.msg || '连接失败'
            this.$message.error(this.statusError)
            return
          }
          this.connected = true
          this.reconnecting = false
          this.nextReconnectTime = null
          this.statusError = ''
          this.simParamsDirty = false
          this.$message.success(res.msg || '连接成功')
          if (res.data) {
            this.applySimParamsFromStatus(res.data)
            this.updateChargingStates(Array.isArray(res.data.chargingStates) ? res.data.chargingStates : [])
            this.applyGuns(res.data.guns)
          }
          this.subscribeCurrentDevice()
        })
      }).catch(err => {
        if (err && err.message && err.message !== '请先完成设备信息保存') {
          this.statusError = err.message
        }
      }).finally(() => {
        this.connecting = false
      })
    },
    disconnectDevice() {
      const data = { chargePointId: this.deviceCode() }
      disconnect(data).then(res => {
        if (res.code === 200) {
          this.connected = false
          this.statusError = ''
          this.$message.success(res.msg || '断开成功')
          this.getConnectStatus()
        } else {
          this.$message.error(res.msg || '断开失败')
        }
      }).catch(() => {})
    },
    updateChargingStates(list) {
      this.chargingStates = Array.isArray(list) ? list : []
    },
    togglePlug(gun) {
      const action = gun.inserted === false ? 'plug' : 'unplug'
      this.controlGun(gun, action)
    },
    setGunFault(gun) {
      const faultHex = gun.faultHex || '0000'
      this.controlGun(gun, 'setFault', { faultHex }, () => this.getConnectStatus())
    },
    controlGun(gun, action, extra, onError) {
      if (!this.connected) {
        this.$message.error('请先建立连接')
        if (onError) {
          onError()
        }
        return
      }
      if (!gun || gun.controlLoading) {
        return
      }
      gun.controlLoading = true
      controlSimulator({
        chargePointId: this.deviceCode(),
        connector: gun.gunNumber,
        action,
        ...(extra || {})
      }).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '控制失败')
          if (onError) {
            onError()
          }
          return
        }
        this.$message.success(res.msg || '操作成功')
        this.getConnectStatus()
      }).catch(() => {
        if (onError) {
          onError()
        }
      }).finally(() => {
        gun.controlLoading = false
      })
    },
    cardStart(gun) {
      this.doCardStart(gun, this.cardNo, false)
    },
    doCardStart(gun, rawCardNo, scenarioMode) {
      if (!this.connected) {
        this.$message.error('请先建立连接')
        return
      }
      if (!gun) {
        this.$message.error('请选择充电枪')
        return
      }
      if (scenarioMode && this.scenarioLoading) {
        return
      }
      if (!scenarioMode && gun.cardLoading) {
        return
      }
      const cardNo = String(rawCardNo || '').trim().toUpperCase()
      if (!/^[0-9A-F]{16}$/.test(cardNo)) {
        this.$message.error('卡号必须为 16 位十六进制字符')
        return
      }
      if (scenarioMode) {
        this.scenarioLoading = true
      } else {
        gun.cardLoading = true
      }
      cardStartSimulator({
        chargePointId: this.deviceCode(),
        connector: gun.gunNumber,
        startType: 1,
        cardNo
      }).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '刷卡启充失败')
          return
        }
        this.$message.success(res.msg || '刷卡启充成功')
        this.getConnectStatus()
      }).catch(err => {
        if (err && err.message) {
          this.$message.error(err.message)
        }
      }).finally(() => {
        if (scenarioMode) {
          this.scenarioLoading = false
        } else {
          gun.cardLoading = false
        }
      })
    },
    scenarioGun() {
      if (!Array.isArray(this.guns) || !this.guns.length) {
        return null
      }
      return this.guns.find(gun => Number(gun.gunNumber) === Number(this.scenarioPort)) || this.guns[0]
    },
    scenarioCardStart(cardNo) {
      this.doCardStart(this.scenarioGun(), cardNo, true)
    },
    runScenarioControl(action, extra) {
      if (!this.connected) {
        this.$message.error('请先建立连接')
        return
      }
      if (this.scenarioLoading) {
        return
      }
      this.scenarioLoading = true
      controlSimulator({
        chargePointId: this.deviceCode(),
        connector: this.scenarioPort,
        action,
        ...(extra || {})
      }).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '场景触发失败')
          return
        }
        this.$message.success(res.msg || '场景已触发')
        this.getConnectStatus()
      }).catch(err => {
        if (err && err.message) {
          this.$message.error(err.message)
        }
      }).finally(() => {
        this.scenarioLoading = false
      })
    },
    toggleScenarioDeviceStop() {
      if (!DEVICE_CODE_REGEX.test(this.deviceCode())) {
        this.$message.error('设备号必须为 14 位数字')
        return
      }
      if (this.savingDevice) {
        return
      }
      const nextState = Number(this.chargePointStatus) === 1 ? 0 : 1
      this.savingDevice = true
      saveOrUpdate({
        ruleId: 2,
        deviceCode: this.deviceCode(),
        deviceTypeId: this.form.chargingPointTypeId,
        deviceVersion: this.form.firmwareVersion,
        operationState: nextState,
        devicePurpose: 'VIRTUAL_CONNECTION'
      }).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '更新设备状态失败')
          return
        }
        this.chargePointStatus = nextState
        this.deviceDirty = false
        this.$message.success(nextState === 1
          ? '设备已设为停用状态，刷卡启动将返回“桩停用”；验证后请恢复可用'
          : '设备已恢复可用状态')
      }).catch(() => {}).finally(() => {
        this.savingDevice = false
      })
    },
    txStatusLabel(status) {
      const map = {
        pending: '待确认',
        retrying: '重试中',
        confirmed: '已确认',
        failed: '最终失败'
      }
      return map[status] || status || '-'
    },
    txStatusTagType(status) {
      const map = {
        pending: 'info',
        retrying: 'warning',
        confirmed: 'success',
        failed: 'danger'
      }
      return map[status] || 'info'
    },
    formatTxTime(epoch) {
      if (!epoch) {
        return '-'
      }
      const date = new Date(Number(epoch))
      if (isNaN(date.getTime())) {
        return '-'
      }
      const pad = num => String(num).padStart(2, '0')
      return pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds())
    },
    stopCauseText(causeHex) {
      return describeStopCause(causeHex)
    },
    statusNotification(gun) {
      if (!this.connected) {
        this.$message.error('请先建立连接')
        return
      }
      if (gun.loading) {
        return
      }
      gun.loading = true
      const code = this.deviceCode()
      trigger({
        chargePointId: code,
        connector: gun.gunNumber,
        status: gun.status,
        triggerType: 'Monitor'
      }).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '状态通知失败')
          return Promise.reject(new Error(res.msg || '状态通知失败'))
        }
        return syncGunStatus({
          chargePointId: code,
          guns: [{ gunNumber: gun.gunNumber, status: gun.status }]
        }).then(syncRes => {
          if (syncRes.code !== 200) {
            this.$message.error(syncRes.msg || '枪口状态同步失败')
            return
          }
          gun.dirty = false
          this.$message.success('状态通知成功')
        })
      }).catch(() => {}).finally(() => {
        gun.loading = false
      })
    },
    // ---------------- WebSocket 日志 ----------------
    stompConnection() {
      if (this._pageDestroyed || this._wsConnecting) {
        return
      }
      this._wsConnecting = true
      try {
        if (this._stompClient) {
          try {
            this._stompClient.disconnect()
          } catch (e) {
            // ignore
          }
          this._stompClient = null
        }
        const base = process.env.VUE_APP_BASE_API || ''
        const sockJS = new SockJS(`${base}/api/message/websocket`)
        const client = Stomp.over(sockJS)
        client.debug = null
        this._stompClient = client
        client.connect({}, () => {
          this._wsConnecting = false
          this._wsReconnectAttempts = 0
          this.subscribeCurrentDevice()
        }, () => {
          this._wsConnecting = false
          this.scheduleReconnect()
        })
      } catch (e) {
        this._wsConnecting = false
        this.scheduleReconnect()
      }
    },
    scheduleReconnect() {
      if (this._pageDestroyed || this._wsReconnectTimer) {
        return
      }
      const delay = Math.min(30000, 3000 * Math.pow(2, Math.min(this._wsReconnectAttempts, 3)))
      this._wsReconnectAttempts += 1
      this._wsReconnectTimer = setTimeout(() => {
        this._wsReconnectTimer = null
        this.stompConnection()
      }, delay)
    },
    subscribeCurrentDevice() {
      const code = this.deviceCode()
      if (!DEVICE_CODE_REGEX.test(code) || !this._stompClient || !this._stompClient.connected) {
        return
      }
      if (this._subscription) {
        try {
          this._subscription.unsubscribe()
        } catch (e) {
          // ignore
        }
        this._subscription = null
      }
      this._subscribedDeviceCode = code
      this._subscription = this._stompClient.subscribe(`/up/${code}`, msg => {
        this.handleWsMessage(msg)
      }, {})
      this.getConnectStatus()
    },
    handleWsMessage(msg) {
      let jsonData
      try {
        jsonData = JSON.parse(msg.body)
      } catch (e) {
        return
      }
      if (!jsonData || !jsonData.messageData) {
        return
      }
      const messageType = parseInt(jsonData.messageType, 10)
      if (messageType === 3 && jsonData.biz === 'SIMULATOR_STATUS') {
        this.applyStatusData(jsonData.messageData)
        return
      }
      if (messageType !== 1) {
        return
      }
      const data = jsonData.messageData
      const note = parseRemarksText(data.commandRemarks)
      const item = {
        type: Number(data.type) || 0,
        createTime: this.formatLogTime(data.createTime),
        commandContent: String(data.commandContent || ''),
        remarksName: note.name,
        remarksText: note.text
      }
      const cmd = parseYkcCommand(item)
      item.commandCode = cmd.code
      item.commandName = cmd.name
      item.decodedLines = decodeYkcMessage(item)
      item.orderCode = extractOrderCode(item)
      const next = this.logs.concat([item])
      this.logs = next.length > this.maxLogs ? next.slice(next.length - this.maxLogs) : next
      this.persistLogs()
    },
    formatLogTime(value) {
      if (!value) {
        return ''
      }
      try {
        const formatted = parseTime(value)
        if (formatted && String(formatted).length >= 19) {
          return String(formatted).slice(11, 19)
        }
      } catch (e) {
        // ignore
      }
      return String(value)
    },
    clearLogs() {
      this.logs = []
      if (this._persistTimer) {
        clearTimeout(this._persistTimer)
        this._persistTimer = null
      }
      const code = this.deviceCode()
      if (code && window.localStorage) {
        try {
          window.localStorage.removeItem(this.logsStorageKey(code))
        } catch (e) {
          // ignore
        }
      }
    },
    stompDisconnect() {
      if (this._wsReconnectTimer) {
        clearTimeout(this._wsReconnectTimer)
        this._wsReconnectTimer = null
      }
      if (this._subscription) {
        try {
          this._subscription.unsubscribe()
        } catch (e) {
          // ignore
        }
        this._subscription = null
      }
      if (this._stompClient) {
        try {
          this._stompClient.disconnect()
        } catch (e) {
          // ignore
        }
        this._stompClient = null
      }
      this._subscribedDeviceCode = ''
    }
  }
}
</script>

<style lang="scss" scoped>
.simulator-page {
  position: relative;
  &__tip {
    margin-bottom: 10px;
  }
  &__hint {
    color: #909399;
    font-size: 12px;
    line-height: 1.6;
  }
  &__sim-actions {
    margin-top: 8px;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  &__template-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-top: 8px;
  }
  ::v-deep .el-card {
    border-radius: 8px;
    border-color: #ebeef5;
  }
  ::v-deep .el-form-item {
    margin-bottom: 16px;
  }
  ::v-deep .el-tabs__item {
    font-weight: 500;
  }
}
.simulator-statusbar {
  position: sticky;
  top: 84px;
  z-index: 8;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding: 10px 14px;
  margin-bottom: 12px;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  &__main {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    min-width: 0;
  }
  &__label {
    font-size: 12px;
    color: #909399;
  }
  &__code {
    font-family: SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 15px;
    font-weight: 600;
    color: #303133;
    letter-spacing: 0.5px;
  }
  &__error {
    max-width: 360px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: #f56c6c;
    font-size: 12px;
  }
  &__actions {
    display: flex;
    align-items: center;
    gap: 6px;
  }
}
.simulator-empty-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 12px;
  color: #909399;
  font-size: 13px;
  background: #f8f9fb;
  border: 1px dashed #dcdfe6;
  border-radius: 6px;
}
.simulator-tabs {
  ::v-deep .el-tabs__header {
    margin-bottom: 12px;
  }
  ::v-deep .el-tabs__item {
    height: 36px;
    line-height: 36px;
    padding: 0 14px;
    font-size: 13px;
  }
  ::v-deep .el-tabs__item.is-active {
    color: #409eff;
    font-weight: 600;
  }
}
.simulator-section-title {
  margin: 18px 0 10px;
  padding-left: 8px;
  border-left: 3px solid #409eff;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
  &:first-child {
    margin-top: 0;
  }
}
.simulator-billing-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-bottom: 8px;
  font-size: 13px;
  color: #606266;
  b {
    color: #e6a23c;
  }
}
.simulator-billing-periods {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}
.simulator-tx-order {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  color: #303133;
}
.simulator-tx-time {
  margin-top: 2px;
  font-size: 11px;
  color: #909399;
}
.simulator-tx-money {
  font-size: 11px;
  color: #909399;
}
.simulator-scenario-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 13px;
  color: #606266;
}
.simulator-scenario-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
  padding: 10px 12px;
  background: #fafbfc;
  border: 1px solid #f0f2f5;
  border-radius: 6px;
  &__label {
    min-width: 190px;
    font-size: 12px;
    color: #606266;
    font-weight: 500;
  }
  ::v-deep .el-button + .el-button {
    margin-left: 0;
  }
}
@media (max-width: 768px) {
  .simulator-statusbar {
    position: static;
    padding: 10px;
    &__actions {
      display: flex;
      width: 100%;
    }
    &__actions ::v-deep .el-button {
      flex: 1;
    }
  }
  .simulator-page {
    &__template-row > * {
      flex: 1 1 160px;
    }
    &__template-row ::v-deep .el-input,
    &__template-row ::v-deep .el-select {
      width: 100% !important;
    }
    ::v-deep .el-form-item__label {
      float: none;
      display: block;
      width: auto !important;
      padding: 0 0 4px;
      text-align: left;
      line-height: 20px;
    }
    ::v-deep .el-form-item__content {
      margin-left: 0 !important;
    }
    ::v-deep .simulator-scenario-group__label,
    ::v-deep .simulator-scenario-toolbar .el-select {
      width: 100% !important;
      min-width: 0;
    }
    ::v-deep .el-row .el-col-12 {
      width: 100%;
      max-width: 100%;
      flex: 0 0 100%;
      margin-top: 8px !important;
      &:first-child {
        margin-top: 0 !important;
      }
    }
  }
  .simulator-scenario-group__label {
    min-width: 0;
  }
  .telemetry-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.telemetry-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px 12px;
  margin-top: 10px;
  font-size: 12px;
  div {
    display: flex;
    justify-content: space-between;
    gap: 6px;
    padding: 4px 6px;
    background: #f7f8fa;
    border-radius: 3px;
  }
  span {
    color: #909399;
  }
  b {
    color: #303133;
    font-weight: 500;
  }
  &--compact {
    margin-top: 0;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
