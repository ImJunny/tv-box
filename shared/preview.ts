import { genres } from './catalog'
import type { Catalog, Movie } from './catalog'

const movies: Movie[] = [
  { id: 693134, title: 'Dune: Part Two', date: '2024', rating: 8.1, genres: [878, 12],
    overview: 'Paul Atreides joins Chani and the Fremen on a journey of revenge, facing a choice between love and the fate of the universe.',
    backdrop: '/xOMo8BRK7PfcJvYwNN50vEXSAGa.jpg', poster: '/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg' },
  { id: 872585, title: 'Oppenheimer', date: '2023', rating: 8.1, genres: [18, 36],
    overview: 'Physicist J. Robert Oppenheimer leads the team tasked with developing the first atomic bomb.',
    backdrop: '/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg', poster: '/ptpr0kGAckfQkJeJIt8st5dglvd.jpg' },
  { id: 569094, title: 'Spider-Man: Across the Spider-Verse', date: '2023', rating: 8.3, genres: [16, 28, 12, 878],
    overview: 'Miles Morales travels the multiverse and meets a team of Spider-People whose mission puts him at odds with them.',
    backdrop: '/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg', poster: '/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg' },
  { id: 76341, title: 'Mad Max: Fury Road', date: '2015', rating: 7.6, genres: [28, 12, 878],
    overview: 'Furiosa flees across the desert with a group of escapees and finds an unexpected ally in Max.',
    backdrop: '/phszHPFVhPHhMZgo0fWTKBDQsJA.jpg', poster: '/hA2ple9q4qnwxp3hKVNhroipsir.jpg' },
  { id: 438631, title: 'Dune', date: '2021', rating: 7.8, genres: [878, 12],
    overview: 'Paul Atreides travels to a dangerous desert planet at the center of a struggle for its most valuable resource.',
    backdrop: '/iopYFB1b6Bh7FWZh3onQhph1sih.jpg', poster: '/d5NXSklXo0qyIYkgV94XAgMIckC.jpg' },
  { id: 155, title: 'The Dark Knight', date: '2008', rating: 8.5, genres: [18, 28, 80, 53],
    overview: 'Batman, Gordon and Harvey Dent try to protect Gotham as the Joker pushes the city into chaos.',
    backdrop: '/oOv2oUXcAaNXakRqUPxYq5lJURz.jpg', poster: '/qJ2tW6WMUDux911r6m7haRef0WH.jpg' },
  { id: 157336, title: 'Interstellar', date: '2014', rating: 8.5, genres: [12, 18, 878],
    overview: 'With Earth becoming uninhabitable, a team of explorers travels through a wormhole in search of a new home.',
    backdrop: '/xJHokMbljvjADYdit5fK5VQsXEG.jpg', poster: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg' },
  { id: 680, title: 'Pulp Fiction', date: '1994', rating: 8.5, genres: [53, 80, 35],
    overview: 'The lives of two hitmen, a boxer and a pair of small-time thieves intersect in Los Angeles.',
    backdrop: '/suaEOtk1N1sgg2MTM7oZd2cfVp3.jpg', poster: '/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg' },
  { id: 545611, title: 'Everything Everywhere All at Once', date: '2022', rating: 7.8, genres: [28, 878, 12, 35],
    overview: 'A laundromat owner discovers that the fate of the multiverse depends on the lives she could have lived.',
    backdrop: '/ss0Os3uWJfQAENILHZUdX8Tt1OC.jpg', poster: '/w3LxiVYdWWRvEVdn5RYq6jIqkb1.jpg' },
  { id: 361743, title: 'Top Gun: Maverick', date: '2022', rating: 8.2, genres: [28, 18],
    overview: 'Maverick returns to train a detachment of graduates for a mission unlike any they have flown.',
    backdrop: '/7ccp6E6hTKx39aK6TLdUMIQgY9P.jpg', poster: '/62HCnUTziyWcpDaBO2i1DX17ljH.jpg' },
  { id: 10681, title: 'WALL·E', date: '2008', rating: 8.1, genres: [16, 10751, 878],
    overview: 'A lonely waste-collecting robot follows a visiting probe across the galaxy.',
    backdrop: '/1TUg5pO1VZ4B0Q1amk3OlXvlpXV.jpg', poster: '/hbhFnRzzg6ZDmm8YAmxBnQpQIPh.jpg' },
  { id: 496243, title: 'Parasite', date: '2019', rating: 8.5, genres: [35, 53, 18],
    overview: 'A struggling family finds work in the household of a wealthy couple, setting off a series of unforeseen events.',
    backdrop: '/TU9NIjwzjoKPwQHoHshkFcQUCG.jpg', poster: '/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg' },
]

export const previewCatalog: Catalog = {
  mode: 'preview',
  shelves: [
    { id: 'trending', title: 'Trending', movies: movies.slice(0, 7) },
    { id: 'new', title: 'New releases', movies: [movies[0], movies[2], movies[1], movies[8], movies[9]] },
    ...genres.map(([id, title]) => ({
      id: String(id), title, movies: movies.filter((movie) => movie.genres.includes(id)),
    })).filter((shelf) => shelf.movies.length),
  ],
}
