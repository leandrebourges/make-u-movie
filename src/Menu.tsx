// import { useEffect, useState } from 'react';
// import { Accueil } from './pages/Accueil';
// import { SoireePage } from './pages/SoireePage';
// import type { MovieForRanking, VoteChoice } from './pages/ranking';

// function SoireeDemo() {
//     const members = [
//         { id: 1, name: 'Alice' },
//         { id: 2, name: 'Sam' },
//     ];

//     const [activeMemberId, setActiveMemberId] = useState(1);

//     const [movies, setMovies] = useState<MovieForRanking[]>([
//         {
//             id: 1,
//             title: 'Film récent',
//             releaseYear: 2026,
//             votes: [{ memberId: 1, choice: 'oui' }],
//         },
//         {
//             id: 2,
//             title: 'Film ancien',
//             releaseYear: 2020,
//             votes: [{ memberId: 1, choice: 'oui' }],
//         },
//         {
//             id: 3,
//             title: 'Autre film',
//             releaseYear: 2024,
//             votes: [{ memberId: 1, choice: 'non' }],
//         },
//     ]);

//     function handleVote(movieId: number, choice: VoteChoice) {
//         setMovies((currentMovies) =>
//             currentMovies.map((movie) => {
//                 if (movie.id !== movieId) {
//                     return movie;
//                 }

//                 const votesFromOtherMembers = movie.votes.filter(
//                     (vote) => vote.memberId !== activeMemberId
//                 );

//                 return {
//                     ...movie,
//                     votes: [
//                         ...votesFromOtherMembers,
//                         { memberId: activeMemberId, choice },
//                     ],
//                 };
//             })
//         );
//     }

//     return (
//         <SoireePage
//             name="Soirée test"
//             date="2026-11-29"
//             members={members}
//             movies={movies}
//             activeMemberId={activeMemberId}
//             onActiveMemberChange={(memberId) =>
//                 setActiveMemberId(memberId)
//             }
//             onVote={handleVote}
//         />
//     );
// }

// const pages = [
//     { id: 'accueil', label: 'Accueil', Page: Accueil },
//     { id: 'soiree-test', label: 'Soirée test', Page: SoireeDemo },
// ];

// export function Menu() {
//     const [hash, setHash] = useState(window.location.hash.slice(1));
//     useEffect(() => {
//         const onChange = () => setHash(window.location.hash.slice(1));
//         window.addEventListener('hashchange', onChange);
//         return () => window.removeEventListener('hashchange', onChange);
//     }, []);
//     const current = pages.find((p) => p.id === hash) ?? pages[0];
//     return (
//         <>
//             <nav className="menu">
//                 {pages.map((p) => (
//                     <a key={p.id} href={`#${p.id}`} aria-current={p === current ? 'page' : undefined}>
//                         {p.label}
//                     </a>
//                 ))}
//             </nav>
//             <current.Page />
//         </>
//     );
// }