export function userFilters(params: Api.SystemManage.UserSearchParams) {
  const { userName, nickName, deptId, userPhone, status, startDate, endDate } = params;
  return {
    userName,
    nickName,
    deptId: deptId || undefined,
    phoneNumber: userPhone,
    status: status ? Number(status) - 1 : undefined,
    'params[beginTime]': startDate && endDate ? startDate + ' 00:00:00' : undefined,
    'params[endTime]': startDate && endDate ? endDate + ' 23:59:59' : undefined
  };
}
