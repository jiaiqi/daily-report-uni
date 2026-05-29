import type { TaskRecord, DailyQueryParams, DailyQueryResponse, LoginResponse, OperateResponse, TenantInfo } from './types'

const BASE = 'https://api.100xsys.cn'

function getTicket(): string {
  try {
    return uni.getStorageSync('bx_auth_ticket_session') || uni.getStorageSync('bx_auth_ticket') || ''
  } catch { return '' }
}

function request<T>(url: string, data?: any, method: 'GET' | 'POST' = 'POST'): Promise<T> {
  return new Promise((resolve, reject) => {
    const ticket = getTicket()
    const headers: Record<string, string> = {
      'content-type': 'application/json',
    }
    if (ticket) {
      headers['bx_auth_ticket'] = ticket
    }
    uni.request({
      url: url.startsWith('http') ? url : `${BASE}${url}`,
      method,
      data,
      header: headers,
      timeout: 30000,
      success: (res: any) => {
        const result = res.data
        if (result.resultCode === '0011') {
          uni.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
          reject(new Error('LOGIN_EXPIRED'))
          return
        }
        if (result.state === 'FAILURE' && result.resultCode === '0011') {
          uni.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
          reject(new Error('LOGIN_EXPIRED'))
          return
        }
        resolve(result as T)
      },
      fail: (err: any) => {
        reject(new Error(err.errMsg || 'Network error'))
      },
    })
  })
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const body = [{
    serviceName: 'srvuser_login',
    data: [{ user_no: username, pwd: password, terminal_type: 'PC' }],
  }]
  const res: any = await request('/sso/operate/srvuser_login', body)
  if (res.state === 'SUCCESS' && res.response && res.response[0]) {
    const respData = res.response[0].response
    return {
      ticket: respData.bx_auth_ticket || respData.ticket,
      userInfo: respData.login_user_info || respData.userInfo,
      otherTenants: respData.otherTenantInfos || respData.otherTenants,
    }
  }
  // Check for 'CHOOSE' code
  if (res.response && res.response[0] && res.response[0].code === 'CHOOSE') {
    const choices = res.response[0].response?.data || []
    return {
      ticket: '',
      userInfo: {},
      otherTenants: choices.map((item: any) => ({
        tenant_name: item.application_name || item.tenant_name,
        tenant_id: item.application || item.tenant_id,
      })),
    }
  }
  const msg = res.resultMessage || res.response?.[0]?.message || res.message || 'Login failed'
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
  const res: any = await request('/sso/operate/srvuser_app_tenant_swh_login', body)
  if (res.state === 'SUCCESS' && res.response && res.response[0]) {
    const respData = res.response[0].response
    return {
      ticket: respData.bx_auth_ticket || respData.ticket,
      userInfo: respData.login_user_info || respData.userInfo,
      otherTenants: respData.otherTenantInfos || respData.otherTenants,
    }
  }
  const msg = res.resultMessage || res.response?.[0]?.message || res.message || 'Switch tenant failed'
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
    vpage_no: getTicket() || '',
    order: [],
  }
  const res: any = await request('/oa/select/srvoa_project_task_plan_select', body)
  return {
    list: res.data || [],
    total: res.page?.total || 0,
  }
}

export async function addDaily(taskData: Partial<TaskRecord>): Promise<void> {
  const body = [{
    serviceName: 'srvoa_project_task_plan_add',
    data: [taskData],
  }]
  const res: any = await request('/oa/operate/srvoa_project_task_plan_add', body)
  if (res.state === 'FAILURE') {
    throw new Error('Add failed')
  }
}

export async function updateDaily(id: number, updateData: Partial<TaskRecord>): Promise<void> {
  const body = [{
    serviceName: 'srvoa_project_task_plan_update',
    data: [updateData],
    condition: [{ colName: 'id', ruleType: 'eq', value: id }],
  }]
  const res: any = await request('/oa/operate/srvoa_project_task_plan_update', body)
  if (res.state === 'FAILURE') {
    throw new Error('Update failed')
  }
}

export async function queryStatsData(dateCondition: string, executorName: string): Promise<TaskRecord[]> {
  const res = await queryDailyList({ dateCondition, executorName, pageNo: 1, pageSize: 500 })
  return res.list
}
