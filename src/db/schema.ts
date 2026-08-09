import { pgTable, text, timestamp, uuid, date, pgEnum, integer, boolean, jsonb, doublePrecision } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const roleEnum = pgEnum('role', ['admin', 'hr', 'employee']);
export const attendanceStatusEnum = pgEnum('attendance_status', ['present', 'absent', 'late', 'half_day', 'short_leave']);
export const leaveStatusEnum = pgEnum('leave_status', ['pending', 'approved', 'rejected']);
export const employmentTypeEnum = pgEnum('employment_type', ['full_time', 'part_time', 'contract', 'intern']);

// Phase 3 Enums
export const attendanceSourceEnum = pgEnum('attendance_source', ['biometric', 'kiosk', 'app', 'admin']);
export const biometricVendorEnum = pgEnum('biometric_vendor', ['hikvision', 'zkteco', 'essl', 'suprema', 'other']);
export const connectionModeEnum = pgEnum('connection_mode', ['pull', 'push']);
export const checkInMethodEnum = pgEnum('check_in_method', ['qr', 'pin', 'tap']);

// Core Auth / Users Table
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: roleEnum('role').default('employee').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Employee Profile Table
export const employees = pgTable('employees', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id).notNull().unique(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  designation: text('designation'),
  department: text('department'),
  employmentType: employmentTypeEnum('employment_type').default('full_time'),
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

// Leave Types (e.g. Annual, Sick, Casual)
export const leaveTypes = pgTable('leave_types', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  defaultDays: integer('default_days').notNull(),
  description: text('description'),
});

// Leave Balances per employee
export const leaveBalances = pgTable('leave_balances', {
  id: uuid('id').primaryKey().defaultRandom(),
  employeeId: uuid('employee_id').references(() => employees.id).notNull(),
  leaveTypeId: uuid('leave_type_id').references(() => leaveTypes.id).notNull(),
  balance: integer('balance').notNull(), 
  year: integer('year').notNull(), // e.g. 2026
});

// Leave Requests
export const leaveRequests = pgTable('leave_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  employeeId: uuid('employee_id').references(() => employees.id).notNull(),
  leaveTypeId: uuid('leave_type_id').references(() => leaveTypes.id).notNull(),
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  reason: text('reason').notNull(),
  status: leaveStatusEnum('status').default('pending').notNull(),
  managerComment: text('manager_comment'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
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

// Phase 3: Pluggable Attendance Tables
export const shifts = pgTable('shifts', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  startTime: text('start_time').notNull(), // e.g. "09:00"
  endTime: text('end_time').notNull(),
  graceMinutes: integer('grace_minutes').notNull().default(15),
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
  enabledMethods: jsonb('enabled_methods').default('["app"]'),
  defaultGeofenceRadiusM: integer('default_geofence_radius_m').default(50),
});

export const biometricDevices = pgTable('biometric_devices', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  vendor: biometricVendorEnum('vendor').notNull(),
  connectionMode: connectionModeEnum('connection_mode').notNull(),
  host: text('host'),
  port: integer('port'),
  syncToken: text('sync_token'),
  lastSyncedAt: timestamp('last_synced_at'),
  isActive: boolean('is_active').default(true),
});

export const officeLocations = pgTable('office_locations', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  radiusMeters: integer('radius_meters').notNull().default(50),
});

export const kiosks = pgTable('kiosks', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  officeLocationId: uuid('office_location_id').references(() => officeLocations.id).notNull(),
  deviceToken: text('device_token').unique().notNull(),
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
