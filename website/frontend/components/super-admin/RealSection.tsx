'use client'

// Super-admin sections that show ONLY real data from the backend (no demo / placeholder numbers).
// Each section is a config entry: where its data comes from, which real KPIs to compute and which columns to list.
// Sections with no backend data source show an honest "not set up yet" state instead of invented figures.

import { useEffect, useMemo, useState } from 'react'
import { Database, Inbox, RefreshCw, Search, AlertTriangle, PlugZap, Download } from 'lucide-react'

type Row = Record<string, any>
type Fmt = 'date' | 'inr' | 'bool' | 'pct' | 'num'
type Col = { key: string; label: string; fmt?: Fmt }
type Source = { path: string; list?: string }               // list: key holding the array ('' = response is the array; 'table' = /admin-api/db/table)
type Kpi = { label: string; value: (d: Record<string, any>, rows: Row[]) => string | number }
type Spec = {
  title: string
  subtitle: string
  sources?: Record<string, Source>                          // 'main' feeds the table
  kpis?: Kpi[]
  columns?: Col[]                                           // omitted = derived from the first row
  filter?: (r: Row) => boolean
  empty?: string
  notConnected?: string                                     // no backend source exists for this feature
  action?: { label: string; href: string }
}

/* ── helpers ─────────────────────────────────────────────────── */
const n = (v: any) => (typeof v === 'number' ? v : Number(v || 0))
const inr = (v: any) => '₹' + n(v).toLocaleString('en-IN')
const count = (key: string) => (d: Record<string, any>) => n(d.stats?.[key])
const rowsLen = (_: any, rows: Row[]) => rows.length

function fmtCell(v: any, f?: Fmt) {
  if (v === null || v === undefined || v === '') return '—'
  if (f === 'date') { const d = new Date(v); return isNaN(+d) ? String(v) : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) }
  if (f === 'inr') return inr(v)
  if (f === 'bool') return v ? 'Yes' : 'No'
  if (f === 'pct') return n(v) + '%'
  if (typeof v === 'object') return JSON.stringify(v).slice(0, 80)
  return String(v)
}

function pickRows(data: any, list?: string): Row[] {
  if (data == null) return []
  if (list === 'table') {
    const cols: string[] = data.columns || []
    return (data.rows || []).map((r: any) => Array.isArray(r) ? Object.fromEntries(cols.map((c, i) => [c, r[i]])) : r)
  }
  if (!list) return Array.isArray(data) ? data : []
  return Array.isArray(data[list]) ? data[list] : []
}

const HIDE_COLS = /password|hash|token|secret|otp|push_token|data_json/i
const T = (table: string): Source => ({ path: `/admin-api/db/table/${table}?limit=200`, list: 'table' })
const STATS: Source = { path: '/super-admin-api/stats' }
const SUMMARY: Source = { path: '/admin-api/analytics-summary' }

const NOT_CONNECTED = (what: string) =>
  `${what} is not connected yet, so there is no data to show. Nothing here is invented — figures will appear once this feature is built and used.`

/* ── section catalogue ───────────────────────────────────────── */
const ALERT_COLS: Col[] = [
  { key: 'user_name', label: 'User' }, { key: 'family_name', label: 'Family' }, { key: 'status', label: 'Status' },
  { key: 'place_name', label: 'Place' }, { key: 'message', label: 'Message' },
  { key: 'triggered_at', label: 'Triggered', fmt: 'date' }, { key: 'resolved_at', label: 'Resolved', fmt: 'date' },
]
const DEVICE_COLS: Col[] = [
  { key: 'device_name', label: 'Device' }, { key: 'owner_name', label: 'Owner' }, { key: 'os', label: 'OS' },
  { key: 'battery_level', label: 'Battery', fmt: 'pct' }, { key: 'is_online', label: 'Online', fmt: 'bool' },
  { key: 'last_seen', label: 'Last seen', fmt: 'date' },
]
const LOC_COLS: Col[] = [
  { key: 'user_name', label: 'User' }, { key: 'user_email', label: 'Email' }, { key: 'lat', label: 'Lat' },
  { key: 'lng', label: 'Lng' }, { key: 'place_name', label: 'Place' }, { key: 'recorded_at', label: 'Recorded', fmt: 'date' },
]
const PAY_SRC: Record<string, Source> = { rev: { path: '/super-admin-api/revenue' }, main: { path: '/super-admin-api/revenue', list: 'payments' } }
const PAY_KPIS: Kpi[] = [
  { label: 'Total revenue', value: d => inr(d.rev?.total_revenue_inr) },
  { label: 'Transactions', value: d => n(d.rev?.total_transactions) },
  { label: 'Successful', value: d => n(d.rev?.successful_transactions) },
]
const DRIVE: Record<string, Source> = { main: { path: '/admin-api/driving-events-list', list: '' } }
const AI_SRC: Record<string, Source> = { ai: { path: '/ai/providers' }, main: { path: '/ai/providers', list: 'providers' } }
const AI_KPIS: Kpi[] = [
  { label: 'AI providers configured', value: d => n(d.ai?.configured_count) },
  { label: 'Providers available', value: (_, r) => r.length },
]
const AI_COLS: Col[] = [{ key: 'name', label: 'Provider' }, { key: 'model', label: 'Model' }, { key: 'configured', label: 'API key set', fmt: 'bool' }]
const AI_NOTE = 'No AI provider key is configured on the server, so no AI reports, predictions or chat logs exist yet. Add a free Groq or Gemini key to enable them.'

export const REAL_SECTIONS: Record<string, Spec> = {
  /* overview */
  command: {
    title: 'Command Center', subtitle: 'Live platform totals straight from the database',
    sources: { stats: STATS, sum: SUMMARY, main: { path: '/super-admin-api/users', list: 'users' } },
    kpis: [
      { label: 'Total users', value: count('total_users') }, { label: 'Families', value: count('total_families') },
      { label: 'Devices (online)', value: d => `${n(d.stats?.total_devices)} (${n(d.stats?.online_devices)})` },
      { label: 'Active SOS', value: count('active_sos') }, { label: 'Geofences', value: count('total_geofences') },
      { label: 'Location points', value: d => n(d.sum?.total_locations).toLocaleString('en-IN') },
      { label: 'Revenue (all time)', value: d => inr(d.stats?.total_revenue_inr) }, { label: 'MRR', value: d => inr(d.stats?.mrr_inr) },
    ],
    columns: [{ key: 'name', label: 'Newest users' }, { key: 'email', label: 'Email' }, { key: 'family_name', label: 'Family' }, { key: 'role', label: 'Role' }, { key: 'created_at', label: 'Joined', fmt: 'date' }],
  },
  'live-ops': {
    title: 'Live Operations', subtitle: 'Latest location updates and live counts',
    sources: { stats: STATS, main: { path: '/admin-api/location-history', list: '' } },
    kpis: [{ label: 'Devices online', value: count('online_devices') }, { label: 'Active SOS', value: count('active_sos') }, { label: 'Recent location updates', value: rowsLen }],
    columns: LOC_COLS,
  },
  'ai-copilot': { title: 'AI Copilot', subtitle: 'AI assistant for platform questions', sources: AI_SRC, kpis: AI_KPIS, columns: AI_COLS, empty: AI_NOTE },
  'platform-status': { title: 'Platform Status', subtitle: 'Live checks against the running services', sources: { main: { path: '__health__' } } },
  health: { title: 'System Health', subtitle: 'Live checks against the running services', sources: { main: { path: '__health__' } } },
  admins: {
    title: 'Admins & Mods', subtitle: 'Accounts that can sign in to the admin panels',
    sources: { main: { path: '/admin-api/admins', list: 'admins' } },
    kpis: [{ label: 'Admin accounts', value: rowsLen }],
    columns: [{ key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'role', label: 'Role' }, { key: 'is_active', label: 'Active', fmt: 'bool' }, { key: 'created_at', label: 'Created', fmt: 'date' }],
  },

  /* safety */
  sos: {
    title: 'SOS Alerts', subtitle: 'Every SOS raised on the platform',
    sources: { stats: STATS, main: { path: '/super-admin-api/sos', list: 'alerts' } },
    kpis: [{ label: 'Total SOS', value: count('total_sos') }, { label: 'Active now', value: count('active_sos') }],
    columns: ALERT_COLS,
  },
  emergency: {
    title: 'Emergency Cases', subtitle: 'SOS alerts that are still open',
    sources: { main: { path: '/super-admin-api/sos', list: 'alerts' } }, filter: r => r.status !== 'resolved',
    kpis: [{ label: 'Open emergencies', value: rowsLen }], columns: ALERT_COLS, empty: 'No open emergencies.',
  },
  'missing-persons': { title: 'Missing Persons', subtitle: 'Missing-person alerts', notConnected: NOT_CONNECTED('Missing-person reporting') },
  incidents: { title: 'Incident Reports', subtitle: 'Structured incident management', notConnected: NOT_CONNECTED('Incident reporting') },
  'risk-monitoring': { title: 'Risk Monitoring', subtitle: 'Behaviour scores recorded by the apps', sources: { main: T('behavior_scores') }, kpis: [{ label: 'Score records', value: rowsLen }] },
  'safety-scores': { title: 'Safety Scores', subtitle: 'Behaviour scores recorded by the apps', sources: { main: T('behavior_scores') }, kpis: [{ label: 'Score records', value: rowsLen }] },
  geofences: { title: 'Geofences', subtitle: 'Safe zones created by families', sources: { main: T('geofences') }, kpis: [{ label: 'Geofences', value: rowsLen }] },
  journeys: { title: 'Journeys', subtitle: 'Trips tracked by families', sources: { main: T('journeys') }, kpis: [{ label: 'Journeys', value: rowsLen }] },
  'check-ins': { title: 'Check-ins', subtitle: 'Check-in events', sources: { main: T('check_in_events') }, kpis: [{ label: 'Check-ins', value: rowsLen }] },
  'location-history': { title: 'Location History', subtitle: 'Latest location points', sources: { sum: SUMMARY, main: { path: '/admin-api/location-history', list: '' } }, kpis: [{ label: 'Location points stored', value: d => n(d.sum?.total_locations).toLocaleString('en-IN') }], columns: LOC_COLS },
  'location-intel': { title: 'Location Intelligence', subtitle: 'Places where members stopped', sources: { main: T('location_stops') }, kpis: [{ label: 'Recorded stops', value: rowsLen }] },

  /* child & elder */
  'school-bus': { title: 'School Bus', subtitle: 'School transport info entered by families', sources: { main: { path: '/admin-api/schools-list', list: '' } }, kpis: [{ label: 'School records', value: rowsLen }] },
  attendance: { title: 'Attendance', subtitle: 'School periods entered by families', sources: { main: T('school_periods') }, kpis: [{ label: 'Period records', value: rowsLen }] },
  pickup: { title: 'Pickup Verification', subtitle: 'Authorised school pick-ups', notConnected: NOT_CONNECTED('Pickup verification') },
  'child-alerts': { title: 'Child Alerts', subtitle: 'Geofence entry/exit events', sources: { main: T('geofence_events') }, kpis: [{ label: 'Geofence events', value: rowsLen }] },
  'child-analytics': { title: 'Child Analytics', subtitle: 'Children on the platform', sources: { main: { path: '/admin-api/children?limit=200', list: 'children' } }, kpis: [{ label: 'Children', value: rowsLen }] },
  medication: { title: 'Medication', subtitle: 'Medication reminders set by families', sources: { main: { path: '/admin-api/medications-list', list: '' } }, kpis: [{ label: 'Reminders', value: rowsLen }] },
  wellness: { title: 'Wellness Reports', subtitle: 'Health records logged by users', sources: { main: { path: '/admin-api/health-records-list', list: '' } }, kpis: [{ label: 'Health records', value: rowsLen }] },
  'fall-detection': { title: 'Fall Detection', subtitle: 'Fall alerts from devices', notConnected: NOT_CONNECTED('Fall detection') },
  'caregiver-console': { title: 'Caregiver Console', subtitle: 'Caregivers on the platform', sources: { main: { path: '/admin-api/caregivers', list: 'caregivers' } }, kpis: [{ label: 'Caregivers', value: rowsLen }] },
  'elder-analytics': { title: 'Elder Analytics', subtitle: 'Elderly users with health monitoring', sources: { main: { path: '/admin-api/elderly', list: 'elderly' } }, kpis: [{ label: 'Elderly users', value: rowsLen }] },

  /* driving */
  driving: { title: 'Driving Events', subtitle: 'Driving behaviour events', sources: DRIVE, kpis: [{ label: 'Events', value: rowsLen }] },
  'driver-scores': { title: 'Driver Scores', subtitle: 'Driver behaviour events', sources: { main: T('driver_behavior_events') }, kpis: [{ label: 'Records', value: rowsLen }] },
  'speed-violations': { title: 'Speed Violations', subtitle: 'Speeding events', sources: DRIVE, filter: r => /speed/i.test(r.event_type || r.type || ''), kpis: [{ label: 'Speeding events', value: rowsLen }] },
  'teen-driving': { title: 'Teen Driving', subtitle: 'Trips recorded by drivers', sources: { main: T('trip_records') }, kpis: [{ label: 'Trips', value: rowsLen }] },
  'risk-detection': { title: 'Risk Detection', subtitle: 'Dashcam risk events', sources: { main: T('dashcam_events') }, kpis: [{ label: 'Events', value: rowsLen }] },
  'ai-coach': { title: 'AI Driving Coach', subtitle: 'Coaching sessions', sources: AI_SRC, kpis: AI_KPIS, columns: AI_COLS, empty: AI_NOTE },

  /* AI */
  'ai-guardian': { title: 'AI Guardian', subtitle: 'AI safety engine', sources: AI_SRC, kpis: AI_KPIS, columns: AI_COLS, empty: AI_NOTE },
  'ai-safety-pred': { title: 'Safety Predictions', subtitle: 'AI safety forecasts', sources: AI_SRC, kpis: AI_KPIS, columns: AI_COLS, empty: AI_NOTE },
  'ai-reports': { title: 'AI Reports', subtitle: 'AI generated reports', sources: AI_SRC, kpis: AI_KPIS, columns: AI_COLS, empty: AI_NOTE },
  'ai-chat-logs': { title: 'AI Chat Logs', subtitle: 'AI assistant conversations', sources: AI_SRC, kpis: AI_KPIS, columns: AI_COLS, empty: AI_NOTE },
  'ai-models': { title: 'AI Models', subtitle: 'Models the server can use', sources: AI_SRC, kpis: AI_KPIS, columns: AI_COLS },
  'ai-config': { title: 'AI Configuration', subtitle: 'AI provider keys on the server', sources: AI_SRC, kpis: AI_KPIS, columns: AI_COLS },

  /* communication */
  notifications: { title: 'Notifications', subtitle: 'Notifications sent to users', sources: { main: { path: '/admin-api/notifications-list', list: '' } }, kpis: [{ label: 'Notifications', value: rowsLen }] },
  'email-campaigns': { title: 'Email Campaigns', subtitle: 'Bulk email campaigns', notConnected: NOT_CONNECTED('Email campaigns') },
  'sms-campaigns': { title: 'SMS Campaigns', subtitle: 'Bulk SMS campaigns', notConnected: NOT_CONNECTED('SMS campaigns (no SMS provider key is set)') },
  announcements: { title: 'Announcements', subtitle: 'Platform announcements', notConnected: NOT_CONNECTED('Announcements') },
  'family-chat': {
    title: 'Family Chat', subtitle: 'Message volume per family (message text is private and not shown)',
    sources: { main: { path: '/admin-api/messages-summary', list: '' } },
    kpis: [{ label: 'Families chatting', value: rowsLen }, { label: 'Messages', value: (_, r) => r.reduce((s, x) => s + n(x.message_count), 0) }],
    columns: [{ key: 'family_name', label: 'Family' }, { key: 'message_count', label: 'Messages' }, { key: 'media_count', label: 'Media' }, { key: 'reported_count', label: 'Reported' }, { key: 'last_sent', label: 'Last message', fmt: 'date' }],
  },

  /* devices */
  devices: { title: 'Devices', subtitle: 'Devices registered by users', sources: { stats: STATS, main: { path: '/admin-api/devices', list: 'devices' } }, kpis: [{ label: 'Devices', value: count('total_devices') }, { label: 'Online', value: count('online_devices') }], columns: DEVICE_COLS },
  'device-health': { title: 'Device Health', subtitle: 'Battery and connectivity of registered devices', sources: { main: { path: '/admin-api/devices', list: 'devices' } }, kpis: [{ label: 'Devices', value: rowsLen }, { label: 'Low battery (<20%)', value: (_, r) => r.filter(x => x.battery_level != null && x.battery_level < 20).length }], columns: DEVICE_COLS },
  'smart-watches': { title: 'Smart Watches', subtitle: 'Wearables', notConnected: NOT_CONNECTED('Smart-watch integration') },
  'gps-trackers': { title: 'GPS Trackers', subtitle: 'Vehicles with trackers', sources: { main: T('vehicles') }, kpis: [{ label: 'Vehicles', value: rowsLen }] },
  cameras: { title: 'Cameras', subtitle: 'Dashcam events', sources: { main: T('dashcam_events') }, kpis: [{ label: 'Dashcam events', value: rowsLen }] },
  'smart-home': { title: 'Smart Home', subtitle: 'Smart locks', sources: { main: T('smart_locks') }, kpis: [{ label: 'Smart locks', value: rowsLen }] },

  /* business */
  revenue: { title: 'Revenue', subtitle: 'Real payments received', sources: PAY_SRC, kpis: PAY_KPIS },
  payments: { title: 'Payments', subtitle: 'Real payments received', sources: PAY_SRC, kpis: PAY_KPIS },
  invoices: { title: 'Invoices', subtitle: 'Payments (each successful payment is an invoice)', sources: PAY_SRC, kpis: PAY_KPIS },
  'financial-reports': { title: 'Financial Reports', subtitle: 'Totals from real payments', sources: PAY_SRC, kpis: PAY_KPIS },
  'revenue-analytics': { title: 'Revenue Analytics', subtitle: 'Totals from real payments', sources: PAY_SRC, kpis: PAY_KPIS },
  subscriptions: {
    title: 'Subscriptions', subtitle: 'Plan of every family',
    sources: { main: { path: '/super-admin-api/subscriptions', list: 'subscriptions' } },
    kpis: [{ label: 'Subscriptions', value: rowsLen }, { label: 'Paid', value: (_, r) => r.filter(x => n(x.price_inr) > 0).length }],
    columns: [{ key: 'family_name', label: 'Family' }, { key: 'plan', label: 'Plan' }, { key: 'status', label: 'Status' }, { key: 'price_inr', label: 'Price', fmt: 'inr' }, { key: 'started_at', label: 'Started', fmt: 'date' }, { key: 'expires_at', label: 'Expires', fmt: 'date' }],
  },
  plans: {
    title: 'Plans', subtitle: 'Plans offered on the pricing page',
    sources: { plans: { path: '/api/plans/' }, stats: { path: '/plans/stats' } },
    kpis: [{ label: 'Families on Free', value: d => n(d.stats?.free) }, { label: 'Premium', value: d => n(d.stats?.premium) }, { label: 'Family Plus', value: d => n(d.stats?.family_plus) }, { label: 'MRR', value: d => inr(d.stats?.mrr_inr) }],
  },
  coupons: { title: 'Coupons', subtitle: 'Discount coupons', sources: { main: { path: '/api/coupons/', list: '' } }, kpis: [{ label: 'Coupons', value: rowsLen }] },

  /* enterprise */
  enterprise: { title: 'Enterprise Accounts', subtitle: 'B2B accounts', notConnected: NOT_CONNECTED('Enterprise accounts') },
  whitelabel: { title: 'White Label', subtitle: 'White-label partners', notConnected: NOT_CONNECTED('White-label') },
  'white-label': { title: 'White Label', subtitle: 'White-label partners', notConnected: NOT_CONNECTED('White-label') },
  'schools-ent': { title: 'Schools', subtitle: 'School records entered by families', sources: { main: { path: '/admin-api/schools-list', list: '' } }, kpis: [{ label: 'Schools', value: rowsLen }] },
  hospitals: { title: 'Hospitals', subtitle: 'Hospital partners', notConnected: NOT_CONNECTED('Hospital partnerships') },
  ngos: { title: 'NGOs', subtitle: 'NGO partners', notConnected: NOT_CONNECTED('NGO partnerships') },
  'enterprise-analytics': { title: 'Enterprise Analytics', subtitle: 'B2B usage', notConnected: NOT_CONNECTED('Enterprise accounts') },

  /* analytics */
  analytics: { title: 'User Analytics', subtitle: 'Platform totals', sources: { a: { path: '/admin-api/analytics' }, sum: SUMMARY }, kpis: [{ label: 'Users', value: d => n(d.a?.total_users) }, { label: 'Active users', value: d => n(d.sum?.active_users) }, { label: 'Families', value: d => n(d.a?.total_families) }, { label: 'Android devices', value: d => n(d.a?.android_devices) }, { label: 'iOS devices', value: d => n(d.a?.ios_devices) }] },
  'family-analytics': { title: 'Family Analytics', subtitle: 'Families and their plans', sources: { a: { path: '/admin-api/analytics' } }, kpis: [{ label: 'Families', value: d => n(d.a?.total_families) }, { label: 'Free', value: d => n(d.a?.plan_distribution?.free) }, { label: 'Premium', value: d => n(d.a?.plan_distribution?.premium) }, { label: 'Family Plus', value: d => n(d.a?.plan_distribution?.family) }] },
  'safety-analytics': { title: 'Safety Analytics', subtitle: 'Safety totals', sources: { stats: STATS }, kpis: [{ label: 'SOS (all time)', value: count('total_sos') }, { label: 'Active SOS', value: count('active_sos') }, { label: 'Geofences', value: count('total_geofences') }] },
  'device-analytics': { title: 'Device Analytics', subtitle: 'Device totals', sources: { a: { path: '/admin-api/analytics' }, stats: STATS }, kpis: [{ label: 'Devices', value: count('total_devices') }, { label: 'Online', value: count('online_devices') }, { label: 'Android', value: d => n(d.a?.android_devices) }, { label: 'iOS', value: d => n(d.a?.ios_devices) }] },
  'predictive-insights': { title: 'Predictive Insights', subtitle: 'AI forecasts', sources: AI_SRC, kpis: AI_KPIS, columns: AI_COLS, empty: AI_NOTE },
  'api-analytics': { title: 'API Analytics', subtitle: 'API usage metrics', notConnected: NOT_CONNECTED('API usage metering') },

  /* support */
  support: {
    title: 'Support Tickets', subtitle: 'Tickets raised by users',
    sources: { s: { path: '/super-admin-api/support' }, main: { path: '/super-admin-api/support', list: 'tickets' } },
    kpis: [{ label: 'Total tickets', value: d => n(d.s?.total) }, { label: 'Open', value: d => n(d.s?.open_count) }, { label: 'Resolved today', value: d => n(d.s?.resolved_today) }],
  },
  feedback: { title: 'Feedback', subtitle: 'Feedback sent by users', sources: { main: { path: '/admin-api/feedback-list', list: '' } }, kpis: [{ label: 'Feedback', value: rowsLen }] },
  'knowledge-base': { title: 'Knowledge Base', subtitle: 'Help articles', notConnected: NOT_CONNECTED('A knowledge base') },
  'customer-success': { title: 'Customer Success', subtitle: 'Account health', notConnected: NOT_CONNECTED('Customer-success tracking') },

  /* security */
  security: { title: 'Security Logs', subtitle: 'Security events', sources: { main: { path: '/admin-api/security-logs-list', list: '' } }, kpis: [{ label: 'Events', value: rowsLen }] },
  audit: { title: 'Audit Logs', subtitle: 'Admin actions', sources: { main: { path: '/admin-api/audit-logs-list', list: '' } }, kpis: [{ label: 'Entries', value: rowsLen }] },
  'login-activity': { title: 'Login Activity', subtitle: 'Sign-ins', sources: { main: { path: '/admin-api/login-activity', list: '' } }, kpis: [{ label: 'Events', value: rowsLen }] },
  'threat-detection': { title: 'Threat Detection', subtitle: 'Blocked IP addresses', sources: { main: T('blocked_ips') }, kpis: [{ label: 'Blocked IPs', value: rowsLen }] },
  permissions: { title: 'Permissions', subtitle: 'Role permissions', notConnected: 'Permissions are fixed in code by role (user, moderator, admin, super_admin); there is no editable permission data yet.' },
  roles: { title: 'Roles', subtitle: 'Admin roles', sources: { main: { path: '/admin-api/admins', list: 'admins' } }, kpis: [{ label: 'Admin accounts', value: rowsLen }], columns: [{ key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'role', label: 'Role' }] },
  teams: { title: 'Teams', subtitle: 'Admin teams', notConnected: NOT_CONNECTED('Admin teams') },
  'access-control': { title: 'Access Control', subtitle: '2FA and trusted devices', sources: { main: T('trusted_devices') }, kpis: [{ label: 'Trusted devices', value: rowsLen }] },
  compliance: { title: 'Compliance Center', subtitle: 'Compliance tracking', notConnected: NOT_CONNECTED('Compliance tracking') },

  /* developer & platform */
  api: { title: 'API & Keys', subtitle: 'Developer API keys', notConnected: NOT_CONNECTED('Developer API keys') },
  webhooks: { title: 'Webhooks', subtitle: 'Outgoing webhooks', notConnected: NOT_CONNECTED('Webhooks') },
  integrations: { title: 'Integrations', subtitle: 'Third-party services (keys set on the server)', sources: AI_SRC, kpis: AI_KPIS, columns: AI_COLS },
  'sdk-access': { title: 'SDK Access', subtitle: 'SDK credentials', notConnected: NOT_CONNECTED('SDK access') },
  'db-health': { title: 'Database Health', subtitle: 'Tables and row counts', sources: { main: { path: '/admin-api/db/tables', list: 'tables' } }, kpis: [{ label: 'Tables', value: rowsLen }] },
  'queue-monitoring': { title: 'Queue Monitoring', subtitle: 'Remote commands queued for devices', sources: { main: T('commands') }, kpis: [{ label: 'Commands', value: rowsLen }] },
  'error-logs': { title: 'Error Logs', subtitle: 'Server errors', notConnected: 'Server errors are in the backend container logs on the VPS (docker logs kvltrack-backend); they are not stored in the database.' },
  backups: { title: 'Backups', subtitle: 'Download a full database backup', notConnected: 'Daily database copies are kept automatically on the Mac standby. You can also download a copy now.', action: { label: 'Download database backup', href: '/super-admin-api/backup/download' } },
  branding: { title: 'Branding', subtitle: 'Logo and colours', notConnected: 'Branding is set in the website code (logo, colours); there is no editable branding data.' },
}

/* ── live health checks ──────────────────────────────────────── */
const HEALTH_TARGETS = [
  { name: 'Website', path: '/' }, { name: 'API', path: '/api/health' }, { name: 'Database (via API)', path: '/super-admin-api/stats', auth: true },
  { name: 'Auth service', path: '/api/health-check' },
]

/* ── UI ──────────────────────────────────────────────────────── */
const card: React.CSSProperties = { background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }

export default function RealSection({ id }: { id: string }) {
  const spec = REAL_SECTIONS[id]
  const [data, setData] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!spec?.sources) { setLoading(false); return }
    const token = (typeof window !== 'undefined' && localStorage.getItem('gv_token')) || ''
    const h = { Authorization: 'Bearer ' + token }
    setLoading(true); setError(null)
    const entries = Object.entries(spec.sources)
    Promise.all(entries.map(async ([k, s]) => {
      if (s.path === '__health__') {
        const res = await Promise.all(HEALTH_TARGETS.map(async t => {
          const t0 = performance.now()
          try { const r = await fetch(t.path, { headers: t.auth ? h : {}, cache: 'no-store' }); return { service: t.name, status: r.ok ? 'Up' : `Error ${r.status}`, response_ms: Math.round(performance.now() - t0) } }
          catch { return { service: t.name, status: 'Down', response_ms: null } }
        }))
        return [k, res] as const
      }
      const r = await fetch(s.path, { headers: h, cache: 'no-store' })
      if (!r.ok) throw new Error(`${s.path} → ${r.status}`)
      return [k, await r.json()] as const
    }))
      .then(res => setData(Object.fromEntries(res)))
      .catch(e => setError(String(e.message || e)))
      .finally(() => setLoading(false))
  }, [id, tick]) // eslint-disable-line react-hooks/exhaustive-deps

  const rows: Row[] = useMemo(() => {
    const src = spec?.sources?.main
    if (!src) return []
    let r = src.path === '__health__' ? (data.main || []) : pickRows(data.main, src.list)
    if (spec.filter) r = r.filter(spec.filter)
    return r
  }, [data, spec])

  const cols: Col[] = useMemo(() => {
    if (spec?.columns) return spec.columns
    if (id === 'platform-status' || id === 'health') return [{ key: 'service', label: 'Service' }, { key: 'status', label: 'Status' }, { key: 'response_ms', label: 'Response (ms)' }]
    const first = rows[0]
    if (!first) return []
    return Object.keys(first).filter(k => !HIDE_COLS.test(k)).slice(0, 8)
      .map(k => ({ key: k, label: k.replace(/_/g, ' '), fmt: /(_at|date|time|seen)$/.test(k) ? 'date' as Fmt : undefined }))
  }, [rows, spec, id])

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (s ? rows.filter(r => JSON.stringify(r).toLowerCase().includes(s)) : rows).slice(0, 200)
  }, [rows, q])

  if (!spec) return null

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{spec.title}</h2>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{spec.subtitle}</p>
        </div>
        {spec.sources && (
          <button onClick={() => setTick(t => t + 1)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-surface)', color: 'var(--text-primary)', cursor: 'pointer', fontSize: 13 }}>
            <RefreshCw size={14} /> Refresh
          </button>
        )}
      </div>

      {spec.notConnected && (
        <div style={{ ...card, display: 'flex', gap: 14, alignItems: 'flex-start', marginBottom: 20 }}>
          <PlugZap size={22} color="var(--gold)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>No data yet</div>
            <div style={{ fontSize: 13.5, color: 'var(--text-muted)', lineHeight: 1.55 }}>{spec.notConnected}</div>
            {spec.action && (
              <a href={spec.action.href} onClick={e => { e.preventDefault(); downloadWithToken(spec.action!.href) }}
                 style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 12, padding: '8px 14px', borderRadius: 10, background: 'var(--gold)', color: '#11141C', fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>
                <Download size={14} /> {spec.action.label}
              </a>
            )}
          </div>
        </div>
      )}

      {error && (
        <div style={{ ...card, borderColor: 'rgba(239,68,68,0.5)', display: 'flex', gap: 10, alignItems: 'center', marginBottom: 20, color: '#EF4444', fontSize: 13.5 }}>
          <AlertTriangle size={18} /> Could not load data ({error}). Nothing is shown instead of real data.
        </div>
      )}

      {spec.kpis && spec.kpis.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14, marginBottom: 20 }}>
          {spec.kpis.map(k => (
            <div key={k.label} style={card}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500, marginBottom: 8 }}>{k.label}</div>
              <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)' }}>{loading || error ? '…' : k.value(data, rows)}</div>
            </div>
          ))}
        </div>
      )}

      {spec.sources?.main && (
        <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
            <Database size={15} color="var(--text-muted)" />
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{loading ? 'Loading…' : `${rows.length} record${rows.length === 1 ? '' : 's'}`}</span>
            {rows.length > 5 && (
              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6, border: '1px solid var(--border)', borderRadius: 8, padding: '5px 9px' }}>
                <Search size={13} color="var(--text-muted)" />
                <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search" style={{ background: 'transparent', border: 0, outline: 'none', color: 'var(--text-primary)', fontSize: 13, width: 160 }} />
              </div>
            )}
          </div>
          {!loading && !error && rows.length === 0 ? (
            <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Inbox size={30} style={{ opacity: 0.6, marginBottom: 10 }} />
              <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>No records yet</div>
              <div style={{ fontSize: 13, maxWidth: 520, margin: '0 auto', lineHeight: 1.5 }}>{spec.empty || 'Real records will appear here as soon as users create them.'}</div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr>{cols.map(c => <th key={c.key} style={{ textAlign: 'left', padding: '10px 14px', color: 'var(--text-muted)', fontWeight: 600, fontSize: 11.5, textTransform: 'uppercase', letterSpacing: 0.4, whiteSpace: 'nowrap', borderBottom: '1px solid var(--border)' }}>{c.label}</th>)}</tr>
                </thead>
                <tbody>
                  {shown.map((r, i) => (
                    <tr key={r.id ?? i} style={{ borderBottom: '1px solid var(--border)' }}>
                      {cols.map(c => <td key={c.key} style={{ padding: '10px 14px', color: 'var(--text-primary)', whiteSpace: 'nowrap', maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis' }}>{fmtCell(r[c.key], c.fmt)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {id === 'plans' && data.plans && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14, marginTop: 20 }}>
          {Object.entries<any>(data.plans).map(([k, p]) => (
            <div key={k} style={card}>
              <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: 16 }}>{p.name}</div>
              <div style={{ color: 'var(--gold)', fontWeight: 800, fontSize: 22, margin: '6px 0' }}>{inr(p.price_inr)}<span style={{ fontSize: 12, color: 'var(--text-muted)' }}> /month</span></div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Up to {p.max_members} members</div>
              <ul style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 12.5, color: 'var(--text-primary)', lineHeight: 1.7 }}>{(p.features || []).map((f: string) => <li key={f}>{f}</li>)}</ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

async function downloadWithToken(path: string) {
  const token = localStorage.getItem('gv_token') || ''
  const r = await fetch(path, { headers: { Authorization: 'Bearer ' + token } })
  if (!r.ok) return
  const blob = await r.blob()
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `kvltrack-backup-${new Date().toISOString().slice(0, 10)}.db`
  a.click()
  URL.revokeObjectURL(a.href)
}
