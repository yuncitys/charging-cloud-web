import request from '@/utils/request'

// 列表
export function getList(data) {
  return request({
    url: '/api/permission/admin/findAdminUserList',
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

// 编辑运营商
// export function updateAdminUser(data) {
// 	return request({
// 		url: '/api/permission/admin/updateAdminUser',
// 		method: 'post',
// 		headers: {
// 			"Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
// 		},
// 		transformRequest: [
// 			function(data) {
// 				var ret = ''
// 				for (var it in data) {
// 					ret += encodeURIComponent(it) + '=' + encodeURIComponent(data[it]) + '&'
// 				}
// 				ret = ret.substring(0, ret.lastIndexOf('&'))
// 				return ret
// 			}
// 		],
// 		data
// 	})
// }
export function updateAdminUser(data) {
  return request({
    url: '/api/permission/admin/updateAdminUser',
    method: 'post',
    data
  })
}

// 删除运营商
export function deleteAdminUser(data) {
  return request({
    url: '/api/permission/admin/deleteAdminUser',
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

// 添加代理商
// export function addAdminUser(data) {
// 	return request({
// 		url: '/api/permission/admin/addAdminUser',
// 		method: 'post',
// 		headers: {
// 			"Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
// 		},
// 		transformRequest: [
// 			function(data) {
// 				var ret = ''
// 				for (var it in data) {
// 					ret += encodeURIComponent(it) + '=' + encodeURIComponent(data[it]) + '&'
// 				}
// 				ret = ret.substring(0, ret.lastIndexOf('&'))
// 				return ret
// 			}
// 		],
// 		data
// 	})
// }
export function addAdminUser(data) {
  return request({
    url: '/api/permission/admin/addAdminUser',
    method: 'post',
    data
  })
}

// 初始化密码
export function editPasswordAdminUser(data) {
  return request({
    url: '/api/permission/admin/editPasswordAdminUser',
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

// 下级列表
export function findAdminUserSonList(data) {
  return request({
    url: '/api/permission/admin/findAdminUserSonList',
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

// 获取角色列表
export function findRoleList(data) {
  return request({
    url: '/api/permission/role/findRoleList',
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

// 冻结账户
export function freezeAdminUser(data) {
  return request({
    url: '/api/permission/admin/freezeAdminUser',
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

// 获取运营商
export function getOperator() {
  return request({
    url: '/api/permission/admin/getOperatorList',
    method: 'post',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
    }
  })
}

// 获取系统帐号
export function getAgent() {
  return request({
    url: '/api/permission/admin/getAgentList',
    method: 'post',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
    }
  })
}

// 解邦账户
export function unbindingAccount(data) {
  return request({
    url: '/api/permission/admin/unbindingAccount',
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

// 获取帐号权限ID
export function getDataPermissionsIdList(data) {
  return request({
    url: '/api/permission/dataPermissions/getDataPermissionsIdList',
    method: 'POST',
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
