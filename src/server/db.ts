import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const databasePath = resolve(
    process.cwd(),
    process.env.DATABASE_PATH ?? 'data/make-u-movie.sqlite'
);

mkdirSync(dirname(databasePath), { recursive: true });

export const db = new DatabaseSync(databasePath);

db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS parties (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        event_date TEXT NOT NULL,
        created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS members (
        id TEXT PRIMARY KEY,
        party_id TEXT NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
        name TEXT NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS members_party_name_unique
        ON members (party_id, name COLLATE NOCASE);
`);
