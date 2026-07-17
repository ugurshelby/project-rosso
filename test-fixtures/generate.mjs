#!/usr/bin/env node
/** Sentetik Rosso test kullanıcı profilleri üretici */

import { writeFileSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const ROOT = dirname(fileURLToPath(import.meta.url));

const MODELS = [
  "claude-opus-4-8-thinking-high",
  "gpt-5.3-codex",
  "claude-sonnet-5-thinking-high",
  "grok-4.5-fast-xhigh",
  "gpt-5.6-terra-medium",
];

const MODEL_PEOPLE = {
  "claude-opus-4-8-thinking-high": [
    { username: "emre_kaya", display_name: "Emre Kaya", city: "İstanbul", university: "Boğaziçi Üniversitesi" },
    { username: "selin_arslan", display_name: "Selin Arslan", city: "Ankara", university: "ODTÜ" },
    { username: "burak_yilmaz", display_name: "Burak Yılmaz", city: "İzmir", university: "Ege Üniversitesi" },
    { username: "deniz_ozkan", display_name: "Deniz Özkan", city: "Bursa", university: "Uludağ Üniversitesi" },
    { username: "aylin_demir", display_name: "Aylin Demir", city: "Antalya", university: "Akdeniz Üniversitesi" },
  ],
  "gpt-5.3-codex": [
    { username: "can_erdem", display_name: "Can Erdem", city: "Eskişehir", university: "Anadolu Üniversitesi" },
    { username: "zeynep_koc", display_name: "Zeynep Koç", city: "Trabzon", university: "KTÜ" },
    { username: "mert_aksoy", display_name: "Mert Aksoy", city: "Konya", university: "Selçuk Üniversitesi" },
    { username: "elif_sahin", display_name: "Elif Şahin", city: "Adana", university: "Çukurova Üniversitesi" },
    { username: "onur_celik", display_name: "Onur Çelik", city: "Gaziantep", university: "Gaziantep Üniversitesi" },
  ],
  "claude-sonnet-5-thinking-high": [
    { username: "kaan_polat", display_name: "Kaan Polat", city: "İstanbul", university: "İTÜ" },
    { username: "gizem_turk", display_name: "Gizem Türk", city: "Ankara", university: "Hacettepe Üniversitesi" },
    { username: "baris_gunes", display_name: "Barış Güneş", city: "İzmir", university: "Dokuz Eylül Üniversitesi" },
    { username: "sude_aydin", display_name: "Sude Aydın", city: "Mersin", university: "Mersin Üniversitesi" },
    { username: "eren_kilic", display_name: "Eren Kılıç", city: "Samsun", university: "Ondokuz Mayıs Üniversitesi" },
  ],
  "grok-4.5-fast-xhigh": [
    { username: "tolga_bayrak", display_name: "Tolga Bayrak", city: "İstanbul", university: "Koç Üniversitesi" },
    { username: "melis_ozturk", display_name: "Melis Öztürk", city: "Ankara", university: "Bilkent Üniversitesi" },
    { username: "ufuk_dogan", display_name: "Ufuk Doğan", city: "İzmir", university: "Yaşar Üniversitesi" },
    { username: "nazli_kara", display_name: "Nazlı Kara", city: "Kayseri", university: "Erciyes Üniversitesi" },
    { username: "serkan_ipek", display_name: "Serkan İpek", city: "Diyarbakır", university: "Dicle Üniversitesi" },
  ],
  "gpt-5.6-terra-medium": [
    { username: "alp_cetin", display_name: "Alp Çetin", city: "İstanbul", university: "Sabancı Üniversitesi" },
    { username: "defne_yildiz", display_name: "Defne Yıldız", city: "Ankara", university: "Gazi Üniversitesi" },
    { username: "hakan_sen", display_name: "Hakan Şen", city: "İzmir", university: "İzmir Ekonomi Üniversitesi" },
    { username: "irem_bulut", display_name: "İrem Bulut", city: "Muğla", university: "Muğla Sıtkı Koçman Üniversitesi" },
    { username: "yasin_aktas", display_name: "Yasin Aktaş", city: "Van", university: "Van Yüzüncü Yıl Üniversitesi" },
  ],
};

const SOCIAL_TEMPLATES = [
  {
    bio: "Beat'ler ve sokak şiirleri. Gece metrobüsünde en iyi dinleyiciyim.",
    birth_date: "1998-03-14",
    gender: "male",
    gender_pref: ["female"],
    occupation: "Grafik Tasarımcı",
    profile_interests: ["hip-hop", "sokak sanatı", "basketbol", "podcast"],
    profile_prompts: [
      { prompt: "En çok tekrar dinlediğim şarkı", answer: "Sokak Lambası — Ceza" },
      { prompt: "Konser hayali", answer: "Kendrick Lamar İstanbul" },
    ],
  },
  {
    bio: "Indie plaklar, filmler ve kahve. Tam dinleme takıntılısıyım.",
    birth_date: "1999-07-22",
    gender: "female",
    gender_pref: ["male"],
    occupation: "İçerik Editörü",
    profile_interests: ["indie rock", "sinema", "kahve", "yürüyüş"],
    profile_prompts: [
      { prompt: "Müzik zevkimi anlatan albüm", answer: "Currents — Tame Impala" },
      { prompt: "İdeal buluşma", answer: "Kadıköy'de plak dükkanı turu" },
    ],
  },
  {
    bio: "Synth pop ve gece koşuları. Kulaklık olmadan sokağa çıkmam.",
    birth_date: "2000-11-05",
    gender: "male",
    gender_pref: [],
    occupation: "Yazılım Geliştirici",
    profile_interests: ["elektronik", "koşu", "oyun", "fotoğraf"],
    profile_prompts: [
      { prompt: "Gece dinlediğim playlist", answer: "Neon Koşu — kendi listem" },
      { prompt: "Son keşif", answer: "Fred again.. canlı setleri" },
    ],
  },
  {
    bio: "Alternatif rock ve vintage tişörtler. Nadiren pop dinlerim.",
    birth_date: "1997-01-30",
    gender: "female",
    gender_pref: ["female"],
    occupation: "Mimarlık Öğrencisi",
    profile_interests: ["alternatif rock", "mimari", "sergi", "vinil"],
    profile_prompts: [
      { prompt: "Hayatımın soundtrack'i", answer: "OK Computer — Radiohead" },
      { prompt: "Tatil modu", answer: "Kaş'ta gün batımı + The Strokes" },
    ],
  },
  {
    bio: "Her türden biraz. Ruh halime göre platform değiştiririm.",
    birth_date: "2001-09-18",
    gender: "non-binary",
    gender_pref: [],
    occupation: "Freelance Çevirmen",
    profile_interests: ["keşif", "seyahat", "dil", "yemek"],
    profile_prompts: [
      { prompt: "Bugünkü mod", answer: "Cuma akşamı karışık liste" },
      { prompt: "Platform tercihim", answer: "Spotify iş, YouTube ev" },
    ],
  },
];

const SHARED_HIGH = [
  { title: "HUMBLE.", artists: ["Kendrick Lamar"], genres: ["hip-hop", "rap"] },
  { title: "SICKO MODE", artists: ["Travis Scott"], genres: ["hip-hop", "trap"] },
  { title: "Redbone", artists: ["Childish Gambino"], genres: ["r&b", "hip-hop"] },
  { title: "God's Plan", artists: ["Drake"], genres: ["hip-hop", "pop rap"] },
  { title: "Starboy", artists: ["The Weeknd", "Daft Punk"], genres: ["pop", "r&b"] },
  { title: "Fein", artists: ["Travis Scott"], genres: ["hip-hop", "trap"] },
  { title: "N95", artists: ["Kendrick Lamar"], genres: ["hip-hop", "rap"] },
  { title: "The Less I Know The Better", artists: ["Tame Impala"], genres: ["indie rock", "psychedelic"] },
  { title: "Do I Wanna Know?", artists: ["Arctic Monkeys"], genres: ["indie rock", "alternative"] },
  { title: "Electric Feel", artists: ["MGMT"], genres: ["indie pop", "electronic"] },
  { title: "Midnight City", artists: ["M83"], genres: ["electronic", "synth-pop"] },
  { title: "Take On Me", artists: ["a-ha"], genres: ["synth-pop", "new wave"] },
  { title: "Blinding Lights", artists: ["The Weeknd"], genres: ["synth-pop", "pop"] },
  { title: "Levitating", artists: ["Dua Lipa"], genres: ["pop", "disco"] },
  { title: "bad guy", artists: ["Billie Eilish"], genres: ["pop", "electro-pop"] },
  { title: "Sunflower", artists: ["Post Malone", "Swae Lee"], genres: ["hip-hop", "pop"] },
  { title: "Lose Yourself", artists: ["Eminem"], genres: ["hip-hop", "rap"] },
  { title: "Hotline Bling", artists: ["Drake"], genres: ["hip-hop", "r&b"] },
];

const USER02_INDIE_ONLY = [
  { title: "Let It Happen", artists: ["Tame Impala"], genres: ["indie rock", "psychedelic"] },
  { title: "Fluorescent Adolescent", artists: ["Arctic Monkeys"], genres: ["indie rock"] },
  { title: "Kids", artists: ["MGMT"], genres: ["indie pop", "electronic"] },
  { title: "Holocene", artists: ["Bon Iver"], genres: ["indie folk", "ambient"] },
  { title: "Skinny Love", artists: ["Bon Iver"], genres: ["indie folk"] },
  { title: "Ribs", artists: ["Lorde"], genres: ["indie pop", "electronic"] },
  { title: "Breezeblocks", artists: ["alt-J"], genres: ["indie rock", "art rock"] },
  { title: "1901", artists: ["Phoenix"], genres: ["indie pop", "electronic"] },
  { title: "Pumped Up Kicks", artists: ["Foster The People"], genres: ["indie pop"] },
  { title: "Young Folks", artists: ["Peter Bjorn and John"], genres: ["indie pop"] },
  { title: "Dog Days Are Over", artists: ["Florence + The Machine"], genres: ["indie rock", "baroque pop"] },
  { title: "Take Me Out", artists: ["Franz Ferdinand"], genres: ["indie rock", "post-punk"] },
  { title: "Maps", artists: ["Yeah Yeah Yeahs"], genres: ["indie rock"] },
  { title: "Float On", artists: ["Modest Mouse"], genres: ["indie rock"] },
  { title: "Such Great Heights", artists: ["The Postal Service"], genres: ["indie pop", "electronic"] },
];

const USER03_POP_ELECTRONIC_ONLY = [
  { title: "Stay", artists: ["The Kid LAROI", "Justin Bieber"], genres: ["pop", "electronic"] },
  { title: "As It Was", artists: ["Harry Styles"], genres: ["pop", "indie pop"] },
  { title: "About Damn Time", artists: ["Lizzo"], genres: ["pop", "funk"] },
  { title: "Unholy", artists: ["Sam Smith", "Kim Petras"], genres: ["pop", "electronic"] },
  { title: "Flowers", artists: ["Miley Cyrus"], genres: ["pop", "disco"] },
  { title: "Anti-Hero", artists: ["Taylor Swift"], genres: ["pop", "indie pop"] },
  { title: "Running Up That Hill", artists: ["Kate Bush"], genres: ["synth-pop", "art pop"] },
  { title: "One More Time", artists: ["Daft Punk"], genres: ["electronic", "french house"] },
  { title: "Strobe", artists: ["deadmau5"], genres: ["progressive house", "electronic"] },
  { title: "Innerbloom", artists: ["RÜFÜS DU SOL"], genres: ["electronic", "indie dance"] },
  { title: "Glue", artists: ["Bicep"], genres: ["electronic", "breakbeat"] },
  { title: "Opus", artists: ["Eric Prydz"], genres: ["progressive house", "electronic"] },
  { title: "Ghosts Again", artists: ["Depeche Mode"], genres: ["synth-pop", "electronic"] },
  { title: "Green Light", artists: ["Lorde"], genres: ["electronic", "indie pop"] },
  { title: "Silence", artists: ["Marshmello"], genres: ["electronic", "future bass"] },
];

const RARE_ARTIST_TRACKS = [
  { title: "Archangel", artists: ["Burial"], genres: ["uk garage", "ambient"] },
  { title: "Untrue", artists: ["Burial"], genres: ["uk garage", "dubstep"] },
  { title: "Near Dark", artists: ["Burial"], genres: ["ambient", "electronic"] },
];

const USER03_EXTRA = [
  { title: "Rush", artists: ["Troye Sivan"], genres: ["pop", "dance-pop"] },
  { title: "Espresso", artists: ["Sabrina Carpenter"], genres: ["pop"] },
  { title: "Vampire", artists: ["Olivia Rodrigo"], genres: ["pop rock", "indie pop"] },
  { title: "Paint The Town Red", artists: ["Doja Cat"], genres: ["hip-hop", "pop"] },
  { title: "Watermelon Sugar", artists: ["Harry Styles"], genres: ["pop", "rock"] },
  { title: "Peaches", artists: ["Justin Bieber"], genres: ["pop", "r&b"] },
  { title: "Save Your Tears", artists: ["The Weeknd"], genres: ["synth-pop", "pop"] },
  { title: "Industry Baby", artists: ["Lil Nas X"], genres: ["pop rap", "hip-hop"] },
  { title: "Montero", artists: ["Lil Nas X"], genres: ["pop rap"] },
  { title: "Good 4 U", artists: ["Olivia Rodrigo"], genres: ["pop punk", "pop rock"] },
  { title: "drivers license", artists: ["Olivia Rodrigo"], genres: ["pop", "indie pop"] },
  { title: "levitating", artists: ["Dua Lipa"], genres: ["pop", "disco"] },
];

const USER04_ROCK_ONLY = [
  { title: "Creep", artists: ["Radiohead"], genres: ["alternative rock", "grunge"] },
  { title: "Paranoid Android", artists: ["Radiohead"], genres: ["alternative rock", "art rock"] },
  { title: "Everlong", artists: ["Foo Fighters"], genres: ["alternative rock", "post-grunge"] },
  { title: "Smells Like Teen Spirit", artists: ["Nirvana"], genres: ["grunge", "alternative rock"] },
  { title: "Black Hole Sun", artists: ["Soundgarden"], genres: ["grunge", "alternative rock"] },
  { title: "Killing In The Name", artists: ["Rage Against The Machine"], genres: ["alternative rock", "rap rock"] },
  { title: "Seven Nation Army", artists: ["The White Stripes"], genres: ["garage rock", "alternative rock"] },
  { title: "Mr. Brightside", artists: ["The Killers"], genres: ["indie rock", "alternative rock"] },
  { title: "Somebody Told Me", artists: ["The Killers"], genres: ["indie rock", "alternative rock"] },
  { title: "Use Somebody", artists: ["Kings of Leon"], genres: ["alternative rock", "indie rock"] },
  { title: "Sex on Fire", artists: ["Kings of Leon"], genres: ["alternative rock", "indie rock"] },
  { title: "Californication", artists: ["Red Hot Chili Peppers"], genres: ["alternative rock", "funk rock"] },
  { title: "Under The Bridge", artists: ["Red Hot Chili Peppers"], genres: ["alternative rock", "rock"] },
  { title: "Basket Case", artists: ["Green Day"], genres: ["punk rock", "alternative rock"] },
  { title: "Boulevard of Broken Dreams", artists: ["Green Day"], genres: ["alternative rock", "pop punk"] },
];

const USER04_RARE_ONLY = [
  { title: "Shell of Light", artists: ["Burial"], genres: ["ambient", "uk garage"] },
];

const USER01_HIPHOP_ONLY = [
  { title: "DNA.", artists: ["Kendrick Lamar"], genres: ["hip-hop", "rap"] },
  { title: "Alright", artists: ["Kendrick Lamar"], genres: ["hip-hop", "conscious rap"] },
  { title: "goosebumps", artists: ["Travis Scott"], genres: ["hip-hop", "trap"] },
  { title: "Antidote", artists: ["Travis Scott"], genres: ["hip-hop", "trap"] },
  { title: "Money Trees", artists: ["Kendrick Lamar", "Jay Rock"], genres: ["hip-hop", "west coast rap"] },
  { title: "No Role Modelz", artists: ["J. Cole"], genres: ["hip-hop", "conscious rap"] },
  { title: "a lot", artists: ["21 Savage"], genres: ["hip-hop", "trap"] },
  { title: "SAD!", artists: ["XXXTENTACION"], genres: ["emo rap", "hip-hop"] },
  { title: "Rockstar", artists: ["Post Malone", "21 Savage"], genres: ["hip-hop", "trap"] },
  { title: "Mask Off", artists: ["Future"], genres: ["hip-hop", "trap"] },
  { title: "XO Tour Llif3", artists: ["Lil Uzi Vert"], genres: ["hip-hop", "emo rap"] },
  { title: "Life Is Good", artists: ["Future", "Drake"], genres: ["hip-hop", "trap"] },
  { title: "WAP", artists: ["Cardi B", "Megan Thee Stallion"], genres: ["hip-hop", "rap"] },
  { title: "Super Bass", artists: ["Nicki Minaj"], genres: ["hip-hop", "pop rap"] },
  { title: "Industry Baby", artists: ["Lil Nas X", "Jack Harlow"], genres: ["hip-hop", "pop rap"] },
];

const USER05_MIXED = [
  { title: "Shape of You", artists: ["Ed Sheeran"], genres: ["pop", "dancehall"] },
  { title: "Perfect", artists: ["Ed Sheeran"], genres: ["pop", "acoustic"] },
  { title: "Thinking Out Loud", artists: ["Ed Sheeran"], genres: ["pop", "soul"] },
  { title: "Someone Like You", artists: ["Adele"], genres: ["pop", "soul"] },
  { title: "Rolling in the Deep", artists: ["Adele"], genres: ["pop", "soul"] },
  { title: "Hello", artists: ["Adele"], genres: ["pop", "soul"] },
  { title: "Uptown Funk", artists: ["Mark Ronson", "Bruno Mars"], genres: ["funk", "pop"] },
  { title: "24K Magic", artists: ["Bruno Mars"], genres: ["funk", "pop"] },
  { title: "Treasure", artists: ["Bruno Mars"], genres: ["funk", "pop"] },
  { title: "Can't Stop The Feeling!", artists: ["Justin Timberlake"], genres: ["pop", "disco"] },
  { title: "Happy", artists: ["Pharrell Williams"], genres: ["pop", "soul"] },
  { title: "Shake It Off", artists: ["Taylor Swift"], genres: ["pop", "country pop"] },
  { title: "Blank Space", artists: ["Taylor Swift"], genres: ["pop"] },
  { title: "Despacito", artists: ["Luis Fonsi", "Daddy Yankee"], genres: ["latin pop", "reggaeton"] },
  { title: "Dance Monkey", artists: ["Tones and I"], genres: ["pop", "indie pop"] },
  { title: "Bad Guy", artists: ["Billie Eilish"], genres: ["pop", "electro-pop"] },
  { title: "Lovely", artists: ["Billie Eilish", "Khalid"], genres: ["pop", "indie pop"] },
  { title: "Circles", artists: ["Post Malone"], genres: ["pop", "soft rock"] },
  { title: "Sunflower", artists: ["Post Malone"], genres: ["pop", "hip-hop"] },
  { title: "Believer", artists: ["Imagine Dragons"], genres: ["pop rock", "arena rock"] },
];

const PLATFORMS = ["spotify", "youtube", "apple"];
const REASON_START = ["playbtn", "clickrow", "trackdone", "fwdbtn", "backbtn", "appload", "playlist"];
const REASON_END = ["trackdone", "endplay", "fwdbtn", "backbtn", "logout", "unknown"];

function trackId(title, artist) {
  return `${title.toLowerCase()}|${artist.toLowerCase()}`;
}

function buildTrackCatalog() {
  return {
    "user-01": [...SHARED_HIGH, ...USER01_HIPHOP_ONLY],
    "user-02": [...SHARED_HIGH, ...USER02_INDIE_ONLY],
    "user-03": [...USER03_POP_ELECTRONIC_ONLY, ...RARE_ARTIST_TRACKS, ...USER03_EXTRA],
    "user-04": [...USER04_ROCK_ONLY, ...RARE_ARTIST_TRACKS, ...USER04_RARE_ONLY],
    "user-05": USER05_MIXED,
  };
}

function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeSocial(model, idx) {
  const person = MODEL_PEOPLE[model][idx];
  const tmpl = SOCIAL_TEMPLATES[idx];
  return {
    username: person.username,
    display_name: person.display_name,
    bio: tmpl.bio,
    birth_date: tmpl.birth_date,
    gender: tmpl.gender,
    gender_pref: tmpl.gender_pref,
    is_discoverable: idx !== 4,
    city: person.city,
    country: "TR",
    university: person.university,
    occupation: tmpl.occupation,
    profile_interests: tmpl.profile_interests,
    profile_prompts: tmpl.profile_prompts,
  };
}

function randomPlayedAt(rng, startMs, endMs, nightOwl) {
  const offset = Math.floor(rng() * (endMs - startMs));
  const d = new Date(startMs + offset);
  if (nightOwl) {
    const hours = [22, 23, 0, 1, 2, 3, 4, 5];
    d.setUTCHours(hours[Math.floor(rng() * hours.length)], Math.floor(rng() * 60), Math.floor(rng() * 60));
  }
  return d.toISOString();
}

function generatePlayEvents(rng, tracks, userKey, minEvents = 200) {
  const endMs = Date.UTC(2026, 6, 1);
  const days = 180 + Math.floor(rng() * 186);
  const startMs = endMs - days * 86400000;

  const shuffleHeavy = userKey === "user-01";
  const fullListener = userKey === "user-02";
  const nightOwl = userKey === "user-03";

  const trackIds = tracks.map((t) => trackId(t.title, t.artists[0]));
  const sharedIds = new Set(SHARED_HIGH.map((t) => trackId(t.title, t.artists[0])));
  const rareIds = new Set(RARE_ARTIST_TRACKS.map((t) => trackId(t.title, t.artists[0])));

  const weights = tracks.map((t) => {
    let w = 1;
    const g = (t.genres || []).join(" ");
    if (userKey === "user-01") {
      if (g.includes("hip-hop") || g.includes("rap")) w *= 2.5;
      if (sharedIds.has(trackId(t.title, t.artists[0]))) w *= 1.5;
    } else if (userKey === "user-02") {
      if (g.includes("indie")) w *= 2;
      if (sharedIds.has(trackId(t.title, t.artists[0]))) w *= 1.8;
    } else if (userKey === "user-03") {
      if (g.includes("electronic") || g.includes("pop")) w *= 2;
      if (rareIds.has(trackId(t.title, t.artists[0]))) w *= 0.6;
    } else if (userKey === "user-04") {
      if (g.includes("rock")) w *= 2.5;
      if (rareIds.has(trackId(t.title, t.artists[0]))) w *= 0.5;
    } else {
      w *= 0.8 + rng() * 0.6;
    }
    return w;
  });

  const count = minEvents + Math.floor(rng() * 41);
  const events = [];

  for (let i = 0; i < count; i++) {
    const totalW = weights.reduce((a, b) => a + b, 0);
    let pick = rng() * totalW;
    let idx = 0;
    for (; idx < weights.length; idx++) {
      pick -= weights[idx];
      if (pick <= 0) break;
    }
    const tid = trackIds[Math.min(idx, trackIds.length - 1)];
    const shuffle = rng() < (shuffleHeavy ? 0.85 : 0.35);
    const skipped = rng() < (fullListener ? 0.08 : 0.28);
    let msPlayed = fullListener && !skipped ? 180000 + Math.floor(rng() * 60000) : 15000 + Math.floor(rng() * 195000);
    if (skipped) msPlayed = 5000 + Math.floor(rng() * 40000);

    const platformWeights = userKey === "user-05" ? [0.4, 0.35, 0.25] : [0.55, 0.3, 0.15];
    let pw = rng();
    const platform = pw < platformWeights[0] ? PLATFORMS[0] : pw < platformWeights[0] + platformWeights[1] ? PLATFORMS[1] : PLATFORMS[2];

    events.push({
      track_id: tid,
      played_at: randomPlayedAt(rng, startMs, endMs, nightOwl),
      ms_played: msPlayed,
      shuffle,
      skipped,
      reason_start: REASON_START[Math.floor(rng() * REASON_START.length)],
      reason_end: REASON_END[Math.floor(rng() * REASON_END.length)],
      conn_country: "TR",
      platform,
    });
  }

  events.sort((a, b) => a.played_at.localeCompare(b.played_at));
  return events;
}

function overlapMap() {
  return {
    pairs: [
      {
        users: ["user-01", "user-02"],
        level: "HIGH",
        shared_track_ids: SHARED_HIGH.map((t) => trackId(t.title, t.artists[0])),
        shared_track_count: SHARED_HIGH.length,
        notes:
          "18 ortak şarkı; birebir aynı track_id. user-01 (erkek, kadın tercih) ↔ user-02 (kadın, erkek tercih) cinsiyet filtresi uyumlu.",
      },
      {
        users: ["user-02", "user-03"],
        level: "MEDIUM",
        shared_genres: ["indie pop", "electronic", "synth-pop", "indie rock"],
        shared_track_ids: [],
        shared_track_count: 0,
        notes:
          "Ortak türler (indie pop, electronic) var; şarkı listeleri kasıtlı olarak ayrık. Lorde: user-02 Ribs, user-03 Green Light.",
      },
      {
        users: ["user-03", "user-04"],
        level: "RARE",
        shared_artists: ["Burial"],
        shared_track_ids: RARE_ARTIST_TRACKS.map((t) => trackId(t.title, t.artists[0])),
        shared_track_count: RARE_ARTIST_TRACKS.length,
        notes: "Nadir dinlenen Burial parçaları her iki profilde de mevcut.",
      },
      {
        users: ["user-04", "user-05"],
        level: "LOW",
        shared_track_ids: [],
        shared_artists: [],
        shared_track_count: 0,
        notes: "Kasıtlı sıfır ortak şarkı ve sanatçı.",
      },
    ],
    gender_filter_notes: {
      "user-01": "male → female",
      "user-02": "female → male",
      "user-03": "male → any",
      "user-04": "female → female",
      "user-05": "non-binary → any",
      compatible_pairs: [
        ["user-01", "user-02"],
        ["user-03", "user-02"],
        ["user-03", "user-05"],
        ["user-04", "user-05"],
      ],
    },
  };
}

function writeJson(relPath, data) {
  const full = join(ROOT, relPath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, JSON.stringify(data, null, 2) + "\n", "utf8");
}

const catalog = buildTrackCatalog();
const stats = [];

for (const model of MODELS) {
  writeJson(`${model}/overlap-map.json`, overlapMap());
  for (let idx = 0; idx < 5; idx++) {
    const userKey = `user-0${idx + 1}`;
    const rng = mulberry32(hashSeed(`${model}-${userKey}`));
    const tracks = catalog[userKey];
    const events = generatePlayEvents(rng, tracks, userKey);
    writeJson(`${model}/${userKey}/social.json`, makeSocial(model, idx));
    writeJson(`${model}/${userKey}/tracks.json`, tracks);
    writeJson(`${model}/${userKey}/play_events.json`, events);
    stats.push({ model, user: userKey, play_events: events.length, tracks: tracks.length });
  }
}

const totalFiles = MODELS.length * (1 + 5 * 3);
const avgEvents = stats.reduce((s, x) => s + x.play_events, 0) / stats.length;
const report = {
  total_files: totalFiles,
  models: MODELS.length,
  users_per_model: 5,
  files_per_user: 3,
  avg_play_events_per_profile: Math.round(avgEvents * 10) / 10,
  min_play_events: Math.min(...stats.map((s) => s.play_events)),
  max_play_events: Math.max(...stats.map((s) => s.play_events)),
  overlap_summary: {
    "user-01_user-02": "HIGH — 18 ortak track_id",
    "user-02_user-03": "MEDIUM — ortak türler, 0 ortak şarkı",
    "user-03_user-04": "RARE — Burial (3 ortak track_id)",
    "user-04_user-05": "LOW — 0 ortak şarkı/sanatçı",
  },
  per_profile: stats,
};

writeJson("generation-report.json", report);
console.log(JSON.stringify(report, null, 2));
