/** The global namespace for the app */
declare namespace App {
  /** Theme namespace */
  namespace Theme {
    /** Theme setting */
    interface ThemeSetting {
      /** Theme scheme */
      themeScheme: UnionKey.ThemeScheme;
      /** grayscale mode */
      grayscale: boolean;
      /** colour weakness mode */
      colourWeakness: boolean;
      themeRadius: number;
      colors: ThemeColor;
      /** Whether info color is followed by the primary color */
      isInfoFollowPrimary: boolean;
      /** Layout */
      layout: {
        /** Layout mode */
        mode: UnionKey.ThemeLayoutMode;
        /** Scroll mode */
        scrollMode: UnionKey.ThemeScrollMode;
      };
      /** Page */
      page: {
        /** Whether to show the page transition */
        animate: boolean;
        /** Page animate mode */
        animateMode: UnionKey.ThemePageAnimateMode;
      };
      /** Header */
      header: {
        /** Header height */
        height: number;
        /** Header breadcrumb */
        breadcrumb: {
          /** Whether to show the breadcrumb */
          visible: boolean;
          /** Whether to show the breadcrumb icon */
          showIcon: boolean;
        };
        /** Multilingual */
        multilingual: {
          /** Whether to show the multilingual */
          visible: boolean;
        };
        globalSearch: {
          /** Whether to show the GlobalSearch */
          visible: boolean;
        };
      };
      /** Tab */
      tab: {
        /** Whether to show the tab */
        visible: boolean;
        /**
         * Whether to cache the tab
         *
         * If cache, the tabs will get from the local storage when the page is refreshed
         */
        cache: boolean;
        /** Tab height */
        height: number;
        /** Tab mode */
        mode: UnionKey.ThemeTabMode;
        /** Whether to close tab by middle click */
        closeTabByMiddleClick: boolean;
      };
      /** Fixed header and tab */
      fixedHeaderAndTab: boolean;
      /** Sider */
      sider: {
        /** Inverted sider */
        inverted: boolean;
        /** Sider width */
        width: number;
        /** Collapsed sider width */
        collapsedWidth: number;

        /** Whether to auto select the first submenu */
        autoSelectFirstMenu: boolean;
      };
      /** Footer */
      footer: {
        /** Whether to show the footer */
        visible: boolean;
        /** Whether fixed the footer */
        fixed: boolean;
        /** Footer height */
        height: number;
      };
      /** Watermark */
      watermark: {
        /** Whether to show the watermark */
        visible: boolean;
        /** Watermark text */
        text: string;
        /** Whether to use user name as watermark text */
        enableUserName: boolean;
        /** Whether to use current time as watermark text */
        enableTime: boolean;
        /** Time format for watermark text */
        timeFormat: string;
      };
    }

    type ThemeColorKey = 'primary' | 'info' | 'success' | 'warning' | 'error';
    type ThemeColor = Record<ThemeColorKey, string>;
  }

  interface PageParams {}

  /** Global namespace */
  namespace Global {
    type VNode = import('vue').VNode;
    type RouteLocationNormalizedLoaded = import('vue-router').RouteLocationNormalizedLoaded;
    type RouteKey = import('@/router/routes/constant').RouteKey;
    /** The router push options */
    type RouterPushOptions = {
      query?: Record<string, string>;
      params?: Record<string, string>;
      force?: boolean;
    };

    /** The global header props */
    interface HeaderProps {
      /** Whether to show the logo */
      showLogo?: boolean;
      /** Whether to show the menu toggler */
      showMenuToggler?: boolean;
      /** Whether to show the menu */
      showMenu?: boolean;
    }

    /** The global menu */
    type Menu = {
      /**
       * The menu key
       *
       * Equal to the route key
       */
      key: string;
      /** The menu label */
      label: string;
      /** The menu i18n key */
      i18nKey?: I18n.I18nKey | null;
      /** The route key */
      routeKey: RouteKey;
      /** The route path */
      routePath: string;
      /** The menu icon name (MDI icon name) */
      icon?: string;
      /** The menu children */
      children?: Menu[];
    };

    type Breadcrumb = Omit<Menu, 'children'> & {
      options?: Breadcrumb[];
    };

    /** Tab route */
    type TabRoute = Pick<RouteLocationNormalizedLoaded, 'name' | 'path' | 'meta'> &
      Partial<Pick<RouteLocationNormalizedLoaded, 'fullPath' | 'query' | 'matched'>>;

    /** The global tab */
    type Tab = {
      /** The tab id */
      id: string;
      /** The tab label */
      label: string;
      /**
       * The new tab label
       *
       * If set, the tab label will be replaced by this value
       */
      newLabel?: string;
      /**
       * The old tab label
       *
       * when reset the tab label, the tab label will be replaced by this value
       */
      oldLabel?: string;
      /** The tab route key */
      routeKey: RouteKey;
      /** The tab route path */
      routePath: string;
      /** The tab route full path */
      fullPath: string;
      /** The tab fixed index */
      fixedIndex?: number | null;
      /**
       * Tab icon
       *
       * MDI icon name, e.g. mdi-home
       */
      icon?: string;
      /**
       * Tab local icon
       *
       * Local icon
       */
      localIcon?: string;
      /** I18n key */
      i18nKey?: I18n.I18nKey | null;
    };

    /** Form rule：返回 true 表示通过，返回字符串表示错误信息（Vuetify 风格） */
    type FormRule = (value: unknown) => true | string;

    /** The global dropdown key */
    type DropdownKey = 'closeCurrent' | 'closeOther' | 'closeLeft' | 'closeRight' | 'closeAll' | 'pin' | 'unpin';
  }

  /**
   * I18n namespace
   *
   * Locales type
   */
  namespace I18n {
    type LangType = 'en-US' | 'zh-CN';

    type LangOption = {
      label: string;
      key: LangType;
    };

    type I18nRouteKey = 'home' | 'user-center' | 'login' | '403' | '404' | '500';

    type FormMsg = {
      required: string;
      invalid: string;
    };

    type Schema = {
      system: {
        title: string;
        initializing: string;
        updateTitle: string;
        updateContent: string;
        updateConfirm: string;
        updateCancel: string;
      };
      request: {
        timeout: string;
        network: string;
        unauthorized: string;
        forbidden: string;
        payloadTooLarge: string;
        tooMany: string;
        unavailable: string;
        failed: string;
      };
      validation: {
        select: string;
        fill: string;
        maxLength: string;
        accountLength: string;
        phone: string;
        email: string;
        dictType: string;
        permission: string;
        query: string;
      };
      common: {
        moreActions: string;
        moreListActions: string;
        expandNode: string;
        collapseNode: string;
        pictureInPicture: string;
        exitPictureInPicture: string;
        pictureInPictureFailed: string;
        playbackRate: string;
        mediaUnavailable: string;
        uploadImage: string;
        download: string;
        preview: string;
        zoomIn: string;
        zoomOut: string;
        actualSize: string;
        rotateLeft: string;
        rotateRight: string;
        uploadTooLarge: string;
        uploadProcessing: string;
        uploadFile: string;
        uploaded: string;
        remove: string;
        imported: string;
        chooseExcel: string;
        templateDownload: string;
        confirmImport: string;
        save: string;
        saved: string;
        back: string;
        done: string;
        confirmAction: string;
        ok: string;
        remark: string;
        required: string;

        action: string;
        add: string;
        addSuccess: string;
        backToHome: string;
        batchDelete: string;
        cancel: string;
        close: string;
        check: string;
        selectAll: string;
        expandColumn: string;
        scrollTabsLeft: string;
        scrollTabsRight: string;
        tableDensity: { title: string; large: string; default: string; small: string };
        columnSetting: string;
        config: string;
        confirm: string;
        delete: string;
        deleteSuccess: string;
        confirmDelete: string;
        edit: string;
        warning: string;
        error: string;
        index: string;
        keywordSearch: string;
        searchHint: string;
        logout: string;
        logoutConfirm: string;
        details: string;
        lookForward: string;
        modify: string;
        modifySuccess: string;
        noData: string;
        emptyList: string;
        noMatches: string;
        operate: string;
        pleaseCheckValue: string;
        refresh: string;
        reset: string;
        search: string;
        activeFilters: string;
        switch: string;
        tip: string;
        trigger: string;
        update: string;
        updateSuccess: string;
        userCenter: string;
        yesOrNo: {
          yes: string;
          no: string;
        };
      };
      theme: {
        themeDrawerTitle: string;
        tabs: {
          appearance: string;
          layout: string;
          general: string;
          preset: string;
        };
        appearance: {
          themeSchema: { title: string } & Record<UnionKey.ThemeScheme, string>;
          grayscale: string;
          colourWeakness: string;
          themeColor: {
            title: string;
            followPrimary: string;
          } & Record<Theme.ThemeColorKey, string>;
          themeRadius: {
            title: string;
          };
          preset: {
            title: string;
            apply: string;
            applySuccess: string;
            [key: string]:
              | {
                  name: string;
                  desc: string;
                }
              | string;
          };
        };
        layout: {
          layoutMode: { title: string } & Record<UnionKey.ThemeLayoutMode, string> & {
              [K in `${UnionKey.ThemeLayoutMode}_detail`]: string;
            };
          tab: {
            title: string;
            visible: string;
            cache: string;
            cacheTip: string;
            height: string;
            mode: { title: string } & Record<UnionKey.ThemeTabMode, string>;
            closeByMiddleClick: string;
            closeByMiddleClickTip: string;
          };
          header: {
            title: string;
            height: string;
            breadcrumb: {
              visible: string;
              showIcon: string;
            };
          };
          sider: {
            title: string;
            inverted: string;
            width: string;
            collapsedWidth: string;
            mixWidth: string;
            mixCollapsedWidth: string;
            mixChildMenuWidth: string;
            autoSelectFirstMenu: string;
            autoSelectFirstMenuTip: string;
          };
          footer: {
            title: string;
            visible: string;
            fixed: string;
            height: string;
            right: string;
          };
          content: {
            title: string;
            scrollMode: { title: string; tip: string } & Record<UnionKey.ThemeScrollMode, string>;
            page: {
              animate: string;
              mode: { title: string } & Record<UnionKey.ThemePageAnimateMode, string>;
            };
            fixedHeaderAndTab: string;
          };
        };
        general: {
          title: string;
          watermark: {
            title: string;
            visible: string;
            text: string;
            enableUserName: string;
            enableTime: string;
            timeFormat: string;
          };
          multilingual: {
            title: string;
            visible: string;
          };
          globalSearch: {
            title: string;
            visible: string;
          };
        };
        configOperation: {
          copyConfig: string;
          copySuccessMsg: string;
          resetConfig: string;
          resetSuccessMsg: string;
        };
      };
      route: Record<I18nRouteKey, string>;
      page: {
        userCenter: {
          basicInfo: string;
          devices: string;
          currentDevice: string;
          signOutDevice: string;
          deviceQuestion: string;
          deviceRemoved: string;
          noDevices: string;
          security: string;
          age: string;
          address: string;
          signature: string;
          signaturePlaceholder: string;
          empty: string;
          nickNameRequired: string;
          saveSuccess: string;
          password: {
            oldPassword: string;
            newPassword: string;
            confirmPassword: string;
            submit: string;
            success: string;
          };
        };
        login: {
          common: {
            refreshCaptcha: string;
            loginOrRegister: string;
            userName: string;
            phone: string;
            code: string;
            password: string;
            confirmPassword: string;
            userNamePlaceholder: string;
            phonePlaceholder: string;
            codePlaceholder: string;
            passwordPlaceholder: string;
            confirmPasswordPlaceholder: string;
            codeLogin: string;
            confirm: string;
            back: string;
            validateSuccess: string;
            loginSuccess: string;
            welcomeBack: string;
          };
          pwdLogin: {
            title: string;
          };
        };
        inbox: {
          all: string;
          unread: string;
          read: string;
          notice: string;
          system: string;
          workflow: string;
          title: string;
          hide: string;
          empty: string;
          status: string;
          noMatch: string;
          markRead: string;
          readCategory: string;
          readAll: string;
          clear: string;
          clearTitle: string;
          clearCategory: string;
          clearAll: string;
          clearQuestion: string;
          clearUnread: string;
          clearWarning: string;
          clearIrreversible: string;
          clearConfirm: string;
          cleared: string;
        };
        asyncTask: {
          deleteFile: string;
          mail: string;
          sms: string;
          waiting: string;
          running: string;
          success: string;
          failed: string;
          type: string;
          status: string;
          count: string;
          error: string;
          created: string;
          finished: string;
          id: string;
          actions: string;
          retryConfirm: string;
          cleanConfirm: string;
          title: string;
          clean: string;
          retry: string;
        };
        home: {
          tasks: string;
          messages: string;
          viewAll: string;
          openQueue: string;
          retry: string;
          waiting: string;
          done: string;
          mine: string;
          copy: string;
          noticeList: string;
          systemList: string;
          workflowList: string;
          noMessages: string;
          noTasks: string;
          greeting: string;
          links: string;
          configure: string;
          available: string;
          selected: string;
          findMenu: string;
          dragHint: string;
          moveUp: string;
          moveDown: string;
          emptyLinks: string;
          restore: string;
          unreadMessages: string;
          pages: string;
          roles: string;
          tabs: string;
          distribution: string;
          creativity: string;
        };
        monitor: {
          keys: string;
          memory: string;
          connections: string;
          ops: string;
          hitRate: string;
          command: string;
          calls: string;
          share: string;
          updated: string;
          stats: string;
          force: string;
          ended: string;
          nameHint: string;
          ipHint: string;
          online: string;
          current: string;
          logout: string;
        };
        generator: {
          badTable: string;
          camelCase: string;
          unsupported: string;
          noFields: string;
          noName: string;
          reserved: string;
          compound: string;
          dateRange: string;
          badDict: string;
          needDict: string;
          custom: string;
          noId: string;
          noWrite: string;
          treeInvalid: string;
        };
        flowDefinition: {
          category: string;
          parent: string;
          categoryName: string;
          spel: string;
          component: string;
          method: string;
          params: string;
          expression: string;
          title: string;
          name: string;
          code: string;
          version: string;
          release: string;
          activity: string;
          publish: string;
          unpublish: string;
          activate: string;
          suspend: string;
          active: string;
          suspended: string;
          copy: string;
          confirm: string;
          failed: string;
          success: string;
          nameHint: string;
          codeHint: string;
          categoryHint: string;
          add: string;
          edit: string;
          importFlow: string;
          unpublished: string;
          published: string;
          expired: string;
          draft: string;
          design: string;
          view: string;
          file: string;
          path: string;
          saveError: string;
          designer: string;
          unavailable: string;
        };
        workflow: {
          submitDecision: string;
          waiting: string;
          done: string;
          mine: string;
          copyList: string;
          monitor: string;
          instances: string;
          node: string;
          nodeHint: string;
          initiator: string;
          status: string;
          businessId: string;
          removeInstance: string;
          voided: string;
          running: string;
          finished: string;
          pending: string;
          completed: string;
          suspended: string;
          approve: string;
          cancelQuestion: string;
          cancel: string;
          remind: string;
          assign: string;
          variables: string;
          suspendQuestion: string;
          activateQuestion: string;
          invalidate: string;
          invalidateTitle: string;
          invalidateConfirm: string;
          reason: string;
          resubmit: string;
          resubmitHint: string;
          resubmitNote: string;
          resubmitUnavailable: string;
          agree: string;
          returnTask: string;
          terminate: string;
          chooseHandler: string;
          keepOne: string;
          operationConfirm: string;
          needOpinion: string;
          chooseStep: string;
          terminateConfirm: string;
          review: string;
          details: string;
          submitReview: string;
          history: string;
          action: string;
          addUsers: string;
          removeUsers: string;
          noUsers: string;
          transferTo: string;
          delegateTo: string;
          returnStep: string;
          cc: string;
          ccHint: string;
          opinion: string;
          noNotes: string;
          noAssignees: string;
          assignConfirm: string;
          remindConfirm: string;
          changed: string;
          assigned: string;
          reminded: string;
          reminder: string;
          handlers: string;
          handler: string;
          content: string;
          needContent: string;
          variableConfirm: string;
          variableChanged: string;
          updated: string;
          empty: string;
          transfer: string;
          delegate: string;
          addSign: string;
          removeSign: string;
          takeBack: string;
          auto: string;
          awaiting: string;
          approved: string;
          rejected: string;
          copied: string;
          draft: string;
          inReview: string;
          complete: string;
          withdrawn: string;
          invalid: string;
          returned: string;
          terminated: string;
        };
        timer: {
          updated: string;
          waiting: string;
          running: string;
          retry: string;
          cancelled: string;
          start: string;
          catchEvent: string;
          boundary: string;
          json: string;
          invalid: string;
          triggered: string;
          trigger: string;
          question: string;
          idHint: string;
          variablesHint: string;
          event: string;
          node: string;
          next: string;
          retries: string;
          revive: string;
          restored: string;
          id: string;
          definition: string;
          instance: string;
          triggerType: string;
          interval: string;
          timezone: string;
          repeat: string;
          maxRepeat: string;
          maxRetry: string;
          retryAt: string;
          businessHint: string;
          nodeHint: string;
          statusHint: string;
          eventHint: string;
          title: string;
          restore: string;
          details: string;
          off: string;
          error: string;
          payload: string;
        };
        manage: {
          system: {
            disabled: string;
            order: string;
            yes: string;
            no: string;
            status: string;
            normal: string;
            disable: string;
            remark: string;
            deptId: string;
            parent: string;
            result: string;
            success: string;
            failure: string;
            deviceType: string;
            pc: string;
            android: string;
            created: string;
            user: string;
            account: string;
            nickname: string;
            loginPassword: string;
            phoneNumber: string;
            email: string;
            gender: string;
            male: string;
            female: string;
            unknown: string;
            role: string;
            post: string;
            roleName: string;
            roleKey: string;
            menu: string;
            menuType: string;
            folder: string;
            button: string;
            menuName: string;
            path: string;
            component: string;
            perms: string;
            icon: string;
            query: string;
            activeMenu: string;
            external: string;
            cache: string;
            visibility: string;
            visible: string;
            hidden: string;
            extra: string;
            dept: string;
            deptName: string;
            deptCategory: string;
            company: string;
            leader: string;
            phone: string;
            postName: string;
            postCode: string;
            postCategory: string;
            dictType: string;
            dictName: string;
            data: string;
            dictLabel: string;
            dictValue: string;
            cssClass: string;
            listClass: string;
            defaultStyle: string;
            primary: string;
            info: string;
            warning: string;
            danger: string;
            isDefault: string;
            config: string;
            configName: string;
            configKey: string;
            configValue: string;
            builtIn: string;
            notice: string;
            noticeTitle: string;
            noticeType: string;
            notification: string;
            announcement: string;
            closed: string;
            content: string;
            richPlaceholder: string;
            linkAddress: string;
            invalidLinkAddress: string;
            deleteNoticeTable: string;
            clearFormatting: string;
            noticeToolRevoke: string;
            noticeToolNext: string;
            noticeToolTitle: string;
            noticeToolBold: string;
            noticeToolItalic: string;
            noticeToolStrikeThrough: string;
            noticeToolUnorderedList: string;
            noticeToolOrderedList: string;
            noticeToolQuote: string;
            noticeToolLink: string;
            noticeRows: string;
            noticeColumns: string;
            noticeRowAdd: string;
            noticeRowRemove: string;
            noticeColAdd: string;
            noticeColRemove: string;
            noticeWider: string;
            noticeNarrower: string;
            noticeTaller: string;
            noticeShorter: string;
            noticeToolTable: string;
            noticeToolCodeRow: string;
            noticeToolCode: string;
            noticeToolUnderline: string;
            noticeRequired: string;
            noticeScope: string;
            noticeAll: string;
            noticeDept: string;
            noticeRole: string;
            noticeTargetUnavailable: string;
            noticeDeptHint: string;
            noticeRecipientHint: string;
            noticeState: string;
            noticePublished: string;
            noticeDraft: string;
            saveDraft: string;
            publishNotice: string;
            withdrawNotice: string;
            publishQuestion: string;
            withdrawQuestion: string;
            noticeCount: string;
            keepCredential: string;
            file: string;
            fileName: string;
            pdfUnavailable: string;
            originalName: string;
            suffix: string;
            service: string;
            storage: string;
            storageKey: string;
            endpoint: string;
            bucket: string;
            accessKey: string;
            secret: string;
            prefix: string;
            domain: string;
            region: string;
            policy: string;
            private: string;
            public: string;
            custom: string;
            loginLog: string;
            username: string;
            loginIp: string;
            location: string;
            browser: string;
            os: string;
            message: string;
            loginTime: string;
            operationLog: string;
            module: string;
            operator: string;
            operationIp: string;
            operationLocation: string;
            business: string;
            other: string;
            create: string;
            update: string;
            remove: string;
            grant: string;
            exportData: string;
            importData: string;
            forceLogout: string;
            generate: string;
            clear: string;
            requestMethod: string;
            operationTime: string;
            cost: string;
            url: string;
            method: string;
            params: string;
            response: string;
            error: string;
            creator: string;
            defaultConfig: string;
            https: string;
            ios: string;
            uploaded: string;
            root: string;
            creatorAccount: string;
            originalFile: string;
            loginResult: string;
            operationResult: string;
            list: string;
            add: string;
            edit: string;
            detail: string;
            enter: string;
            select: string;
            incomplete: string;
            deleteBatch: string;
            deleteOne: string;
            makeDefault: string;
            enable: string;
            confirmDefault: string;
            confirmEnable: string;
            confirmDisable: string;
            refreshCache: string;
            refreshQuestion: string;
            clearLog: string;
            clearQuestion: string;
            addButton: string;
            addChild: string;
            assignScope: string;
            assignUsers: string;
            unlock: string;
            unlockQuestion: string;
            scope: string;
            all: string;
            selectedDepts: string;
            ownDept: string;
            subDepts: string;
            self: string;
            subDeptsSelf: string;
            linkPermissions: string;
            linkDept: string;
            linkMenu: string;
            nick: string;
            mobile: string;
            revokeQuestion: string;
            grantQuestion: string;
            updated: string;
            assigned: string;
            unassigned: string;
            revoke: string;
            confirmGrant: string;
            backRoles: string;
          };

          common: {
            status: {
              enable: string;
              disable: string;
            };
          };
          user: {
            title: string;
            department: string;
            departments: string;
            findDept: string;
            filters: string;
            created: string;
            startDate: string;
            endDate: string;
            userId: string;
            summary: string;
            selectedCount: string;
            dateError: string;
            userName: string;
            userGender: string;
            nickName: string;
            userPhone: string;
            userEmail: string;
            userStatus: string;
            userRole: string;
            form: {
              userName: string;
              userGender: string;
              nickName: string;
              userPhone: string;
              userEmail: string;
              userStatus: string;
              userRole: string;
            };
            showTree: string;
            hideTree: string;
            importUsers: string;
            exportUsers: string;
            templateName: string;
            importHint: string;
            updateExisting: string;
            assignRoles: string;
            roleRequired: string;
            assigned: string;
            permissionKey: string;
            resetPassword: string;
            newPassword: string;
            unlock: string;
            disable: string;
            enable: string;
            deleteQuestion: string;
            unlockQuestion: string;
            disableQuestion: string;
            enableQuestion: string;
            detail: string;
            backToList: string;
            missing: string;
            post: string;
            lastLogin: string;
            account: string;
            nicknameLabel: string;
            passwordLabel: string;
            deptLabel: string;
            phoneLabel: string;
            rolesLabel: string;
            statusLabel: string;
            separator: string;
            addUser: string;
            editUser: string;
            gender: {
              male: string;
              female: string;
            };
          };
          role: {
            title: string;
            roleName: string;
            roleCode: string;
            roleStatus: string;
            roleDesc: string;
            menuAuth: string;
            buttonAuth: string;
            form: {
              roleName: string;
              roleCode: string;
              roleStatus: string;
              roleDesc: string;
            };
            addRole: string;
            editRole: string;
          };
          menu: {
            home: string;
            title: string;
            id: string;
            parentId: string;
            menuType: string;
            menuName: string;
            routeName: string;
            routePath: string;
            pathParam: string;
            layout: string;
            page: string;
            i18nKey: string;
            icon: string;
            localIcon: string;
            iconTypeTitle: string;
            order: string;
            constant: string;
            keepAlive: string;
            href: string;
            hideInMenu: string;
            activeMenu: string;
            multiTab: string;
            fixedIndexInTab: string;
            query: string;
            button: string;
            buttonCode: string;
            buttonDesc: string;
            menuStatus: string;
            form: {
              home: string;
              menuType: string;
              menuName: string;
              routeName: string;
              routePath: string;
              pathParam: string;
              page: string;
              layout: string;
              i18nKey: string;
              icon: string;
              localIcon: string;
              order: string;
              keepAlive: string;
              href: string;
              hideInMenu: string;
              activeMenu: string;
              multiTab: string;
              fixedInTab: string;
              fixedIndexInTab: string;
              queryKey: string;
              queryValue: string;
              button: string;
              buttonCode: string;
              buttonDesc: string;
              menuStatus: string;
            };
            addMenu: string;
            expandAll: string;
            collapseAll: string;
            editMenu: string;
            addChildMenu: string;
            type: {
              directory: string;
              menu: string;
            };
            iconType: {
              mdi: string;
              local: string;
            };
          };
        };
      };
      form: {
        required: string;
        userName: FormMsg;
        phone: FormMsg;
        pwd: FormMsg;
        confirmPwd: FormMsg;
        code: FormMsg;
        email: FormMsg;
      };
      dropdown: Record<Global.DropdownKey, string>;
      icon: {
        themeConfig: string;
        themeSchema: string;
        lang: string;
        fullscreen: string;
        fullscreenExit: string;
        browserFullscreen: string;
        browserFullscreenFailed: string;
        exitBrowserFullscreen: string;
        contentFullscreen: string;
        exitContentFullscreen: string;
        reload: string;
        collapse: string;
        expand: string;
        pin: string;
        unpin: string;
      };
      datatable: {
        itemCount: string;
        fixed: {
          left: string;
          right: string;
          unFixed: string;
        };
      };
    };

    type GetI18nKey<T extends Record<string, unknown>, K extends keyof T = keyof T> = K extends string
      ? T[K] extends Record<string, unknown>
        ? `${K}.${GetI18nKey<T[K]>}`
        : K
      : never;

    type I18nKey = GetI18nKey<Schema>;

    type TranslateOptions<Locales extends string> = import('vue-i18n').TranslateOptions<Locales>;

    interface $T {
      (key: I18nKey): string;
      (key: I18nKey, plural: number, options?: TranslateOptions<LangType>): string;
      (key: I18nKey, defaultMsg: string, options?: TranslateOptions<I18nKey>): string;
      (key: I18nKey, list: unknown[], options?: TranslateOptions<I18nKey>): string;
      (key: I18nKey, list: unknown[], plural: number): string;
      (key: I18nKey, list: unknown[], defaultMsg: string): string;
      (key: I18nKey, named: Record<string, unknown>, options?: TranslateOptions<LangType>): string;
      (key: I18nKey, named: Record<string, unknown>, plural: number): string;
      (key: I18nKey, named: Record<string, unknown>, defaultMsg: string): string;
    }
  }

  /** Service namespace */
  namespace Service {
    interface ServiceConfigItem {
      /** The backend service base url */
      baseURL: string;
      /** The proxy pattern of the backend service base url */
      proxyPattern: string;
    }

    /** The backend service response data */
    type Response<T = unknown> = {
      /** The backend service response code */
      code: number;
      /** The backend service response message */
      msg: string;
      /** The backend service response data */
      data: T;
    };
  }
}
