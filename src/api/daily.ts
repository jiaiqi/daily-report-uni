import { http } from '@/http/http'
import { useAuthStore } from '@/store/auth'
import type { TaskRecord, DailyQueryParams, DailyQueryResponse, LoginResponse, TenantInfo } from './types'

function checkAuth(result: any) {
  if (result.resultCode === '0011' || (result.state === 'FAILURE' && result.resultCode === '0011')) {
    const authStore = useAuthStore()
    authStore.navigateToLogin()
    throw new Error('LOGIN_EXPIRED')
  }
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const body = [{
    serviceName: 'srvuser_login',
    data: [{ user_no: username, pwd: password, terminal_type: 'PC' }],
  }]
  const result: any = await http({ url: '/sso/operate/srvuser_login', method: 'POST', data: body })
  checkAuth(result)
  if (result.state === 'SUCCESS' && result.response && result.response[0]) {
    const respData = result.response[0].response
    return {
      ticket: respData.bx_auth_ticket || respData.ticket,
      userInfo: respData.login_user_info || respData.userInfo,
      otherTenants: respData.otherTenantInfos || respData.otherTenants,
    }
  }
  if (result.response && result.response[0] && result.response[0].code === 'CHOOSE') {
    const choices = result.response[0].response?.data || []
    return {
      ticket: '',
      userInfo: {},
      otherTenants: choices.map((item: any) => ({
        tenant_name: item.application_name || item.tenant_name,
        tenant_id: item.application || item.tenant_id,
      })),
    }
  }
  const msg = result.resultMessage || result.response?.[0]?.message || result.message || 'Login failed'
  throw new Error(msg)
}

export async function switchTenant(tenant: TenantInfo): Promise<LoginResponse> {
  const body = [{
    serviceName: 'srvuser_app_tenant_swh_login',
    data: [{
      tenant_no: tenant.tenant_no || tenant.tenant_id,
      tenant_name: tenant.tenant_name,
      application: tenant.application,
    }],
  }]
  const result: any = await http({ url: '/sso/operate/srvuser_app_tenant_swh_login', method: 'POST', data: body })
  checkAuth(result)
  if (result.state === 'SUCCESS' && result.response && result.response[0]) {
    const respData = result.response[0].response
    return {
      ticket: respData.bx_auth_ticket || respData.ticket,
      userInfo: respData.login_user_info || respData.userInfo,
      otherTenants: respData.otherTenantInfos || respData.otherTenants,
    }
  }
  const msg = result.resultMessage || result.response?.[0]?.message || result.message || 'Switch tenant failed'
  throw new Error(msg)
}

export async function queryDailyList(params: DailyQueryParams): Promise<DailyQueryResponse> {
  const { dateCondition, executor, executorName, pageNo = 1, pageSize = 30 } = params
  const condition: any[] = []
  if (dateCondition) {
    condition.push({ colName: 'execute_date', ruleType: 'in', value: dateCondition })
  }
  if (executorName) {
    condition.push({ colName: 'rf_executor_real_name', ruleType: 'eq', value: executorName })
  }
  else if (executor) {
    condition.push({ colName: 'executor', ruleType: 'eq', value: executor })
  }
  const body = {
    serviceName: 'srvoa_project_task_plan_select',
    colNames: ['*'],
    condition,
    page: { rownumber: pageSize, pageNo },
    use_type: 'list',
    vpage_no: useAuthStore().getTicket(),
    order: [],
  }
  const result: any = await http({ url: '/oa/select/srvoa_project_task_plan_select', method: 'POST', data: body })
  checkAuth(result)
  return {
    list: result.data || [],
    total: result.page?.total || 0,
  }
}

export async function queryDailyById(id: number): Promise<TaskRecord | null> {
  const body = {
    serviceName: 'srvoa_project_task_plan_select',
    colNames: ['*'],
    condition: [{ colName: 'id', ruleType: 'eq', value: id }],
    page: { rownumber: 1, pageNo: 1 },
    use_type: 'list',
    vpage_no: useAuthStore().getTicket(),
    order: [],
  }
  const result: any = await http({ url: '/oa/select/srvoa_project_task_plan_select', method: 'POST', data: body })
  checkAuth(result)
  return result.data?.[0] || null
}

export async function addDaily(taskData: Partial<TaskRecord>): Promise<void> {
  const body = [{
    serviceName: 'srvoa_project_task_plan_add',
    data: [taskData],
  }]
  const result: any = await http({ url: '/oa/operate/srvoa_project_task_plan_add', method: 'POST', data: body })
  checkAuth(result)
  if (result.state === 'FAILURE') {
    throw new Error(result.resultMessage || 'Add failed')
  }
}

export async function updateDaily(id: number, updateData: Partial<TaskRecord>): Promise<void> {
  const body = [{
    serviceName: 'srvoa_project_task_plan_update',
    data: [updateData],
    condition: [{ colName: 'id', ruleType: 'eq', value: id }],
  }]
  const result: any = await http({ url: '/oa/operate/srvoa_project_task_plan_update', method: 'POST', data: body })
  checkAuth(result)
  if (result.state === 'FAILURE') {
    throw new Error(result.resultMessage || 'Update failed')
  }
}

export async function deleteDaily(id: number): Promise<void> {
  const body = [{
    serviceName: 'srvoa_project_task_plan_delete',
    condition: [{ colName: 'id', ruleType: 'eq', value: id }],
  }]
  const result: any = await http({ url: '/oa/operate/srvoa_project_task_plan_delete', method: 'POST', data: body })
  checkAuth(result)
  if (result.state === 'FAILURE') {
    throw new Error(result.resultMessage || 'Delete failed')
  }
}

export async function queryStatsData(dateCondition: string, executorName: string): Promise<TaskRecord[]> {
  const res = await queryDailyList({ dateCondition, executorName, pageNo: 1, pageSize: 500 })
  return res.list
}

export async function queryDailyListByDate(dateStr: string, executorName?: string): Promise<DailyQueryResponse> {
  return queryDailyList({
    dateCondition: dateStr,
    executorName: executorName || '',
    pageNo: 1,
    pageSize: 50,
  })
}
