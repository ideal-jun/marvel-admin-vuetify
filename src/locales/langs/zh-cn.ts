const local: App.I18n.Schema = {
  system: {
    title: 'Marvel 管理系统',
    initializing: '正在初始化工作台',
    updateTitle: '系统版本更新通知',
    updateContent: '检测到系统有新版本发布，是否立即刷新页面？',
    updateConfirm: '立即刷新',
    updateCancel: '稍后再说'
  },
  request: {
    timeout: '请求超时，请重试',
    network: '网络连接失败，请检查网络后重试',
    unauthorized: '登录已失效，请重新登录',
    forbidden: '没有权限执行此操作',
    tooMany: '操作过于频繁，请稍后重试',
    unavailable: '服务暂时不可用，请稍后重试',
    failed: '请求失败，请重试'
  },
  validation: {
    select: '请选择{label}',
    fill: '请填写{label}',
    maxLength: '{label}不能超过{limit}个字符',
    accountLength: '用户账号至少需要2个字符',
    phone: '请输入正确的手机号',
    email: '请输入正确的邮箱地址',
    dictType: '以小写字母开头，只能使用小写字母、数字和下划线',
    permission: '权限标识格式应为 system:user:list',
    query: '路由参数应为 JSON 对象'
  },
  common: {
    moreActions: '更多操作',
    moreListActions: '更多列表操作',
    expandNode: '展开{label}',
    collapseNode: '收起{label}',
    uploadImage: '上传图片',
    uploadFile: '上传文件',
    uploaded: '文件已上传',
    remove: '移除',
    imported: '导入完成',
    chooseExcel: '选择 Excel 文件',
    templateDownload: '下载导入模板',
    confirmImport: '确认导入',
    save: '保存',
    saved: '保存成功',
    back: '返回',
    done: '操作成功',
    confirmAction: '操作确认',
    ok: '确定',
    remark: '备注',
    required: '此项必填',

    action: '操作',
    add: '新增',
    addSuccess: '添加成功',
    backToHome: '返回首页',
    batchDelete: '批量删除',
    cancel: '取消',
    close: '关闭',
    check: '勾选',
    selectAll: '全选',
    expandColumn: '展开列',
    columnSetting: '列设置',
    config: '配置',
    confirm: '确认',
    delete: '删除',
    deleteSuccess: '删除成功',
    confirmDelete: '确认删除吗？',
    edit: '编辑',
    warning: '警告',
    error: '错误',
    index: '序号',
    keywordSearch: '请输入关键词搜索',
    searchHint: '您的搜索结果将显示在这里',
    logout: '退出登录',
    logoutConfirm: '确认退出登录吗？',
    details: '详情',
    lookForward: '敬请期待',
    modify: '修改',
    modifySuccess: '修改成功',
    noData: '没找到相关结果，换个关键词试试吧',
    operate: '操作',
    pleaseCheckValue: '请检查输入的值是否合法',
    refresh: '刷新',
    reset: '重置',
    search: '搜索',
    activeFilters: '已筛选 {count} 项',
    switch: '切换',
    tip: '提示',
    trigger: '触发',
    update: '更新',
    updateSuccess: '更新成功',
    userCenter: '个人中心',
    yesOrNo: {
      yes: '是',
      no: '否'
    }
  },
  theme: {
    themeDrawerTitle: '主题配置',
    tabs: {
      appearance: '外观',
      layout: '布局',
      general: '通用',
      preset: '预设'
    },
    appearance: {
      themeSchema: {
        title: '主题模式',
        light: '亮色模式',
        dark: '暗黑模式',
        system: '跟随系统'
      },
      grayscale: '灰色模式',
      colourWeakness: '色弱模式',
      themeColor: {
        title: '主题颜色',
        primary: '主色',
        info: '信息色',
        success: '成功色',
        warning: '警告色',
        error: '错误色',
        followPrimary: '跟随主色'
      },
      themeRadius: {
        title: '主题圆角'
      },
      preset: {
        title: '主题预设',
        apply: '应用',
        applySuccess: '预设应用成功',
        default: {
          name: '默认预设',
          desc: 'Marvel 默认主题预设'
        },
        dark: {
          name: '暗色预设',
          desc: '适用于夜间使用的暗色主题预设'
        },
        compact: {
          name: '紧凑型',
          desc: '适用于小屏幕的紧凑布局预设'
        },
        azir: {
          name: 'Azir的预设',
          desc: '是 Azir 比较喜欢的莫兰迪色系冷淡风'
        }
      }
    },
    layout: {
      layoutMode: {
        title: '布局模式',
        vertical: '左侧菜单模式',
        horizontal: '顶部菜单模式',
        vertical_detail: '左侧菜单布局，菜单在左，内容在右。',
        horizontal_detail: '顶部菜单布局，菜单在顶部，内容在下方。'
      },
      tab: {
        title: '标签栏设置',
        visible: '显示标签栏',
        cache: '标签栏信息缓存',
        cacheTip: '离开页面后仍然保留标签栏信息',
        height: '标签栏高度',
        mode: {
          title: '标签栏风格',
          slider: '滑块风格',
          chrome: '谷歌风格',
          button: '按钮风格'
        },
        closeByMiddleClick: '鼠标中键关闭标签页',
        closeByMiddleClickTip: '启用后可以使用鼠标中键点击标签页进行关闭'
      },
      header: {
        title: '头部设置',
        height: '头部高度',
        breadcrumb: {
          visible: '显示面包屑',
          showIcon: '显示面包屑图标'
        }
      },
      sider: {
        title: '侧边栏设置',
        inverted: '深色侧边栏',
        width: '侧边栏宽度',
        collapsedWidth: '侧边栏折叠宽度',
        mixWidth: '混合布局侧边栏宽度',
        mixCollapsedWidth: '混合布局侧边栏折叠宽度',
        mixChildMenuWidth: '混合布局子菜单宽度',
        autoSelectFirstMenu: '自动选择第一个子菜单',
        autoSelectFirstMenuTip: '点击一级菜单时，自动选择并导航到第一个子菜单的最深层级'
      },
      footer: {
        title: '底部设置',
        visible: '显示底部',
        fixed: '固定底部',
        height: '底部高度',
        right: '底部居右'
      },
      content: {
        title: '内容区域设置',
        scrollMode: {
          title: '滚动模式',
          tip: '由 VMain 与文档滚动承载',
          content: '主体滚动'
        },
        page: {
          animate: '页面切换动画',
          mode: {
            title: '页面切换动画类型',
            'fade-slide': '滑动',
            fade: '淡入淡出',
            'fade-bottom': '底部消退',
            'fade-scale': '缩放消退',
            'zoom-fade': '渐变',
            'zoom-out': '闪现',
            none: '无'
          }
        },
        fixedHeaderAndTab: '固定头部和标签栏'
      }
    },
    general: {
      title: '通用设置',
      watermark: {
        title: '水印设置',
        visible: '显示全屏水印',
        text: '自定义水印文本',
        enableUserName: '启用用户名水印',
        enableTime: '显示当前时间',
        timeFormat: '时间格式'
      },
      multilingual: {
        title: '多语言设置',
        visible: '显示多语言按钮'
      },
      globalSearch: {
        title: '全局搜索设置',
        visible: '显示全局搜索按钮'
      }
    },
    configOperation: {
      copyConfig: '复制配置',
      copySuccessMsg: '复制成功，请替换 src/theme/settings.ts 中的变量 themeSettings',
      resetConfig: '重置配置',
      resetSuccessMsg: '重置成功'
    }
  },
  route: {
    login: '登录',
    403: '无权限',
    404: '页面不存在',
    500: '服务器错误',
    'user-center': '个人中心',
    home: '首页'
  },
  page: {
    userCenter: {
      basicInfo: '基本资料',
      devices: '登录设备',
      currentDevice: '当前设备',
      signOutDevice: '下线',
      deviceQuestion: '确认退出 {device} 上的登录？',
      deviceRemoved: '该设备已退出登录',
      noDevices: '暂无登录设备',
      security: '安全设置',
      age: '年龄',
      address: '地址',
      signature: '个性签名',
      signaturePlaceholder: '一句话介绍自己',
      empty: '未填写',
      nickNameRequired: '请输入昵称',
      saveSuccess: '基本资料已保存',
      password: {
        oldPassword: '当前密码',
        newPassword: '新密码',
        confirmPassword: '确认新密码',
        submit: '修改密码',
        success: '密码修改成功'
      }
    },
    manage: {
      common: {
        status: {
          enable: '启用',
          disable: '禁用'
        }
      },
      user: {
        title: '用户列表',
        department: '部门',
        departments: '部门结构',
        findDept: '请输入部门名称',
        filters: '筛选条件',
        created: '创建时间',
        startDate: '开始日期',
        endDate: '结束日期',
        userId: '用户编号',
        summary: '共 {total} 条记录',
        selectedCount: '已选 {count} 人',
        dateError: '请选择完整的日期范围，结束日期不能早于开始日期',
        userName: '用户名',
        userGender: '性别',
        nickName: '昵称',
        userPhone: '手机号',
        userEmail: '邮箱',
        userStatus: '用户状态',
        userRole: '用户角色',
        form: {
          userName: '请输入用户名',
          userGender: '请选择性别',
          nickName: '请输入昵称',
          userPhone: '请输入手机号',
          userEmail: '请输入邮箱',
          userStatus: '请选择用户状态',
          userRole: '请选择用户角色'
        },
        showTree: '显示部门树',
        hideTree: '收起部门树',
        importUsers: '导入用户',
        exportUsers: '导出用户',
        templateName: '用户导入模板',
        importHint: '部门名称请按模板填写完整路径，例如「总公司/市场部」。',
        updateExisting: '更新已存在的用户',
        assignRoles: '分配角色',
        roleRequired: '请至少选择一个角色',
        assigned: '已分配角色',
        permissionKey: '权限字符',
        resetPassword: '重置密码',
        newPassword: '新密码',
        unlock: '解锁账户',
        disable: '停用',
        enable: '启用',
        deleteQuestion: '确认删除选中的 {count} 名用户？',
        unlockQuestion: '确认解锁用户 {name}？',
        disableQuestion: '确认停用用户 {name}？',
        enableQuestion: '确认启用用户 {name}？',
        detail: '用户详情',
        backToList: '返回用户列表',
        missing: '无法获取用户信息',
        post: '岗位',
        lastLogin: '最后登录',
        account: '用户账号',
        nicknameLabel: '用户昵称',
        passwordLabel: '登录密码',
        deptLabel: '所属部门',
        phoneLabel: '手机号码',
        rolesLabel: '角色',
        statusLabel: '状态',
        separator: '、',
        addUser: '新增用户',
        editUser: '编辑用户',
        gender: {
          male: '男',
          female: '女'
        }
      },
      role: {
        title: '角色列表',
        roleName: '角色名称',
        roleCode: '角色编码',
        roleStatus: '角色状态',
        roleDesc: '角色描述',
        menuAuth: '菜单权限',
        buttonAuth: '按钮权限',
        form: {
          roleName: '请输入角色名称',
          roleCode: '请输入角色编码',
          roleStatus: '请选择角色状态',
          roleDesc: '请输入角色描述'
        },
        addRole: '新增角色',
        editRole: '编辑角色'
      },
      menu: {
        home: '首页',
        title: '菜单列表',
        id: 'ID',
        parentId: '父级菜单ID',
        menuType: '菜单类型',
        menuName: '菜单名称',
        routeName: '路由名称',
        routePath: '路由路径',
        pathParam: '路径参数',
        layout: '布局',
        page: '页面组件',
        i18nKey: '国际化key',
        icon: '图标',
        localIcon: '本地图标',
        iconTypeTitle: '图标类型',
        order: '排序',
        constant: '常量路由',
        keepAlive: '缓存路由',
        href: '外链',
        hideInMenu: '隐藏菜单',
        activeMenu: '高亮的菜单',
        multiTab: '支持多页签',
        fixedIndexInTab: '固定在页签中的序号',
        query: '路由参数',
        button: '按钮',
        buttonCode: '按钮编码',
        buttonDesc: '按钮描述',
        menuStatus: '菜单状态',
        form: {
          home: '请选择首页',
          menuType: '请选择菜单类型',
          menuName: '请输入菜单名称',
          routeName: '请输入路由名称',
          routePath: '请输入路由路径',
          pathParam: '请输入路径参数',
          page: '请选择页面组件',
          layout: '请选择布局组件',
          i18nKey: '请输入国际化key',
          icon: '请输入 MDI 图标名',
          localIcon: '请选择本地图标',
          order: '请输入排序',
          keepAlive: '请选择是否缓存路由',
          href: '请输入外链',
          hideInMenu: '请选择是否隐藏菜单',
          activeMenu: '请选择高亮的菜单的路由名称',
          multiTab: '请选择是否支持多标签',
          fixedInTab: '请选择是否固定在页签中',
          fixedIndexInTab: '请输入固定在页签中的序号',
          queryKey: '请输入路由参数Key',
          queryValue: '请输入路由参数Value',
          button: '请选择是否按钮',
          buttonCode: '请输入按钮编码',
          buttonDesc: '请输入按钮描述',
          menuStatus: '请选择菜单状态'
        },
        addMenu: '新增菜单',
        expandAll: '全部展开',
        collapseAll: '全部收起',
        editMenu: '编辑菜单',
        addChildMenu: '新增子菜单',
        type: {
          directory: '目录',
          menu: '菜单'
        },
        iconType: {
          mdi: 'MDI 图标',
          local: '本地图标'
        }
      }
    },
    login: {
      common: {
        refreshCaptcha: '换一张验证码',
        loginOrRegister: '登录 / 注册',
        userName: '用户名',
        phone: '手机号',
        code: '验证码',
        password: '密码',
        confirmPassword: '确认密码',
        userNamePlaceholder: '请输入用户名',
        phonePlaceholder: '请输入手机号',
        codePlaceholder: '请输入验证码',
        passwordPlaceholder: '请输入密码',
        confirmPasswordPlaceholder: '请再次输入密码',
        codeLogin: '验证码登录',
        confirm: '确定',
        back: '返回',
        validateSuccess: '验证成功',
        loginSuccess: '登录成功',
        welcomeBack: '欢迎回来，{userName} ！'
      },
      pwdLogin: {
        title: '密码登录'
      }
    },
    home: {
      tasks: '我的任务',
      messages: '最近消息',
      viewAll: '查看全部',
      openQueue: '前往任务列表',
      retry: '加载失败，点击重试',
      waiting: '待办',
      done: '已办',
      mine: '我发起的',
      copy: '抄送',
      noticeList: '通知公告',
      systemList: '系统',
      workflowList: '工作流',
      noMessages: '暂无消息',
      noTasks: '暂无任务',
      greeting: '你好，{userName}',
      links: '快捷入口',
      pages: '可访问页面',
      roles: '角色',
      tabs: '已打开标签',
      distribution: '菜单分布',
      creativity: '创意'
    }
  },
  form: {
    required: '不能为空',
    userName: {
      required: '请输入用户名',
      invalid: '用户名格式不正确'
    },
    phone: {
      required: '请输入手机号',
      invalid: '手机号格式不正确'
    },
    pwd: {
      required: '请输入密码',
      invalid: '密码格式不正确，6-18位字符，包含字母、数字、下划线'
    },
    confirmPwd: {
      required: '请输入确认密码',
      invalid: '两次输入密码不一致'
    },
    code: {
      required: '请输入验证码',
      invalid: '验证码格式不正确'
    },
    email: {
      required: '请输入邮箱',
      invalid: '邮箱格式不正确'
    }
  },
  dropdown: {
    closeCurrent: '关闭',
    closeOther: '关闭其它',
    closeLeft: '关闭左侧',
    closeRight: '关闭右侧',
    closeAll: '关闭所有',
    pin: '固定标签',
    unpin: '取消固定'
  },
  icon: {
    themeConfig: '主题配置',
    themeSchema: '主题模式',
    lang: '切换语言',
    fullscreen: '全屏',
    fullscreenExit: '退出全屏',
    reload: '刷新页面',
    collapse: '折叠菜单',
    expand: '展开菜单',
    pin: '固定',
    unpin: '取消固定'
  },
  datatable: {
    itemCount: '共 {total} 条',
    fixed: {
      left: '左固定',
      right: '右固定',
      unFixed: '取消固定'
    }
  }
};

export default local;
