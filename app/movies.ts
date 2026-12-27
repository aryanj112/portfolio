import type { PosterId } from "./basement-art";

/** What is showing downstairs. Every clip plays from YouTube. To add a movie, give it a poster and a spot on the theater wall. */
export type Movie = { name: string; card: string[]; rating?: string; poster: PosterId; clips: { id: string; name: string }[] };
export const MOVIES: Movie[] = [
  {
    name: "Dead Poets Society",
    card: ["DEAD POETS", "SOCIETY"],
    poster: "deadPoets",
    clips: [
      { id: "TCfZ0WXeQXs", name: "O Captain! My Captain!" },
      { id: "vi0Lbjs5ECI", name: "Carpe diem" },
      { id: "YNa9eUI7nmc", name: "Rip it out" },
      { id: "sweOwsb4rp8", name: "Standing on the desk" },
      { id: "tNovBd56Nk4", name: "What will your verse be?" },
      { id: "xCpU0J97irg", name: "The barbaric yawp" },
      { id: "nJ_htuCMCqM", name: "Conformity" },
      { id: "ye4KFyWu2do", name: "The trailer" },
    ],
  },
  {
    name: "The Hunger Games",
    card: ["THE HUNGER", "GAMES"],
    rating: "10/10",
    poster: "hungerGames",
    clips: [
      { id: "cJAYby_y5dc", name: "I volunteer as tribute" },
      { id: "8tScKe4JOFk", name: "Let the games begin" },
      { id: "JZs_N145ODM", name: "The Cornucopia" },
    ],
  },
  {
    name: "You Can See Everything",
    card: ["YOU CAN SEE", "EVERYTHING"],
    rating: "11/10",
    poster: "seeEverything",
    clips: [
      { id: "dXVSGI9gaT8", name: "The trailer" },
      { id: "GGJSRFWALTI", name: "The teaser" },
    ],
  },
  {
    name: "Iron Man",
    card: ["IRON", "MAN"],
    poster: "ironMan",
    clips: [
      { id: "yd2l1_NSdK4", name: "Building the first suit" },
      { id: "-sDQnJNO-08", name: "Suiting up in the cave" },
      { id: "PZlL5gZeGDI", name: "Yeah, I can fly" },
      { id: "t86sKsR4pnk", name: "Suiting up in the workshop" },
    ],
  },
];
