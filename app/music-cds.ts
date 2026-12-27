import type { Song } from "./music-songs";

export type DiscMotif =
  | "light" | "cross" | "split" | "bars" | "car" | "hat" | "guitar" | "sax" | "tree" | "drum" | "heart" | "muse";

type Disc = {
  album: string;
  artist: string;
  /** Pixel sleeve colors: [background, artwork]. */
  colors: [string, string];
  motif: DiscMotif;
};

export type MusicCd = Disc & {
  id: `cd-${string}`;
  /** Album page. Without one, the banner links to a Spotify search. */
  spotify?: string;
  /** Without one, the room plays its own little blues tune instead. */
  song?: Omit<Song, "artist" | "spotify">;
};

export type MusicVinyl = Disc & {
  id: `vinyl-${string}`;
  spotify?: string;
  songs: Song[];
};

/** The CDs on the music room wall, in the order they sit on the real shelf. */
export const musicCds: MusicCd[] = [
  {
    id: "cd-where-the-light-is",
    album: "Where the Light Is",
    artist: "John Mayer",
    spotify: "https://open.spotify.com/album/4Dgxy95K9BWkDUvQPTaYBb",
    colors: ["#5fae93", "#e9f4ee"],
    motif: "light",
    song: {
      title: "Free Fallin' (Live)",
      preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/dc/b8/99/dcb89921-2a2a-03ed-16ec-2bbcd0ee0dbc/mzaf_11202245255074225962.plus.aac.p.m4a",
      link: "https://music.apple.com/us/album/free-fallin-live-at-the-nokia-theatre-los-angeles-ca/388127285?i=388127336",
    },
  },
  {
    id: "cd-crossroads",
    album: "Crossroads, Disc 2",
    artist: "Eric Clapton",
    colors: ["#b9bcc6", "#22242c"],
    motif: "cross",
    song: {
      title: "Crossroads (Cream, Live)",
      preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/ca/c7/11/cac7113d-7738-7100-67ab-bfdd9646136b/mzaf_7718427800788056856.plus.aac.p.m4a",
      link: "https://music.apple.com/us/album/crossroads-live-at-winterland/1452804876?i=1452806907",
    },
  },
  {
    id: "cd-poetics-of-sound",
    album: "Poetics of Sound",
    artist: "Miles Davis",
    colors: ["#f4efe4", "#f0582a"],
    motif: "split",
    // Stand-in: this disc's track list is not online. Swap in a song that is on it.
    song: {
      title: "So What",
      preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/54/e8/0a/54e80a8b-1d60-6b59-e908-6fd65c4ff783/mzaf_2469862574651846302.plus.aac.p.m4a",
      link: "https://music.apple.com/us/album/so-what/268443092?i=268443097",
    },
  },
  {
    id: "cd-playin-the-blues",
    album: "Playin' the Blues",
    artist: "Various artists",
    colors: ["#22161a", "#d0345a"],
    motif: "bars",
  },
  {
    id: "cd-one-more-car",
    album: "One More Car, One More Rider",
    artist: "Eric Clapton",
    spotify: "https://open.spotify.com/album/1aH6sThvLPB5RXhAQ1rRrn",
    colors: ["#f08a72", "#fff1e4"],
    motif: "car",
    song: {
      title: "Cocaine (Live)",
      preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/6f/e9/91/6fe9918d-0ccb-1472-d55a-f13056f3362f/mzaf_16823401268767065409.plus.aac.p.m4a",
      link: "https://music.apple.com/us/album/cocaine-live-at-the-staples-center-los-angeles-august-2001/1647217224?i=1647218730",
    },
  },
  {
    id: "cd-best-of-the-early-years",
    album: "Best of the Early Years",
    artist: "Hank Williams",
    colors: ["#1f2a4a", "#f2e6c4"],
    motif: "hat",
    song: {
      title: "Move It On Over",
      preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/05/34/e5/0534e513-85ea-27a5-dec6-8f096de3e563/mzaf_8374071940669558410.plus.aac.p.m4a",
      link: "https://music.apple.com/us/album/move-it-on-over-single-version/1434920835?i=1434921039",
    },
  },
  {
    id: "cd-clapton-blues",
    album: "Blues",
    artist: "Eric Clapton",
    spotify: "https://open.spotify.com/album/7v8RnDBdFlKgViV0cNpRdA",
    colors: ["#2a1d20", "#7fb2e0"],
    motif: "guitar",
    song: {
      title: "Ain't That Lovin' You",
      preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/31/4b/0f/314b0ff5-53d4-a043-0b37-043cdbd5344b/mzaf_7671492915605478125.plus.aac.p.m4a",
      link: "https://music.apple.com/us/album/aint-that-lovin-you/1452789111?i=1452789187",
    },
  },
  {
    id: "cd-charlie-parker-blues",
    album: "Charlie Parker Plays the Blues",
    artist: "Charlie Parker",
    spotify: "https://open.spotify.com/album/2KjnsAGVtIoVZZUsAswf7m",
    colors: ["#8d9098", "#f2c14a"],
    motif: "sax",
    song: {
      title: "Funky Blues",
      preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/db/c8/2d/dbc82d05-286a-1c70-0f81-d2db01d0aebf/mzaf_13021142756344853772.plus.aac.p.m4a",
      link: "https://music.apple.com/us/album/funky-blues/1442351252?i=1442351260",
    },
  },
  {
    id: "cd-buble-christmas",
    album: "Christmas",
    artist: "Michael Bublé",
    spotify: "https://open.spotify.com/album/3CKVXhODttZebJAzjUs2un",
    colors: ["#fbf6ee", "#d65a62"],
    motif: "tree",
    song: {
      title: "It's Beginning to Look a Lot Like Christmas",
      preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/ff/95/6a/ff956a33-6a60-935a-f33f-3152fbb452fe/mzaf_869252610755700544.plus.aac.p.m4a",
      link: "https://music.apple.com/us/album/its-beginning-to-look-a-lot-like-christmas/669854820?i=669854831",
    },
  },
  {
    id: "cd-sgt-pepper",
    album: "Sgt. Pepper's Lonely Hearts Club Band",
    artist: "The Beatles",
    spotify: "https://open.spotify.com/album/6QaVfG1pHYl1z15ZxkvVDW",
    colors: ["#d62a36", "#f2c14a"],
    motif: "drum",
    song: {
      title: "Lucy in the Sky with Diamonds",
      preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/96/86/21/968621d4-d2d3-fd21-b470-ca94381df068/mzaf_12457232456006444049.plus.aac.p.m4a",
      link: "https://music.apple.com/us/album/lucy-in-the-sky-with-diamonds/1441164604?i=1441164852",
    },
  },
];

/** The records on the ledge over the turntable. */
export const musicVinyls: MusicVinyl[] = [
  {
    id: "vinyl-this-is-me-now",
    album: "This Is Me...Now",
    artist: "Jennifer Lopez",
    colors: ["#f3b7c0", "#b3203a"],
    motif: "heart",
    songs: [
      { title: "This Is Me…Now", artist: "Jennifer Lopez", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/db/4a/c8/db4ac82f-839a-87d3-925e-93bd85ddb0a4/mzaf_6479288795416155341.plus.aac.p.m4a", link: "https://music.apple.com/us/album/this-is-me-now/1723921297?i=1723921298" },
      { title: "Rebound", artist: "Jennifer Lopez", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/f1/9c/38/f19c3889-97df-949f-87ef-a28b4eac5672/mzaf_130442241657603220.plus.aac.p.m4a", link: "https://music.apple.com/us/album/rebound/1723921297?i=1723921832" },
      { title: "Mad in Love", artist: "Jennifer Lopez", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/63/54/95/6354954d-d86f-1330-5a8a-0da877b09fa1/mzaf_8112099065826007306.plus.aac.p.m4a", link: "https://music.apple.com/us/album/mad-in-love/1723921297?i=1723921819" },
      { title: "Hearts and Flowers", artist: "Jennifer Lopez", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/45/4a/d2/454ad275-19c4-da12-724a-5af04a71f12c/mzaf_3707854731951060805.plus.aac.p.m4a", link: "https://music.apple.com/us/album/hearts-and-flowers/1723921297?i=1723922087" },
      { title: "Midnight Trip to Vegas", artist: "Jennifer Lopez", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/db/25/79/db2579db-3436-e013-330f-5ec11dabd761/mzaf_9237440222871914117.plus.aac.p.m4a", link: "https://music.apple.com/us/album/midnight-trip-to-vegas/1723921297?i=1723922106" },
    ],
  },
  {
    id: "vinyl-muse",
    album: "Muse",
    artist: "John Legend",
    spotify: "https://open.spotify.com/album/5LheOmMsCEU09vOdcp0ka9",
    colors: ["#3b2a22", "#e2b066"],
    motif: "muse",
    songs: [
      { title: "Muse", artist: "John Legend", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/3f/a6/a7/3fa6a782-d78e-3a6b-8de0-cb84bd8a35ca/mzaf_13343369484258693339.plus.aac.p.m4a", link: "https://music.apple.com/us/album/muse/6808409890?i=6808409892" },
      { title: "Pray For Ya", artist: "John Legend", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/34/cb/25/34cb25d5-b3df-5f3c-4597-325cb4225877/mzaf_16307652239597041703.plus.aac.p.m4a", link: "https://music.apple.com/us/album/pray-for-ya/6808409890?i=6808409893" },
      { title: "Daylight", artist: "John Legend", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/20/fe/02/20fe0280-2a27-5614-c6fb-cc70b3eb566a/mzaf_7925992565479333844.plus.aac.p.m4a", link: "https://music.apple.com/us/album/daylight/6808409890?i=6808409900" },
      { title: "Get Back", artist: "John Legend", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/de/fa/b0/defab02b-d9c0-9955-a08b-87aa0f363f0e/mzaf_11903839635497474012.plus.aac.p.m4a", link: "https://music.apple.com/us/album/get-back/6808409890?i=6808409901" },
      { title: "Next Time", artist: "John Legend", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/35/a7/d9/35a7d919-c6ec-fc75-eb91-3c1f852a3073/mzaf_1027357122237150981.plus.aac.p.m4a", link: "https://music.apple.com/us/album/next-time/6808409890?i=6808409906" },
    ],
  },
];
