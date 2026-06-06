-- Full-text search support for messages.
--
-- The GIN index on "searchVector" is declared in schema.prisma
-- (`@@index([searchVector], type: Gin)`) and created by `prisma db push`.
-- This script adds the trigger that keeps the tsvector column in sync and
-- backfills any existing rows. Run it with `pnpm db:fts` after `db:push`.

CREATE OR REPLACE FUNCTION messages_search_update() RETURNS trigger AS $$
BEGIN
  NEW."searchVector" := to_tsvector('english', COALESCE(NEW."content", ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS messages_search_trigger ON "Message";

CREATE TRIGGER messages_search_trigger
BEFORE INSERT OR UPDATE OF "content" ON "Message"
FOR EACH ROW EXECUTE FUNCTION messages_search_update();

-- Backfill existing rows so search works on data created before the trigger.
UPDATE "Message"
SET "searchVector" = to_tsvector('english', COALESCE("content", ''));
