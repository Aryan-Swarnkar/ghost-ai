import { relations, sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

export const projectStatus = pgEnum('project_status', ['DRAFT', 'ARCHIVED']);

export const projects = pgTable(
  'projects',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    roomId: text('room_id')
      .notNull()
      .default(sql`gen_random_uuid()::text`),
    ownerId: text('owner_id').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    status: projectStatus('status').notNull().default('DRAFT'),
    canvasJsonPath: text('canvas_json_path'),
    createdAt: timestamp('created_at', { withTimezone: true, precision: 3 })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, precision: 3 })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index('projects_owner_id_idx').on(table.ownerId),
    index('projects_created_at_idx').on(table.createdAt),
    unique('projects_room_id_unique').on(table.roomId),
    check(
      'projects_room_id_length_check',
      sql`char_length(${table.roomId}) between 1 and 128`,
    ),
  ],
);

export const projectCollaborators = pgTable(
  'project_collaborators',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: text('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, precision: 3 })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique('project_collaborators_project_id_email_unique').on(
      table.projectId,
      table.email,
    ),
    index('project_collaborators_email_idx').on(table.email),
    index('project_collaborators_project_id_created_at_idx').on(
      table.projectId,
      table.createdAt,
    ),
  ],
);

export const deletedProjects = pgTable(
  'deleted_projects',
  {
    projectId: text('project_id').primaryKey(),
    roomId: text('room_id').notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, precision: 3 })
      .notNull()
      .defaultNow(),
    cleanupCompletedAt: timestamp('cleanup_completed_at', {
      withTimezone: true,
      precision: 3,
    }),
    firstCleanupAt: timestamp('first_cleanup_at', {
      withTimezone: true,
      precision: 3,
    }),
    nextCleanupAt: timestamp('next_cleanup_at', {
      withTimezone: true,
      precision: 3,
    })
      .notNull()
      .defaultNow(),
    cleanupAttempts: integer('cleanup_attempts').notNull().default(0),
    lastCleanupAttemptAt: timestamp('last_cleanup_attempt_at', {
      withTimezone: true,
      precision: 3,
    }),
    lastCleanupError: text('last_cleanup_error'),
  },
  (table) => [
    unique('deleted_projects_room_id_unique').on(table.roomId),
    index('deleted_projects_pending_cleanup_idx').on(
      table.cleanupCompletedAt,
      table.nextCleanupAt,
    ),
  ],
);

export const projectsRelations = relations(projects, ({ many }) => ({
  collaborators: many(projectCollaborators),
}));

export const projectCollaboratorsRelations = relations(
  projectCollaborators,
  ({ one }) => ({
    project: one(projects, {
      fields: [projectCollaborators.projectId],
      references: [projects.id],
    }),
  }),
);

export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type ProjectCollaborator = typeof projectCollaborators.$inferSelect;
export type NewProjectCollaborator = typeof projectCollaborators.$inferInsert;
export type DeletedProject = typeof deletedProjects.$inferSelect;
