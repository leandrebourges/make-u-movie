import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express, {
    type ErrorRequestHandler,
    type Request,
    type Response as ExpressResponse
} from 'express';
import { baseType, db } from './db.ts';

const app = express();
const port = Number(process.env.PORT ?? 3000);
const currentDirectory = dirname(fileURLToPath(import.meta.url));
const clientBuildDirectory = resolve(currentDirectory, '../../dist');

app.use(express.json({ limit: '16kb' }));

type Member = {
    id: string;
    name: string;
};

type Proposal = {
    movieId: number;
    title: string;
    year: string;
    poster: string | null;
    memberId: string;
    memberName: string;
};

type Party = {
    id: string;
    name: string;
    date: string;
    members: Member[];
    proposals: Proposal[];
};

class HttpError extends Error {
    public readonly status: number;

    constructor(
        status: number,
        message: string
    ) {
        super(message);
        this.status = status;
    }
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function initializeDatabase(): Promise<void> {
    await db.execute('PRAGMA foreign_keys = ON');
    await db.execute(`
        CREATE TABLE IF NOT EXISTS parties (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            event_date TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    `);
    await db.execute(`
        CREATE TABLE IF NOT EXISTS members (
            id TEXT PRIMARY KEY,
            party_id TEXT NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
            name TEXT NOT NULL COLLATE NOCASE,
            UNIQUE (party_id, name)
        )
    `);
    await db.execute(`
        CREATE TABLE IF NOT EXISTS party_movies (
            party_id TEXT NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
            tmdb_movie_id INTEGER NOT NULL,
            member_id TEXT NOT NULL REFERENCES members(id),
            title TEXT NOT NULL,
            release_year TEXT NOT NULL,
            poster TEXT,
            created_at TEXT NOT NULL,
            PRIMARY KEY (party_id, tmdb_movie_id)
        )
    `);
}

const databaseReady = initializeDatabase();
void databaseReady.catch((error: unknown) => {
    console.error('Impossible d’initialiser la base de données :', error);
});

app.use('/api', async (_request, _response, next) => {
    try {
        await databaseReady;
        next();
    } catch (error) {
        next(error);
    }
});

function readPartyInput(body: unknown): { name: string; date: string; members: string[] } {
    if (!isRecord(body)) {
        throw new HttpError(400, 'Le corps de la requête doit être un objet JSON.');
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const date = typeof body.date === 'string' ? body.date : '';
    const members = Array.isArray(body.members)
        ? body.members.map((member) => typeof member === 'string' ? member.trim() : '')
        : [];
    const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? new Date(`${date}T00:00:00.000Z`)
        : null;

    if (name.length < 1 || name.length > 80) {
        throw new HttpError(400, 'Le nom de la soirée doit contenir entre 1 et 80 caractères.');
    }

    if (!parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
        throw new HttpError(400, 'La date de la soirée est invalide.');
    }

    if (members.length < 2 || members.length > 4) {
        throw new HttpError(400, 'Une soirée doit avoir entre 2 et 4 membres.');
    }

    if (members.some((member) => member.length < 1 || member.length > 40)) {
        throw new HttpError(400, 'Chaque prénom doit contenir entre 1 et 40 caractères.');
    }

    if (new Set(members.map((member) => member.toLocaleLowerCase('fr'))).size !== members.length) {
        throw new HttpError(400, 'Chaque membre doit avoir un prénom différent.');
    }

    return { name, date, members };
}

function readProposalInput(body: unknown): {
    memberId: string;
    movieId: number;
    title: string;
    year: string;
    poster: string | null;
} {
    if (!isRecord(body)) {
        throw new HttpError(400, 'Le corps de la requête doit être un objet JSON.');
    }

    const memberId = typeof body.personneId === 'string' ? body.personneId : '';
    const movieId = body.filmId;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const year = typeof body.year === 'string' ? body.year : '';
    const poster = body.poster === null || typeof body.poster === 'string' ? body.poster : undefined;

    if (!memberId || memberId.length > 64) {
        throw new HttpError(400, 'Le membre choisi est invalide.');
    }
    if (typeof movieId !== 'number' || !Number.isSafeInteger(movieId) || movieId <= 0) {
        throw new HttpError(400, 'Identifiant de film invalide.');
    }
    if (title.length < 1 || title.length > 160) {
        throw new HttpError(400, 'Le titre du film est invalide.');
    }
    if (year !== '' && !/^\d{4}$/.test(year)) {
        throw new HttpError(400, 'L’année du film est invalide.');
    }
    if (poster === undefined || (typeof poster === 'string' && !isTmdbPoster(poster))) {
        throw new HttpError(400, 'L’affiche du film est invalide.');
    }

    return { memberId, movieId, title, year, poster };
}

function isTmdbPoster(value: string): boolean {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' &&
            url.hostname === 'image.tmdb.org' &&
            url.pathname.startsWith('/t/p/');
    } catch {
        return false;
    }
}

function readString(value: unknown): string {
    if (typeof value !== 'string') {
        throw new Error('La base contient une valeur texte invalide.');
    }
    return value;
}

function readNullableString(value: unknown): string | null {
    if (value === null) return null;
    return readString(value);
}

function readNumber(value: unknown): number {
    if ((typeof value !== 'number' && typeof value !== 'bigint') || !Number.isFinite(Number(value))) {
        throw new Error('La base contient une valeur numérique invalide.');
    }
    return Number(value);
}

async function getParty(id: string): Promise<Party | undefined> {
    const partyResult = await db.execute({
        sql: 'SELECT id, name, event_date FROM parties WHERE id = ?',
        args: [id]
    });
    const partyRow = partyResult.rows[0];
    if (!partyRow) return undefined;

    const [memberResult, proposalResult] = await Promise.all([
        db.execute({
            sql: 'SELECT id, name FROM members WHERE party_id = ? ORDER BY rowid',
            args: [id]
        }),
        db.execute({
            sql: `
                SELECT pm.tmdb_movie_id, pm.title, pm.release_year, pm.poster,
                       pm.member_id, m.name AS member_name
                FROM party_movies pm
                JOIN members m ON m.id = pm.member_id
                WHERE pm.party_id = ?
                ORDER BY pm.created_at DESC
            `,
            args: [id]
        })
    ]);

    return {
        id: readString(partyRow.id),
        name: readString(partyRow.name),
        date: readString(partyRow.event_date),
        members: memberResult.rows.map((row) => ({
            id: readString(row.id),
            name: readString(row.name)
        })),
        proposals: proposalResult.rows.map((row) => ({
            movieId: readNumber(row.tmdb_movie_id),
            title: readString(row.title),
            year: readString(row.release_year),
            poster: readNullableString(row.poster),
            memberId: readString(row.member_id),
            memberName: readString(row.member_name)
        }))
    };
}

app.get('/api/sante', (_request, response) => {
    const tokenPresent = Boolean(process.env.TMDB_TOKEN?.trim());
    response.json({
        serveur: 'ok',
        jetonTmdb: tokenPresent ? 'présent' : 'absent',
        base: baseType
    });
});

app.get('/api/parties', async (_request, response) => {
    const result = await db.execute(`
        SELECT p.id, p.name, p.event_date, COUNT(m.id) AS member_count
        FROM parties p
        LEFT JOIN members m ON m.party_id = p.id
        GROUP BY p.id
        ORDER BY p.event_date, p.created_at DESC
    `);

    response.json(result.rows.map((row) => ({
        id: readString(row.id),
        name: readString(row.name),
        date: readString(row.event_date),
        memberCount: readNumber(row.member_count)
    })));
});

app.post('/api/parties', async (request: Request, response: ExpressResponse) => {
    const input = readPartyInput(request.body);
    const partyId = randomUUID();
    const createdAt = new Date().toISOString();
    const statements = [
        {
            sql: 'INSERT INTO parties (id, name, event_date, created_at) VALUES (?, ?, ?, ?)',
            args: [partyId, input.name, input.date, createdAt]
        },
        ...input.members.map((name) => ({
            sql: 'INSERT INTO members (id, party_id, name) VALUES (?, ?, ?)',
            args: [randomUUID(), partyId, name]
        }))
    ];

    await db.batch(statements, 'write');
    const party = await getParty(partyId);
    if (!party) throw new Error('La soirée créée est introuvable.');
    response.status(201).json(party);
});

app.get('/api/parties/:id', async (request, response) => {
    const party = await getParty(request.params.id);
    if (!party) throw new HttpError(404, 'Cette soirée est introuvable.');
    response.json(party);
});

app.post('/api/soiree/:id/choix', async (request, response) => {
    const partyId = request.params.id;
    const input = readProposalInput(request.body);
    const memberResult = await db.execute({
        sql: 'SELECT id FROM members WHERE id = ? AND party_id = ?',
        args: [input.memberId, partyId]
    });
    if (memberResult.rows.length === 0) {
        throw new HttpError(400, 'Ce membre ne fait pas partie de cette soirée.');
    }

    const result = await db.execute({
        sql: `
            INSERT INTO party_movies
                (party_id, tmdb_movie_id, member_id, title, release_year, poster, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT (party_id, tmdb_movie_id) DO NOTHING
        `,
        args: [
            partyId,
            input.movieId,
            input.memberId,
            input.title,
            input.year,
            input.poster,
            new Date().toISOString()
        ]
    });
    if (result.rowsAffected === 0) {
        throw new HttpError(409, 'Ce film est déjà proposé pour cette soirée.');
    }

    response.status(201).json({ ok: true });
});

async function fetchTmdb(endpoint: string) {
    const token = process.env.TMDB_TOKEN?.trim();
    if (!token) {
        throw new HttpError(503, 'Le jeton TMDB n’est pas configuré.');
    }

    return fetch(`https://api.themoviedb.org/3${endpoint}`, {
        headers: {
            Authorization: `Bearer ${token}`,
            accept: 'application/json'
        }
    });
}

app.get('/api/recherche', async (request, response) => {
    const title = request.query.title;
    if (typeof title !== 'string' || title.trim() === '' || title.length > 200) {
        throw new HttpError(400, 'Saisissez un titre de film valide.');
    }

    try {
        const tmdbResponse = await fetchTmdb(`/search/movie?query=${encodeURIComponent(title.trim())}&language=fr-FR`);
        if (tmdbResponse.status === 404) throw new HttpError(404, 'Film introuvable.');
        if (!tmdbResponse.ok) {
            console.error(`Erreur TMDB : ${tmdbResponse.status} ${tmdbResponse.statusText}`);
            throw new HttpError(502, 'Erreur lors de la communication avec TMDB.');
        }

        const data = await tmdbResponse.json();
        if (!isRecord(data) || !Array.isArray(data.results)) {
            throw new HttpError(502, 'La réponse de TMDB est invalide.');
        }
        response.json(data.results.filter(isRecord).map((movie) => ({
            id: movie.id,
            title: movie.title,
            year: typeof movie.release_date === 'string' ? movie.release_date.slice(0, 4) : '',
            poster: typeof movie.poster_path === 'string'
                ? `https://image.tmdb.org/t/p/w200${movie.poster_path}`
                : null
        })));
    } catch (error) {
        if (error instanceof HttpError) throw error;
        console.error('Impossible de joindre TMDB :', error);
        throw new HttpError(502, 'Impossible de joindre TMDB.');
    }
});

app.get('/api/films/:id', async (request, response) => {
    const id = Number(request.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new HttpError(400, 'Identifiant de film invalide.');
    }

    try {
        const tmdbResponse = await fetchTmdb(`/movie/${id}?language=fr-FR`);
        if (tmdbResponse.status === 404) throw new HttpError(404, 'Film introuvable.');
        if (!tmdbResponse.ok) {
            console.error(`Erreur TMDB : ${tmdbResponse.status} ${tmdbResponse.statusText}`);
            throw new HttpError(502, 'Erreur lors de la communication avec TMDB.');
        }

        const movie: unknown = await tmdbResponse.json();
        if (!isRecord(movie)) throw new HttpError(502, 'La réponse de TMDB est invalide.');
        const runtime = typeof movie.runtime === 'number' && movie.runtime > 0 ? movie.runtime : 0;
        const hours = Math.floor(runtime / 60);
        const minutes = runtime % 60;
            const genres = Array.isArray(movie.genres)
                ? movie.genres.filter(isRecord).map((genre) => genre.name).filter((name): name is string => typeof name === 'string').join(', ')
            : null;

        response.json({
            id: movie.id,
            title: movie.title,
            year: typeof movie.release_date === 'string' ? movie.release_date.slice(0, 4) : '',
            poster: typeof movie.poster_path === 'string'
                ? `https://image.tmdb.org/t/p/w342${movie.poster_path}`
                : null,
            overview: typeof movie.overview === 'string' ? movie.overview : null,
            duration: runtime > 0 ? (hours > 0 ? `${hours}h ${minutes}min` : `${minutes}min`) : '',
            genres
        });
    } catch (error) {
        if (error instanceof HttpError) throw error;
        console.error('Impossible de joindre TMDB :', error);
        throw new HttpError(502, 'Impossible de joindre TMDB.');
    }
});

app.use('/api', (_request, response) => {
    response.status(404).json({ error: 'Cette route API est introuvable.' });
});

if (existsSync(clientBuildDirectory)) {
    app.use(express.static(clientBuildDirectory));
    app.get('/{*path}', (_request, response) => {
        response.sendFile(resolve(clientBuildDirectory, 'index.html'));
    });
}

app.use(((error: unknown, _request, response, _next) => {
    if (isRecord(error) && error.type === 'entity.parse.failed') {
        response.status(400).json({ error: 'Le corps de la requête contient un JSON invalide.' });
        return;
    }
    if (error instanceof HttpError) {
        response.status(error.status).json({ error: error.message });
        return;
    }

    console.error(error);
    response.status(500).json({ error: 'Une erreur interne est survenue.' });
}) satisfies ErrorRequestHandler);

if (!process.env.VERCEL) {
    app.listen(port, () => {
        console.log(`Serveur Make-U-Movie démarré sur le port ${port} (${baseType}).`);
    });
}

export default app;
