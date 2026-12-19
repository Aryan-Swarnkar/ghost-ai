CREATE TABLE "deleted_projects" (
	"project_id" text PRIMARY KEY NOT NULL,
	"deleted_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "project_collaborators" ADD COLUMN "clerk_user_id" text;