export interface UserInfo {
  real_name?: string
  user_real_name?: string
  user_no?: string
  username?: string
  otherTenantInfos?: TenantInfo[]
  [key: string]: any
}

export interface TaskRecord {
  id?: number
  task_name: string
  task_desc?: string
  execute_date: string
  task_type: string
  task_state: string
  project_name?: string
  project_no?: string
  plan_workload: number
  actual_workload?: number
  finish_desc?: string
  task_result?: string
  executor?: string
  rf_executor_real_name?: string
  confirm_user_name?: string
  confirm_userno?: string
  data_status?: string
  [key: string]: any
}

export interface DailyQueryParams {
  dateCondition?: string
  executor?: string
  executorName?: string
  pageNo?: number
  pageSize?: number
}

export interface DailyQueryResponse {
  list: TaskRecord[]
  total: number
}

export interface LoginResponse {
  ticket: string
  userInfo: {
    real_name?: string
    user_real_name?: string
    user_no?: string
    username?: string
    otherTenantInfos?: TenantInfo[]
    [key: string]: any
  }
  otherTenants?: TenantInfo[]
}

export interface TenantInfo {
  tenant_no?: string
  tenant_id?: string
  tenant_name: string
  application?: string
  application_name?: string
  tenant_app_name?: string
}

export interface OperateResponse {
  state: string
  response?: any[]
}
