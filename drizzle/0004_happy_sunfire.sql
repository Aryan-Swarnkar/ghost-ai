ALTER TABLE "projects" ADD COLUMN "room_id" text;--> statement-breakpoint
UPDATE "projects"
SET "room_id" = CASE
  WHEN char_length("id") <= 128 THEN "id"
  ELSE gen_random_uuid()::text
END;--> statement-breakpoint
ALTER TABLE "projects" ALTER COLUMN "room_id" SET DEFAULT gen_random_uuid()::text;--> statement-breakpoint
ALTER TABLE "projects" ALTER COLUMN "room_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_room_id_unique" UNIQUE("room_id");--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_room_id_length_check" CHECK (char_length("room_id") between 1 and 128);--> statement-breakpoint
ALTER TABLE "deleted_projects" ADD COLUMN "room_id" text;--> statement-breakpoint
ALTER TABLE "deleted_projects" ADD COLUMN "cleanup_completed_at" timestamp (3) with time zone;--> statement-breakpoint
ALTER TABLE "deleted_projects" ADD COLUMN "first_cleanup_at" timestamp (3) with time zone;--> statement-breakpoint
ALTER TABLE "deleted_projects" ADD COLUMN "next_cleanup_at" timestamp (3) with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "deleted_projects" ADD COLUMN "cleanup_attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "deleted_projects" ADD COLUMN "last_cleanup_attempt_at" timestamp (3) with time zone;--> statement-breakpoint
ALTER TABLE "deleted_projects" ADD COLUMN "last_cleanup_error" text;--> statement-breakpoint
UPDATE "deleted_projects"
SET "room_id" = "project_id",
    "cleanup_completed_at" = "deleted_at",
    "first_cleanup_at" = "deleted_at",
    "next_cleanup_at" = "deleted_at";--> statement-breakpoint
ALTER TABLE "deleted_projects" ALTER COLUMN "room_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "deleted_projects" ADD CONSTRAINT "deleted_projects_room_id_unique" UNIQUE("room_id");--> statement-breakpoint
CREATE INDEX "deleted_projects_pending_cleanup_idx" ON "deleted_projects" USING btree ("cleanup_completed_at","next_cleanup_at");--> statement-breakpoint
ALTER TABLE "project_collaborators" DROP COLUMN "clerk_user_id";--> statement-breakpoint
CREATE OR REPLACE FUNCTION projects_guard_insert() RETURNS trigger AS $$
BEGIN
  IF char_length(NEW.id) = 0 OR char_length(NEW.id) > 128 THEN
    RAISE EXCEPTION 'Project ID must be between 1 and 128 characters'
      USING ERRCODE = '23514';
  END IF;

  IF char_length(NEW.room_id) = 0 OR char_length(NEW.room_id) > 128 THEN
    RAISE EXCEPTION 'Room ID must be between 1 and 128 characters'
      USING ERRCODE = '23514';
  END IF;

  IF EXISTS (
    SELECT 1 FROM deleted_projects WHERE project_id = NEW.id
  ) THEN
    RAISE EXCEPTION 'Project ID has been retired'
      USING ERRCODE = '23505';
  END IF;

  IF EXISTS (
    SELECT 1 FROM deleted_projects WHERE room_id = NEW.room_id
  ) THEN
    RAISE EXCEPTION 'Room ID has been retired'
      USING ERRCODE = '23505';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER projects_guard_insert_trigger
BEFORE INSERT ON projects
FOR EACH ROW EXECUTE FUNCTION projects_guard_insert();--> statement-breakpoint
CREATE OR REPLACE FUNCTION projects_guard_update() RETURNS trigger AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Project IDs are immutable'
      USING ERRCODE = '23514';
  END IF;

  IF NEW.room_id IS DISTINCT FROM OLD.room_id THEN
    RAISE EXCEPTION 'Room IDs are immutable'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER projects_guard_update_trigger
BEFORE UPDATE ON projects
FOR EACH ROW EXECUTE FUNCTION projects_guard_update();--> statement-breakpoint
CREATE OR REPLACE FUNCTION projects_guard_delete() RETURNS trigger AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM deleted_projects
    WHERE project_id = OLD.id
      AND room_id = OLD.room_id
  ) THEN
    RAISE EXCEPTION 'Project deletion must be staged through deleted_projects'
      USING ERRCODE = '23514';
  END IF;

  RETURN OLD;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER projects_guard_delete_trigger
BEFORE DELETE ON projects
FOR EACH ROW EXECUTE FUNCTION projects_guard_delete();
