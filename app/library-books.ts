export type LibraryBook = {
  slug: string;
  title: string;
  author: string;
  cover: string;
  /** Cover image size, so the card does not jump while it loads. */
  coverSize: [number, number];
  /** Pixel spine colors: [body, band]. */
  spine: [string, string];
  /** Date finished. Leave out until the book is done. */
  finished?: string;
  rating?: string;
  thoughts: string;
};

const LOREM =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.";

/** Shelf order: two books per shelf, left bookcase top to bottom, then the right one. */
export const libraryBooks: LibraryBook[] = [
  {
    slug: "the-alchemist",
    title: "The Alchemist",
    author: "Paulo Coelho",
    cover: "/books/the-alchemist.jpg",
    coverSize: [226, 342],
    spine: ["#d9502e", "#f6c453"],
    thoughts: LOREM,
  },
  {
    slug: "the-catcher-in-the-rye",
    title: "The Catcher in the Rye",
    author: "J. D. Salinger",
    cover: "/books/the-catcher-in-the-rye.jpg",
    coverSize: [304, 500],
    spine: ["#e6dcc0", "#c8432f"],
    thoughts: LOREM,
  },
  {
    slug: "of-mice-and-men",
    title: "Of Mice and Men",
    author: "John Steinbeck",
    cover: "/books/of-mice-and-men.jpg",
    coverSize: [340, 600],
    spine: ["#d3a640", "#5d5a54"],
    thoughts: LOREM,
  },
  {
    slug: "ready-player-one",
    title: "Ready Player One",
    author: "Ernest Cline",
    cover: "/books/ready-player-one.jpg",
    coverSize: [324, 499],
    spine: ["#e8792b", "#fff1d6"],
    thoughts: LOREM,
  },
  {
    slug: "1984",
    title: "1984",
    author: "George Orwell",
    cover: "/books/1984.jpg",
    coverSize: [400, 600],
    spine: ["#d8291f", "#35b4ea"],
    thoughts: LOREM,
  },
  {
    slug: "rich-dad-poor-dad",
    title: "Rich Dad Poor Dad",
    author: "Robert T. Kiyosaki",
    cover: "/books/rich-dad-poor-dad.jpg",
    coverSize: [296, 445],
    spine: ["#7a3f9c", "#f5d63d"],
    thoughts: LOREM,
  },
  {
    slug: "ethan-frome",
    title: "Ethan Frome",
    author: "Edith Wharton",
    cover: "/books/ethan-frome.jpg",
    coverSize: [392, 600],
    spine: ["#a9c3d6", "#22303c"],
    thoughts: LOREM,
  },
  {
    slug: "the-great-gatsby",
    title: "The Great Gatsby",
    author: "F. Scott Fitzgerald",
    cover: "/books/the-great-gatsby.jpg",
    coverSize: [376, 600],
    spine: ["#2a4fb0", "#f2c14a"],
    finished: "10/12/26",
    rating: "10/10",
    thoughts: LOREM,
  },
  {
    slug: "theo-of-golden",
    title: "Theo of Golden",
    author: "Allen Levi",
    cover: "/books/theo-of-golden.jpg",
    coverSize: [329, 500],
    spine: ["#f0e6cf", "#b98d3c"],
    rating: "6/10",
    thoughts: LOREM,
  },
  {
    slug: "emma",
    title: "Emma",
    author: "Jane Austen",
    cover: "/books/emma.jpg",
    coverSize: [343, 500],
    spine: ["#a8324a", "#f0c9a8"],
    thoughts: LOREM,
  },
  {
    slug: "the-hidden-history-of-the-american-dream",
    title: "The Hidden History of the American Dream",
    author: "Thom Hartmann",
    cover: "/books/the-hidden-history-of-the-american-dream.jpg",
    coverSize: [425, 600],
    spine: ["#cfa45a", "#2f4a86"],
    thoughts: LOREM,
  },
  {
    slug: "the-fire-next-time",
    title: "The Fire Next Time",
    author: "James Baldwin",
    cover: "/books/the-fire-next-time.jpg",
    coverSize: [376, 600],
    spine: ["#f07a24", "#2a1c18"],
    finished: "12/25/26",
    rating: "11/10",
    thoughts: LOREM,
  },
];
