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

/** Adele and Olivia Dean, for both the piano and the mic. */
const balladSongs: Song[] = [
  { title: "Love In The Dark", artist: "Adele", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/3b/9b/81/3b9b81f4-102f-277a-6bac-3dfd7a66d09c/mzaf_9349188022356596274.plus.aac.p.m4a", link: "https://music.apple.com/us/album/love-in-the-dark/1544494115?i=1544494731", spotify: "https://open.spotify.com/track/7B5Npv8NjjTCzk8PLpU66h" },
  { title: "I Drink Wine", artist: "Adele", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/9d/12/e3/9d12e3be-5c26-7975-8bfd-0dbf88da33f8/mzaf_11694468594237696450.plus.aac.p.m4a", link: "https://music.apple.com/us/album/i-drink-wine/1590035691?i=1590036250", spotify: "https://open.spotify.com/track/6v0UJD4a2FtleHeSYVX02A" },
  { title: "Someone Like You", artist: "Adele", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/08/22/2e/08222e25-43f5-20e6-a442-b8127ac83368/mzaf_1689070223363740216.plus.aac.p.m4a", link: "https://music.apple.com/us/album/someone-like-you/1544491232?i=1544491998" },
  { title: "Easy On Me", artist: "Adele", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/4c/08/30/4c08305e-0556-30a1-d1ba-2f916b56d62c/mzaf_10419822985277809788.plus.aac.p.m4a", link: "https://music.apple.com/us/album/easy-on-me/1590035691?i=1590036021" },
  { title: "When We Were Young", artist: "Adele", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/be/04/d1/be04d191-023c-411e-7601-f5809d74ba84/mzaf_674429680158000018.plus.aac.p.m4a", link: "https://music.apple.com/us/album/when-we-were-young/1544494115?i=1544494407" },
  { title: "Dive", artist: "Olivia Dean", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/0e/59/93/0e599312-e752-f780-63ac-951680bf6df1/mzaf_9484989385581807309.plus.aac.p.m4a", link: "https://music.apple.com/us/album/dive/1676252821?i=1676252825" },
  { title: "The Hardest Part", artist: "Olivia Dean", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/d7/41/a2/d741a298-d1e6-4590-b5a8-c59ebe16d8da/mzaf_3471955136143636637.plus.aac.p.m4a", link: "https://music.apple.com/us/album/the-hardest-part/1690720332?i=1690720334" },
  { title: "Man I Need", artist: "Olivia Dean", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/42/bb/5b/42bb5b21-2550-6205-bf3c-334b0e7d6199/mzaf_17462928687872215879.plus.aac.p.m4a", link: "https://music.apple.com/us/album/man-i-need/1817609404?i=1817609509" },
  { title: "Nice To Each Other", artist: "Olivia Dean", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/49/99/e6/4999e60f-e2c7-b9f9-f1b7-aad74b787f21/mzaf_12717219127350994233.plus.aac.p.m4a", link: "https://music.apple.com/us/album/nice-to-each-other/1814620245?i=1814620247" },
  { title: "So Easy (To Fall In Love)", artist: "Olivia Dean", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b3/0a/c0/b30ac06f-1b78-f579-8e72-e2fc9eb3a2c8/mzaf_7319723033619206839.plus.aac.p.m4a", link: "https://music.apple.com/us/album/so-easy-to-fall-in-love/1817609404?i=1817609507" },
];

/** Singing inspirations, for the mic. */
export const singingSongs: Song[] = [
  ...balladSongs,
  { title: "Ghar More Pardesiya", artist: "Shreya Ghoshal", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/9a/60/80/9a6080be-7d09-efa8-3159-205a6446aa0d/mzaf_10170063406531518646.plus.aac.p.m4a", link: "https://music.apple.com/us/album/ghar-more-pardesiya/1529544725?i=1529544906", spotify: "https://open.spotify.com/track/432leZkBmxF6si4ftPOOdn" },
  { title: "EVERYTHING HALLELUJAH", artist: "Justin Bieber", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/e0/98/68/e0986856-d1f5-51e6-a6f0-10cd3fbd81a9/mzaf_11932053408751882081.plus.aac.p.m4a", link: "https://music.apple.com/us/album/everything-hallelujah/1837867200?i=1837867614", spotify: "https://open.spotify.com/track/5AwNJ5mr7mHyIhlKnQICEJ" },
  { title: "Tell Me That You Love Me", artist: "Victorious Cast", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/16/52/34/1652340d-f243-7ca1-df8d-25a616d738df/mzaf_11171317025738175720.plus.aac.p.m4a", link: "https://music.apple.com/us/album/tell-me-that-you-love-me-feat-victoria-justice-leon/495924692?i=495924702", spotify: "https://open.spotify.com/track/15Bj2mnFiEdDEoOcnLvEcX" },
  { title: "Finally Falling", artist: "Victorious Cast", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/52/8a/7c/528a7cfb-7fb9-f974-81df-5a768f907e3d/mzaf_13757978825949580615.plus.aac.p.m4a", link: "https://music.apple.com/us/album/finally-falling/495924692?i=495924703", spotify: "https://open.spotify.com/track/66c6RdQx7Mi40upX4dtV7O" },
  { title: "All I Want Is Everything", artist: "Victorious Cast", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ef/a0/31/efa031d2-9432-d2e5-f895-12eb50821ea4/mzaf_8075750943812626411.plus.aac.p.m4a", link: "https://music.apple.com/us/album/all-i-want-is-everything/495924692?i=495924697", spotify: "https://open.spotify.com/track/2XzWZtjk9OjfVRYLy52OMv" },
  { title: "Chasing Pavements", artist: "Adele", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f1/63/f2/f163f211-8515-f558-78a7-75162a5920d8/mzaf_2148959813925099998.plus.aac.p.m4a", link: "https://music.apple.com/us/album/chasing-pavements/1545376338?i=1545376345", spotify: "https://open.spotify.com/track/0Z5ok0QLLttAKsujOZYOXf" },
  { title: "Don't You Remember", artist: "Adele", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/af/6c/2d/af6c2d45-3168-6382-143d-9c015eb0a927/mzaf_15474770258106243840.plus.aac.p.m4a", link: "https://music.apple.com/us/album/dont-you-remember/1544491232?i=1544491987", spotify: "https://open.spotify.com/track/4RyjMERDcCJHTkFpXzgUw4" },
  { title: "Hoshwalon Ko Khabar Kya", artist: "Jagjit Singh", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/56/9e/a1/569ea195-3ee3-14e7-5574-97fe531ac3a3/mzaf_15008613903782408490.plus.aac.p.m4a", link: "https://music.apple.com/us/album/hoshwalon-ko-khabar-kya/1541081870?i=1541081885", spotify: "https://open.spotify.com/track/5NbR7c5zrOZN3Dje3JVJEN" },
  { title: "Hothon Se Chhu Lo Tum", artist: "Jagjit Singh", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/ed/1b/36/ed1b36ca-1668-8812-5559-aa4631835486/mzaf_4705139734046985436.plus.aac.p.m4a", link: "https://music.apple.com/us/album/hothon-se-chhu-lo-tum/1443765851?i=1443765854", spotify: "https://open.spotify.com/track/4kVZfJ60L9i7GKIOpxkm6a" },
  { title: "Koi Fariyaad", artist: "Jagjit Singh", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/08/9a/d7/089ad7b9-7771-70a3-ae1a-89c227b61205/mzaf_9463333078016110825.plus.aac.p.m4a", link: "https://music.apple.com/us/album/koi-fariyaad/1075196752?i=1075196823", spotify: "https://open.spotify.com/track/2AeMA6k7ocfbYDZqq8NdV7" },
  { title: "Tum Ko Dekha To Yeh Khayal Aaya", artist: "Jagjit Singh", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/80/a9/7d/80a97d8c-fe6b-ec47-ba7b-62b5d2d20e03/mzaf_2528652192092694110.plus.aac.p.m4a", link: "https://music.apple.com/us/album/tum-ko-dekha-to-yeh-khayal-aaya/1684579300?i=1684579823", spotify: "https://open.spotify.com/track/66KBRmenGEJkTKtbTWl7tS" },
  { title: "Jhuki Jhuki Si Nazar", artist: "Jagjit Singh", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/2e/1a/65/2e1a6553-4b27-f34c-5d19-d242e5c05e40/mzaf_9534972773875578503.plus.aac.p.m4a", link: "https://music.apple.com/us/album/jhuki-jhuki-si-nazar/600801113?i=600801125", spotify: "https://open.spotify.com/track/52Af7bUm7zfhQ8qgWWEDMF" },
  { title: "Chandi Jaisa Rang Hai", artist: "Pankaj Udhas", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ba/cd/e1/bacde1b8-062f-4ad1-a5cb-853ca3d8aa18/mzaf_2156538791040536857.plus.aac.p.m4a", link: "https://music.apple.com/us/album/chandi-jaisa-rang-hai/1750337983?i=1750337984", spotify: "https://open.spotify.com/track/2txn2EWHY6ekY3FAZOSTHW" },
  { title: "Ghungroo Toot Gaye", artist: "Pankaj Udhas", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/e9/6e/6f/e96e6f80-cd8c-dea3-18dc-cdb1f97ed7b7/mzaf_14414630279940966420.plus.aac.p.m4a", link: "https://music.apple.com/us/album/ghungroo-toot-gaye/1443845270?i=1443845437", spotify: "https://open.spotify.com/track/6k9kaOjvY1NUamYuLOgNa7" },
  { title: "Kabhi To Nazar Milao", artist: "Adnan Sami", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/56/29/53/562953a8-cd12-5ea7-fd3d-d11cae02bbc6/mzaf_8226706573562294565.plus.aac.p.m4a", link: "https://music.apple.com/us/album/kabhi-to-nazar-milao/661826841?i=661826842", spotify: "https://open.spotify.com/track/3bO7PoVn2Med6obuToYBLG" },
  { title: "Kahin Door Jab Din Dhal Jaye", artist: "Mukesh", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/1e/ed/c1/1eedc16a-3616-3967-e142-45e391132f12/mzaf_3296796500819884673.plus.aac.p.m4a", link: "https://music.apple.com/us/album/kahin-door-jab-din-dhal-jaye/1340799450?i=1340799830", spotify: "https://open.spotify.com/track/2P7i3LoqblIGiNk1Jmbc30" },
  { title: "pov", artist: "Ariana Grande", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/c8/a4/cf/c8a4cfae-b656-1c18-5b30-8261d32ba239/mzaf_2627507461918317255.plus.aac.p.m4a", link: "https://music.apple.com/us/album/pov/1537486662?i=1537486848" },
  { title: "Into You", artist: "Ariana Grande", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/1d/d7/a6/1dd7a60d-bd93-4be4-4fc2-32a37d48c372/mzaf_11748079115747040226.plus.aac.p.m4a", link: "https://music.apple.com/us/album/into-you/1440843597?i=1440843926" },
  { title: "no tears left to cry", artist: "Ariana Grande", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/8b/a8/85/8ba88586-341e-0bb9-6e49-1f67f7edcd4d/mzaf_16866815274086216089.plus.aac.p.m4a", link: "https://music.apple.com/us/album/no-tears-left-to-cry/1399202900?i=1399204228" },
  { title: "we can't be friends", artist: "Ariana Grande", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/63/f1/45/63f1452d-5087-18b1-4426-52cd1f10bc06/mzaf_5211000209678891014.plus.aac.p.m4a", link: "https://music.apple.com/us/album/we-cant-be-friends-wait-for-your-love/1725913366?i=1725913689" },
  { title: "DAISIES", artist: "Justin Bieber", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/3a/99/19/3a99192d-6846-4326-36e8-8587d8f4c396/mzaf_6123658807273518464.plus.aac.p.m4a", link: "https://music.apple.com/us/album/daisies/1825994646?i=1825994649" },
  { title: "Off My Face", artist: "Justin Bieber", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/81/e5/be/81e5bee5-7496-9898-40f5-8074237a681d/mzaf_13416389483171575605.plus.aac.p.m4a", link: "https://music.apple.com/us/album/off-my-face/1556175419?i=1556175655" },
  { title: "Love Yourself", artist: "Justin Bieber", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b6/fc/58/b6fc5860-ee45-7966-3e22-d6445acc933e/mzaf_1716189482689106429.plus.aac.p.m4a", link: "https://music.apple.com/us/album/love-yourself/1440829460?i=1440829613" },
  { title: "Heartbreak Anniversary", artist: "Giveon", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/94/60/33/94603392-2593-5774-0130-f874074fdd6e/mzaf_11055143639753501022.plus.aac.p.m4a", link: "https://music.apple.com/us/album/heartbreak-anniversary/1499127836?i=1499127838" },
  { title: "For Tonight", artist: "Giveon", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f8/f6/89/f8f6891b-316e-dfec-3fb8-3a66b0d30869/mzaf_12559678357826578210.plus.aac.p.m4a", link: "https://music.apple.com/us/album/for-tonight/1585881571?i=1585881786" },
  { title: "Like I Want You", artist: "Giveon", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/69/96/bc/6996bcc2-4adc-ebde-0f3a-e52a98608e31/mzaf_10732137656488233868.plus.aac.p.m4a", link: "https://music.apple.com/us/album/like-i-want-you/1488412759?i=1488412765" },
];

/** Piano-led songs from the "Jazz Aryan" playlist. The first one always opens. */
export const pianoSongs: Song[] = [
  { title: "Hymn to Freedom", artist: "Oscar Peterson Trio", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/fd/09/0f/fd090f1e-51da-e1f5-1133-c5c030b39c8e/mzaf_17959012835674103063.plus.aac.p.m4a", link: "https://music.apple.com/us/album/hymn-to-freedom/1440761118?i=1440761728", spotify: "https://open.spotify.com/track/5BPL1ID6U4u9RDKloJNhbe" },
  { title: "Georgia On My Mind", artist: "Oscar Peterson Trio", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/bb/a7/b6/bba7b61a-a29e-e17f-dbf5-bc480b4dd337/mzaf_1988669302604394390.plus.aac.p.m4a", link: "https://music.apple.com/us/album/georgia-on-my-mind/6766275179?i=6766275346", spotify: "https://open.spotify.com/track/2fOx7wWR2sOBIWyveecAGX" },
  { title: "Moten Swing", artist: "Oscar Peterson Trio", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/a3/85/53/a38553c2-3ced-a2c7-946f-73de3b66527a/mzaf_8189344392213372756.plus.aac.p.m4a", link: "https://music.apple.com/us/album/moten-swing/1440761118?i=1440761410", spotify: "https://open.spotify.com/track/63VKQ7tFFVrX45sIz8QLIO" },
  { title: "Easy Does It", artist: "Oscar Peterson Trio", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/c3/07/6c/c3076cf5-b5c3-ee1d-85fb-392797d5a8cb/mzaf_3071708430106616430.plus.aac.p.m4a", link: "https://music.apple.com/us/album/easy-does-it/1440761118?i=1440761537", spotify: "https://open.spotify.com/track/1GF9yfo7SBqR2aufm7WrWR" },
  { title: "Night Train", artist: "Oscar Peterson Trio", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/9d/e6/62/9de6620b-457c-65b5-b6c8-9aac4a19706c/mzaf_8114527535822520731.plus.aac.p.m4a", link: "https://music.apple.com/us/album/night-train/1440761118?i=1440761267", spotify: "https://open.spotify.com/track/1rYvw2HnxPhvcYWUWrdYBp" },
  { title: "C Jam Blues", artist: "Oscar Peterson Trio", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b5/6a/ba/b56aba99-bbd6-7ec8-8d2e-9a94df1a1e8f/mzaf_1491315162174654756.plus.aac.p.m4a", link: "https://music.apple.com/us/album/c-jam-blues/1440761118?i=1440761383", spotify: "https://open.spotify.com/track/1b1t3iXzwuivLglPUCI7Gv" },
  { title: "Velvet Moon", artist: "Tommy Flanagan Trio", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/b6/8d/8f/b68d8f54-dac0-9c28-5e68-c1b47777415a/mzaf_8977655453045559570.plus.aac.p.m4a", link: "https://music.apple.com/us/album/velvet-moon/1444005785?i=1444006037", spotify: "https://open.spotify.com/track/1eQnTVNUwVaU7dXglhgCFr" },
  { title: "Softly As In a Morning Sunrise", artist: "Sonny Clark Trio", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/1b/ec/12/1bec1239-eb15-da1c-fdae-0e9247745840/mzaf_1290185835774096633.plus.aac.p.m4a", link: "https://music.apple.com/us/album/softly-as-in-a-morning-sunrise/724456936?i=724458027", spotify: "https://open.spotify.com/track/3DZShPBwoWAfFgPKBUcFFJ" },
  { title: "Watermelon Man", artist: "Herbie Hancock", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ef/5f/88/ef5f885c-9e72-47b3-2d7c-6680c38dde47/mzaf_1909003539814670846.plus.aac.p.m4a", link: "https://music.apple.com/us/album/watermelon-man/1443302878?i=1443303115", spotify: "https://open.spotify.com/track/38xcUjiTP1ivfb7ObwjyGA" },
  { title: "Freddie Freeloader", artist: "Miles Davis", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/47/a1/16/47a116d0-40e5-a1ed-6a52-d8af1e21deb0/mzaf_8345337894870074911.plus.aac.p.m4a", link: "https://music.apple.com/us/album/freddie-freeloader/268443092?i=268443113", spotify: "https://open.spotify.com/track/2x91iJc0UkFcjRMEZ2CoWB" },
  ...balladSongs,
];

/** A song already on the electric guitar list. */
const onGuitar = (name: string) => electricSongs.find(({ title }) => title === name)!;

/**
 * Car radio, in station order. Anything by AC/DC brings out Comet and Grudge.
 * To add a song, drop another entry in here.
 */
export const radioSongs: Song[] = [
  { title: "Back In Black", artist: "AC/DC", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/08/2e/ac/082eac8c-1d0e-f72f-7b37-b8e037ff1579/mzaf_7587164327744022409.plus.aac.p.m4a", link: "https://music.apple.com/us/album/back-in-black/574050396?i=574050602" },
  onGuitar("Slow Dancing in a Burning Room"),
  { title: "Snow (Hey Oh)", artist: "Red Hot Chili Peppers", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/f8/6a/19/f86a1929-8879-3e67-1d68-c4ad4f51a92f/mzaf_12319267610582322660.plus.aac.p.m4a", link: "https://music.apple.com/us/album/snow-hey-oh/207928114?i=207928116" },
  { title: "Gravity (Live)", artist: "John Mayer", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/f7/09/f9/f709f9d3-0430-8a61-71db-21d60a46d8c2/mzaf_9847838209774690745.plus.aac.p.m4a", link: "https://music.apple.com/us/album/gravity-live-at-the-nokia-theatre-los-angeles-ca/388127285?i=388127511" },
  { title: "Highway to Hell", artist: "AC/DC", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/d0/54/a9/d054a909-fe00-757a-b5fb-3760ea7cdf13/mzaf_15087080229874880055.plus.aac.p.m4a", link: "https://music.apple.com/us/album/highway-to-hell/574043989?i=574044008" },
  onGuitar("Wonderful Tonight"),
  onGuitar("All Along the Watchtower"),
  onGuitar("Voodoo Child (Slight Return)"),
  { title: "Shoot to Thrill", artist: "AC/DC", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/c1/fe/6c/c1fe6c5b-4167-f14f-2636-24654989bbd7/mzaf_1859727955076978451.plus.aac.p.m4a", link: "https://music.apple.com/us/album/shoot-to-thrill/574050396?i=574050498" },
  { title: "Pride and Joy", artist: "Stevie Ray Vaughan", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f5/87/78/f5877804-62e0-f2fc-8389-e549c4acfa7d/mzaf_15270982712866952710.plus.aac.p.m4a", link: "https://music.apple.com/us/album/pride-and-joy/592756949?i=592756953" },
  { title: "Mary Had a Little Lamb", artist: "Stevie Ray Vaughan", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/b7/47/b1/b747b1da-aa26-fd76-1674-8d6f5cf21c59/mzaf_1138976722549151598.plus.aac.p.m4a", link: "https://music.apple.com/us/album/mary-had-a-little-lamb/592756949?i=592756959" },
  onGuitar("Hey Joe"),
  { title: "Breathe (In the Air)", artist: "Pink Floyd", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/c1/fc/9d/c1fc9d5f-e0e5-29fa-5800-f158ac154794/mzaf_7407285776149284053.plus.aac.p.m4a", link: "https://music.apple.com/us/album/breathe-in-the-air/1665303755?i=1665303759" },
  { title: "White Christmas", artist: "Eric Clapton", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview126/v4/8d/0f/f9/8d0ff97d-5572-4b5a-d82b-08dbe6b408d9/mzaf_3762993883691653853.plus.aac.p.m4a", link: "https://music.apple.com/us/album/white-christmas/1592779078?i=1592779082" },
];

const queues = new Map<Song[], Song[]>();
const lastPlayed = new Map<Song[], Song>();

/** Goes through the whole list in random order before anything repeats, optionally opening with the first song. */
export function nextSong(songs: Song[], openWithFirst = false): Song {
  let queue = queues.get(songs);
  if (!queue?.length) {
    queue = [...songs];
    for (let i = queue.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    // Never start a new round with the song that just played.
    if (queue.length > 1 && queue.at(-1) === lastPlayed.get(songs)) queue.unshift(queue.pop()!);
    if (openWithFirst && !lastPlayed.has(songs)) queue.push(...queue.splice(queue.indexOf(songs[0]), 1));
    queues.set(songs, queue);
  }
  const song = queue.pop()!;
  lastPlayed.set(songs, song);
  return song;
}

export function spotifyUrl({ spotify, title, artist }: Pick<Song, "spotify" | "title" | "artist">) {
  return spotify ?? `https://open.spotify.com/search/${encodeURIComponent(`${title} ${artist}`)}`;
}
