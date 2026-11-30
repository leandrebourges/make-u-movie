
import { useState, type FormEvent } from 'react';

type Movie = {
    id: number;
    title: string;
    year: string;
    poster: string | null;
    overview?: string | null;
    duration?: string;
    genres?: string | null;
};

type FilmCardProp = {
    movie: Movie;
    onSelect: () => void;
    onValidate?: () => void;
}

export type SelectionContext = {
    soireeId: number;
    personneId: number;
    personneNom: string;
    soireeNom: string;
}

type AccueilProps = {
    selectionContext?: SelectionContext | null;
    onCompleteSelection?: () => void;
}

function FilmCard({ movie, onSelect, onValidate }: FilmCardProp) {
    return (
        <article className="movie">
            <button className="movie-select" onClick={onSelect} type="button">
                {movie.poster ? (
                    <img src={movie.poster} alt={movie.title} className="poster" />
                ) : (
                    <div className="poster">
                        <strong> {movie.title} </strong>
                    </div>
                )}
                <h3>{movie.title}</h3>
                <p className="year">{movie.year}</p>
            </button>
            {onValidate && (
                <button className="button" type="button" onClick={onValidate}>
                    Choisir ce film
                </button>
            )}
        </article>
    );
}

export function Accueil({ selectionContext = null, onCompleteSelection }: AccueilProps) {
    const [movies, setMovies] = useState<Movie[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [query, setQuery] = useState('');
    const [hasSearched, setHasSearched] = useState(false);
    const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);

    async function handleSearch(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setHasSearched(true);
        setSelectedMovie(null);
        try {
            const response = await fetch(`/api/recherche?title=${encodeURIComponent(query.trim())}`);
            const data: unknown = await response.json();
            if (!response.ok) {
                setMovies([]);
                setError(readErrorMessage(data));
                return;
            }
            if (!Array.isArray(data)) {
                setError('La réponse du serveur est invalide.');
                return;
            }
            const results = data.filter(isMovie);
            if (results.length !== data.length) {
                setError('La réponse du serveur est invalide.');
                return;
            }
            setMovies(results);
        }
        catch {
            setError('Impossible de contacter le serveur.');
        }
        finally {
            setLoading(false);
        }

    }

    async function handleMovieSelection(movieId: number) {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`/api/films/${movieId}`);
            const data: unknown = await response.json();
            if (!response.ok) {
                setSelectedMovie(null);
                setError(readErrorMessage(data));
                return;
            }
            if (!isMovie(data)) {
                setError('La réponse du serveur est invalide.');
                return;
            }
            setSelectedMovie(data);
        }
        catch {
            setError('Impossible de contacter le serveur.');
        }
        finally {
            setLoading(false);
        }
    }

    async function handleValidateMovie(movie: Movie) {
        if (!selectionContext) return;
        const confirmation = window.confirm('Voulez-vous vraiment choisir ce film ?');
        if (!confirmation) {
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`/api/soiree/${selectionContext.soireeId}/proposal`, { //chemin a changer quand DB existera
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    personneId: selectionContext.personneId,
                    filmId: movie.id,
                    title: movie.title,
                    year: movie.year,
                    poster: movie.poster
                }),
            });
            const data: unknown = await response.json();
            if (!response.ok) {
                setError(readErrorMessage(data));
                return;
            }
            setSelectedMovie(null);
            onCompleteSelection?.();
        }
        catch {
            setError('Impossible de contacter le serveur.');
        }
        finally {
            setLoading(false);
        }
    }

    return (
        <section className="content film-search">
            <p className="eyebrow">CATALOGUE TMDB</p>
            <h1>Rechercher un film</h1>
            {selectionContext && (
                <p className="section-intro">
                    Choix pour <strong>{selectionContext.soireeNom}</strong>, en tant que <strong>{selectionContext.personneNom}</strong>.
                </p>
            )}

            <form className="film-search-form" onSubmit={handleSearch}>
                <input id="query" type="search" placeholder="Titre du film" required value={query} onChange={(e) => setQuery(e.target.value)} />
                <button className="button" type="submit" disabled={loading}>Rechercher</button>
            </form>

            {loading && <p className="state-message">Chargement des films…</p>}
            {error && <p className="error-message" role="alert">{error}</p>}
            {hasSearched && !loading && !error && movies.length === 0 && (
                <p className="state-message">Aucun film trouvé.</p>
            )}
            {!loading && !error && selectedMovie === null && (
                <section>
                    <div className="movies film-grid">
                        {movies.map((movie) => (
                            <FilmCard key={movie.id} movie={movie} onSelect={() => handleMovieSelection(movie.id)} onValidate={selectionContext ? () => handleValidateMovie(movie) : undefined} />
                        ))}
                    </div>
                </section>
            )}

            {selectedMovie !== null && (
                <section className="filmCard">
                    {selectedMovie.poster ? (
                        <img src={selectedMovie.poster} alt={selectedMovie.title} className="poster" />
                    ) : (
                        <div className="poster">
                            <strong> {selectedMovie.title} </strong>
                        </div>
                    )}
                    <h2>{selectedMovie.title} ({selectedMovie.year})</h2>
                    <p>{selectedMovie.duration || null}</p>
                    <p>{selectedMovie.genres || null}</p>
                    <p>{selectedMovie.overview || 'Aucun résumé disponible'}</p>
                    <div className="hero-actions">
                        <button className="button button-secondary" type="button" onClick={() => setSelectedMovie(null)}>
                        Retour aux résultats
                        </button>
                        {selectionContext && (
                            <button className="button" type="button" onClick={() => handleValidateMovie(selectedMovie)}>
                                Choisir ce film
                            </button>
                        )}
                    </div>
                </section>
            )}
            <p className="tmdb-attribution">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
        </section>
    );
}

function readErrorMessage(value: unknown): string {
    if (typeof value === 'object' && value !== null && 'error' in value && typeof value.error === 'string') {
        return value.error;
    }
    return 'Une erreur est survenue.';
}

function isMovie(value: unknown): value is Movie {
    return typeof value === 'object' &&
        value !== null &&
        'id' in value &&
        typeof value.id === 'number' &&
        'title' in value &&
        typeof value.title === 'string' &&
        'year' in value &&
        typeof value.year === 'string' &&
        'poster' in value &&
        (typeof value.poster === 'string' || value.poster === null);
}
