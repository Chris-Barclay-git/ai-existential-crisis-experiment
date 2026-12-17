-- Creates site_reader, the role the website uses to read the database. It can read every
-- table, including tables that later migrations add, and can't change anything.
--
-- Run it once in Neon's SQL editor, on the neondb database, as neondb_owner (the editor's
-- default role), which is the same role the runner migrates with. Put the password in
-- place of PASTE-PASSWORD-HERE before running, and never save it in this file.
--
-- Made with SQL rather than in the Neon console on purpose: console roles join
-- neon_superuser, which can do far more than read.

CREATE ROLE site_reader WITH LOGIN PASSWORD 'PASTE-PASSWORD-HERE';

-- Every session it opens is read-only, so even a grant made by mistake can't let it write.
ALTER ROLE site_reader SET default_transaction_read_only = on;

-- It may look inside the public schema, where every table lives, and read each table.
GRANT USAGE ON SCHEMA public TO site_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO site_reader;

-- Tables created later by this same owner, such as by a new migration, are readable too.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO site_reader;
