// Generated from shared/conubia-answers.ts. Run npm run build:conubia-answers.
var ConubiaAnswers = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // shared/conubia-answers.ts
  var conubia_answers_exports = {};
  __export(conubia_answers_exports, {
    answerSignature: () => answerSignature,
    artistBasis: () => artistBasis,
    checkSongAnswer: () => checkSongAnswer,
    editDistance: () => editDistance,
    editSong: () => editSong,
    initialPlaylist: () => initialPlaylist,
    matchAnswer: () => matchAnswer,
    normalizeAnswer: () => normalizeAnswer,
    preparePlaylist: () => preparePlaylist,
    prepareSong: () => prepareSong,
    readyForGame: () => readyForGame,
    reviewSong: () => reviewSong,
    spotifyPlaylistURL: () => spotifyPlaylistURL,
    titleBasis: () => titleBasis
  });

  // public/conubia/playlist-base.json
  var playlist_base_default = [
    {
      id: 1,
      title: "Move",
      artists: [
        "Adam Port",
        "Stryv",
        "Keinemusik",
        "Orso",
        "Malachiii"
      ],
      years: [
        "2024"
      ],
      titleAliases: [],
      artistAliases: [
        "adam port",
        "stryv",
        "keinemusik"
      ]
    },
    {
      id: 2,
      title: "Billie Jean",
      artists: [
        "Michael Jackson"
      ],
      years: [
        "1982",
        "1983"
      ],
      titleAliases: [
        "billy jean",
        "bili jean",
        "billie jeans"
      ],
      artistAliases: [
        "michael",
        "jackson",
        "mickael jakson",
        "michael jakson",
        "mickael jackson"
      ]
    },
    {
      id: 3,
      title: "Les D\xE9mons de minuit",
      artists: [
        "Images"
      ],
      years: [
        "1986"
      ],
      titleAliases: [
        "demons de minuit"
      ],
      artistAliases: []
    },
    {
      id: 4,
      title: "Freed from Desire",
      artists: [
        "Gala"
      ],
      years: [
        "1996"
      ],
      titleAliases: [
        "free from desire"
      ],
      artistAliases: []
    },
    {
      id: 5,
      title: "Alors on danse",
      artists: [
        "Stromae"
      ],
      years: [
        "2009"
      ],
      titleAliases: [],
      artistAliases: []
    },
    {
      id: 6,
      title: "I Gotta Feeling",
      artists: [
        "The Black Eyed Peas"
      ],
      years: [
        "2009"
      ],
      titleAliases: [
        "gotta feeling"
      ],
      artistAliases: [
        "black eyed peas",
        "bep"
      ]
    },
    {
      id: 7,
      title: "Smalltown Boy",
      artists: [
        "Bronski Beat"
      ],
      years: [
        "1984"
      ],
      titleAliases: [
        "small town boy"
      ],
      artistAliases: [
        "bronski"
      ]
    },
    {
      id: 8,
      title: "Oh, Pretty Woman",
      artists: [
        "Roy Orbison"
      ],
      years: [
        "1964"
      ],
      titleAliases: [
        "pretty woman"
      ],
      artistAliases: [
        "roy",
        "orbison"
      ]
    },
    {
      id: 9,
      title: "A Whiter Shade of Pale",
      artists: [
        "Procol Harum"
      ],
      years: [
        "1967"
      ],
      titleAliases: [
        "whiter shade"
      ],
      artistAliases: [
        "procol arum"
      ]
    },
    {
      id: 10,
      title: "Dancing Queen",
      artists: [
        "ABBA"
      ],
      years: [
        "1976"
      ],
      titleAliases: [],
      artistAliases: []
    },
    {
      id: 11,
      title: "Born to Be Alive",
      artists: [
        "Patrick Hernandez"
      ],
      years: [
        "1978",
        "1979"
      ],
      titleAliases: [
        "born alive"
      ],
      artistAliases: []
    },
    {
      id: 12,
      title: "D.A.N.C.E.",
      artists: [
        "Justice"
      ],
      years: [
        "2007"
      ],
      titleAliases: [
        "dance"
      ],
      artistAliases: []
    },
    {
      id: 13,
      title: "As It Was",
      artists: [
        "Harry Styles"
      ],
      years: [
        "2022"
      ],
      titleAliases: [],
      artistAliases: []
    },
    {
      id: 14,
      title: "Houdini",
      artists: [
        "Dua Lipa"
      ],
      years: [
        "2023"
      ],
      titleAliases: [],
      artistAliases: []
    },
    {
      id: 15,
      title: "September",
      artists: [
        "Earth, Wind & Fire"
      ],
      years: [
        "1978"
      ],
      titleAliases: [],
      artistAliases: [
        "earth wind fire",
        "ewf"
      ]
    },
    {
      id: 16,
      title: "melodrama",
      artists: [
        "Disiz",
        "Theodora"
      ],
      years: [
        "2025"
      ],
      titleAliases: [],
      artistAliases: [
        "disiz",
        "theodora"
      ]
    },
    {
      id: 17,
      title: "Um, Um, Um, Um, Um, Um",
      artists: [
        "Major Lance"
      ],
      years: [
        "1964"
      ],
      titleAliases: [
        "um um um"
      ],
      artistAliases: []
    },
    {
      id: 18,
      title: "Do You Love Me",
      artists: [
        "The Contours"
      ],
      years: [
        "1962"
      ],
      titleAliases: [],
      artistAliases: []
    },
    {
      id: 19,
      title: "La Boulette (G\xE9n\xE9ration nan nan)",
      artists: [
        "Diam's"
      ],
      years: [
        "2006"
      ],
      titleAliases: [
        "la boulette",
        "boulette"
      ],
      artistAliases: [
        "diams"
      ]
    },
    {
      id: 20,
      title: "Relax, Take It Easy",
      artists: [
        "MIKA"
      ],
      years: [
        "2006",
        "2007"
      ],
      titleAliases: [
        "relax"
      ],
      artistAliases: []
    },
    {
      id: 21,
      title: "Heavy Cross",
      artists: [
        "Gossip"
      ],
      years: [
        "2009"
      ],
      titleAliases: [],
      artistAliases: []
    },
    {
      id: 22,
      title: "Poker Face",
      artists: [
        "Lady Gaga"
      ],
      years: [
        "2008"
      ],
      titleAliases: [],
      artistAliases: []
    },
    {
      id: 23,
      title: "Crazy in Love",
      artists: [
        "Beyonc\xE9",
        "Jay-Z"
      ],
      years: [
        "2003"
      ],
      titleAliases: [],
      artistAliases: [
        "beyonce",
        "jay z"
      ]
    },
    {
      id: 24,
      title: "Sar\xE0 perch\xE9 ti amo",
      artists: [
        "Ricchi e Poveri"
      ],
      years: [
        "1981"
      ],
      titleAliases: [
        "sara perche ti amo"
      ],
      artistAliases: [
        "ricchi poveri"
      ]
    },
    {
      id: 25,
      title: "J\u2019irai o\xF9 tu iras",
      artists: [
        "C\xE9line Dion",
        "Jean-Jacques Goldman"
      ],
      years: [
        "1995"
      ],
      titleAliases: [
        "jirai ou tu iras"
      ],
      artistAliases: [
        "celine dion",
        "goldman"
      ]
    },
    {
      id: 26,
      title: "Wati by Night",
      artists: [
        "Sexion d'Assaut"
      ],
      years: [
        "2010"
      ],
      titleAliases: [],
      artistAliases: [
        "sexion assaut"
      ]
    },
    {
      id: 27,
      title: "Sweet Dreams (Are Made of This)",
      artists: [
        "Eurythmics"
      ],
      years: [
        "1983"
      ],
      titleAliases: [
        "sweet dreams"
      ],
      artistAliases: [
        "eurythmics"
      ]
    },
    {
      id: 28,
      title: "Noche de Sexo",
      artists: [
        "Wisin & Yandel",
        "Aventura"
      ],
      years: [
        "2005"
      ],
      titleAliases: [
        "noche sexo"
      ],
      artistAliases: [
        "wisin",
        "yandel",
        "aventura"
      ]
    },
    {
      id: 29,
      title: "(When You Gonna) Give It Up to Me",
      artists: [
        "Sean Paul",
        "Keyshia Cole"
      ],
      years: [
        "2005",
        "2006"
      ],
      titleAliases: [
        "give it up to me"
      ],
      artistAliases: [
        "sean paul"
      ]
    },
    {
      id: 30,
      title: "Mambo No. 5 (A Little Bit of\u2026)",
      artists: [
        "Lou Bega"
      ],
      years: [
        "1999"
      ],
      titleAliases: [
        "mambo 5"
      ],
      artistAliases: [
        "lou bega"
      ]
    },
    {
      id: 31,
      title: "No Scrubs",
      artists: [
        "TLC"
      ],
      years: [
        "1999"
      ],
      titleAliases: [],
      artistAliases: []
    },
    {
      id: 32,
      title: "I Want It That Way",
      artists: [
        "Backstreet Boys"
      ],
      years: [
        "1999"
      ],
      titleAliases: [
        "i want it"
      ],
      artistAliases: [
        "backstreet boys",
        "bsb"
      ]
    },
    {
      id: 33,
      title: "Tit\xED Me Pregunt\xF3",
      artists: [
        "Bad Bunny"
      ],
      years: [
        "2022"
      ],
      titleAliases: [
        "titi me pregunto"
      ],
      artistAliases: [
        "bad bunny"
      ]
    },
    {
      id: 34,
      title: "Ma Benz",
      artists: [
        "Supr\xEAme NTM",
        "Lord Kossity"
      ],
      years: [
        "1998"
      ],
      titleAliases: [
        "benz"
      ],
      artistAliases: [
        "ntm",
        "supreme ntm"
      ]
    }
  ];

  // shared/conubia-answers.ts
  var text = (value, max = 200) => String(value ?? "").trim().slice(0, max);
  var list = (value, max = 20) => Array.isArray(value) ? [...new Set(value.slice(0, max).map((v) => text(v)).filter(Boolean))] : [];
  function normalizeAnswer(value) {
    return text(value, 500).normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/ß/g, "ss").replace(/[^\p{L}\p{N}]/gu, "");
  }
  var artistBasis = (artists) => list(artists).map(normalizeAnswer).sort().join("|");
  var titleBasis = (song) => normalizeAnswer(song.title) + "|" + artistBasis(song.artists);
  function knownVariants(song) {
    const exact = playlist_base_default.find((s) => titleBasis(s) === titleBasis(song));
    const aliases = song.artists.flatMap((artist) => playlist_base_default.filter((s) => s.artists.length === 1 && normalizeAnswer(s.artists[0]) === normalizeAnswer(artist)).flatMap((s) => s.artistAliases));
    return { titleAliases: list(exact?.titleAliases), artistAliases: list([...aliases, ...exact?.artistAliases || []]), years: list(exact?.years, 10) };
  }
  function prepareSong(raw, index = 0, previous) {
    const song = { id: text(raw.id || "legacy-" + (index + 1), 80), title: text(raw.title), artists: list(raw.artists), years: list(raw.years, 10), titleAliases: list(raw.titleAliases), artistAliases: list(raw.artistAliases), spotify: text(raw.spotify, 180) };
    const title = titleBasis(song), artists = artistBasis(song.artists), known = knownVariants(song);
    const titleChanged = !!previous && titleBasis(previous) !== title;
    const artistsChanged = !!previous && artistBasis(previous.artists) !== artists;
    if (raw.titleAliasBasis !== void 0 ? raw.titleAliasBasis !== title : titleChanged) song.titleAliases = known.titleAliases;
    if (raw.artistAliasBasis !== void 0 ? raw.artistAliasBasis !== artists : artistsChanged) song.artistAliases = known.artistAliases;
    if (titleChanged && (raw.titleAliasBasis !== title || raw.artistAliasBasis !== artists)) {
      song.years = known.years;
      song.spotify = "";
    }
    song.titleAliasBasis = title;
    song.artistAliasBasis = artists;
    if (raw.reviewedSignature === answerSignature(song)) song.reviewedSignature = raw.reviewedSignature;
    return song;
  }
  function preparePlaylist(songs) {
    return songs.map((s, i) => prepareSong(s, i));
  }
  function editSong(raw, field, value) {
    const old = prepareSong(raw), next = { ...old, [field]: value };
    if (["title", "artists"].includes(field) && titleBasis(old) !== titleBasis(next)) {
      const known = knownVariants(next);
      Object.assign(next, known, { artistAliases: artistBasis(old.artists) === artistBasis(next.artists) ? old.artistAliases : known.artistAliases, spotify: "", titleAliasBasis: titleBasis(next), artistAliasBasis: artistBasis(next.artists), reviewedSignature: void 0 });
    }
    return prepareSong(next);
  }
  function answerSignature(song) {
    return JSON.stringify([normalizeAnswer(song.title), artistBasis(song.artists), list(song.titleAliases).map(normalizeAnswer).sort(), list(song.artistAliases).map(normalizeAnswer).sort(), list(song.years, 10).sort()]);
  }
  function readyForGame(song) {
    return !!song.title && song.artists.length > 0 && song.years.length > 0 && song.years.every((y) => /^\d{4}$/.test(y)) && song.reviewedSignature === answerSignature(song);
  }
  function reviewSong(song) {
    const clean = prepareSong(song);
    if (!clean.title || !clean.artists.length || !clean.years.length || clean.years.some((y) => !/^\d{4}$/.test(y))) throw Error("Compl\xE9tez le titre, au moins un artiste et une ann\xE9e \xE0 quatre chiffres avant validation.");
    return { ...clean, reviewedSignature: answerSignature(clean) };
  }
  var initialPlaylist = () => playlist_base_default.map((song, index) => reviewSong(prepareSong(song, index)));
  function editDistance(a, b) {
    const x = Array.from(a), y = Array.from(b);
    let previousPrevious = [], previous = Array.from({ length: y.length + 1 }, (_, i) => i);
    for (let i = 1; i <= x.length; i++) {
      const current = [i];
      for (let j = 1; j <= y.length; j++) {
        current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) current[j] = Math.min(current[j], previousPrevious[j - 2] + 1);
      }
      previousPrevious = previous;
      previous = current;
    }
    return previous[y.length];
  }
  function matchAnswer(value, official, aliases = []) {
    if (String(value ?? "").length > 500) return { accepted: false, via: "wrong" };
    const answer = normalizeAnswer(value);
    if (!answer) return { accepted: false, via: "empty" };
    const canonical = list(official).map(normalizeAnswer), alternatives = list(aliases).map(normalizeAnswer);
    if (canonical.includes(answer)) return { accepted: true, via: "exact" };
    if (alternatives.includes(answer)) return { accepted: true, via: "alias" };
    if (Array.from(answer).length > 200) return { accepted: false, via: "wrong" };
    for (const candidate of [...canonical, ...alternatives]) {
      const length = Array.from(candidate).length, limit = length >= 12 ? 2 : length >= 7 ? 1 : 0;
      if (!limit || Math.abs(Array.from(answer).length - length) > limit) continue;
      if (JSON.stringify(answer.match(/\p{N}+/gu) || []) !== JSON.stringify(candidate.match(/\p{N}+/gu) || [])) continue;
      if (editDistance(answer, candidate) <= limit) return { accepted: true, via: "typo" };
    }
    return { accepted: false, via: "wrong" };
  }
  function checkSongAnswer(song, answer) {
    const orders = song.artists.length === 2 ? [song.artists, [...song.artists].reverse()] : [song.artists];
    const collaborations = song.artists.length > 1 ? orders.flatMap((order) => [" ", " & ", " feat. ", " featuring ", " et ", " and "].map((separator) => order.join(separator))) : [];
    return { title: matchAnswer(answer.title, [song.title], song.titleAliases), artist: matchAnswer(answer.artist, [...song.artists, ...collaborations], song.artistAliases), year: { accepted: /^\d{4}$/.test(text(answer.year)) && song.years.includes(text(answer.year)), via: "exact-year" } };
  }
  function spotifyPlaylistURL(value) {
    const v = text(value, 300);
    if (!v) return "";
    let url;
    try {
      url = new URL(v);
    } catch {
      throw Error("Lien de playlist Spotify invalide.");
    }
    if (url.protocol !== "https:" || url.hostname !== "open.spotify.com" || url.username || url.password || url.port || !/^\/playlist\/[a-zA-Z0-9]{22}\/?$/.test(url.pathname)) throw Error("Utilisez le lien https://open.spotify.com/playlist/\u2026 de votre playlist.");
    return "https://open.spotify.com" + url.pathname.replace(/\/$/, "");
  }
  return __toCommonJS(conubia_answers_exports);
})();
