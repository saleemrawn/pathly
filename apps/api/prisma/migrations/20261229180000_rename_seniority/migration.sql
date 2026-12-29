-- Renamed by hand: Prisma would drop the column and add an empty one, which loses its data.
ALTER TYPE "Seniority" RENAME TO "ExperienceLevel";
ALTER TABLE "Job" RENAME COLUMN "seniority" TO "experienceLevel";
