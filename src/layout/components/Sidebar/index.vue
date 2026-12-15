<template>
  <div :class="{'has-logo':showLogo}">
    <logo v-if="showLogo" :collapse="isCollapse" />
    <el-scrollbar wrap-class="scrollbar-wrapper">
      <!-- logo -->
      <div>
        <div v-if="!isCollapse" class="logoBox">
          <div class="logoItem flex">
            <div class="logoImgBox">
              <img v-if="logoData.LOGO_IMG" :src="logoData.LOGO_IMG" class="logoImg">
              <!-- <img src="../../../assets/logo.png" class="logoImg" v-else/> -->
            </div>
            <div class="logoText" :title="logoData.TITLE ? logoData.TITLE : '智慧充电运营平台'">
              {{ logoData.TITLE ? logoData.TITLE : '智慧充电运营平台' }}
            </div>
          </div>
        </div>
        <div v-if="isCollapse" class="logoBox">
          <div class="logoItem flex">
            <div>
              <img v-if="logoData.LOGO_IMG" :src="logoData.LOGO_IMG" class="logoImg">
              <!-- <img src="../../../assets/logo-xy.png" class="logoImg"
                style="width: 20px;height: 20px;margin-left: 10px;" /> -->
            </div>
          </div>
        </div>
      </div>

      <el-menu
        :default-active="activeMenu"
        :collapse="isCollapse"
        :background-color="variables.menuBg"
        :text-color="variables.menuText"
        :unique-opened="true"
        :active-text-color="variables.menuActiveText"
        :collapse-transition="false"
        mode="vertical"
        class="leftElmenuClass sidebar-only-menu"
        @select="handleMenuSelect"
      >
        <sidebar-only-item
          v-for="item in leftMeunList"
          :key="String(item.id || item.title)"
          :item="item"
        />
      </el-menu>
    </el-scrollbar>
  </div>
</template>

<script>
import {
  mapGetters
} from 'vuex'
import Logo from './Logo'
import SidebarOnlyItem from '../SidebarOnly/SidebarOnlyItem'
import variables from '@/styles/tokens.module.scss'
import { pickFollowPath } from '@/router/routePermission'
export default {
  name: 'LayoutSidebar',
  components: {
    SidebarOnlyItem,
    Logo
  },
  data() {
    return {
      activeMenu: ''
    }
  },
  // 监听执行
  watch: {
    $route(route) {
      // 详情/隐藏页用 authFollow 高亮父菜单，避免侧边栏停留在上一页（authFollow 可为数组）
      const meta = (route && route.meta) || {}
      const allowed = this.$store.state.permission && this.$store.state.permission.allowedHrefs
      this.activeMenu = pickFollowPath(meta, allowed, route) || (route && route.path) || ''
    }
  },
  created() {
    // let list = window.sessionStorage.getItem("leftmeunList");
    const list = window.localStorage.getItem('leftMeunList')
    if (list) {
      this.$store.commit('permission/setLeftMeunList', JSON.parse(list))
    } else {
      this.$store.commit('permission/setLeftMeunList', [])
    }
    // 以当前路由为准（详情页跟随父菜单），并同步 localStorage，避免高亮停留旧菜单
    const meta = this.$route.meta || {}
    const allowed = this.$store.state.permission && this.$store.state.permission.allowedHrefs
    this.activeMenu = pickFollowPath(meta, allowed, this.$route) || this.$route.path
    if (this.$route.path) {
      window.localStorage.setItem('activeMenu', this.activeMenu)
    }
  },
  methods: {
    handleMenuSelect(index) {
      if (index && index.startsWith('/')) {
        if (this.$route.path !== index) {
          this.$router.push({ path: index })
        }
        this.activeMenu = index
        window.localStorage.setItem('activeMenu', index)
      }
    },
    onClick(name) {
      this.handleMenuSelect(name)
    }
  },
  computed: {
    ...mapGetters([
      'permission_routes',
      'sidebar'
    ]),
    showLogo() {
      return this.$store.state.settings.sidebarLogo
    },
    variables() {
      return variables
    },
    isCollapse() {
      return !this.sidebar.opened
    },
    leftMeunList() {
      return this.$store.getters.leftMeunList
    },
    logoData() {
      return this.$store.getters.logoData
    }
  }
}

</script>
<style scoped lang="scss">
  // #app .hideSidebar .el-submenu>.el-submenu__title {
  //   padding-left: 20px !important;
  // }

  @import "~@/styles/variables.scss";

  .logoBox {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    box-sizing: border-box;
    padding: 0 12px;
    overflow: hidden;

    .logoItem {
      width: 100%;
      height: 60px;
      display: flex;
      align-items: center;
      min-width: 0;

      .logoImgBox {
        flex-shrink: 0;
        padding: 0 10px;
      }

      .logoImg {
        width: 30px;
        height: 30px;
        display: block;
      }

      .logoText {
        flex: 1;
        min-width: 0;
        font-size: 16px;
        color: rgb(49, 48, 48);
        font-weight: bold;
        margin-left: 10px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
  }

  .active {
    color: #1890FF;
  }

  .iconColor {
    color: #FFFFFF;
  }

  .leftElmenuClass {
    border: none !important;

    &.sidebar-only-menu {
      .el-submenu > .el-submenu__title {
        height: auto !important;
        line-height: normal !important;
        padding: 3px 6px !important;
        display: flex;
        align-items: center;

        .sidebar-only-icon {
          padding: 12px 8px;
          border-radius: 8px;
        }

        .sidebar-only-title-text {
          flex: 1;
          min-width: 0;
          padding: 12px 8px;
          border-radius: 8px;
          margin-right: 20px;
        }

        &:hover {
          background: none !important;
          color: $menuActiveText !important;

          .sidebar-only-icon {
            color: $menuActiveText !important;
          }
        }
      }

      .el-submenu.is-opened > .el-submenu__title,
      .el-submenu.is-active > .el-submenu__title {
        color: $menuActiveText !important;

        .sidebar-only-icon,
        .sidebar-only-title-text {
          color: $menuActiveText !important;
        }

        .el-submenu__icon-arrow {
          color: $menuActiveText !important;
        }
      }

      .el-submenu .el-submenu > .el-submenu__title {
        padding-left: 18px !important;
      }

      .el-submenu .el-submenu .el-submenu > .el-submenu__title {
        padding-left: 30px !important;
      }

      .el-menu-item {
        padding: 3px 6px !important;
        height: auto !important;
        line-height: normal !important;
        color: $menuText !important;
        font-size: 14px !important;
        overflow: hidden;

        .sidebar-only-item-inner {
          flex: 1;
          display: flex;
          align-items: center;
          padding: 12px 8px;
          border-radius: 8px;
        }

        &:hover {
          background: none !important;
          color: $menuActiveText !important;

          .sidebar-only-item-inner {
            color: $menuActiveText !important;
          }

          .sidebar-only-icon {
            color: $menuActiveText !important;
          }
        }
      }

      .el-menu-item.is-active {
        padding: 3px 6px !important;
        background: none !important;
        color: white !important;

        .sidebar-only-item-inner {
          background: $menuActiveBg !important;
          color: white !important;
          font-weight: 600;

          .sidebar-only-icon {
            color: white !important;
          }
        }
      }

      .el-submenu .el-menu-item {
        padding: 3px 6px !important;

        .sidebar-only-item-inner {
          margin-left: 12px;
          margin-right: 12px;
        }
      }

      .sidebar-only-icon {
        font-size: 15px;
        margin-right: 6px;
        flex-shrink: 0;
      }

      .sidebar-only-title-text,
      .sidebar-only-item-text {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
  }

  .leftElmenuClass.sidebar-only-menu.el-menu--collapse {
    .el-menu-item {
      display: flex;
      justify-content: center;
      padding-left: 0 !important;
    }

    .el-submenu > .el-submenu__title {
      display: flex !important;
      justify-content: center !important;
      padding-left: 0 !important;

      .el-submenu__icon-arrow {
        display: none;
      }
    }
  }
</style>
