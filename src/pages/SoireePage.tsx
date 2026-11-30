import {
    rankMovies,
    type MovieForRanking,
    type VoteChoice,
} from '../pages/ranking';

type Member = {
    id: number;
    name: string;
};

type SoireePageProps = {
    name: string;
    date: string;
    members: Member[];
    movies: MovieForRanking[];
    activeMemberId: number;
    onActiveMemberChange: (memberId: number) => void;
    onVote: (movieId: number, choice: VoteChoice) => void;
};

const choiceLabels: Record<VoteChoice, string> = {
    oui: 'oui',
    non: 'non',
    deja_vu: 'déjà vu',
};

export function SoireePage({
    name,
    date,
    members,
    movies,
    activeMemberId,
    onActiveMemberChange,
    onVote,
}: SoireePageProps) {
    const rankedMovies = rankMovies(movies);

    return (
        <div className="demo-voting">
            <h1>{name}</h1>
            <p>Date : <time>{date}</time></p>

            <section aria-labelledby="members-title">
                <h2 id="members-title">Membres</h2>
                {members.length === 0 ? (
                    <p>Aucun membre dans cette soirée.</p>
                ) : (
                    <ul>
                        {members.map((member) => (
                            <li key={member.id}>{member.name}</li>
                        ))}
                    </ul>
                )}
            </section>

            <section aria-labelledby="movies-title">
                <h2 id="movies-title">Films proposés et classement</h2>

                <label htmlFor="active-member">
                    Pour cette démonstration, je vote en tant que :
                </label>
                <select
                    id="active-member"
                    value={activeMemberId}
                    onChange={(event) =>
                        onActiveMemberChange(Number(event.target.value))
                    }
                >
                    {members.map((member) => (
                        <option key={member.id} value={member.id}>
                            {member.name}
                        </option>
                    ))}
                </select>

                {rankedMovies.length === 0 ? (
                    <p>Aucun film proposé pour le moment.</p>
                ) : (
                    <ol>
                        {rankedMovies.map((movie, index) => {
                            const currentVote = movie.votes.find(
                                (vote) => vote.memberId === activeMemberId
                            );

                            return (
                                <li key={movie.id}>
                                    <h3>
                                        {index + 1}. {movie.title}
                                    </h3>
                                    <p>
                                        Score : {movie.score} — Déjà vu :{' '}
                                        {movie.alreadySeenCount}
                                    </p>
                                    <p>
                                        Ton vote :{' '}
                                        {currentVote
                                            ? choiceLabels[currentVote.choice]
                                            : 'aucun'}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => onVote(movie.id, 'oui')}
                                    >
                                        Oui
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onVote(movie.id, 'non')}
                                    >
                                        Non
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onVote(movie.id, 'deja_vu')}
                                    >
                                        Déjà vu
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </section>
        </div>
    );
}