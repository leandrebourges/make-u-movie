import { useEffect, useState, type FormEvent } from 'react';
import { SoireePage } from './pages/SoireePage';
import { rankMovies, type MovieForRanking, type VoteChoice } from './pages/ranking';
import { Accueil, type SelectionContext } from './pages/Accueil';
import { Countdown } from './pages/Countdown';

type Member = {
    id: number;
    name: string;
};

type Party = {
    id: number;
    name: string;
    date: string;
    members: Member[];
    proposals: Proposal[];
};

type Proposal = {
    movieId: number;
    title: string;
    year: string;
    poster: string | null;
    personneId: number;
    memberName: string;
    votes: { memberId: number; choice: VoteChoice }[];
};

type PartySummary = {
    id: number;
    name: string;
    date: string;
    memberCount: number;
};

type Route = {
    page: 'home' | 'search' | 'create' | 'join' | 'party' | 'demo';
    partyId?: number;
};

function readRoute(): Route {
    const partyMatch = window.location.hash.match(/^#\/party\/(\d+)$/);
    if (partyMatch) {
        const partyId = Number(partyMatch[1]);
        if (Number.isSafeInteger(partyId) && partyId > 0) {
            return { page: 'party', partyId };
        }
    }

    const page = window.location.hash.startsWith('#/')
        ? window.location.hash.slice(2)
        : window.location.hash.slice(1);
    if (page === 'create' || page === 'join' || page === 'search' || page === 'demo') {
        return { page };
    }
    if (page === 'accueil') return { page: 'search' };
    if (page === 'soiree-test') return { page: 'demo' };

    return { page: 'home' };
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
    const response = await fetch(url, {
        ...init,
        headers: {
            'Content-Type': 'application/json',
            ...init?.headers
        }
    });
    const payload: unknown = await response.json();

    if (!response.ok) {
        const message = typeof payload === 'object' && payload !== null && 'error' in payload
            ? String(payload.error)
            : 'La requête a échoué.';
        throw new Error(message);
    }

    return payload as T;
}

function formatDate(date: string): string {
    return new Date(`${date}T00:00:00`).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
}

export default function App() {
    const [route, setRoute] = useState<Route>(() => readRoute());
    const [selectionContext, setSelectionContext] = useState<SelectionContext | null>(null);

    useEffect(() => {
        const updateRoute = () => setRoute(readRoute());
        window.addEventListener('hashchange', updateRoute);
        return () => window.removeEventListener('hashchange', updateRoute);
    }, []);

    function navigate(page: Route['page']) {
        window.location.hash = page === 'home' ? '/' : `/${page}`;
        setRoute({ page });
    }

    function openParty(id: number) {
        window.location.hash = `/party/${id}`;
        setRoute({ page: 'party', partyId: id });
    }

    function openSearch(context: SelectionContext | null = null) {
        setSelectionContext(context);
        window.location.hash = '/search';
        setRoute({ page: 'search' });
    }

    return (
        <div className="app-shell">
            <nav className="menu" aria-label="Menu principal">
                <a
                    href="#/"
                    aria-current={route.page === 'home' ? 'page' : undefined}
                    onClick={(e) => {
                        e.preventDefault();
                        navigate('home');
                    }}
                >
                    MAKEuMOVIE
                </a>
                <a
                    href="#/search"
                    aria-current={route.page === 'search' ? 'page' : undefined}
                    onClick={(e) => {
                        e.preventDefault();
                        openSearch();
                    }}
                >
                    Films
                </a>
                <a
                    href="#/join"
                    aria-current={route.page === 'join' || route.page === 'party' ? 'page' : undefined}
                    onClick={(e) => {
                        e.preventDefault();
                        navigate('join');
                    }}
                >
                    Participer
                </a>
                <a
                    href="#/create"
                    aria-current={route.page === 'create' ? 'page' : undefined}
                    onClick={(e) => {
                        e.preventDefault();
                        navigate('create');
                    }}
                >
                    Créer une soirée
                </a>
                <a
                    href="#/demo"
                    aria-current={route.page === 'demo' ? 'page' : undefined}
                    onClick={(e) => {
                        e.preventDefault();
                        navigate('demo');
                    }}
                >
                    Démo votes
                </a>
            </nav>

            <main>
                {route.page === 'home' && <Home onCreate={() => navigate('create')} onJoin={() => navigate('join')} onSearch={() => openSearch()} />}
                {route.page === 'search' && (
                    <Accueil
                        selectionContext={selectionContext}
                        onCompleteSelection={() => {
                            if (selectionContext) openParty(selectionContext.soireeId);
                        }}
                    />
                )}
                {route.page === 'create' && <CreateParty onCreated={openParty} />}
                {route.page === 'join' && <PartyList onOpen={openParty} />}
                {route.page === 'party' && route.partyId && (
                    <PartyPage
                        partyId={route.partyId}
                        onBack={() => navigate('join')}
                        onSearch={(party, member) => openSearch({
                            soireeId: party.id,
                            personneId: member.id,
                            personneNom: member.name,
                            soireeNom: party.name
                        })}
                    />
                )}
                {route.page === 'demo' && <VotingDemo />}
            </main>

            <footer>Une soirée, quelques amis, et le bon film.</footer>
        </div>
    );
}

function Home({ onCreate, onJoin, onSearch }: { onCreate: () => void; onJoin: () => void; onSearch: () => void }) {
    return (
        <section className="hero">
            <p className="eyebrow">VOTRE PROCHAINE SOIRÉE CINÉ</p>
            <h1>Le film parfait<br />se trouve <span>ensemble.</span></h1>
            <p className="hero-copy">Organisez une soirée cinéma et retrouvez vos amis autour d'une sélection qui vous ressemble.</p>
            <div className="hero-actions">
                <button className="button" onClick={onSearch}>Rechercher un film</button>
                <button className="button" onClick={onCreate}>Créer une soirée <span aria-hidden="true">→</span></button>
                <button className="button button-secondary" onClick={onJoin}>Rejoindre une soirée</button>
            </div>
            <div className="hero-note"><span className="status-dot" /> Pas de compte nécessaire, juste vos amis.</div>
        </section>
    );
}

function CreateParty({ onCreated }: { onCreated: (id: number) => void }) {
    const [name, setName] = useState('');
    const [date, setDate] = useState('');
    const [members, setMembers] = useState(['', '']);
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    function updateMember(index: number, value: string) {
        setMembers((current) => current.map((member, memberIndex) => memberIndex === index ? value : member));
    }

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');
        setIsSubmitting(true);
        try {
            const party = await apiRequest<Party>('/api/parties', {
                method: 'POST',
                body: JSON.stringify({ name, date, members })
            });
            onCreated(party.id);
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : 'Impossible de créer la soirée.');
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <section className="content narrow">
            <button className="back-link" onClick={() => { window.location.hash = '/'; }}>← Accueil</button>
            <p className="eyebrow">ON SE RETROUVE ?</p>
            <h1>Créer une soirée</h1>
            <p className="section-intro">Donnez le ton, choisissez une date et invitez vos compagnons de cinéma.</p>
            <form className="form-card" onSubmit={submit}>
                <label className="field">
                    <span>Nom de la soirée</span>
                    <input autoFocus maxLength={80} onChange={(event) => setName(event.target.value)} placeholder="Ex. Ciné chez Léa" required value={name} />
                </label>
                <label className="field">
                    <span>Date</span>
                    <input onChange={(event) => setDate(event.target.value)} required type="date" value={date} />
                </label>
                <div className="field">
                    <span>Membres <small>({members.length} sur 4)</small></span>
                    <div className="member-fields">
                        {members.map((member, index) => (
                            <div className="member-input" key={index}>
                                <span className="member-number">{index + 1}</span>
                                <input
                                    aria-label={`Prénom du membre ${index + 1}`}
                                    autoComplete="off"
                                    maxLength={40}
                                    onChange={(event) => updateMember(index, event.target.value)}
                                    placeholder={`Prénom du membre ${index + 1}`}
                                    required
                                    value={member}
                                />
                                {members.length > 2 && (
                                    <button
                                        aria-label={`Retirer le membre ${index + 1}`}
                                        className="remove-member"
                                        onClick={() => setMembers((current) => current.filter((_, memberIndex) => memberIndex !== index))}
                                        type="button"
                                    >×</button>
                                )}
                            </div>
                        ))}
                    </div>
                    {members.length < 4 && (
                        <button className="text-button" onClick={() => setMembers((current) => [...current, ''])} type="button">
                            + Ajouter un membre
                        </button>
                    )}
                </div>
                {error && <p className="error-message" role="alert">{error}</p>}
                <button className="button submit-button" disabled={isSubmitting} type="submit">
                    {isSubmitting ? 'Création en cours…' : 'Créer la soirée'}
                </button>
            </form>
        </section>
    );
}

function PartyList({ onOpen }: { onOpen: (id: number) => void }) {
    const [parties, setParties] = useState<PartySummary[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let isCurrent = true;
        apiRequest<PartySummary[]>('/api/parties')
            .then((result) => { if (isCurrent) setParties(result); })
            .catch((requestError: unknown) => {
                if (isCurrent) setError(requestError instanceof Error ? requestError.message : 'Impossible de charger les soirées.');
            })
            .finally(() => { if (isCurrent) setIsLoading(false); });
        return () => { isCurrent = false; };
    }, []);

    return (
        <section className="content">
            <p className="eyebrow">À VOUS DE JOUER</p>
            <h1>Participer à une soirée</h1>
            <p className="section-intro">Choisissez une soirée, puis dites-nous qui vous êtes.</p>
            {isLoading && <p className="state-message">Chargement des soirées…</p>}
            {error && <p className="error-message" role="alert">{error}</p>}
            {!isLoading && !error && parties.length === 0 && (
                <div className="empty-state">
                    <span className="empty-icon" aria-hidden="true">✦</span>
                    <h2>Pas encore de soirée</h2>
                    <p>Créez la première et invitez vos amis.</p>
                    <button className="button" onClick={() => { window.location.hash = '/create'; }}>Créer une soirée</button>
                </div>
            )}
            {parties.length > 0 && (
                <div className="party-grid">
                    {parties.map((party) => (
                        <button className="party-card" key={party.id} onClick={() => onOpen(party.id)}>
                            <span className="party-card-top"><span className="party-icon" aria-hidden="true">▶</span><span className="card-arrow">↗</span></span>
                            <span className="party-card-name">{party.name}</span>
                            <span className="party-card-meta">{formatDate(party.date)} <span>·</span> {party.memberCount} membres</span>
                        </button>
                    ))}
                </div>
            )}
        </section>
    );
}

function PartyPage({
    partyId,
    onBack,
    onSearch
}: {
    partyId: number;
    onBack: () => void;
    onSearch: (party: Party, member: Member) => void;
}) {
    const [party, setParty] = useState<Party | null>(null);
    const [selectedMemberId, setSelectedMemberId] = useState<number | ''>('');
    const [activeMember, setActiveMember] = useState<Member | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [identityError, setIdentityError] = useState('');
    const [isClosed, setIsClosed] = useState(false);

    useEffect(() => {
        let isCurrent = true;
        setIsLoading(true);
        setError('');
        setParty(null);
        setIsClosed(false);
        setActiveMember(null);
        apiRequest<Party>(`/api/parties/${encodeURIComponent(partyId)}`)
            .then((result) => {
                if (!isCurrent) return;
                setParty(result);
                const savedId = Number(window.localStorage.getItem(`make-u-movie:member:${result.id}`));
                const savedMember = result.members.find((member) => member.id === savedId);
                if (savedMember) {
                    setSelectedMemberId(savedMember.id);
                    setActiveMember(savedMember);
                }
            })
            .catch((requestError: unknown) => {
                if (isCurrent) setError(requestError instanceof Error ? requestError.message : 'Impossible de charger cette soirée.');
            })
            .finally(() => { if (isCurrent) setIsLoading(false); });
        return () => { isCurrent = false; };
    }, [partyId]);

    function chooseIdentity(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!party) return;
        const member = party.members.find((candidate) => candidate.id === selectedMemberId);
        if (!member) return;

        try {
            window.localStorage.setItem(`make-u-movie:member:${party.id}`, String(member.id));
            setIdentityError('');
            setActiveMember(member);
        } catch {
            setIdentityError("Votre navigateur ne peut pas mémoriser ce choix. Réessayez ou autorisez le stockage local.");
        }
    }

    const rankedMovies = rankMovies(
        (party?.proposals ?? []).map((proposal) => ({
            id: proposal.movieId,
            title: proposal.title,
            releaseYear: proposal.year ? Number(proposal.year) : null,
            votes: proposal.votes,
        }))
    );

    async function handleVote(movieId: number, choice: VoteChoice) {
        if (!party || !activeMember) return;

        setError('');
        setIsLoading(true);

        try {
            await apiRequest<{ ok: boolean }>(
                `/api/soiree/${party.id}/films/${movieId}/vote`,
                {
                    method: 'PUT',
                    body: JSON.stringify({
                        memberId: activeMember.id,
                        choice,
                    }),
                }
            );

            const updatedParty = await apiRequest<Party>(
                `/api/parties/${party.id}`
            );
            setParty(updatedParty);
        } catch (requestError: unknown) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : 'Impossible d’enregistrer le vote.'
            );
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <section className="content narrow">
            <button className="back-link" onClick={onBack}>← Toutes les soirées</button>
            {isLoading && <p className="state-message">Chargement de la soirée…</p>}
            {error && <p className="error-message" role="alert">{error}</p>}
            {party && (
                <>
                    <p className="eyebrow">SOIRÉE CINÉ</p>
                    <h1>{party.name}</h1>
                    <p className="section-intro">{formatDate(party.date)} <span className="separator">·</span> {party.members.length} membres</p>
                    <Countdown eventDate={party.date} onExpire={() => setIsClosed(true)} />
                    <div className="members-card">
                        <h2>Qui es-tu ?</h2>
                        <p>Choisis ton prénom parmi les membres de cette soirée.</p>
                        <div className="member-list">
                            {party.members.map((member) => (
                                <span className={activeMember?.id === member.id ? 'member-chip selected' : 'member-chip'} key={member.id}>
                                    {member.name.slice(0, 1).toLocaleUpperCase('fr') + member.name.slice(1).toLocaleLowerCase('fr')}
                                </span>
                            ))}
                        </div>
                        {activeMember ? (
                            <>
                                <div className="identity-success" role="status">
                                    <span className="success-check">✓</span>
                                    Tu participes en tant que <strong>{activeMember.name}</strong>.
                                    <button className="text-button" onClick={() => setActiveMember(null)}>Changer</button>
                                </div>
                                {!isClosed && (
                                    <button className="button proposal-button" onClick={() => onSearch(party, activeMember)}>
                                        Rechercher un film pour cette soirée
                                    </button>
                                )}

                            </>
                        ) : (
                            <form className="identity-form" onSubmit={chooseIdentity}>
                                <label className="field">
                                    <span>Je suis…</span>
                                    <select onChange={(event) => setSelectedMemberId(Number(event.target.value))} required value={selectedMemberId}>
                                        <option disabled value="">Choisir un prénom</option>
                                        {party.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
                                    </select>
                                </label>
                                {identityError && <p className="error-message" role="alert">{identityError}</p>}
                                <button className="button" type="submit">C'est moi</button>
                            </form>
                        )}
                    </div>
                    <section className="members-card proposals-card">
                        <h2>Films proposés et classement</h2>

                        {rankedMovies.length === 0 ? (
                            <p>Aucun film proposé pour le moment.</p>
                        ) : (
                            <ol className="proposal-list">
                                {rankedMovies.map((movie, index) => {
                                    const proposal = party.proposals.find(
                                        (item) => item.movieId === movie.id
                                    );
                                    const currentVote = activeMember
                                        ? movie.votes.find(
                                            (vote) => vote.memberId === activeMember.id
                                        )
                                        : undefined;

                                    return (
                                        <li key={movie.id}>
                                            {proposal?.poster && (
                                                <img src={proposal.poster} alt="" />
                                            )}
                                            <span>
                                                <strong>
                                                    {index + 1}. {movie.title}
                                                </strong>
                                                {' '}({proposal?.year || 'année inconnue'})
                                                {isClosed && index === 0 && (
                                                    <span className="winner-badge"> Film gagnant !</span>
                                                )}
                                            </span>
                                            <small>
                                                proposé par {proposal?.memberName ?? 'membre inconnu'}
                                            </small>
                                            <p>
                                                Score : {movie.score} — Déjà vu :{' '}
                                                {movie.alreadySeenCount}
                                            </p>

                                            {activeMember ? (
                                                <>
                                                    <p>
                                                        Ton vote :{' '}
                                                        {currentVote?.choice ?? 'aucun'}
                                                    </p>
                                                    <button
                                                        className="button"
                                                        type="button"
                                                        onClick={() => handleVote(movie.id, 'oui')
                                                        }
                                                        disabled={isClosed}
                                                    >
                                                        Oui
                                                    </button>
                                                    <button
                                                        className="button"
                                                        type="button"
                                                        onClick={() => handleVote(movie.id, 'non')}
                                                        disabled={isClosed}
                                                    >
                                                        Non
                                                    </button>
                                                    <button
                                                        className="button"
                                                        type="button"
                                                        onClick={() => handleVote(movie.id, 'deja_vu')}
                                                        disabled={isClosed}
                                                    >
                                                        Déjà vu
                                                    </button>
                                                </>
                                            ) : (
                                                <p>Choisis ton prénom pour voter.</p>
                                            )}
                                        </li>
                                    );
                                })}
                            </ol>
                        )}
                    </section>                </>
            )}
        </section>
    );
}

function VotingDemo() {
    const members = [
        { id: 1, name: 'Alice' },
        { id: 2, name: 'Sam' }
    ];
    const [activeMemberId, setActiveMemberId] = useState(1);
    const [movies, setMovies] = useState<MovieForRanking[]>([
        { id: 1, title: 'Film récent', releaseYear: 2026, votes: [{ memberId: 1, choice: 'oui' }] },
        { id: 2, title: 'Film ancien', releaseYear: 2020, votes: [{ memberId: 1, choice: 'oui' }] },
        { id: 3, title: 'Autre film', releaseYear: 2024, votes: [{ memberId: 1, choice: 'non' }] }
    ]);

    function handleVote(movieId: number, choice: VoteChoice) {
        setMovies((currentMovies) => currentMovies.map((movie) => {
            if (movie.id !== movieId) return movie;
            return {
                ...movie,
                votes: [
                    ...movie.votes.filter((vote) => vote.memberId !== activeMemberId),
                    { memberId: activeMemberId, choice }
                ]
            };
        }));
    }

    return (
        <section className="content">
            <p className="eyebrow">DÉMONSTRATION</p>
            <h1>Votes et classement</h1>
            <p className="section-intro">Cette page de démonstration conserve les votes uniquement en mémoire.</p>
            <SoireePage
                name="Soirée test"
                date="2026-11-29"
                members={members}
                movies={movies}
                activeMemberId={activeMemberId}
                onActiveMemberChange={setActiveMemberId}
                onVote={handleVote}
            />
        </section>
    );
}
