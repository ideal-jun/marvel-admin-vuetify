declare namespace Api {
  /**
   * namespace Auth
   *
   * backend api module: "auth"
   */
  namespace Auth {
    interface LoginToken {
      token: string;
      refreshToken: string;
    }

    interface Profile {
      nickName?: string;
      phoneNumber?: string;
      gender?: string;
      email?: string;
      avatarUrl?: string;
      deptName?: string;
    }

    interface UserInfo {
      profile: Profile;
      userId: string;
      userName: string;
      roles: string[];
      buttons: string[];
    }
  }
}
