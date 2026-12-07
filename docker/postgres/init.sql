-- Runs once, when the dev Postgres volume is first created.
-- Integration tests use their own database so they never touch dev data.
CREATE DATABASE exg_test OWNER exg;
