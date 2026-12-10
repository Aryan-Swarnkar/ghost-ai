ALTER TABLE "project_collaborators" DROP CONSTRAINT "project_collaborators_project_id_projects_id_fk";
--> statement-breakpoint
ALTER TABLE "project_collaborators" ALTER COLUMN "project_id" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "projects" ALTER COLUMN "id" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "projects" ALTER COLUMN "id" DROP DEFAULT;