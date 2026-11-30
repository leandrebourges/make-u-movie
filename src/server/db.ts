import { createClient } from '@libsql/client';

const databaseUrl = process.env.TURSO_DATABASE_URL?.trim();
const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
const isTurso = Boolean(databaseUrl && authToken);

export const db = createClient({
    url: isTurso ? databaseUrl! : 'file:local.db',
    authToken: isTurso ? authToken : undefined
});

export const baseType = isTurso ? 'Turso' : 'fichier local';
