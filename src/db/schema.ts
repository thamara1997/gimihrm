import { pgTable, text, timestamp, uuid, date, pgEnum, integer } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const roleEnum = pgEnum('role', ['admin', 'hr', 'employee']);
export const attendanceStatusEnum = pgEnum('attendance_status', ['present', 'absent', 'late', 'half_day']);
export const leaveStatusEnum = pgEnum('leave_status', ['pending', 'approved', 'rejected']);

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
  attendance: many(attendanceRecords),
  leaveRequests: many(leaveRequests),
  leaveBalances: many(leaveBalances),
}));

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
  primaryColor: text('primary_color').notNull().default('0.205 0 0'), // Default Shadcn OKLCH
  logoBase64: text('logo_base64'),
  faviconBase64: text('favicon_base64'),
  departments: text('departments').array().notNull().default(['Engineering', 'HR', 'Sales', 'Marketing']), // We use text().array() for Postgres
});
