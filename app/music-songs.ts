/** Official 30-second previews, streamed from Apple Music rather than stored here. */
export type Song = {
  title: string;
  artist: string;
  preview: string;
  link: string;
  /** Exact Spotify page. Without one, the banner links to a Spotify search. */
  spotify?: string;
};

/** What he plays on the electrics. */
export const electricSongs: Song[] = [
  { title: "Slow Dancing in a Burning Room", artist: "John Mayer", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/2a/ab/53/2aab53e6-ed87-1ce8-3b12-01c5a847aa42/mzaf_15151430342496758350.plus.aac.p.m4a", link: "https://music.apple.com/us/album/slow-dancing-in-a-burning-room/184335550?i=184335793" },
  { title: "Gravity", artist: "John Mayer", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/a8/b0/74/a8b0741f-9a44-3e5e-811d-50e1d6675bae/mzaf_7397762488719449835.plus.aac.p.m4a", link: "https://music.apple.com/us/album/gravity/184335550?i=184335660" },
  { title: "Vultures", artist: "John Mayer", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/fd/0b/12/fd0b12d3-337c-8a2c-2462-7b5359b0cd8b/mzaf_10173282892537328649.plus.aac.p.m4a", link: "https://music.apple.com/us/album/vultures/184335550?i=184335773" },
  { title: "Belief", artist: "John Mayer", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/24/fa/59/24fa594f-e752-7f84-f155-6536febb48bd/mzaf_13335164057000880186.plus.aac.p.m4a", link: "https://music.apple.com/us/album/belief/184335550?i=184335659" },
  { title: "I Don't Trust Myself", artist: "John Mayer", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/db/28/2e/db282e9c-3391-1eef-527e-a7017ba0297c/mzaf_5542155067139900167.plus.aac.p.m4a", link: "https://music.apple.com/us/album/i-dont-trust-myself-with-loving-you/184335550?i=184335561" },
  { title: "Who Did You Think I Was", artist: "John Mayer Trio", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ec/48/14/ec4814a6-bdd4-416b-de86-6c539b9ce6ba/mzaf_9707138121653372885.plus.aac.p.m4a", link: "https://music.apple.com/us/album/who-did-you-think-i-was-live-at-the-house-of/159527304?i=159527324" },
  { title: "Bold as Love", artist: "John Mayer", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/9e/fc/11/9efc11f8-2a1d-66c2-1e5c-2977f3326618/mzaf_16385467544511546628.plus.aac.p.m4a", link: "https://music.apple.com/us/album/bold-as-love/184335550?i=184335816" },
  { title: "Layla", artist: "Derek & The Dominos", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/95/8b/71/958b71b3-8695-936f-1eb8-22b8b30d841a/mzaf_2262255654225312842.plus.aac.p.m4a", link: "https://music.apple.com/us/album/layla/1440663263?i=1440663520" },
  { title: "Cocaine", artist: "Eric Clapton", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/d1/03/b9/d103b9ef-73f9-18f7-4ac8-c41a5d844341/mzaf_16159046680674277820.plus.aac.p.m4a", link: "https://music.apple.com/us/album/cocaine/1440782705?i=1440782710" },
  { title: "Wonderful Tonight", artist: "Eric Clapton", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b0/25/88/b0258805-a882-5353-52f6-bc674e6a89dc/mzaf_2298561989738990856.plus.aac.p.m4a", link: "https://music.apple.com/us/album/wonderful-tonight/1440782705?i=1440783103" },
  { title: "Forever Man", artist: "Eric Clapton", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/8e/f0/25/8ef0251e-9562-78a9-fc26-517fb46de2c1/mzaf_1521217592697657494.plus.aac.p.m4a", link: "https://music.apple.com/us/album/forever-man/1647253252?i=1647253374" },
  { title: "Sunshine of Your Love", artist: "Cream", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/aa/b3/6c/aab36c7f-c119-7ac9-0efb-71816b55652f/mzaf_14195930874658131713.plus.aac.p.m4a", link: "https://music.apple.com/us/album/sunshine-of-your-love/1440817229?i=1440817744" },
  { title: "White Room", artist: "Cream", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/fb/53/e9/fb53e944-ef7f-8103-7ee9-2942175476fe/mzaf_11460080847009037779.plus.aac.p.m4a", link: "https://music.apple.com/us/album/white-room/1440920886?i=1440921642" },
  { title: "Badge", artist: "Cream", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/7a/f4/eb/7af4ebd0-8265-f1af-ff7d-8968931580cd/mzaf_5653395923406550534.plus.aac.p.m4a", link: "https://music.apple.com/us/album/badge/1443256252?i=1443256262" },
  { title: "Crossroads", artist: "Cream", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/93/e6/84/93e6845b-1875-8919-2afe-e9b5d459a253/mzaf_345641139977321941.plus.aac.p.m4a", link: "https://music.apple.com/us/album/crossroads/1440784339?i=1440784353" },
  { title: "Purple Haze", artist: "The Jimi Hendrix Experience", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/bf/ba/6a/bfba6aa6-40a8-f2f8-8246-2e51041fb0cf/mzaf_10404999512672940742.plus.aac.p.m4a", link: "https://music.apple.com/us/album/purple-haze/344799413?i=344799464" },
  { title: "Little Wing", artist: "The Jimi Hendrix Experience", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/8e/2b/8e/8e2b8e52-dc3f-35e5-c974-0c89947de674/mzaf_746412568469501883.plus.aac.p.m4a", link: "https://music.apple.com/us/album/little-wing/344799413?i=344799976" },
  { title: "Voodoo Child (Slight Return)", artist: "The Jimi Hendrix Experience", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/02/89/da/0289dadf-bced-52bb-d356-cefc340e86d1/mzaf_12566668021643991290.plus.aac.p.m4a", link: "https://music.apple.com/us/album/voodoo-child-slight-return/344799413?i=344800179" },
  { title: "Foxey Lady", artist: "The Jimi Hendrix Experience", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/f5/14/14/f51414e5-88dc-39c3-cb5d-396a4af4d8a7/mzaf_11224848192815357923.plus.aac.p.m4a", link: "https://music.apple.com/us/album/foxey-lady/357225315?i=357225527" },
  { title: "Hey Joe", artist: "The Jimi Hendrix Experience", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/01/78/8b/01788bb3-5ca0-00bf-3a7b-e253b760cc2c/mzaf_3686567611940754901.plus.aac.p.m4a", link: "https://music.apple.com/us/album/hey-joe/344799413?i=344799698" },
  { title: "The Wind Cries Mary", artist: "The Jimi Hendrix Experience", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/77/0b/d9/770bd92a-3f2b-aba2-972e-8f992117eb8d/mzaf_16302080277573969288.plus.aac.p.m4a", link: "https://music.apple.com/us/album/the-wind-cries-mary/344799413?i=344799590" },
  { title: "All Along the Watchtower", artist: "The Jimi Hendrix Experience", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/a7/58/ce/a758ce2a-f3b7-c70f-4d38-8ec933f5c838/mzaf_9944636089902578417.plus.aac.p.m4a", link: "https://music.apple.com/us/album/all-along-the-watchtower/357652252?i=357653191" },
];

/** What he plays on the acoustics. */
export const acousticSongs: Song[] = [
  { title: "Blackbird", artist: "The Beatles", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/d7/a8/7c/d7a87c46-c7c1-ad50-f7df-d69f9e5c7b30/mzaf_2918272753652652091.plus.aac.p.m4a", link: "https://music.apple.com/us/album/blackbird/1441133180?i=1441133834" },
  { title: "Here Comes the Sun", artist: "The Beatles", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/cd/7d/83/cd7d834f-34bf-7be0-1647-0fb0920d25a7/mzaf_5281747653026802926.plus.aac.p.m4a", link: "https://music.apple.com/us/album/here-comes-the-sun/1441164426?i=1441164589" },
  { title: "Yesterday", artist: "The Beatles", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/d1/69/2d/d1692d74-fe32-c676-7a1d-00deacae1644/mzaf_11316115358642175957.plus.aac.p.m4a", link: "https://music.apple.com/us/album/yesterday/1441164524?i=1441164805" },
  { title: "Norwegian Wood", artist: "The Beatles", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/6a/44/b1/6a44b1df-2efb-cd60-401b-75c9baa79ec2/mzaf_12398417827141478109.plus.aac.p.m4a", link: "https://music.apple.com/us/album/norwegian-wood-this-bird-has-flown/1468023095?i=1468029636" },
  { title: "Michelle", artist: "The Beatles", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/74/0e/ad/740ead5d-a518-3b89-42b7-18080c270872/mzaf_18211500609417818063.plus.aac.p.m4a", link: "https://music.apple.com/us/album/michelle/1441164359?i=1441164629" },
  { title: "I've Just Seen a Face", artist: "The Beatles", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b5/be/b7/b5beb72f-3dde-c572-5938-07c144abe695/mzaf_1749269943218750401.plus.aac.p.m4a", link: "https://music.apple.com/us/album/ive-just-seen-a-face/1441164524?i=1441164801" },
  { title: "You've Got to Hide Your Love Away", artist: "The Beatles", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/32/df/14/32df1436-c495-cdf3-dfef-341590e770c0/mzaf_8949550550680732252.plus.aac.p.m4a", link: "https://music.apple.com/us/album/youve-got-to-hide-your-love-away/1441164524?i=1441164546" },
  { title: "Mother Nature's Son", artist: "The Beatles", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/a9/c6/80/a9c68056-6716-ddbd-590d-8826dca247ca/mzaf_4283108596879895312.plus.aac.p.m4a", link: "https://music.apple.com/us/album/mother-natures-son/1441133180?i=1441134096" },
  { title: "Rocky Raccoon", artist: "The Beatles", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/02/64/bb/0264bb09-a713-da19-0348-750a9a646c0c/mzaf_17075359265657335246.plus.aac.p.m4a", link: "https://music.apple.com/us/album/rocky-raccoon/1441133180?i=1441133857" },
  { title: "Julia", artist: "The Beatles", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/27/3d/03/273d0374-e837-a467-5b46-1800a24bc073/mzaf_1944140069882186760.plus.aac.p.m4a", link: "https://music.apple.com/us/album/julia/1441133180?i=1441133915" },
  { title: "Dear Prudence", artist: "The Beatles", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/67/e6/b1/67e6b144-5bab-33ef-ca80-4e00a90b1045/mzaf_5657385464291037677.plus.aac.p.m4a", link: "https://music.apple.com/us/album/dear-prudence/1441133180?i=1441133428" },
  { title: "Across the Universe", artist: "The Beatles", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/c1/af/ad/c1afadae-ba7b-1eea-9b50-71b337231d3e/mzaf_12921995535485868030.plus.aac.p.m4a", link: "https://music.apple.com/us/album/across-the-universe/1441164495?i=1441164675" },
  { title: "And I Love Her", artist: "The Beatles", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/43/e0/95/43e095c6-ef7c-d45a-7fbe-ab89b37e0336/mzaf_18008742720880760686.plus.aac.p.m4a", link: "https://music.apple.com/us/album/and-i-love-her/1441164416?i=1441164421" },
  { title: "I Will", artist: "The Beatles", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/4e/8e/f9/4e8ef96b-7788-fa58-dc28-0393f74993ac/mzaf_15969866773391334274.plus.aac.p.m4a", link: "https://music.apple.com/us/album/i-will/1441133180?i=1441133910" },
];

const queues = new Map<Song[], Song[]>();
const lastPlayed = new Map<Song[], Song>();

/** Goes through the whole list in random order before anything repeats. */
export function nextSong(songs: Song[]): Song {
  let queue = queues.get(songs);
  if (!queue?.length) {
    queue = [...songs];
    for (let i = queue.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    // Never start a new round with the song that just played.
    if (queue.length > 1 && queue.at(-1) === lastPlayed.get(songs)) queue.unshift(queue.pop()!);
    queues.set(songs, queue);
  }
  const song = queue.pop()!;
  lastPlayed.set(songs, song);
  return song;
}

export function spotifyUrl({ spotify, title, artist }: Pick<Song, "spotify" | "title" | "artist">) {
  return spotify ?? `https://open.spotify.com/search/${encodeURIComponent(`${title} ${artist}`)}`;
}
