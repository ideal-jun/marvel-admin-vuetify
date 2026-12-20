declare namespace Api {
  /**
   * namespace SystemManage
   *
   * backend api module: "systemManage"
   */
  namespace SystemManage {
    type CommonSearchParams = Pick<Common.PaginatingCommonParams, 'current' | 'size'>;

    /**
     * user gender
     *
     * - "1": "male"
     * - "2": "female"
     */
    type UserGender = '1' | '2';

    interface DepartmentNode {
      id: string;
      label: string;
      deptCategory?: string | null;
      disabled?: boolean;
      children?: DepartmentNode[];
    }

    /** user */
    type User = Common.CommonRecord<{
      /** user name */
      userName: string;
      deptName: string;
      /** user gender */
      userGender: UserGender | null;
      /** user nick name */
      nickName: string;
      /** user phone */
      userPhone: string;
      /** user email */
      userEmail: string;
      /** user role names */
      userRoles: string[];
      postNames?: string[];
      loginDate?: string;
      remark?: string;
    }>;

    /** user search params */
    type UserSearchParams = CommonType.RecordNullable<
      Pick<Api.SystemManage.User, 'userName' | 'nickName' | 'userPhone' | 'status'> & {
        deptId: string;
        startDate: string;
        endDate: string;
      } & CommonSearchParams
    >;

    /** user list */
    type UserList = Common.PaginatingQueryRecord<User>;
  }
}
