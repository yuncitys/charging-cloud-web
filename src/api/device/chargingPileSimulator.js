import request from '@/utils/request'

export function connect(data) {
  return request({
    url: '/api/message/chargePileSimulator/connect',
    method: 'post',
    headers: {
      'Content-Type': 'application/json; charset=UTF-8'
    },
    data
  })
}

export function disconnect(data) {
  return request({
    url: '/api/message/chargePileSimulator/disconnect',
    method: 'post',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
    },
    transformRequest: [
      function(data) {
        var ret = ''
        for (var it in data) {
          ret += encodeURIComponent(it) + '=' + encodeURIComponent(data[it]) + '&'
        }
        ret = ret.substring(0, ret.lastIndexOf('&'))
        return ret
      }
    ],
    data
  })
}

export function listSimulatorSessions() {
  return request({
    url: '/api/message/chargePileSimulator/sessions',
    method: 'get',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
    }
  })
}

export function connectStatus(chargePointId) {
  return request({
    url: '/api/message/chargePileSimulator/connectStatus/' + chargePointId,
    method: 'get',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
    }
  })
}

export function trigger(data) {
  return request({
    url: '/api/message/chargePileSimulator/trigger',
    method: 'post',
    headers: {
      'Content-Type': 'application/json; charset=UTF-8'
    },
    data
  })
}

export function syncGunStatus(data) {
  return request({
    url: '/api/message/chargePileSimulator/syncGunStatus',
    method: 'post',
    headers: {
      'Content-Type': 'application/json; charset=UTF-8'
    },
    data
  })
}

export function controlSimulator(data) {
  return request({
    url: '/api/message/chargePileSimulator/control',
    method: 'post',
    headers: {
      'Content-Type': 'application/json; charset=UTF-8'
    },
    data
  })
}

export function saveSimulatorConfig(data) {
  return request({
    url: '/api/message/chargePileSimulator/config',
    method: 'post',
    headers: {
      'Content-Type': 'application/json; charset=UTF-8'
    },
    data
  })
}

export function resetSimulatorConfig(data) {
  const body = 'chargePointId=' + encodeURIComponent(data.chargePointId || '')
  return request({
    url: '/api/message/chargePileSimulator/config/reset',
    method: 'post',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
    },
    data: body
  })
}

export function cardStartSimulator(data) {
  return request({
    url: '/api/message/chargePileSimulator/cardStart',
    method: 'post',
    headers: {
      'Content-Type': 'application/json; charset=UTF-8'
    },
    data
  })
}
