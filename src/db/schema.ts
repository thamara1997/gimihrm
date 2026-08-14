import { pgTable, text, timestamp, uuid, date, pgEnum, integer, boolean, jsonb, doublePrecision } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const roleEnum = pgEnum('role', ['admin', 'hr', 'employee']);
export const attendanceStatusEnum = pgEnum('attendance_status', ['present', 'absent', 'late', 'half_day', 'short_leave']);
export const leaveStatusEnum = pgEnum('leave_status', ['pending', 'approved', 'rejected']);

// Phase 3 Enums
export const attendanceSourceEnum = pgEnum('attendance_source', ['biometric', 'kiosk', 'app', 'admin']);
export const biometricVendorEnum = pgEnum('biometric_vendor', ['hikvision', 'zkteco', 'essl', 'suprema', 'other']);
export const connectionModeEnum = pgEnum('connection_mode', ['poll', 'live_stream', 'push', 'pull']);
export const checkInMethodEnum = pgEnum('check_in_method', ['qr', 'pin', 'tap']);
export const deviceStatusEnum = pgEnum('device_status', ['active', 'offline', 'error']);

// Unused but kept to prevent Drizzle migration prompts
export const employmentTypeEnum = pgEnum('employment_type', ['full_time', 'part_time', 'contract', 'intern']);

// Phase 4 Enums
export const durationEnum = pgEnum('duration_type', ['full_day', 'half_day', 'hours']);
export const holidayTypeEnum = pgEnum('holiday_type', ['public', 'poya', 'mercantile']);
export const accrualTypeEnum = pgEnum('accrual_type', ['fixed_yearly', 'monthly_accrual']);

// Core Auth / Users Table
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: roleEnum('role').default('employee').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Phase 4: Employment Types
export const employmentTypes = pgTable('employment_types', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(), // e.g. 'Permanent', 'Probationary', 'Contract'
  isProbationary: boolean('is_probationary').default(false).notNull(),
});

// Employee Profile Table
export const employees = pgTable('employees', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id).notNull().unique(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  fullName: text('full_name'), // e.g. Hapangamage Darshana Thamara Hapangama
  nameWithInitials: text('name_with_initials'), // e.g. H.D.T. Hapangama
  designation: text('designation'),
  department: text('department'),
  biometricEmpId: text('biometric_emp_id'), // Hikvision / Biometric hardware Employee ID (e.g. "01", "02")
  employmentType: employmentTypeEnum('employment_type').default('full_time'),
  employmentTypeId: uuid('employment_type_id').references(() => employmentTypes.id),
  managerId: uuid('manager_id').references((): any => employees.id),
  dateJoined: date('date_joined'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Attendance Records
export const attendanceRecords = pgTable('attendance_records', {
  id: uuid('id').primaryKey().defaultRandom(),
  employeeId: uuid('employee_id').references(() => employees.id).notNull(),
  date: date('date').notNull(), // Stored as YYYY-MM-DD
  checkIn: timestamp('check_in'),
  checkOut: timestamp('check_out'),
  status: attendanceStatusEnum('status'),
  notes: text('notes'),
  source: attendanceSourceEnum('source'),
  sourceDeviceId: text('source_device_id'), // String to hold UUID or string ID
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Phase 4: Leave Types
export const leaveTypes = pgTable('leave_types', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(), // Annual, Casual, Medical
  code: text('code').default('UNKNOWN').notNull(), // ANN, CAS, MED
  defaultDays: integer('default_days').default(0).notNull(),
  requiresDocument: boolean('requires_document').default(false).notNull(),
  countsAsPaid: boolean('counts_as_paid').default(true).notNull(),
  description: text('description'),
});

// Phase 4: Leave Policies
export const leavePolicies = pgTable('leave_policies', {
  id: uuid('id').primaryKey().defaultRandom(),
  employmentTypeId: uuid('employment_type_id').references(() => employmentTypes.id, { onDelete: 'cascade' }).notNull(),
  leaveTypeId: uuid('leave_type_id').references(() => leaveTypes.id, { onDelete: 'cascade' }).notNull(),
  accrualType: accrualTypeEnum('accrual_type').notNull(),
  amount: doublePrecision('amount').notNull(), // Days per year/month
  carryForwardAllowed: boolean('carry_forward_allowed').default(false).notNull(),
  maxCarryForward: doublePrecision('max_carry_forward').default(0).notNull(),
  forfeitsOnTypeChange: boolean('forfeits_on_type_change').default(false).notNull(),
});

// Phase 4: Leave Balances per employee
export const leaveBalances = pgTable('leave_balances', {
  id: uuid('id').primaryKey().defaultRandom(),
  employeeId: uuid('employee_id').references(() => employees.id, { onDelete: 'cascade' }).notNull(),
  leaveTypeId: uuid('leave_type_id').references(() => leaveTypes.id, { onDelete: 'cascade' }).notNull(),
  year: integer('year').notNull(), // e.g. 2026
  balance: integer('balance').default(0).notNull(), 
  allocated: doublePrecision('allocated').default(0).notNull(),
  used: doublePrecision('used').default(0).notNull(),
  carriedForward: doublePrecision('carried_forward').default(0).notNull(),
});

// Phase 4: Leave Requests
export const leaveRequests = pgTable('leave_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  employeeId: uuid('employee_id').references(() => employees.id, { onDelete: 'cascade' }).notNull(),
  leaveTypeId: uuid('leave_type_id').references(() => leaveTypes.id, { onDelete: 'cascade' }).notNull(),
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  durationType: durationEnum('duration_type').default('full_day').notNull(),
  hours: doublePrecision('hours'), // For short leave
  reason: text('reason').notNull(),
  attachmentUrl: text('attachment_url'),
  status: leaveStatusEnum('status').default('pending').notNull(),
  managerComment: text('manager_comment'),
  approverId: uuid('approver_id').references((): any => employees.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Phase 4: Holiday Calendar
export const holidayCalendar = pgTable('holiday_calendar', {
  id: uuid('id').primaryKey().defaultRandom(),
  date: date('date').notNull(),
  name: text('name').notNull(),
  type: holidayTypeEnum('type').notNull(),
  optional: boolean('optional').default(false).notNull(),
});

// Password Reset Tokens
export const passwordResetTokens = pgTable('password_reset_tokens', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  token: text('token').notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Organization Settings
export const organizationSettings = pgTable('organization_settings', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyName: text('company_name').notNull().default('HRM System'),
  primaryColor: text('primary_color').notNull().default('0.205 0 0'),
  logoBase64: text('logo_base64'),
  faviconBase64: text('favicon_base64'),
  departments: text('departments').array().notNull().default(['Engineering', 'HR', 'Sales', 'Marketing']),
});

export const shifts = pgTable('shifts', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  startTime: text('start_time').notNull(), // e.g. "08:00"
  endTime: text('end_time').notNull(), // e.g. "17:00"
  graceMinutes: integer('grace_minutes').notNull().default(15),
  isOffDay: boolean('is_off_day').default(false).notNull(),
});

export const employeeShifts = pgTable('employee_shifts', {
  id: uuid('id').primaryKey().defaultRandom(),
  employeeId: uuid('employee_id').references(() => employees.id, { onDelete: 'cascade' }).notNull(),
  shiftId: uuid('shift_id').references(() => shifts.id, { onDelete: 'cascade' }).notNull(),
  dayOfWeek: integer('day_of_week').notNull(), // 0 = Sunday, 1 = Monday...
  effectiveFrom: date('effective_from').notNull(),
});

export const attendanceSettings = pgTable('attendance_settings', {
  id: uuid('id').primaryKey().defaultRandom(),
  enabledMethods: jsonb('enabled_methods').default('["biometric", "app", "kiosk"]'),
  defaultGeofenceRadiusM: integer('default_geofence_radius_m').default(2000),
  weekdayStartTime: text('weekday_start_time').default('08:00').notNull(),
  weekdayEndTime: text('weekday_end_time').default('17:00').notNull(),
  saturdayStartTime: text('saturday_start_time').default('08:00').notNull(),
  saturdayEndTime: text('saturday_end_time').default('15:00').notNull(),
  saturdayIsOff: boolean('saturday_is_off').default(false).notNull(),
  sundayIsOff: boolean('sunday_is_off').default(true).notNull(),
  defaultGraceMinutes: integer('default_grace_minutes').default(15).notNull(),
});

export const biometricDevices = pgTable('biometric_devices', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  vendor: biometricVendorEnum('vendor').notNull().default('hikvision'),
  connectionMode: connectionModeEnum('connection_mode').notNull().default('poll'),
  host: text('host'),
  port: integer('port').default(80),
  username: text('username'),
  passwordEncrypted: text('password_encrypted'),
  pollIntervalSeconds: integer('poll_interval_seconds').notNull().default(300),
  syncToken: text('sync_token').notNull(),
  webhookToken: text('webhook_token'),
  status: deviceStatusEnum('status').notNull().default('active'),
  lastSyncedAt: timestamp('last_synced_at'),
  isActive: boolean('is_active').default(true),
});

export const officeLocations = pgTable('office_locations', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  radiusMeters: integer('radius_meters').notNull().default(2000),
});

export const kiosks = pgTable('kiosks', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  officeLocationId: uuid('office_location_id').references(() => officeLocations.id).notNull(),
  deviceToken: text('device_token').unique().notNull(),
  pairingCode: text('pairing_code'),
  checkInMethod: checkInMethodEnum('check_in_method').notNull().default('pin'),
  isActive: boolean('is_active').default(true),
});

export const shortLeaveRequests = pgTable('short_leave_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  employeeId: uuid('employee_id').references(() => employees.id).notNull(),
  date: date('date').notNull(),
  reason: text('reason'),
  autoGenerated: boolean('auto_generated').default(false),
  status: leaveStatusEnum('status').default('pending').notNull(),
  approverId: uuid('approver_id').references((): any => employees.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  employee: one(employees, {
    fields: [users.id],
    references: [employees.userId],
  }),
  passwordResetTokens: many(passwordResetTokens),
}));

export const employeesRelations = relations(employees, ({ one, many }) => ({
  user: one(users, {
    fields: [employees.userId],
    references: [users.id],
  }),
  employmentType: one(employmentTypes, {
    fields: [employees.employmentTypeId],
    references: [employmentTypes.id],
  }),
  manager: one(employees, {
    fields: [employees.managerId],
    references: [employees.id],
    relationName: 'manager',
  }),
  subordinates: many(employees, { relationName: 'manager' }),
  attendance: many(attendanceRecords),
  leaveRequests: many(leaveRequests),
  leaveBalances: many(leaveBalances),
  shifts: many(employeeShifts),
  shortLeaves: many(shortLeaveRequests),
}));

export const employmentTypesRelations = relations(employmentTypes, ({ many }) => ({
  employees: many(employees),
  leavePolicies: many(leavePolicies),
}));

export const leaveTypesRelations = relations(leaveTypes, ({ many }) => ({
  leavePolicies: many(leavePolicies),
  leaveBalances: many(leaveBalances),
  leaveRequests: many(leaveRequests),
}));

export const leavePoliciesRelations = relations(leavePolicies, ({ one }) => ({
  employmentType: one(employmentTypes, {
    fields: [leavePolicies.employmentTypeId],
    references: [employmentTypes.id],
  }),
  leaveType: one(leaveTypes, {
    fields: [leavePolicies.leaveTypeId],
    references: [leaveTypes.id],
  }),
}));
