import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express, {
    type ErrorRequestHandler,
    type Request,
    type Response
} from 'express';
import { db } from './db.ts';

const app = express();
const port = Number(process.env.PORT ?? 3000);
const currentDirectory = dirname(fileURLToPath(import.meta.url));
const clientBuildDirectory = resolve(currentDirectory, '../../dist');

app.use(express.json({ limit: '16kb' }));

type PartyMember = {
    id: string;
    name: string;
};

type PartySummary = {
    id: string;
    name: string;
    event_date: string;
    member_count: number;
};

type Party = {
    id: string;
    name: string;
    event_date: string;
    members: PartyMember[];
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

function getParty(id: string): Party | undefined {
    const partyRow = db.prepare(`
        SELECT id, name, event_date
        FROM parties
        WHERE id = ?
    `).get(id) as Omit<Party, 'members'> | undefined;

    if (!partyRow) {
        return undefined;
    }

    const members = db.prepare(`
        SELECT id, name
        FROM members
        WHERE party_id = ?
        ORDER BY rowid
    `).all(id) as PartyMember[];

    return { ...partyRow, members };
}

function serializeParty(party: Party) {
    return {
        id: party.id,
        name: party.name,
        date: party.event_date,
        members: party.members
    };
}

app.get('/api/parties', (_request, response) => {
    const parties = db.prepare(`
        SELECT p.id, p.name, p.event_date, COUNT(m.id) AS member_count
        FROM parties p
        LEFT JOIN members m ON m.party_id = p.id
        GROUP BY p.id
        ORDER BY p.event_date, p.created_at DESC
    `).all() as PartySummary[];

    response.json(parties.map((party) => ({
        id: party.id,
        name: party.name,
        date: party.event_date,
        memberCount: party.member_count
    })));
});

app.post('/api/parties', (request: Request, response: Response) => {
    const input = readPartyInput(request.body);
    const partyId = randomUUID();
    const createdAt = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
        db.prepare(`
            INSERT INTO parties (id, name, event_date, created_at)
            VALUES (?, ?, ?, ?)
        `).run(partyId, input.name, input.date, createdAt);

        const insertMember = db.prepare(`
            INSERT INTO members (id, party_id, name)
            VALUES (?, ?, ?)
        `);
        for (const memberName of input.members) {
            insertMember.run(randomUUID(), partyId, memberName);
        }
        db.exec('COMMIT');
    } catch (error) {
        db.exec('ROLLBACK');
        throw error;
    }

    const party = getParty(partyId);
    if (!party) {
        throw new Error('La soirée créée est introuvable.');
    }
    response.status(201).json(serializeParty(party));
});

app.get('/api/parties/:id', (request, response) => {
    const party = getParty(request.params.id);
    if (!party) {
        throw new HttpError(404, 'Cette soirée est introuvable.');
    }

    response.json(serializeParty(party));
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

app.listen(port, () => {
    console.log(`Serveur Make-U-Movie démarré sur le port ${port}.`);
});