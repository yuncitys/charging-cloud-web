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
            <el-card shadow="never" class="config-card">
              <div class="config-section">
                <div class="config-section__title">
                  <i class="el-icon-link" /> 基础连接
                </div>
                <el-form ref="form" :model="form" label-position="top" size="small">
                  <el-row :gutter="14">
                    <el-col :xs="24" :sm="12">
                      <el-form-item label="连接地址">
                        <el-input
                          v-model="form.chargePointServer"
                          placeholder="例如 127.0.0.1:5003"
                          :disabled="connected || connecting"
                          @input="deviceDirty = true"
                        >
                          <template slot="prepend">tcp://</template>
                        </el-input>
                      </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="12">
                      <el-form-item label="设备编号">
                        <el-input
                          v-model="form.chargePointId"
                          placeholder="14 位数字设备号"
                          maxlength="14"
                          :disabled="connected || connecting"
                          @input="deviceDirty = true"
                        />
                      </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="12">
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
                    </el-col>
                    <el-col :xs="24" :sm="12">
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
                    </el-col>
                    <el-col :xs="24" :sm="12">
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
                    </el-col>
                  </el-row>
                </el-form>
                <div class="simulator-page__hint">连接地址仅允许后端 transport.simulator.allowed-endpoints 白名单内的地址</div>
                <el-collapse v-model="connectionCollapse" class="config-collapse">
                  <el-collapse-item name="version">
                    <template slot="title">
                      <span class="config-section__title config-section__title--inline">协议与版本</span>
                      <span class="config-section__summary">YKC V{{ form.chargePointVersion }} · 固件 {{ form.firmwareVersion }}</span>
                    </template>
                    <el-form label-position="top" size="small">
                      <el-row :gutter="14">
                        <el-col :xs="24" :sm="12">
                          <el-form-item label="通信协议版本">
                            <el-input v-model.number="form.chargePointVersion" disabled>
                              <template slot="prepend">YKC V</template>
                            </el-input>
                          </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12">
                          <el-form-item label="固件版本">
                            <el-input
                              v-model="form.firmwareVersion"
                              placeholder="最多 8 个 ASCII 字符"
                              maxlength="8"
                              :disabled="connected || connecting"
                              @input="deviceDirty = true"
                            />
                          </el-form-item>
                        </el-col>
                      </el-row>
                    </el-form>
                  </el-collapse-item>
                </el-collapse>
              </div>

              <div class="config-section config-section--last">
                <div class="config-section__title">
                  <i class="el-icon-setting" /> 默认模拟参数
                  <span class="config-section__summary">按设备持久化，连接成功自动保存</span>
                </div>
                <el-form label-position="top" size="small">
                  <el-row :gutter="12">
                    <el-col :xs="12" :sm="8">
                      <el-form-item label="功率 (kW)">
                        <el-input v-model.number="simParams.simulatedPowerKw" :disabled="connected || connecting" @input="simParamsDirty = true" />
                      </el-form-item>
                    </el-col>
                    <el-col :xs="12" :sm="8">
                      <el-form-item label="电池 (kWh)">
                        <el-input v-model.number="simParams.batteryCapacityKwh" :disabled="connected || connecting" @input="simParamsDirty = true" />
                      </el-form-item>
                    </el-col>
                    <el-col :xs="12" :sm="8">
                      <el-form-item label="初始SOC (%)">
                        <el-input v-model.number="simParams.initialSoc" :disabled="connected || connecting" @input="simParamsDirty = true" />
                      </el-form-item>
                    </el-col>
                    <el-col :xs="12" :sm="8">
                      <el-form-item label="目标SOC (%)">
                        <el-input v-model.number="simParams.targetSoc" :disabled="connected || connecting" @input="simParamsDirty = true" />
                      </el-form-item>
                    </el-col>
                    <el-col :xs="12" :sm="8">
                      <el-form-item label="单价 (元/kWh)">
                        <el-input v-model.number="simParams.unitPrice" :disabled="connected || connecting" @input="simParamsDirty = true" />
                      </el-form-item>
                    </el-col>
                  </el-row>
                </el-form>
                <div class="simulator-page__hint">获取到计费模型 0x0A 后优先按当前时段真实费率计费；未获取时使用上方单价</div>

                <div class="config-template-box">
                  <div class="config-template-row">
                    <span class="config-template-row__label">配置模板</span>
                    <el-select
                      v-model="selectedConfigTemplate"
                      size="mini"
                      placeholder="选择配置模板"
                      :disabled="connected || connecting"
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
                      :loading="savingConfig"
                      :disabled="connected || connecting || reconnecting || !selectedConfigTemplate"
                      @click="onApplyConfigTemplate(true)"
                    >
                      应用并保存
                    </el-button>
                  </div>
                  <div class="config-template-row">
                    <span class="config-template-row__label">复制配置</span>
                    <el-input
                      v-model="copySourceCode"
                      size="mini"
                      maxlength="14"
                      clearable
                      placeholder="源设备号（14 位）"
                      :disabled="connected || connecting"
                    />
                    <el-button
                      size="mini"
                      :loading="copyingConfig"
                      :disabled="connected || connecting || !copySourceCode"
                      @click="onCopyConfigFromDevice"
                    >
                      复制
                    </el-button>
                  </div>
                  <div class="simulator-page__hint">{{ currentTemplateDescription }}</div>
                </div>

                <div class="config-actions">
                  <el-button
                    size="small"
                    type="primary"
                    :loading="savingConfig"
                    :disabled="connected || connecting || reconnecting"
                    @click="onSaveDefaultConfig"
                  >
                    保存为默认配置
                  </el-button>
                  <el-button
                    size="small"
                    :loading="resettingConfig"
                    :disabled="connected || connecting || reconnecting"
                    @click="onResetDefaultConfig"
                  >
                    恢复默认配置
                  </el-button>
                </div>
              </div>

              <div class="config-footer">
                <el-button
                  size="small"
                  type="primary"
                  icon="el-icon-check"
                  :loading="savingDevice"
                  :disabled="connected || connecting"
                  @click="onSaveDevice"
                >
                  保存设备信息
                </el-button>
                <el-button
                  size="small"
                  :type="connected ? 'danger' : 'primary'"
                  :icon="connected ? 'el-icon-switch-button' : 'el-icon-connection'"
                  :loading="connecting"
                  :disabled="!connected && !simulatorEnabled"
                  @click="toggleConnection"
                >
                  {{ connected ? '断开连接' : '保存并连接' }}
                </el-button>
              </div>
            </el-card>
          </el-tab-pane>

          <!-- 充电桩 -->
          <el-tab-pane label="充电桩" name="chargingPile">
            <el-alert
              v-if="reconnecting"
              class="simulator-page__tip"
              type="warning"
              :closable="false"
              show-icon
              :title="reconnectMessage"
            />
            <el-alert
              v-if="statusError"
              class="simulator-page__tip"
              type="error"
              :closable="false"
              show-icon
              :title="statusError"
            />

            <div class="pile-stage">
              <div class="pile-cabinet" :class="{ 'is-connected': connected, 'is-reconnecting': reconnecting }">
                <div class="pile-cabinet__head">
                  <div class="pile-cabinet__brand">
                    <span class="pile-cabinet__logo"><i class="el-icon-lightning" /></span>
                    <span>YKC 智能充电桩</span>
                  </div>
                  <span class="pile-cabinet__led" />
                </div>
                <div class="pile-cabinet__screen">
                  <div class="pile-screen__top">
                    <span class="pile-screen__clock"><i class="el-icon-time" /> {{ screenClock || '--:--:--' }}</span>
                    <span class="pile-screen__signal" :class="{ 'is-on': connected }">
                      <i class="el-icon-connection" />
                      {{ connected ? '已联网' : (reconnecting ? '重连中' : '离线') }}
                    </span>
                  </div>
                  <div class="pile-screen__hero">
                    <template v-if="chargingStates.length">
                      <div class="pile-screen__hero-title">
                        <i class="el-icon-lightning" /> 正在充电 · {{ chargingStates.length }} 枪
                      </div>
                      <div class="pile-screen__charging-list">
                        <div
                          v-for="item in chargingStates.slice(0, 2)"
                          :key="'screen-gun-' + item.port"
                          class="screen-gun"
                          :class="{ 'is-paused': item.paused }"
                        >
                          <div class="screen-gun__line">
                            <b>枪{{ item.port }}</b>
                            <span>{{ item.soc || 0 }}%</span>
                          </div>
                          <el-progress
                            :percentage="Math.min(100, item.soc || 0)"
                            :stroke-width="5"
                            :show-text="false"
                            :color="socColor(item.soc)"
                          />
                          <div class="screen-gun__meta">
                            <span>{{ formatPowerKw(item.powerWatts) }} kW</span>
                            <span>{{ formatNumber(item.money, 2) }} 元</span>
                            <span v-if="item.paused">已暂停</span>
                          </div>
                        </div>
                        <div v-if="chargingStates.length > 2" class="pile-screen__more">
                          另有 {{ chargingStates.length - 2 }} 枪充电中
                        </div>
                      </div>
                    </template>
                    <template v-else>
                      <div class="pile-screen__hero-title">
                        {{ connected ? '空闲待机' : (reconnecting ? '网络重连中' : '未联网') }}
                      </div>
                      <div class="pile-screen__welcome">
                        {{ connected ? '请插枪 · 刷卡/扫码启充' : '请先连接模拟设备' }}
                      </div>
                      <div class="pile-screen__welcome-sub">
                        {{ Number(form.chargePointModel) === 0 ? '交流慢充' : '直流快充' }} · {{ guns.length }} 枪
                      </div>
                    </template>
                  </div>
                  <div class="pile-screen__price-row">
                    <div class="pile-screen__price">
                      <span>当前电价</span>
                      <div>
                        <b>{{ formatNumber(currentDisplayPrice, 2) }}</b>
                        <small>元/kWh</small>
                      </div>
                    </div>
                    <div class="pile-screen__period">
                      <span>时段</span>
                      <b>{{ currentPeriodLabel }}</b>
                    </div>
                  </div>
                  <div class="pile-screen__foot">
                    <span class="pile-screen__device" :title="deviceCode()">{{ deviceCode() || '未填写设备号' }}</span>
                    <span>{{ Number(form.chargePointModel) === 0 ? '交流' : '直流' }} · {{ guns.length }}枪</span>
                  </div>
                </div>
                <div class="pile-cabinet__vents">
                  <span v-for="n in 6" :key="n" />
                </div>
                <div class="pile-cabinet__actions">
                  <el-button
                    :type="connected ? 'danger' : 'primary'"
                    size="small"
                    :loading="connecting"
                    :disabled="!connected && !simulatorEnabled"
                    @click="toggleConnection"
                  >
                    {{ connected ? '断开连接' : '连接设备' }}
                  </el-button>
                </div>
                <div class="pile-cabinet__base" />
              </div>

              <div class="pile-guns">
                <div class="pile-guns__head">
                  <span class="pile-guns__title">枪口状态（{{ guns.length }}）</span>
                  <span class="simulator-page__hint">点击枪口卡片切换下方控制面板</span>
                </div>
                <div v-if="guns.length" class="pile-guns__grid">
                  <div
                    v-for="gun in guns"
                    :key="'pile-gun-' + gun.gunNumber"
                    class="gun-card"
                    :class="[
                      { 'is-active': Number(selectedGunNumber) === Number(gun.gunNumber) },
                      gunCardClass(gun)
                    ]"
                    role="button"
                    tabindex="0"
                    @click="selectGun(gun)"
                    @keyup.enter="selectGun(gun)"
                    @keydown.space.prevent="selectGun(gun)"
                  >
                    <div class="gun-card__head">
                      <div class="gun-card__title">
                        <span class="gun-card__plug"><i class="el-icon-odometer" /></span>
                        <span>{{ gunLabel(gun) }}</span>
                      </div>
                      <el-tag :type="gunStatusTagType(gun)" size="mini" effect="plain">
                        {{ gunStatusLabel(gun) }}
                      </el-tag>
                    </div>
                    <div class="gun-card__sub">
                      <span>
                        <i :class="gun.inserted === false ? 'el-icon-close' : 'el-icon-check'" />
                        {{ gun.inserted === false ? '未插枪' : '已插枪' }}
                      </span>
                      <el-tag v-if="gunFaultText(gun)" type="danger" size="mini">故障 {{ gunFaultText(gun) }}</el-tag>
                      <span v-else class="is-muted">无故障</span>
                      <span v-if="gun.dirty" class="is-dirty">待同步</span>
                    </div>
                    <template v-if="chargingForPort(gun.gunNumber)">
                      <div class="gun-card__charge">
                        <div class="gun-card__soc">
                          <span>SOC {{ chargingForPort(gun.gunNumber).soc || 0 }}%</span>
                          <el-progress
                            :percentage="Math.min(100, chargingForPort(gun.gunNumber).soc || 0)"
                            :stroke-width="8"
                            :show-text="false"
                            :color="socColor(chargingForPort(gun.gunNumber).soc)"
                          />
                        </div>
                        <div class="gun-card__metrics">
                          <div><span>功率</span><b>{{ formatPowerKw(chargingForPort(gun.gunNumber).powerWatts) }} kW</b></div>
                          <div><span>电量</span><b>{{ formatNumber(chargingForPort(gun.gunNumber).chargingEle, 3) }} kWh</b></div>
                          <div><span>金额</span><b>{{ formatNumber(chargingForPort(gun.gunNumber).money, 2) }} 元</b></div>
                          <div><span>时长</span><b>{{ chargingForPort(gun.gunNumber).chargingDuration || 0 }} 分</b></div>
                        </div>
                        <el-tag v-if="chargingForPort(gun.gunNumber).paused" type="warning" size="mini">已暂停</el-tag>
                      </div>
                    </template>
                    <div v-else class="gun-card__idle">
                      {{ gunIdleText(gun) }}
                    </div>
                  </div>
                </div>
                <div v-else class="simulator-empty-hint">暂无枪口信息，请先完善连接设置</div>
              </div>
            </div>

            <el-card v-if="selectedGun" shadow="never" class="gun-control-card">
              <div class="gun-control-card__head">
                <div class="gun-control-card__title">
                  <span>{{ gunLabel(selectedGun) }} 控制</span>
                  <el-tag :type="gunStatusTagType(selectedGun)" size="mini">{{ gunStatusLabel(selectedGun) }}</el-tag>
                  <el-tag v-if="selectedGun.inserted === false" type="info" size="mini">未插枪</el-tag>
                </div>
                <span class="simulator-page__hint">枪号 {{ selectedGun.gunNumber }}</span>
              </div>
              <el-form label-width="86px" size="small">
                <el-row :gutter="14">
                  <el-col :xs="24" :sm="12">
                    <el-form-item label="枪状态">
                      <el-select
                        v-model="selectedGun.status"
                        placeholder="请选择枪状态"
                        style="width: 100%"
                        @change="onGunStatusChange(selectedGun)"
                      >
                        <el-option
                          v-for="item in gunStatusOptions"
                          :key="item.value"
                          :label="item.label"
                          :value="item.value"
                        />
                      </el-select>
                    </el-form-item>
                  </el-col>
                  <el-col :xs="24" :sm="12">
                    <el-form-item label="故障注入">
                      <el-select
                        v-model="selectedGun.faultHex"
                        style="width: 100%"
                        :disabled="!connected"
                        @change="setGunFault(selectedGun)"
                      >
                        <el-option
                          v-for="item in faultOptions"
                          :key="item.value"
                          :label="item.label"
                          :value="item.value"
                        />
                      </el-select>
                    </el-form-item>
                  </el-col>
                </el-row>
                <el-form-item label="枪口操作">
                  <div class="gun-control-card__actions">
                    <el-button
                      type="primary"
                      :loading="gunLoading(selectedGun, 'status')"
                      :disabled="!connected"
                      @click="statusNotification(selectedGun)"
                    >
                      状态通知
                    </el-button>
                    <el-button
                      :loading="gunLoading(selectedGun, 'control')"
                      :disabled="!connected"
                      @click="togglePlug(selectedGun)"
                    >
                      {{ selectedGun.inserted === false ? '插枪' : '拔枪' }}
                    </el-button>
                    <template v-if="chargingForPort(selectedGun.gunNumber)">
                      <el-button
                        type="warning"
                        :loading="gunLoading(selectedGun, 'control')"
                        :disabled="!connected"
                        @click="controlGun(selectedGun, chargingForPort(selectedGun.gunNumber).paused ? 'resume' : 'pause')"
                      >
                        {{ chargingForPort(selectedGun.gunNumber).paused ? '恢复充电' : '暂停充电' }}
                      </el-button>
                      <el-button
                        type="danger"
                        :loading="gunLoading(selectedGun, 'control')"
                        :disabled="!connected"
                        @click="controlGun(selectedGun, 'stopCharging')"
                      >
                        停止充电
                      </el-button>
                    </template>
                    <el-button
                      :loading="gunLoading(selectedGun, 'control')"
                      :disabled="!connected"
                      @click="controlGun(selectedGun, 'reportError')"
                    >
                      上报 0x1B
                    </el-button>
                  </div>
                </el-form-item>
                <el-form-item label="主动启充">
                  <div class="gun-control-card__start">
                    <el-input
                      v-model="cardNo"
                      placeholder="16位十六进制逻辑卡号"
                      maxlength="16"
                      style="width: 220px"
                    />
                    <el-button
                      type="primary"
                      :loading="gunLoading(selectedGun, 'card')"
                      :disabled="!connected || selectedGun.inserted === false || !!chargingForPort(selectedGun.gunNumber)"
                      @click="cardStart(selectedGun)"
                    >
                      模拟刷卡启充
                    </el-button>
                  </div>
                  <div class="simulator-page__hint">设备上行 0x31 申请，平台 0x32 确认后开始充电；占位原因见「计费与异常」页签</div>
                </el-form-item>
              </el-form>
              <div class="simulator-page__hint">故障位通过 0x13 硬件故障 Bit 位上报；拔枪后平台远程启机会返回 0x05 未插枪</div>
            </el-card>

            <div v-if="chargingStates.length" class="pile-telemetry">
              <simulator-telemetry-panel
                ref="telemetryPanel"
                :device-code="form.chargePointId"
                :charging-states="chargingStates"
              />
            </div>
          </el-tab-pane>

          <!-- 计费模型与异常场景 -->
          <el-tab-pane label="计费与异常" name="billing">
            <div class="billing-panel">
              <!-- 计费模型 -->
              <div class="billing-card">
                <div class="billing-card__head">
                  <div class="billing-card__title">
                    <span class="billing-card__icon is-blue"><i class="el-icon-coin" /></span>
                    <div>
                      <b>计费模型</b>
                      <span>0x0A 四时段电费 + 服务费费率</span>
                    </div>
                  </div>
                  <el-tag v-if="billModel" size="mini" type="info" effect="plain">模型 #{{ billModel.billCode }}</el-tag>
                </div>

                <template v-if="billModel">
                  <div class="tariff-overview">
                    <div class="tariff-overview__main">
                      <span>当前执行单价</span>
                      <div>
                        <b>{{ formatNumber(billModel.currentUnitPrice, 4) }}</b>
                        <em>元/kWh</em>
                      </div>
                    </div>
                    <div class="tariff-overview__meta">
                      <div>
                        <span>当前时段</span>
                        <el-tag type="warning" size="mini" effect="dark">{{ billModel.currentPeriodName }}</el-tag>
                      </div>
                      <div>
                        <span>计损比例</span>
                        <b>{{ billModel.lossRatio == null ? 0 : billModel.lossRatio }}%</b>
                      </div>
                      <div>
                        <span>收费时段</span>
                        <b>{{ billModel.feePeriods ? billModel.feePeriods.length : 0 }} 段</b>
                      </div>
                    </div>
                  </div>

                  <div class="tariff-grid">
                    <div
                      v-for="period in (billModel.periods || [])"
                      :key="'tariff-' + period.flag"
                      class="tariff-card"
                      :class="{ 'is-current': period.current }"
                    >
                      <div class="tariff-card__head">
                        <span class="tariff-card__badge" :class="'is-flag-' + period.flag">{{ period.name }}</span>
                        <el-tag v-if="period.current" size="mini" type="warning" effect="dark">当前</el-tag>
                      </div>
                      <div class="tariff-card__price">
                        {{ formatNumber(period.totalPrice, 4) }}<small>元/kWh</small>
                      </div>
                      <div class="tariff-card__split">
                        <span>电费 {{ formatNumber(period.elecPrice, 4) }}</span>
                        <span>服务费 {{ formatNumber(period.servicePrice, 4) }}</span>
                      </div>
                      <div
                        class="tariff-card__time"
                        :title="period.timeRangesText || (period.beginTime ? period.beginTime + '-' + period.endTime : '按当前时段')"
                      >
                        <i class="el-icon-time" />
                        {{ period.timeRangesText || (period.beginTime ? period.beginTime + '-' + period.endTime : '按当前时段') }}
                      </div>
                    </div>
                  </div>

                  <div v-if="billModel.feePeriods && billModel.feePeriods.length" class="tariff-schedule">
                    <span class="tariff-schedule__label">收费时段</span>
                    <div class="tariff-schedule__chips">
                      <el-tag
                        v-for="(period, idx) in billModel.feePeriods"
                        :key="'fee-period-' + idx"
                        size="mini"
                        :type="period.current ? 'warning' : 'info'"
                        :effect="period.current ? 'dark' : 'plain'"
                      >
                        {{ period.name }} · {{ period.beginTime }}-{{ period.endTime }}
                        <template v-if="period.current">（当前）</template>
                      </el-tag>
                    </div>
                  </div>
                </template>
                <div v-else class="billing-empty">
                  <i class="el-icon-coin" />
                  <div class="billing-empty__text">
                    <b>尚未获取计费模型 0x0A</b>
                    <p>连接后将自动校验模型（0x05→0x0A），当前暂按连接设置中的模拟单价计费</p>
                  </div>
                  <el-button size="mini" plain :loading="statusLoading" @click="refreshBillingStatus">刷新状态</el-button>
                </div>
              </div>

              <!-- 最近交易记录 -->
              <div class="billing-card">
                <div class="billing-card__head">
                  <div class="billing-card__title">
                    <span class="billing-card__icon is-green"><i class="el-icon-document-checked" /></span>
                    <div>
                      <b>最近交易记录</b>
                      <span>0x3B 上报 / 0x40 平台确认，最多展示最近 10 笔</span>
                    </div>
                  </div>
                  <div class="billing-card__actions">
                    <span v-if="transactionStatuses.length" class="billing-card__count">{{ transactionStatuses.length }} 笔</span>
                    <el-button size="mini" icon="el-icon-refresh" :loading="statusLoading" @click="refreshBillingStatus">刷新</el-button>
                  </div>
                </div>

                <div v-if="transactionStatuses.length" class="tx-list">
                  <div
                    v-for="item in transactionStatuses"
                    :key="'tx-' + item.orderCode"
                    class="tx-item"
                    :class="'is-' + (item.status || 'pending')"
                  >
                    <div class="tx-item__top">
                      <div class="tx-item__order">
                        <span class="tx-item__dot" />
                        <span class="tx-item__code" :title="item.orderCode">{{ item.orderCode }}</span>
                      </div>
                      <div class="tx-item__status">
                        <el-tag
                          size="mini"
                          :type="txStatusTagType(item.status)"
                          :effect="item.status === 'failed' ? 'dark' : 'plain'"
                        >
                          {{ txStatusLabel(item.status) }}
                        </el-tag>
                        <span v-if="item.status === 'retrying' || item.status === 'failed'" class="tx-item__retry">
                          重试 {{ item.retryCount || 0 }}/{{ item.maxRetries || 0 }}
                        </span>
                      </div>
                    </div>
                    <div class="tx-item__grid">
                      <div>
                        <span>归集时段</span>
                        <b class="tx-item__period">{{ item.periodName || '-' }}</b>
                      </div>
                      <div>
                        <span>电量</span>
                        <b>{{ formatNumber(item.periodEle || item.totalEle, 4) }} kWh</b>
                      </div>
                      <div>
                        <span>金额</span>
                        <b>{{ formatNumber(item.periodMoney || item.money, 4) }} 元</b>
                      </div>
                      <div class="tx-item__cause">
                        <span>停止原因</span>
                        <b :title="stopCauseText(item.causeHex)">{{ stopCauseText(item.causeHex) }}</b>
                      </div>
                    </div>
                    <div class="tx-item__foot">
                      <span><i class="el-icon-time" /> {{ formatTxTime(item.updatedAt) }}</span>
                      <span v-if="item.status === 'retrying'">等待重发 0x3B…</span>
                      <span v-else-if="item.status === 'confirmed'">0x40 已确认</span>
                      <span v-else-if="item.status === 'failed'">
                        {{ item.result != null ? '0x40 result=' + item.result : '重试耗尽或连接中断' }}
                      </span>
                      <span v-else>等待 0x40 确认</span>
                    </div>
                  </div>
                </div>
                <div v-else class="billing-empty billing-empty--compact">
                  <i class="el-icon-document" />
                  <div class="billing-empty__text">
                    <b>暂无交易记录</b>
                    <p>完成一次模拟充电并停止后，这里展示 0x3B / 0x40 状态与时段归集结果</p>
                  </div>
                </div>
              </div>

              <!-- 异常场景 -->
              <div class="billing-card">
                <div class="billing-card__head">
                  <div class="billing-card__title">
                    <span class="billing-card__icon is-orange"><i class="el-icon-warning-outline" /></span>
                    <div>
                      <b>异常场景模拟</b>
                      <span>一键触发启动失败、错误上报、结算拒绝与断链重连</span>
                    </div>
                  </div>
                  <div class="scenario-target">
                    <span>目标枪</span>
                    <el-select v-model="scenarioPort" size="mini" style="width: 100px">
                      <el-option
                        v-for="gun in guns"
                        :key="'scenario-' + gun.gunNumber"
                        :label="'枪' + gun.gunNumber"
                        :value="gun.gunNumber"
                      />
                    </el-select>
                    <el-tag v-if="!connected" size="mini" type="info" effect="plain">未连接</el-tag>
                  </div>
                </div>

                <div class="scenario-grid">
                  <div class="scenario-group">
                    <div class="scenario-group__head">
                      <span><i class="el-icon-bank-card" /> 启动失败原因码</span>
                      <em>刷卡 0x31→0x32</em>
                    </div>
                    <div class="scenario-actions">
                      <el-button size="mini" :loading="scenarioLoading" @click="scenarioCardStart('00000000E2E00099')">
                        <span>不存在卡</span><small>原因 1 · 账户不存在</small>
                      </el-button>
                      <el-button size="mini" :loading="scenarioLoading" @click="scenarioCardStart('00000000E2E00002')">
                        <span>冻结卡</span><small>原因 2 · 账户冻结</small>
                      </el-button>
                      <el-button size="mini" :loading="scenarioLoading" @click="scenarioCardStart('00000000E2E00003')">
                        <span>余额不足卡</span><small>原因 3 · 余额不足</small>
                      </el-button>
                      <el-button size="mini" :loading="savingDevice" @click="toggleScenarioDeviceStop">
                        <span>{{ Number(chargePointStatus) === 1 ? '恢复设备可用' : '设为桩停用' }}</span>
                        <small>原因 5 · 桩停用</small>
                      </el-button>
                    </div>
                  </div>

                  <div class="scenario-group">
                    <div class="scenario-group__head">
                      <span><i class="el-icon-lightning" /> 充电与结算异常</span>
                      <em>需先连接</em>
                    </div>
                    <div class="scenario-actions">
                      <el-button
                        size="mini"
                        type="warning"
                        plain
                        :loading="scenarioLoading"
                        :disabled="!connected"
                        @click="runScenarioControl('reportError')"
                      >
                        <span>上报 0x1B 错误</span><small>设备上行错误报文</small>
                      </el-button>
                      <el-button
                        size="mini"
                        type="warning"
                        plain
                        :loading="scenarioLoading"
                        :disabled="!connected"
                        @click="runScenarioControl('simulateTxReject')"
                      >
                        <span>0x40 拒绝并重试</span><small>最近一笔交易重发 0x3B</small>
                      </el-button>
                      <el-button
                        size="mini"
                        type="danger"
                        plain
                        :loading="scenarioLoading"
                        :disabled="!connected"
                        @click="runScenarioControl('simulateDisconnect')"
                      >
                        <span>断链并自动重连</span><small>关闭 TCP 后自动重连</small>
                      </el-button>
                    </div>
                  </div>

                  <div class="scenario-group scenario-group--wide">
                    <div class="scenario-group__head">
                      <span><i class="el-icon-connection" /> 远程启机 0x33 失败原因</span>
                      <em>下一次 startPort 生效一次</em>
                    </div>
                    <div class="scenario-remote">
                      <el-select v-model="scenarioRemoteFailCause" size="mini" style="width: 190px">
                        <el-option label="01 设备编号不匹配" value="01" />
                        <el-option label="02 枪已在充电" value="02" />
                        <el-option label="03 设备故障" value="03" />
                        <el-option label="04 设备离线/不可用" value="04" />
                        <el-option label="05 未插枪" value="05" />
                      </el-select>
                      <el-button
                        size="mini"
                        type="primary"
                        :loading="scenarioLoading"
                        :disabled="!connected"
                        @click="runScenarioControl('setNextRemoteStartFailCause', { cause: scenarioRemoteFailCause })"
                      >
                        设置下一次远程启机失败
                      </el-button>
                      <span class="simulator-page__hint">平台远程启机时设备回复 0x33 失败原因码</span>
                    </div>
                  </div>
                </div>

                <div class="scenario-tip">
                  <i class="el-icon-info" />
                  <span>测试卡由本地/测试库种子 SQL 准备；0x40 拒绝针对最近一笔交易按策略重发；断链会触发自动重连；桩停用更新设备状态，验证后请恢复可用。</span>
                </div>
              </div>
            </div>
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
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'chargingPileSimulator',
  components: {
    SimulatorLogPanel,
    SimulatorTelemetryPanel
  },
  data() {
    return {
      activeTab: 'chargingPile',
      connectionCollapse: [],
      selectedGunNumber: 1,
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
      gunStatusLoadingMap: {},
      gunControlLoadingMap: {},
      gunCardLoadingMap: {},
      screenClock: '',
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
    currentDisplayPrice() {
      if (this.billModel && this.billModel.currentUnitPrice !== undefined && this.billModel.currentUnitPrice !== null) {
        return Number(this.billModel.currentUnitPrice)
      }
      return Number(this.simParams.unitPrice || 0)
    },
    currentPeriodLabel() {
      if (this.billModel && this.billModel.currentPeriodName) {
        return this.billModel.currentPeriodName + '时段'
      }
      return '未加载模型'
    },
    selectedGun() {
      if (!Array.isArray(this.guns) || !this.guns.length) {
        return null
      }
      return this.guns.find(gun => Number(gun.gunNumber) === Number(this.selectedGunNumber)) || this.guns[0]
    },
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
    guns(list) {
      if (!Array.isArray(list) || !list.length) {
        return
      }
      if (!list.some(gun => Number(gun.gunNumber) === Number(this.selectedGunNumber))) {
        this.selectedGunNumber = list[0].gunNumber
      }
      if (!list.some(gun => Number(gun.gunNumber) === Number(this.scenarioPort))) {
        this.scenarioPort = list[0].gunNumber
      }
    },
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
    this.startScreenClock()
  },
  mounted() {
    this.setupStickyStatusBar()
  },
  activated() {
    this.setupStickyStatusBar()
    this.startScreenClock()
  },
  deactivated() {
    this.teardownStickyStatusBar()
    this.stopScreenClock()
  },
  beforeDestroy() {
    this.teardownStickyStatusBar()
    this.stopScreenClock()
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
    startScreenClock() {
      this.stopScreenClock()
      this.updateScreenClock()
      this._screenClockTimer = setInterval(() => this.updateScreenClock(), 1000)
    },
    stopScreenClock() {
      if (this._screenClockTimer) {
        clearInterval(this._screenClockTimer)
        this._screenClockTimer = null
      }
    },
    updateScreenClock() {
      this.screenClock = this.formatClock(Date.now()) || ''
    },
    gunLoading(gun, type) {
      if (!gun || gun.gunNumber === undefined || gun.gunNumber === null) {
        return false
      }
      const map = type === 'status'
        ? this.gunStatusLoadingMap
        : (type === 'card' ? this.gunCardLoadingMap : this.gunControlLoadingMap)
      return !!map[Number(gun.gunNumber)]
    },
    setGunLoading(gun, type, loading) {
      if (!gun || gun.gunNumber === undefined || gun.gunNumber === null) {
        return
      }
      const map = type === 'status'
        ? this.gunStatusLoadingMap
        : (type === 'card' ? this.gunCardLoadingMap : this.gunControlLoadingMap)
      const key = Number(gun.gunNumber)
      if (loading) {
        this.$set(map, key, true)
      } else {
        this.$delete(map, key)
      }
    },
    gunLabel(gun) {
      return gun.gunName ? `充电枪${gun.gunNumber}·${gun.gunName}` : `充电枪${gun.gunNumber}`
    },
    selectGun(gun) {
      if (gun && gun.gunNumber !== undefined && gun.gunNumber !== null) {
        this.selectedGunNumber = Number(gun.gunNumber)
      }
    },
    gunStatusLabel(gun) {
      if (!gun) {
        return '-'
      }
      if (this.chargingForPort(gun.gunNumber) && !this.chargingForPort(gun.gunNumber).paused) {
        return '充电中'
      }
      if (this.chargingForPort(gun.gunNumber) && this.chargingForPort(gun.gunNumber).paused) {
        return '已暂停'
      }
      const map = { 0: '空闲', 1: '充电中', 2: '不可用', 3: '故障' }
      return map[Number(gun.status)] || '未知'
    },
    gunStatusTagType(gun) {
      if (!gun) {
        return 'info'
      }
      const charging = this.chargingForPort(gun.gunNumber)
      if (charging) {
        return charging.paused ? 'warning' : 'success'
      }
      if (Number(gun.status) === 3) {
        return 'danger'
      }
      if (Number(gun.status) === 2) {
        return 'info'
      }
      return 'primary'
    },
    gunCardClass(gun) {
      if (!gun) {
        return ''
      }
      const charging = this.chargingForPort(gun.gunNumber)
      if (charging) {
        return charging.paused ? 'is-paused' : 'is-charging'
      }
      if (Number(gun.status) === 3) {
        return 'is-fault'
      }
      if (Number(gun.status) === 2) {
        return 'is-offline'
      }
      return 'is-idle'
    },
    gunFaultText(gun) {
      if (!gun) {
        return ''
      }
      const hex = String(gun.faultHex || '')
      return hex && hex !== '0000' ? hex : (Number(gun.status) === 3 ? 'LOCK' : '')
    },
    gunIdleText(gun) {
      if (!gun) {
        return ''
      }
      if (Number(gun.status) === 3) {
        return '枪口故障停用'
      }
      if (Number(gun.status) === 2) {
        return '枪口不可用'
      }
      if (gun.inserted === false) {
        return '未插枪待机'
      }
      return '空闲待机，可远程/刷卡启充'
    },
    socColor(soc) {
      const value = Number(soc || 0)
      if (value >= 80) {
        return '#67c23a'
      }
      if (value >= 40) {
        return '#409eff'
      }
      return '#e6a23c'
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
      const scenarioExists = this.guns.some(gun => Number(gun.gunNumber) === Number(this.scenarioPort))
      if (!scenarioExists && this.guns.length) {
        this.scenarioPort = this.guns[0].gunNumber
      }
      const selectedExists = this.guns.some(gun => Number(gun.gunNumber) === Number(this.selectedGunNumber))
      if (!selectedExists && this.guns.length) {
        this.selectedGunNumber = this.guns[0].gunNumber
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
      if (!gun || this.gunLoading(gun, 'control')) {
        return
      }
      this.setGunLoading(gun, 'control', true)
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
        this.setGunLoading(gun, 'control', false)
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
      if (!scenarioMode && this.gunLoading(gun, 'card')) {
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
        this.setGunLoading(gun, 'card', true)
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
          this.setGunLoading(gun, 'card', false)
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
    refreshBillingStatus() {
      const code = this.deviceCode()
      if (!DEVICE_CODE_REGEX.test(code)) {
        this.$message.error('设备号必须为 14 位数字')
        return
      }
      if (this.statusLoading) {
        return
      }
      this.statusLoading = true
      connectStatus(code).then(res => {
        if (this.deviceCode() !== code) {
          return
        }
        if (res.code !== 200) {
          this.$message.error(res.msg || '刷新状态失败')
          return
        }
        this.applyStatusData(res.data)
      }).catch(() => {
        if (this.deviceCode() === code) {
          this.$message.error('刷新状态失败')
        }
      }).finally(() => {
        if (this.deviceCode() === code) {
          this.statusLoading = false
        }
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
      if (this.gunLoading(gun, 'status')) {
        return
      }
      this.setGunLoading(gun, 'status', true)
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
        this.setGunLoading(gun, 'status', false)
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
.config-card {
  ::v-deep .el-card__body {
    padding: 16px;
  }
}
.config-section {
  padding-bottom: 14px;
  margin-bottom: 14px;
  border-bottom: 1px dashed #ebeef5;
  &--last {
    border-bottom: none;
    margin-bottom: 0;
    padding-bottom: 0;
  }
  &__title {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 12px;
    font-size: 14px;
    font-weight: 600;
    color: #303133;
    i {
      color: #409eff;
    }
    &--inline {
      display: inline-flex;
      margin-bottom: 0;
      margin-right: 10px;
    }
  }
  &__summary {
    margin-left: 8px;
    font-size: 12px;
    font-weight: 400;
    color: #909399;
  }
  ::v-deep .el-form-item {
    margin-bottom: 12px;
  }
  ::v-deep .el-form-item__label {
    padding-bottom: 4px;
    font-size: 12px;
    color: #606266;
    line-height: 20px;
  }
}
.config-collapse {
  margin: 10px 0;
  border-top: none;
  border-bottom: none;
  ::v-deep .el-collapse-item__header {
    height: 38px;
    line-height: 38px;
    border-bottom: none;
    background: #f8f9fb;
    border-radius: 6px;
    padding: 0 10px;
  }
  ::v-deep .el-collapse-item__wrap {
    border-bottom: none;
  }
  ::v-deep .el-collapse-item__content {
    padding: 12px 10px 4px;
  }
}
.config-template-box {
  margin-top: 10px;
  padding: 10px 12px;
  background: #f8f9fb;
  border: 1px solid #f0f2f5;
  border-radius: 6px;
}
.config-template-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  &:last-of-type {
    margin-bottom: 4px;
  }
  &__label {
    width: 60px;
    flex-shrink: 0;
    font-size: 12px;
    color: #606266;
  }
  ::v-deep .el-select,
  ::v-deep .el-input {
    flex: 1;
    min-width: 0;
  }
}
.config-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
  ::v-deep .el-button + .el-button {
    margin-left: 0;
  }
}
.config-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 12px;
  border-top: 1px solid #f0f2f5;
  ::v-deep .el-button + .el-button {
    margin-left: 0;
  }
}

.pile-stage {
  display: grid;
  grid-template-columns: 224px minmax(0, 1fr);
  gap: 14px;
  align-items: stretch;
}
.pile-cabinet {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 392px;
  padding: 14px 12px 20px;
  color: #dbeafe;
  background:
    linear-gradient(90deg, rgba(255, 255, 255, 0.05) 0%, transparent 12%, transparent 88%, rgba(0, 0, 0, 0.16) 100%),
    linear-gradient(165deg, #3b4a61 0%, #243247 48%, #111827 100%);
  border: 1px solid #4b5b73;
  border-radius: 18px 18px 10px 10px;
  box-shadow:
    0 12px 26px rgba(15, 23, 42, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    inset 0 -10px 18px rgba(0, 0, 0, 0.2);
  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    margin-bottom: 10px;
    padding: 0 2px;
  }
  &__brand {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.3px;
    color: #e2e8f0;
  }
  &__logo {
    width: 24px;
    height: 24px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    color: #fff;
    background: linear-gradient(145deg, #7ddc56, #4eaa2c);
    box-shadow: 0 0 10px rgba(103, 194, 58, 0.62), inset 0 1px 2px rgba(255, 255, 255, 0.35);
  }
  &__led {
    width: 10px;
    height: 10px;
    border: 2px solid rgba(255, 255, 255, 0.25);
    border-radius: 50%;
    background: #64748b;
    box-shadow: inset 0 0 2px rgba(0, 0, 0, 0.4);
    transition: background 0.2s, box-shadow 0.2s;
    box-sizing: content-box;
  }
  &.is-connected &__led {
    background: #4ade80;
    box-shadow: 0 0 10px rgba(74, 222, 128, 0.95);
  }
  &.is-reconnecting &__led {
    background: #fbbf24;
    box-shadow: 0 0 10px rgba(251, 191, 36, 0.95);
  }
  &__screen {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 7px;
    padding: 9px 10px;
    background:
      repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.018) 0, rgba(255, 255, 255, 0.018) 1px, transparent 1px, transparent 3px),
      radial-gradient(circle at 50% 0%, #123b2c 0%, #0a2018 55%, #06130e 100%);
    border: 2px solid #1e3a2f;
    border-radius: 9px;
    box-shadow:
      inset 0 0 18px rgba(0, 0, 0, 0.62),
      0 1px 0 rgba(255, 255, 255, 0.12);
    color: #9ae6b4;
    font-family: SFMono-Regular, Menlo, Consolas, monospace;
    overflow: hidden;
  }
  &__vents {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 11px 10px 9px;
    span {
      height: 3px;
      border-radius: 2px;
      background: linear-gradient(90deg, rgba(148, 163, 184, 0.2), rgba(148, 163, 184, 0.48), rgba(148, 163, 184, 0.2));
    }
  }
  &__actions {
    display: flex;
    justify-content: center;
    margin-bottom: 6px;
    padding: 0 4px;
    ::v-deep .el-button {
      width: 100%;
      font-weight: 500;
    }
  }
  &__base {
    position: absolute;
    left: 12px;
    right: 12px;
    bottom: -8px;
    height: 9px;
    border-radius: 0 0 9px 9px;
    background: linear-gradient(180deg, #111827, #020617);
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.35);
  }
}
.pile-screen {
  &__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    padding-bottom: 5px;
    border-bottom: 1px solid rgba(110, 231, 183, 0.16);
    font-size: 9px;
    color: #6b9e8a;
    white-space: nowrap;
  }
  &__clock {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    letter-spacing: 0.2px;
  }
  &__signal {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    color: #6b7280;
    &.is-on {
      color: #6ee7b7;
    }
  }
  &__hero {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 106px;
    padding: 4px 0;
  }
  &__hero-title {
    display: flex;
    align-items: center;
    gap: 3px;
    font-size: 12px;
    font-weight: 600;
    color: #d1fae5;
    letter-spacing: 0.2px;
  }
  &__welcome {
    margin-top: 7px;
    font-size: 11px;
    color: #fde68a;
    line-height: 1.5;
  }
  &__welcome-sub {
    margin-top: 4px;
    font-size: 10px;
    color: #6b9e8a;
  }
  &__charging-list {
    display: flex;
    flex-direction: column;
    gap: 5px;
    margin-top: 6px;
  }
  &__more {
    font-size: 9px;
    color: #6b9e8a;
  }
  &__price-row {
    display: grid;
    grid-template-columns: 1.35fr 1fr;
    gap: 5px;
  }
  &__price,
  &__period {
    padding: 5px 6px;
    background: rgba(16, 185, 129, 0.08);
    border: 1px solid rgba(52, 211, 153, 0.16);
    border-radius: 5px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    > span {
      font-size: 9px;
      color: #6b9e8a;
    }
    > b {
      font-size: 11px;
      color: #a7f3d0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
  &__price div {
    display: flex;
    align-items: baseline;
    gap: 2px;
    b {
      font-size: 15px;
      line-height: 1.1;
      color: #86efac;
      font-weight: 600;
    }
    small {
      font-size: 8px;
      color: #6b9e8a;
    }
  }
  &__foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    padding-top: 5px;
    border-top: 1px solid rgba(110, 231, 183, 0.16);
    font-size: 9px;
    color: #6b9e8a;
  }
  &__device {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
.screen-gun {
  padding: 4px 5px;
  background: rgba(16, 185, 129, 0.06);
  border: 1px solid rgba(52, 211, 153, 0.14);
  border-radius: 5px;
  &.is-paused {
    border-color: rgba(251, 191, 36, 0.32);
  }
  &__line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 3px;
    font-size: 10px;
    b {
      color: #d1fae5;
      font-weight: 600;
    }
    span {
      color: #86efac;
      font-weight: 600;
    }
  }
  &__meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 3px;
    margin-top: 3px;
    font-size: 9px;
    color: #6ee7b7;
    span:last-child {
      color: #fbbf24;
    }
  }
  ::v-deep .el-progress-bar__outer {
    background-color: rgba(255, 255, 255, 0.1);
  }
}
.pile-guns {
  min-width: 0;
  display: flex;
  flex-direction: column;
  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 8px;
  }
  &__title {
    font-size: 13px;
    font-weight: 600;
    color: #303133;
  }
  &__grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
    gap: 10px;
  }
}
.gun-card {
  position: relative;
  padding: 10px 12px;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 10px;
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
  outline: none;
  &:hover {
    border-color: #a0cfff;
    box-shadow: 0 3px 12px rgba(64, 158, 255, 0.12);
  }
  &:focus-visible {
    box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.35);
  }
  &.is-active {
    border-color: #409eff;
    box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.14);
  }
  &.is-charging {
    background: linear-gradient(180deg, #f4fbf4 0%, #ffffff 46%);
    border-color: #b3e19d;
  }
  &.is-paused {
    background: linear-gradient(180deg, #fdf6ec 0%, #ffffff 46%);
    border-color: #f3d19e;
  }
  &.is-fault {
    background: linear-gradient(180deg, #fef0f0 0%, #ffffff 46%);
    border-color: #fab6b6;
  }
  &__head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 6px;
  }
  &__title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 600;
    color: #303133;
    min-width: 0;
    line-height: 1.4;
    word-break: break-all;
  }
  &__plug {
    width: 26px;
    height: 26px;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    background: #ecf5ff;
    color: #409eff;
    font-size: 16px;
  }
  &.is-charging &__plug {
    background: #f0f9eb;
    color: #67c23a;
  }
  &.is-fault &__plug {
    background: #fef0f0;
    color: #f56c6c;
  }
  &.is-paused &__plug {
    background: #fdf6ec;
    color: #e6a23c;
  }
  &__sub {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 6px;
    font-size: 12px;
    color: #606266;
    i {
      margin-right: 2px;
    }
    .is-muted {
      color: #c0c4cc;
    }
    .is-dirty {
      color: #e6a23c;
      font-size: 11px;
    }
  }
  &__charge {
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px dashed #ebeef5;
  }
  &__soc {
    font-size: 12px;
    color: #606266;
    span {
      display: block;
      margin-bottom: 3px;
    }
  }
  &__metrics {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4px 8px;
    margin-top: 8px;
    font-size: 11px;
    div {
      display: flex;
      justify-content: space-between;
      gap: 4px;
      padding: 3px 5px;
      background: #f8f9fb;
      border-radius: 3px;
      min-width: 0;
    }
    span {
      color: #909399;
      flex-shrink: 0;
    }
    b {
      color: #303133;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
  &__idle {
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px dashed #ebeef5;
    font-size: 12px;
    color: #909399;
  }
}
.gun-control-card {
  margin-top: 12px;
  border-radius: 8px;
  ::v-deep .el-card__body {
    padding: 14px 16px;
  }
  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 12px;
    padding-bottom: 10px;
    border-bottom: 1px solid #f0f2f5;
  }
  &__title {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    font-size: 14px;
    font-weight: 600;
    color: #303133;
  }
  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    ::v-deep .el-button + .el-button {
      margin-left: 0;
    }
  }
  &__start {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
}
.pile-telemetry {
  margin-top: 12px;
}

.billing-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.billing-card {
  padding: 14px;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  &__head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px 12px;
    margin-bottom: 12px;
  }
  &__title {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
    > div {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    b {
      font-size: 14px;
      font-weight: 600;
      color: #303133;
      line-height: 1.4;
    }
    > div > span {
      font-size: 12px;
      color: #909399;
      line-height: 1.4;
    }
  }
  &__icon {
    width: 32px;
    height: 32px;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 9px;
    font-size: 17px;
    &.is-blue {
      background: #ecf5ff;
      color: #409eff;
    }
    &.is-green {
      background: #f0f9eb;
      color: #67c23a;
    }
    &.is-orange {
      background: #fdf6ec;
      color: #e6a23c;
    }
  }
  &__actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  &__count {
    font-size: 12px;
    color: #909399;
  }
}
.tariff-overview {
  display: flex;
  align-items: stretch;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
  &__main {
    flex: 1 1 190px;
    padding: 12px 14px;
    background: linear-gradient(135deg, #ecf5ff 0%, #f4f9ff 100%);
    border: 1px solid #d9ecff;
    border-radius: 8px;
    span {
      display: block;
      margin-bottom: 4px;
      font-size: 12px;
      color: #606266;
    }
    div {
      display: flex;
      align-items: baseline;
      gap: 6px;
    }
    b {
      font-size: 24px;
      line-height: 1.1;
      font-weight: 600;
      color: #409eff;
      font-family: SFMono-Regular, Menlo, Consolas, monospace;
    }
    em {
      font-style: normal;
      font-size: 12px;
      color: #909399;
    }
  }
  &__meta {
    flex: 1 1 180px;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    > div {
      padding: 8px 10px;
      background: #f8f9fb;
      border-radius: 6px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 4px;
      min-width: 0;
    }
    span {
      font-size: 11px;
      color: #909399;
    }
    b {
      font-size: 14px;
      font-weight: 600;
      color: #303133;
    }
  }
}
.tariff-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(142px, 1fr));
  gap: 10px;
}
.tariff-card {
  padding: 10px 12px;
  background: #fafbfc;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  transition: border-color 0.15s, box-shadow 0.15s;
  &.is-current {
    background: #fffaf2;
    border-color: #f3c26b;
    box-shadow: 0 2px 10px rgba(230, 162, 60, 0.13);
  }
  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    margin-bottom: 6px;
  }
  &__badge {
    width: 22px;
    height: 22px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 600;
    color: #303133;
    background: #e4e7ed;
    &.is-flag-0 {
      color: #c45656;
      background: #fef0f0;
    }
    &.is-flag-1 {
      color: #b87a15;
      background: #fdf6ec;
    }
    &.is-flag-2 {
      color: #2f6fb3;
      background: #ecf5ff;
    }
    &.is-flag-3 {
      color: #529b2e;
      background: #f0f9eb;
    }
  }
  &__price {
    font-size: 18px;
    font-weight: 600;
    color: #303133;
    line-height: 1.25;
    font-family: SFMono-Regular, Menlo, Consolas, monospace;
    small {
      margin-left: 3px;
      font-size: 11px;
      font-weight: 400;
      color: #909399;
    }
  }
  &__split {
    display: flex;
    flex-direction: column;
    gap: 1px;
    margin-top: 5px;
    font-size: 11px;
    color: #606266;
  }
  &__time {
    margin-top: 6px;
    padding-top: 5px;
    border-top: 1px dashed #ebeef5;
    font-size: 11px;
    color: #606266;
    line-height: 1.3;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }
}
.tariff-schedule {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 10px;
  padding: 8px 10px;
  background: #f8f9fb;
  border-radius: 6px;
  &__label {
    flex-shrink: 0;
    font-size: 12px;
    color: #909399;
    line-height: 22px;
  }
  &__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    ::v-deep .el-tag {
      margin: 0;
    }
  }
}
.billing-empty {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px 14px;
  background: #f8f9fb;
  border: 1px dashed #dcdfe6;
  border-radius: 8px;
  color: #909399;
  > i {
    font-size: 26px;
    color: #c0c4cc;
  }
  &__text {
    flex: 1;
    min-width: 0;
    b {
      display: block;
      margin-bottom: 2px;
      font-size: 13px;
      color: #606266;
    }
    p {
      margin: 0;
      font-size: 12px;
      line-height: 1.5;
      color: #909399;
    }
  }
  &--compact {
    padding: 14px;
  }
}
.tx-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 360px;
  overflow-y: auto;
  padding-right: 2px;
  &::-webkit-scrollbar {
    width: 5px;
  }
  &::-webkit-scrollbar-thumb {
    background: #c0c4cc;
    border-radius: 3px;
  }
}
.tx-item {
  padding: 10px 12px;
  background: #fafbfc;
  border: 1px solid #ebeef5;
  border-left: 3px solid #c0c4cc;
  border-radius: 6px;
  transition: box-shadow 0.15s;
  &:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  }
  &.is-confirmed {
    border-left-color: #67c23a;
  }
  &.is-retrying {
    background: #fffbf2;
    border-left-color: #e6a23c;
  }
  &.is-pending {
    border-left-color: #909399;
  }
  &.is-failed {
    background: #fef7f7;
    border-left-color: #f56c6c;
  }
  &__top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
  &__order {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }
  &__dot {
    width: 6px;
    height: 6px;
    flex-shrink: 0;
    border-radius: 50%;
    background: #909399;
  }
  &.is-confirmed &__dot {
    background: #67c23a;
  }
  &.is-retrying &__dot {
    background: #e6a23c;
  }
  &.is-failed &__dot {
    background: #f56c6c;
  }
  &__code {
    font-family: SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    font-weight: 600;
    color: #303133;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__status {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
  }
  &__retry {
    font-size: 11px;
    color: #e6a23c;
  }
  &__grid {
    display: grid;
    grid-template-columns: 64px 1fr 1fr 1.4fr;
    gap: 8px;
    margin-top: 8px;
    > div {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    span {
      font-size: 11px;
      color: #606266;
    }
    b {
      font-size: 12px;
      font-weight: 600;
      color: #303133;
      font-family: SFMono-Regular, Menlo, Consolas, monospace;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
  &__period {
    color: #409eff !important;
  }
  &__cause b {
    color: #606266;
    font-family: inherit;
    font-weight: 500;
  }
  &__foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 6px;
    padding-top: 5px;
    border-top: 1px dashed #ebeef5;
    font-size: 11px;
    color: #606266;
    i {
      margin-right: 2px;
    }
  }
}
.scenario-target {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #606266;
}
.scenario-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.scenario-group {
  padding: 10px 12px;
  background: #f8f9fb;
  border: 1px solid #f0f2f5;
  border-radius: 8px;
  &--wide {
    grid-column: 1 / -1;
  }
  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-wrap: wrap;
    margin-bottom: 8px;
    > span {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 13px;
      font-weight: 600;
      color: #303133;
      i {
        color: #e6a23c;
      }
    }
    em {
      font-style: normal;
      font-size: 11px;
      color: #909399;
    }
  }
}
.scenario-actions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(136px, 1fr));
  gap: 6px;
  ::v-deep .el-button {
    margin: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 2px;
    width: 100%;
    height: auto;
    min-height: 48px;
    padding: 7px 10px;
    line-height: 1.35;
    white-space: normal;
    text-align: left;
    > span {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      font-size: 12px;
      font-weight: 500;
    }
    small {
      font-size: 11px;
      font-weight: 400;
      color: #606266;
    }
  }
}
.scenario-remote {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.scenario-tip {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 10px;
  padding: 8px 10px;
  background: #f4f9ff;
  border-radius: 6px;
  color: #606266;
  font-size: 12px;
  line-height: 1.55;
  i {
    margin-top: 2px;
    color: #409eff;
  }
}
@media (max-width: 768px) {
  .billing-card {
    padding: 12px;
  }
  .tariff-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tx-item__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .scenario-grid {
    grid-template-columns: 1fr;
  }
  .scenario-remote {
    ::v-deep .el-select,
    ::v-deep .el-button {
      width: 100% !important;
    }
  }
  .scenario-target {
    width: 100%;
    ::v-deep .el-select {
      flex: 1;
      width: auto !important;
    }
  }
  .billing-empty {
    flex-wrap: wrap;
    ::v-deep .el-button {
      width: 100%;
    }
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
  .telemetry-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 992px) {
  .pile-stage {
    grid-template-columns: 1fr;
  }
  .pile-cabinet {
    width: 210px;
    margin: 0 auto;
  }
}
@media (max-width: 768px) {
  .config-template-row {
    flex-wrap: wrap;
    &__label {
      width: 100%;
    }
  }
  .config-footer,
  .config-actions {
    flex-direction: column;
    ::v-deep .el-button {
      width: 100%;
    }
  }
  .pile-cabinet {
    width: 100%;
    min-height: 330px;
  }
  .pile-guns__grid {
    grid-template-columns: 1fr;
  }
  .gun-control-card ::v-deep .el-form-item__label {
    float: none;
    display: block;
    width: auto !important;
    text-align: left;
    padding: 0 0 4px;
  }
  .gun-control-card ::v-deep .el-form-item__content {
    margin-left: 0 !important;
  }
  .gun-control-card__start {
    ::v-deep .el-input {
      width: 100% !important;
    }
    ::v-deep .el-button {
      width: 100%;
    }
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
