export interface Project {
  id: string;
  name: string;
  retention_days: number;
  created_at: string;
}

export interface ApiKey {
  id: string;
  name: string;
  key_prefix: string;
  is_active: boolean;
  created_at: string;
  last_used_at: string | null;
}

export interface ProviderConfig {
  id: string;
  provider: 'openai' | 'anthropic';
  base_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface AuditLog {
  id: string;
  request_id: string;
  provider: string;
  model: string;
  timestamp: string;
  latency_ms: number;
  input_tokens: number;
  output_tokens: number;
  action_taken: string;
  threat_summary: Record<string, unknown>;
  status_code: number;
  client_ip: string | null;
}

export interface AuditPage {
  items: AuditLog[];
  next_cursor: string | null;
  total_count: number;
}

export interface AuditPayload {
  id: string;
  audit_log_id: string;
  masked_request: string | null;
  masked_response: string | null;
  raw_request?: string | null;
  raw_response?: string | null;
}

export interface Metrics {
  total_requests: number;
  blocked_requests: number;
  masked_requests: number;
  allowed_requests: number;
  rate_limited_requests: number;
  avg_latency_ms: number;
  p95_latency_ms: number;
  total_input_tokens: number;
  total_output_tokens: number;
  requests_by_provider: Record<string, number>;
  requests_by_action: Record<string, number>;
}
