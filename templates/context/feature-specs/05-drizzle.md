Drizzle ORM is the chosen ORM. Remove Prisma, install Drizzle, add the project data models, a cached DB client singleton, and the first migration.

## Models

Create `db/schema/project.ts` and re-export from `db/schema/index.ts`.

Add `projects`:

- id (uuid, primary key, default random)
- owner ID (text, mapped to Clerk user ID)
- name
- optional description
- status enum: `DRAFT`, `ARCHIVED` (default `DRAFT`)
- `canvasJsonPath` (nullable text) for future canvas blob storage
- timestamps (`createdAt`, `updatedAt`; `updatedAt` auto-updates)
- indexes on owner ID and creation date

Add `projectCollaborators`:

- id (uuid, primary key, default random)
- project relation (`projectId`) with cascade delete
- collaborator email
- creation timestamp
- unique constraint on project/email
- indexes on email and project/date

Define Drizzle `relations()` for both tables.
Do not add extra fields unless required by Drizzle.

## DB Client

Create `lib/db.ts` as a cached singleton:

- use `pg` Pool + `drizzle-orm/node-postgres`
- read `DATABASE_URL` from env
- cache the Pool on `globalThis` in development for hot reloads
- export one `db` instance with the schema passed in

## Config

Create `drizzle.config.ts`:

- dialect `postgresql`
- schema `./db/schema`
- output folder `./drizzle`
- credentials from `DATABASE_URL`

Add npm scripts: `db:generate`, `db:migrate`, `db:studio`.

## Migration

Run `db:generate`, then `db:migrate`.

## Dependencies

- Remove: `prisma`, `@prisma/client`, `@prisma/adapter-pg`, and any Prisma folders/config
- Keep: `pg`
- Install: `drizzle-orm`; dev: `drizzle-kit`, `@types/pg`

## Check when done

- schema has both tables with correct relations, enum, and indexes
- `lib/db.ts` exports one cached Drizzle instance
- migration generates a SQL file in `./drizzle` and runs successfully
- `npm run build` passes