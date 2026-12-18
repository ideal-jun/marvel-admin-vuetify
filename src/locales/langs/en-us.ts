const local: App.I18n.Schema = {
  system: {
    title: 'Marvel Admin',
    initializing: 'Initializing workspace',
    updateTitle: 'System Version Update Notification',
    updateContent: 'A new version of the system has been detected. Do you want to refresh the page immediately?',
    updateConfirm: 'Refresh immediately',
    updateCancel: 'Later'
  },
  request: {
    timeout: 'The request timed out. Please try again.',
    network: 'Check your network connection and try again.',
    unauthorized: 'Your session has expired. Please sign in again.',
    forbidden: 'You do not have permission to perform this action.',
    tooMany: 'Too many requests. Please try again later.',
    unavailable: 'The service is temporarily unavailable. Please try again later.',
    failed: 'The request failed. Please try again.'
  },
  validation: {
    select: 'Select a value for {label}',
    fill: '{label} is required',
    maxLength: '{label} must be at most {limit} characters',
    accountLength: 'Username must contain at least 2 characters',
    phone: 'Enter a valid mobile number',
    email: 'Enter a valid email address',
    dictType: 'Start with a lowercase letter and use only lowercase letters, digits and underscores',
    permission: 'Use the permission format system:user:list',
    query: 'Route parameters must be a JSON object'
  },
  common: {
    moreActions: 'More actions',
    moreListActions: 'More list actions',
    expandNode: 'Expand {label}',
    collapseNode: 'Collapse {label}',
    uploadImage: 'Upload image',
    uploadFile: 'Upload file',
    uploaded: 'File uploaded',
    remove: 'Remove',
    imported: 'Import complete',
    chooseExcel: 'Select an Excel file',
    templateDownload: 'Download template',
    confirmImport: 'Import',
    save: 'Save',
    saved: 'Saved',
    back: 'Back',
    done: 'Operation successful',
    confirmAction: 'Confirm action',
    ok: 'OK',
    remark: 'Notes',
    required: 'This field is required',

    action: 'Action',
    add: 'Add',
    addSuccess: 'Add Success',
    backToHome: 'Back to home',
    batchDelete: 'Batch Delete',
    cancel: 'Cancel',
    close: 'Close',
    check: 'Check',
    selectAll: 'Select All',
    expandColumn: 'Expand Column',
    columnSetting: 'Column Setting',
    config: 'Config',
    confirm: 'Confirm',
    delete: 'Delete',
    deleteSuccess: 'Delete Success',
    confirmDelete: 'Are you sure you want to delete?',
    edit: 'Edit',
    warning: 'Warning',
    error: 'Error',
    index: 'Index',
    keywordSearch: 'Please enter keyword',
    searchHint: 'Your search results will appear here',
    logout: 'Logout',
    logoutConfirm: 'Are you sure you want to log out?',
    details: 'Details',
    lookForward: 'Coming soon',
    modify: 'Modify',
    modifySuccess: 'Modify Success',
    noData: 'No results found. Try a different keyword.',
    operate: 'Operate',
    pleaseCheckValue: 'Please check whether the value is valid',
    refresh: 'Refresh',
    reset: 'Reset',
    search: 'Search',
    activeFilters: '{count} active',
    switch: 'Switch',
    tip: 'Tip',
    trigger: 'Trigger',
    update: 'Update',
    updateSuccess: 'Update Success',
    userCenter: 'User Center',
    yesOrNo: {
      yes: 'Yes',
      no: 'No'
    }
  },
  theme: {
    themeDrawerTitle: 'Theme Configuration',
    tabs: {
      appearance: 'Appearance',
      layout: 'Layout',
      general: 'General',
      preset: 'Preset'
    },
    appearance: {
      themeSchema: {
        title: 'Theme Schema',
        light: 'Light',
        dark: 'Dark',
        system: 'Follow System'
      },
      grayscale: 'Grayscale',
      colourWeakness: 'Colour Weakness',
      themeColor: {
        title: 'Theme Color',
        primary: 'Primary',
        info: 'Info',
        success: 'Success',
        warning: 'Warning',
        error: 'Error',
        followPrimary: 'Follow Primary'
      },
      themeRadius: {
        title: 'Theme Radius'
      },
      preset: {
        title: 'Theme Presets',
        apply: 'Apply',
        applySuccess: 'Preset applied successfully',
        default: {
          name: 'Default Preset',
          desc: 'Default theme preset with balanced settings'
        },
        dark: {
          name: 'Dark Preset',
          desc: 'Dark theme preset for night time usage'
        },
        compact: {
          name: 'Compact Preset',
          desc: 'Compact layout preset for small screens'
        },
        azir: {
          name: "Azir's Preset",
          desc: 'It is a cold and elegant preset that Azir likes'
        }
      }
    },
    layout: {
      layoutMode: {
        title: 'Layout Mode',
        vertical: 'Vertical Mode',
        horizontal: 'Horizontal Mode',
        vertical_detail: 'Vertical menu layout, with the menu on the left and content on the right.',
        horizontal_detail: 'Horizontal menu layout, with the menu at the top and content below.'
      },
      tab: {
        title: 'Tab Settings',
        visible: 'Tab Visible',
        cache: 'Tag Bar Info Cache',
        cacheTip: 'Keep the tab bar information after leaving the page',
        height: 'Tab Height',
        mode: {
          title: 'Tab Mode',
          slider: 'Slider',
          chrome: 'Chrome',
          button: 'Button'
        },
        closeByMiddleClick: 'Close Tab by Middle Click',
        closeByMiddleClickTip: 'Enable closing tabs by clicking with the middle mouse button'
      },
      header: {
        title: 'Header Settings',
        height: 'Header Height',
        breadcrumb: {
          visible: 'Breadcrumb Visible',
          showIcon: 'Breadcrumb Icon Visible'
        }
      },
      sider: {
        title: 'Sider Settings',
        inverted: 'Dark Sider',
        width: 'Sider Width',
        collapsedWidth: 'Sider Collapsed Width',
        mixWidth: 'Mix Sider Width',
        mixCollapsedWidth: 'Mix Sider Collapse Width',
        mixChildMenuWidth: 'Mix Child Menu Width',
        autoSelectFirstMenu: 'Auto Select First Submenu',
        autoSelectFirstMenuTip:
          'When a first-level menu is clicked, the first submenu is automatically selected and navigated to the deepest level'
      },
      footer: {
        title: 'Footer Settings',
        visible: 'Footer Visible',
        fixed: 'Fixed Footer',
        height: 'Footer Height',
        right: 'Right Footer'
      },
      content: {
        title: 'Content Area Settings',
        scrollMode: {
          title: 'Scroll Mode',
          tip: 'Carried by VMain and the document scroll',
          content: 'Content'
        },
        page: {
          animate: 'Page Animate',
          mode: {
            title: 'Page Animate Mode',
            fade: 'Fade',
            'fade-slide': 'Slide',
            'fade-bottom': 'Fade Zoom',
            'fade-scale': 'Fade Scale',
            'zoom-fade': 'Zoom Fade',
            'zoom-out': 'Zoom Out',
            none: 'None'
          }
        },
        fixedHeaderAndTab: 'Fixed Header And Tab'
      }
    },
    general: {
      title: 'General Settings',
      watermark: {
        title: 'Watermark Settings',
        visible: 'Watermark Full Screen Visible',
        text: 'Custom Watermark Text',
        enableUserName: 'Enable User Name Watermark',
        enableTime: 'Show Current Time',
        timeFormat: 'Time Format'
      },
      multilingual: {
        title: 'Multilingual Settings',
        visible: 'Display multilingual button'
      },
      globalSearch: {
        title: 'Global Search Settings',
        visible: 'Display GlobalSearch button'
      }
    },
    configOperation: {
      copyConfig: 'Copy Config',
      copySuccessMsg: 'Copy Success, Please replace the variable "themeSettings" in "src/theme/settings.ts"',
      resetConfig: 'Reset Config',
      resetSuccessMsg: 'Reset Success'
    }
  },
  route: {
    login: 'Login',
    403: 'No Permission',
    404: 'Page Not Found',
    500: 'Server Error',
    'user-center': 'User Center',
    home: 'Home'
  },
  page: {
    userCenter: {
      basicInfo: 'Basic Info',
      devices: 'Devices',
      currentDevice: 'This device',
      signOutDevice: 'Sign out',
      deviceQuestion: 'Sign out of {device}?',
      deviceRemoved: 'Device signed out',
      noDevices: 'No devices found',
      security: 'Security',
      age: 'Age',
      address: 'Address',
      signature: 'Signature',
      signaturePlaceholder: 'Say something about yourself',
      empty: 'Not set',
      nickNameRequired: 'Please enter a nickname',
      saveSuccess: 'Profile saved',
      password: {
        oldPassword: 'Current Password',
        newPassword: 'New Password',
        confirmPassword: 'Confirm Password',
        submit: 'Change Password',
        success: 'Password changed'
      }
    },
    manage: {
      common: {
        status: {
          enable: 'Enable',
          disable: 'Disable'
        }
      },
      user: {
        title: 'User List',
        department: 'Department',
        departments: 'Departments',
        findDept: 'Find a department',
        filters: 'Search filters',
        created: 'Created',
        startDate: 'Start date',
        endDate: 'End date',
        userId: 'User ID',
        summary: '{total} records',
        selectedCount: '{count} selected',
        dateError: 'Select both dates in chronological order',
        userName: 'User Name',
        userGender: 'Gender',
        nickName: 'Nick Name',
        userPhone: 'Phone Number',
        userEmail: 'Email',
        userStatus: 'User Status',
        userRole: 'User Role',
        form: {
          userName: 'Please enter user name',
          userGender: 'Please select gender',
          nickName: 'Please enter nick name',
          userPhone: 'Please enter phone number',
          userEmail: 'Please enter email',
          userStatus: 'Please select user status',
          userRole: 'Please select user role'
        },
        showTree: 'Show department tree',
        hideTree: 'Collapse department tree',
        importUsers: 'Import users',
        exportUsers: 'Export users',
        templateName: 'User import template',
        importHint: 'Enter the full department path as shown in the template, e.g. Head Office/Marketing.',
        updateExisting: 'Update existing users',
        assignRoles: 'Assign roles',
        roleRequired: 'Select at least one role',
        assigned: 'Roles assigned',
        permissionKey: 'Permission key',
        resetPassword: 'Reset password',
        newPassword: 'New password',
        unlock: 'Unlock account',
        disable: 'Disable',
        enable: 'Enable',
        deleteQuestion: 'Delete the selected users ({count})?',
        unlockQuestion: 'Unlock user {name}?',
        disableQuestion: 'Disable user {name}?',
        enableQuestion: 'Enable user {name}?',
        detail: 'User details',
        backToList: 'Back to users',
        missing: 'Unable to load user details',
        post: 'Position',
        lastLogin: 'Last sign-in',
        account: 'Username',
        nicknameLabel: 'Nickname',
        passwordLabel: 'Password',
        deptLabel: 'Department',
        phoneLabel: 'Phone number',
        rolesLabel: 'Roles',
        statusLabel: 'Status',
        separator: ', ',
        addUser: 'Add User',
        editUser: 'Edit User',
        gender: {
          male: 'Male',
          female: 'Female'
        }
      },
      role: {
        title: 'Role List',
        roleName: 'Role Name',
        roleCode: 'Role Code',
        roleStatus: 'Role Status',
        roleDesc: 'Role Description',
        menuAuth: 'Menu Auth',
        buttonAuth: 'Button Auth',
        form: {
          roleName: 'Please enter role name',
          roleCode: 'Please enter role code',
          roleStatus: 'Please select role status',
          roleDesc: 'Please enter role description'
        },
        addRole: 'Add Role',
        editRole: 'Edit Role'
      },
      menu: {
        home: 'Home',
        title: 'Menu List',
        id: 'ID',
        parentId: 'Parent ID',
        menuType: 'Menu Type',
        menuName: 'Menu Name',
        routeName: 'Route Name',
        routePath: 'Route Path',
        pathParam: 'Path Param',
        layout: 'Layout Component',
        page: 'Page Component',
        i18nKey: 'I18n Key',
        icon: 'Icon',
        localIcon: 'Local Icon',
        iconTypeTitle: 'Icon Type',
        order: 'Order',
        constant: 'Constant',
        keepAlive: 'Keep Alive',
        href: 'Href',
        hideInMenu: 'Hide In Menu',
        activeMenu: 'Active Menu',
        multiTab: 'Multi Tab',
        fixedIndexInTab: 'Fixed Index In Tab',
        query: 'Query Params',
        button: 'Button',
        buttonCode: 'Button Code',
        buttonDesc: 'Button Desc',
        menuStatus: 'Menu Status',
        form: {
          home: 'Please select home',
          menuType: 'Please select menu type',
          menuName: 'Please enter menu name',
          routeName: 'Please enter route name',
          routePath: 'Please enter route path',
          pathParam: 'Please enter path param',
          page: 'Please select page component',
          layout: 'Please select layout component',
          i18nKey: 'Please enter i18n key',
          icon: 'Please enter MDI icon name',
          localIcon: 'Please enter local icon name',
          order: 'Please enter order',
          keepAlive: 'Please select whether to cache route',
          href: 'Please enter href',
          hideInMenu: 'Please select whether to hide menu',
          activeMenu: 'Please select route name of the highlighted menu',
          multiTab: 'Please select whether to support multiple tabs',
          fixedInTab: 'Please select whether to fix in the tab',
          fixedIndexInTab: 'Please enter the index fixed in the tab',
          queryKey: 'Please enter route parameter Key',
          queryValue: 'Please enter route parameter Value',
          button: 'Please select whether it is a button',
          buttonCode: 'Please enter button code',
          buttonDesc: 'Please enter button description',
          menuStatus: 'Please select menu status'
        },
        addMenu: 'Add Menu',
        expandAll: 'Expand All',
        collapseAll: 'Collapse All',
        editMenu: 'Edit Menu',
        addChildMenu: 'Add Child Menu',
        type: {
          directory: 'Directory',
          menu: 'Menu'
        },
        iconType: {
          mdi: 'MDI Icon',
          local: 'Local Icon'
        }
      }
    },
    login: {
      common: {
        refreshCaptcha: 'Refresh captcha',
        loginOrRegister: 'Login / Register',
        userName: 'User name',
        phone: 'Phone',
        code: 'Code',
        password: 'Password',
        confirmPassword: 'Confirm password',
        userNamePlaceholder: 'Please enter user name',
        phonePlaceholder: 'Please enter phone number',
        codePlaceholder: 'Please enter verification code',
        passwordPlaceholder: 'Please enter password',
        confirmPasswordPlaceholder: 'Please enter password again',
        codeLogin: 'Verification code login',
        confirm: 'Confirm',
        back: 'Back',
        validateSuccess: 'Verification passed',
        loginSuccess: 'Login successfully',
        welcomeBack: 'Welcome back, {userName} !'
      },
      pwdLogin: {
        title: 'Password Login'
      }
    },
    home: {
      tasks: 'My tasks',
      messages: 'Recent messages',
      viewAll: 'View all',
      openQueue: 'Open task list',
      retry: 'Load failed. Retry',
      waiting: 'Pending',
      done: 'Handled',
      mine: 'Started by me',
      copy: 'CC',
      noticeList: 'Notices',
      systemList: 'System',
      workflowList: 'Workflow',
      noMessages: 'No messages',
      noTasks: 'No tasks',
      greeting: 'Hello, {userName}',
      links: 'Quick links',
      pages: 'Available pages',
      roles: 'Roles',
      tabs: 'Open tabs',
      distribution: 'Pages by menu',
      creativity: 'Creativity'
    }
  },
  form: {
    required: 'Cannot be empty',
    userName: {
      required: 'Please enter user name',
      invalid: 'User name format is incorrect'
    },
    phone: {
      required: 'Please enter phone number',
      invalid: 'Phone number format is incorrect'
    },
    pwd: {
      required: 'Please enter password',
      invalid: '6-18 characters, including letters, numbers, and underscores'
    },
    confirmPwd: {
      required: 'Please enter password again',
      invalid: 'The two passwords are inconsistent'
    },
    code: {
      required: 'Please enter verification code',
      invalid: 'Verification code format is incorrect'
    },
    email: {
      required: 'Please enter email',
      invalid: 'Email format is incorrect'
    }
  },
  dropdown: {
    closeCurrent: 'Close Current',
    closeOther: 'Close Other',
    closeLeft: 'Close Left',
    closeRight: 'Close Right',
    closeAll: 'Close All',
    pin: 'Pin Tab',
    unpin: 'Unpin Tab'
  },
  icon: {
    themeConfig: 'Theme Configuration',
    themeSchema: 'Theme Schema',
    lang: 'Switch Language',
    fullscreen: 'Fullscreen',
    fullscreenExit: 'Exit Fullscreen',
    reload: 'Reload Page',
    collapse: 'Collapse Menu',
    expand: 'Expand Menu',
    pin: 'Pin',
    unpin: 'Unpin'
  },
  datatable: {
    itemCount: 'Total {total} items',
    fixed: {
      left: 'Left Fixed',
      right: 'Right Fixed',
      unFixed: 'Unfixed'
    }
  }
};

export default local;
