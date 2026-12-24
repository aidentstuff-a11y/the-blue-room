// Album covers. Each record's sleeve is looked up in Deezer's public catalog (Apple's as a second try) when its row scrolls into view,
// and the answer is remembered on this device. The pictures are linked, never copied. No confident match = the spine colour stays.
// Open the page with ?covers to check every record at once.
{
const KEY = 'blue-room-covers-1', norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[’'.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
let mem = {}; try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
let saver; const save = () => { clearTimeout(saver); saver = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }, 800); };
// covers found by hand for records the main catalog doesn't have, each one checked by eye
const PIN = {
 "Various Artists|The Wonderful Sounds of Christmas": "mf5b59bd1-522c-46cd-8f1b-0a710743a598",
 "Dean Martin|Holiday Cheer": "ma2d92775-ee7e-4add-80ba-05704c94490b",
 "Bill Withers|Bill Withers' Greatest Hits": "m23a34ac9-a250-481e-b059-4691d5f01fc4",
 "Bee Gees and Various Artists|Saturday Night Fever (soundtrack)": "whttps://thumb.wikimedia.org/wikipedia/en/thumb/0/0c/TheBeeGeesSaturdayNightFeveralbumcover.jpg/250px-TheBeeGeesSaturdayNightFeveralbumcover.jpg",
 "Webley Edwards|A Merry Hawaiian Christmas": "alp_hawaii-calls-a-merry-hawaiian-christmas_webley-edwards-nina-kealiiwahamanas-cho_0",
 "Walt Disney Presents|The Enchanted Tiki Room": "m92dc0053-aec3-4462-b2fe-a8dca4510db6",
 "Tchaikovsky & Rimsky-Korsakoff; Kondrashin, RCA Victor Symphony|Capriccio Italien / Capriccio Espagnol": "m7277a233-5b85-4a6d-9416-2894e1d8b277",
 "Gibson, Royal Opera House Orchestra, Covent Garden|Faust Ballet Music / Carmen Suite": "alp_carmen-suite-faust-ballet-music_georges-bizet-charles-gounod-orchestra",
 "Robert Drasnin|Voodoo III: The Exotic Sounds of Robert Drasnin": "g6120d48e-dcf0-4ee4-89bb-457ff14cfd3a",
 "Heifetz & Piatigorsky|The Heifetz-Piatigorsky Concerts: Beethoven, Haydn, Rózsa": "alp_heifetz-piatigorsky-concerts-with-leonard_jascha-heifetz-gregor-piatigorsky-leonard",
 "Shelly Manne & Jack Marshall|Sounds Unheard Of!": "whttps://thumb.wikimedia.org/wikipedia/en/thumb/5/55/Sounds_Unheard_Of%21.jpg/250px-Sounds_Unheard_Of%21.jpg",
 "Mal Waldron Sextet|Mal/2": "whttps://upload.wikimedia.org/wikipedia/en/a/a0/Mal-2.jpg",
 "Boston Symphony Orchestra, Claudio Abbado|Debussy: Nocturnes / Ravel: Daphnis et Chloe, Pavane": "md509399a-982e-498c-9467-f32b1b3f4e6e",
 "Dizzy Gillespie|Jazz Recital": "m3a21eff1-b6d7-469e-9029-dcd2e7873ea8",
 "New Symphony Orchestra of London, Alexander Gibson|Witches' Brew": "apckt-vinyl-alexander-gibson-witches-brew",
 "Ansermet, Orchestra of the Royal Opera House, Covent Garden|The Royal Ballet": "alp_the-royal-ballet-gala-performances_ernest-ansermet",
 "Sahib Shihab|Sahib Shihab and the Danish Radio Jazz Group": "m593f8d1a-724f-4741-b2ce-7229f22bc393",
 "Kenny Burrell|K. B. Blues": "m3faf950b-bc7e-4a06-9d97-51f2380c3240",
 "Lee Morgan|Leeway": "m25eb795a-5cbd-4232-8082-67dedc11d7ea",
 "Art Blakey Percussion Ensemble|Drum Suite": "whttps://thumb.wikimedia.org/wikipedia/en/thumb/d/dc/Drum_Suite.jpg/250px-Drum_Suite.jpg",
 "Charles Tolliver|Charles Tolliver and His All Stars": "m2fb1f852-81ed-4490-9fd9-341f5c502aa8",
 "Pepper Adams, Donald Byrd, Kenny Burrell, Tommy Flanagan, \"Hey\" Lewis & Paul Chambers|Motor City Scene": "https://is1-ssl.mzstatic.com/image/thumb/Music/v4/c2/c9/ae/c2c9aeaf-5521-3524-11a7-1848a77984bf/689466687224.jpg/",
 "Shoji Yokouchi Trio plus Yuri Tashiro|Greensleeves": "m9a5ad61f-2f67-4596-827c-331e02eb944a",
 "Ryo Fukui|Mellow Dream": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/09/46/de/0946de7e-3218-39e3-db75-e2817e1ba8fc/4941135450413.itmsp.jpg/",
 "Ryo Fukui|Scenery": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/13/07/89/1307897d-b463-5a49-0af9-d8d895259c84/D000000002855.jpg/",
 "Nathan Davis Sextet|Peace Treaty": "mf689f15a-9741-490a-91d6-7cfa60995e7b",
 "The Ronnell Bright Trio|The Ronnell Bright Trio": "m6535a0d6-43ad-4604-8bc7-fd4eb046961d",
 "Elmo Hope Sextet|Informal Jazz": "g3003fbcb-ca2d-4e92-9538-3c23db622bf2",
 "Tommy Flanagan|Overseas": "ga4361145-567d-4154-947a-58cdf31a529e",
 "Eric Dolphy|Outward Bound": "https://is1-ssl.mzstatic.com/image/thumb/Music128/v4/a5/6f/57/a56f5739-c4ae-ca66-ce63-09141f07307f/00888072350939.rgb.jpg/",
 "Gene Ammons|Nice an' Cool": "whttps://thumb.wikimedia.org/wikipedia/en/thumb/f/fe/Nice_an%27_Cool.jpg/250px-Nice_an%27_Cool.jpg",
 "Elvis Presley|24 Karat Hits!": "ge149f8d5-974a-3681-9a07-4f6cd1f628d2",
 "Hank Mobley|Mobley's 2nd Message": "whttps://thumb.wikimedia.org/wikipedia/en/thumb/9/9c/Mobley%27s_2nd_Message.jpg/250px-Mobley%27s_2nd_Message.jpg",
 "Hank Mobley|Mobley's Message": "whttps://thumb.wikimedia.org/wikipedia/en/thumb/6/6a/Mobley%27s_Message.jpg/250px-Mobley%27s_Message.jpg",
 "Frank Sinatra|The Voice": "m3bc20bd3-598e-4ef2-a0c2-0c35a4e2f891",
 "Helen Merrill|Helen Merrill": "g3ec00147-068d-3ae2-82cf-444f43c60c92",
 "Tennessee Ernie Ford|Country Hits... Feelin' Blue": "mdb97ad99-cf18-417c-9709-fc7732e7a484",
 "Arnett Cobb|Ballads by Cobb": "whttps://thumb.wikimedia.org/wikipedia/en/thumb/e/e7/Ballads_by_Cobb.jpg/250px-Ballads_by_Cobb.jpg",
 "Chico Freeman|Spirit Sensitive": "m8ac1c2cb-7eff-4248-8164-a2917c52415e",
 "The John Wright Trio|Nice 'n' Tasty": "whttps://thumb.wikimedia.org/wikipedia/en/thumb/c/ce/Nice_%27n%27_Tasty.jpg/250px-Nice_%27n%27_Tasty.jpg",
 "Jimmy Buffett|A1A": "mbef75c92-4b07-3212-b117-7804a476286e",
 "Bud Shank|Holiday in Brazil": "whttps://thumb.wikimedia.org/wikipedia/en/thumb/4/46/Holiday_in_Brazil.jpg/250px-Holiday_in_Brazil.jpg",
 "Various Artists|Mid-Century Sounds: Deep Cuts from the Desert": "whttps://thumb.wikimedia.org/wikipedia/en/thumb/0/02/Mid-Century_Sounds_Deep_Cuts_From_the_Desert_album_cover.jpg/250px-Mid-Century_Sounds_Deep_Cuts_From_the_Desert_album_cover.jpg",
 "Shirley Scott & Clark Terry|Soul Duo": "whttps://thumb.wikimedia.org/wikipedia/en/thumb/3/38/Soul_Duo.jpg/250px-Soul_Duo.jpg",
 "Yusef Lateef|Jazz 'Round the World": "ma8d6f594-3de3-40f7-8fe1-2f719dbc1b44",
 "J.J. Johnson|The Eminent Jay Jay Johnson, Vol. 1": "whttps://upload.wikimedia.org/wikipedia/en/c/c3/The_Eminent_J._J._Johnson_Volume_1.jpg",
 "Herbie Nichols|The Prophetic Herbie Nichols, Vol. 1 & Vol. 2": "whttps://thumb.wikimedia.org/wikipedia/en/thumb/9/9f/The_Prophetic_Herbie_Nichols_Vol_1.jpg/250px-The_Prophetic_Herbie_Nichols_Vol_1.jpg",
 "Lee Konitz|Lee Konitz Plays with the Gerry Mulligan Quartet": "whttps://thumb.wikimedia.org/wikipedia/en/thumb/4/4b/Lee_Konitz_Plays_with_the_Gerry_Mulligan_Quartet_1957.jpg/250px-Lee_Konitz_Plays_with_the_Gerry_Mulligan_Quartet_1957.jpg",
 "Gene Ammons|The Soulful Moods of Gene Ammons": "whttps://thumb.wikimedia.org/wikipedia/en/thumb/3/34/The_Soulful_Moods_of_Gene_Ammons.jpg/250px-The_Soulful_Moods_of_Gene_Ammons.jpg"
};
const NONE = new Set(["Aeolus|A Retrospective", "Art Blakey and the New Jazzmen|Live in Paris '65", "Ayako Hosokawa|A Whisper of Love", "Bud Powell|Chez Francis, Paris 1962-64", "Charlie Gabriel|Eighty Nine", "Charlie Parker|Memorial Charlie Parker", "Dean Martin|The Dean Sings", "Donald Byrd|Donald Byrd Quintet live in Paris (Brunswick 87903)", "Donald Byrd|Donald Byrd Quintet live in Paris (Brunswick 87904)", "Dvořák & Bruch; Starker, Dorati, London Symphony|Violoncello Concerto / Kol Nidrei", "Frank Sinatra|Sing and Dance with Frank Sinatra", "Gabor Szabo|The Best of Gabor Szabo", "Gary Bias|East 101", "Hidefumi Toki Quartet|Toki", "Jimmy Smith|The Champ: Live in Hermosa Beach", "John Coltrane|Chasin' the Trane: Copenhagen 1962", "Julie London|Julie London Sings Latin in a Satin Mood", "Lightnin' Hopkins|Lightnin'", "Mal Waldron Trio|Rat Now... Paris 70'", "Martin Denny|Martin Denny in Person: Recorded Live at Duke Kahanamoku's in Honolulu", "Miles Davis|Enigma", "Ron Jefferson Choir|Vous Êtes Swing", "Sidney Bechet|The Immortal Sidney Bechet", "The Rolling Stones|From the Vault: Live in Leeds 1982", "Thelonious Monk|Palo Alto: The Custodian's Mix", "Various Artists|80's 12 Inch Remixes Collected", "Various Artists|Black-Key Giants (Pumehana Records)", "Various Artists|The Sound of Jazz", "Various Artists|The Wonderful Sounds of Female Vocals"]); // searched everywhere, no trustworthy picture
const FIX = { // "artist|title": better search words, or 0 where the catalogs only have a wrong sleeve
 'Bee Gees and Various Artists|Saturday Night Fever (soundtrack)': '!Saturday Night Fever|Bee Gees', 'Ahmad Jamal|Ahmad Jamal at the Pershing': 'Ahmad Jamal But Not For Me at the Pershing',
 'Chet Baker|Chet Baker (Barclay 84017)': 0, 'Chet Baker|Chet Baker Quartet (Barclay 84009)': 0, 'Frank Sinatra|Frank Sinatra Collection': 0, "Lightnin' Hopkins|Lightnin'": "!Lightnin'|Lightnin' Hopkins", 'Miles Davis|Jack Johnson': 'Miles Davis A Tribute to Jack Johnson', 'Helen Merrill|Helen Merrill': '!Helen Merrill|Helen Merrill',
 'Respighi; Reiner, Chicago Symphony|Pines of Rome / Fountains of Rome': 'Fritz Reiner Respighi Pines of Rome', 'Richard Strauss; Reiner, Chicago Symphony|Also Sprach Zarathustra': 'Fritz Reiner Strauss Also Sprach Zarathustra', 'Rimsky-Korsakoff; Reiner, Chicago Symphony|Scheherazade': 'Fritz Reiner Scheherazade',
 'The Wailing Wailers|The Wailing Wailers': 'The Wailers The Wailing Wailers', 'Various Artists|The Sound of Jazz': 0, "Eagles|Their Greatest Hits: Volumes 1 & 2": 'Eagles Their Greatest Hits 1971-1975', 'Leroy Vinnegar Sextet|Leroy Walks!': 'Leroy Vinnegar Leroy Walks', 'Clifford Jordan Quartet|Glass Bead Games': 'Clifford Jordan Glass Bead Games',
 'Merle Haggard & Willie Nelson|Poncho & Lefty': 'Merle Haggard Willie Nelson Pancho & Lefty', 'Taj Mahal & Ry Cooder|Get on Board: The Songs of Sonny Terry & Brownie McGhee': 'Taj Mahal Ry Cooder Get On Board', 'The Rolling Stones|El Mocambo 1977': 'The Rolling Stones Live at the El Mocambo', 'The Rolling Stones|From the Vault: Live in Leeds 1982': '!Live in Leeds 1982|Rolling Stones',
 'Billy Joel|Live at Yankee Stadium, June 22 & 23, 1990': 'Billy Joel Live at Yankee Stadium', 'Bill Evans Trio|Bill Evans at Town Hall, Volume One': 'Bill Evans At Town Hall', 'Thelonious Monk|Genius of Modern Music, Volume One': 'Thelonious Monk Genius Of Modern Music', 'Bud Powell|Time Waits: The Amazing Bud Powell': 'Bud Powell Time Waits', 'Nat King Cole|Nat King Cole Sings Songs from "St. Louis Blues"': 'Nat King Cole St. Louis Blues',
 'Miles Davis & John Coltrane|The Final Tour: Paris, March 21, 1960': 'Miles Davis John Coltrane The Final Tour', "Son House|Father of Folk Blues": 'Son House Father of the Delta Blues', "Louis Armstrong|Satch Plays Fats: A Tribute to the Immortal Fats Waller": 'Louis Armstrong Satch Plays Fats', 'Walt Disney Presents|The Enchanted Tiki Room': '!Enchanted Tiki Room|', 'J.J. Johnson|The Eminent Jay Jay Johnson, Vol. 1': '!The Eminent Jay Jay Johnson Volume 1|J.J. Johnson',
 'Art Blakey & the Jazz Messengers|Meet You at the Jazz Corner of the World, Vol. 1': 'Art Blakey Meet You At The Jazz Corner Of The World', 'Art Blakey & the Jazz Messengers|Meet You at the Jazz Corner of the World, Vol. 2': 'Art Blakey Meet You At The Jazz Corner Of The World', 'Ornette Coleman|Genesis of Genius: The Contemporary Albums (box set)': 'Ornette Coleman Genesis of Genius',
 // "!title|artist" = look in MusicBrainz only
 "Martin Denny|Martin Denny in Person: Recorded Live at Duke Kahanamoku's in Honolulu": '!in Person|Martin Denny', 'Robert Drasnin|Voodoo III: The Exotic Sounds of Robert Drasnin': '!Voodoo III|Drasnin', 'Donald Byrd|Donald Byrd Quintet live in Paris (Brunswick 87903)': '!Byrd in Paris|Donald Byrd', 'Donald Byrd|Donald Byrd Quintet live in Paris (Brunswick 87904)': '!Parisian Thoroughfare|Donald Byrd',
 'Heifetz & Piatigorsky|The Heifetz-Piatigorsky Concerts: Beethoven, Haydn, Rózsa': '!Heifetz Piatigorsky Concerts|Heifetz', 'Gibson, Royal Opera House Orchestra, Covent Garden|Faust Ballet Music / Carmen Suite': '!Faust Ballet Music Carmen|Gibson', "New Symphony Orchestra of London, Alexander Gibson|Witches' Brew": "!Witches' Brew|Gibson", 'Ansermet, Orchestra of the Royal Opera House, Covent Garden|The Royal Ballet': '!Royal Ballet Gala Performances|Ansermet', 'Boston Symphony Orchestra, Claudio Abbado|Debussy: Nocturnes / Ravel: Daphnis et Chloe, Pavane': '!Nocturnes Daphnis Pavane|Abbado', 'Dvořák & Bruch; Starker, Dorati, London Symphony|Violoncello Concerto / Kol Nidrei': '!Dvorak Violoncello Concerto Kol Nidrei|Starker', 'Tchaikovsky & Rimsky-Korsakoff; Kondrashin, RCA Victor Symphony|Capriccio Italien / Capriccio Espagnol': '!Capriccio Italien Capriccio Espagnol|Kondrashin',
 'Frank Sinatra|The Voice': '!The Voice of Frank Sinatra|Frank Sinatra', 'Herbie Nichols|The Prophetic Herbie Nichols, Vol. 1 & Vol. 2': '!The Prophetic Herbie Nichols|Herbie Nichols', 'Sidney Bechet|The Immortal Sidney Bechet': '!Immortal Sidney Bechet|Bechet', 'Webley Edwards|A Merry Hawaiian Christmas': '!Merry Hawaiian Christmas|', 'Hidefumi Toki Quartet|Toki': 0, 'Art Blakey and the New Jazzmen|Live in Paris \'65': '!Live in Paris 1965|Art Blakey', 'Shelly Manne & Jack Marshall|Sounds Unheard Of!': '!Sounds Unheard Of|Shelly Manne', 'Mal Waldron Sextet|Mal/2': '!Mal 2|Mal Waldron', "Mal Waldron Trio|Rat Now... Paris 70'": '!Rat Now|Mal Waldron', 'Sahib Shihab|Sahib Shihab and the Danish Radio Jazz Group': '!Danish Radio Jazz Group|Sahib Shihab', "Yusef Lateef|Jazz 'Round the World": "!Jazz Round the World|Yusef Lateef", 'Ron Jefferson Choir|Vous Êtes Swing': '!Vous etes swing|Ron Jefferson', 'Lee Morgan|Leeway': '!Leeway|Lee Morgan', 'Jackie McLean|Destination... Out!': 'Jackie McLean Destination Out'
};
const bare = s => { const t = s.replace(/\((?!taylor)[^)]*\)|\[[^\]]*\]/gi, ' ').replace(/\s+/g, ' ').trim(); return norm(t).length > 1 ? t : s; };
const STOP = new Set('the and of a an his her with trio quartet quintet sextet orchestra band featuring feat symphony various artists original'.split(' '));
const words = s => norm(s).split(' ').filter(Boolean), nums = s => words(s).filter(w => /^(\d+|i|ii|iii|iv)$/.test(w)).map(w => ({ i: '1', ii: '2', iii: '3', iv: '4' })[w] || w).sort().join();
function score(r, title, artist) {
  const want = words(bare(r.t)), got = words(bare(title)), full = new Set([...words(title), ...words(artist)]), hit = want.filter(w => full.has(w)).length / want.length;
  const names = words(r.a).filter(w => !STOP.has(w)), have = new Set([...words(artist), ...words(title)]), who = names.length ? names.filter(w => have.has(w)).length / names.length : -1;
  if (hit < .75 || (who >= 0 && who < .3) || (who < 0 && hit < 1)) return 0;
  const known = new Set([...want, ...words(r.a), ...STOP]), extra = got.filter(w => !known.has(w)).length;
  return hit - Math.min(.4, extra * .06) - (nums(bare(r.t)) === nums(bare(title)) ? 0 : .3) + Math.max(0, who) * .1 - (/karaoke|tribute|made famous|originally performed/i.test(title + artist) ? 1 : 0);
}
let n = 0; const jsonp = (url, cb) => new Promise((ok, no) => { const f = '_cv' + n++, s = document.createElement('script'), end = () => { delete window[f]; s.remove(); clearTimeout(t); }, t = setTimeout(() => { window[f] = () => {}; s.remove(); no(); }, 12000); window[f] = d => { end(); ok(d); }; s.onerror = () => { end(); no(); }; s.src = url + '&' + cb + '=' + f; document.head.append(s); });
const wait = ms => new Promise(r => setTimeout(r, ms));
const gate = gap => { let at = 0; return async () => { const t = Math.max(Date.now(), at); at = t + gap; await wait(t - Date.now()); }; }, dz = gate(120), it = gate(3200);
async function deezer(q, tries = 0) { await dz(); const d = await jsonp('https://api.deezer.com/search/album?output=jsonp&limit=12&q=' + encodeURIComponent(q), 'callback'); if (d.error && tries < 4) { await wait(5000); return deezer(q, tries + 1); } return (d.data || []).filter(x => x.md5_image).map(x => ({ t: x.title, a: x.artist.name, p: 'd' + x.md5_image })); }
let rest = 0; // set when Apple asks for a break
async function apple(q) { if (!deep && Date.now() < rest) throw 0; await it(); const d = await jsonp('https://itunes.apple.com/search?entity=album&country=US&limit=12&term=' + encodeURIComponent(q), 'callback'); return (d.results || []).filter(x => x.artworkUrl100).map(x => ({ t: x.collectionName, a: x.artistName, g: x.primaryGenreName, p: x.artworkUrl100.replace(/\/[^/]*$/, '/') })); }
// MusicBrainz and its Cover Art Archive: slower, but good on rare pressings
const mbz = gate(1150), shows = u => new Promise(ok => { const m = new Image(); m.onload = () => ok(m.naturalWidth > 1); m.onerror = () => ok(false); m.src = u; });
async function brainz(r, fix) {
  const lucene = s => words(s).join(' AND '), [t, a] = fix ? fix.slice(1).split('|') : [bare(r.t).split(' / ')[0], words(r.a.split(/[;,]| & /)[0]).filter(w => !STOP.has(w)).join(' ')];
  await mbz(); const d = await (await fetch('https://musicbrainz.org/ws/2/release?fmt=json&limit=25&query=' + encodeURIComponent('release:(' + lucene(t) + ')' + (a && !/^various/i.test(r.a) ? ' AND artist:(' + lucene(a) + ')' : '')))).json();
  const L = (d.releases || []).map(x => ({ t: x.title, a: (x['artist-credit'] || []).map(c => c.name).join(' '), id: x.id, g: x['release-group'] && x['release-group'].id })).map(x => [fix ? 2 - Math.max(0, words(x.t).length - words(t).length) * .1 : score(r, x.t, x.a), x]).filter(x => x[0] >= .8).sort((p, q) => q[0] - p[0]).slice(0, 8), tried = new Set();
  for (const [, x] of L) for (const [k, i] of [['m', x.id], ['g', x.g]]) if (i && !tried.has(i)) { tried.add(i); if (await shows(src(k + i))) return [k + i, x.t, x.a]; }
}
const deep = location.search === '?covers', ia = gate(700);
async function archive(r, fix) { // LP transfers at the Internet Archive
  const lucene = s => words(s).filter(w => w.length > 1).join(' AND '), [t, a] = fix ? fix.slice(1).split('|') : [bare(r.t).split(' / ')[0], words(r.a.split(/[;,]| & /)[0]).filter(w => !STOP.has(w)).join(' ')];
  await ia(); const d = await (await fetch('https://archive.org/advancedsearch.php?output=json&rows=12&fl[]=identifier&fl[]=title&fl[]=creator&q=' + encodeURIComponent('mediatype:(audio) AND title:(' + lucene(t) + ')' + (a && !/^various/i.test(r.a) ? ' AND (creator:(' + lucene(a) + ') OR title:(' + lucene(a) + '))' : '')))).json();
  const L = d.response.docs.map(x => ({ t: '' + x.title, a: [].concat(x.creator || '').join(' '), id: x.identifier })).map(x => [fix ? 2 - Math.max(0, words(x.t).length - words(t).length) * .05 : score(r, x.t, x.a), x]).filter(x => x[0] >= .8).sort((p, q) => q[0] - p[0]).slice(0, 5);
  for (const [, x] of L) if (await shows(src('a' + x.id))) return ['a' + x.id, x.t, x.a];
}
async function wiki(r, fix) { // small cover pictures on Wikipedia's album pages
  const [t, a] = fix ? fix.slice(1).split('|') : [bare(r.t).split(' / ')[0], r.a]; await ia();
  const d = await (await fetch('https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=6&prop=pageimages&piprop=thumbnail&pithumbsize=250&pilicense=any&gsrsearch=' + encodeURIComponent(t + ' ' + a + ' album'))).json();
  const want = words(t).filter(w => !STOP.has(w) || words(t).length < 3), L = Object.values((d.query || {}).pages || {}).filter(p => p.thumbnail).sort((p, q) => p.index - q.index).filter(p => { const got = words(p.title.replace(/\([^)]*\)/g, '')); return want.filter(w => got.includes(w)).length / want.length >= .75 && got.length <= words(t).length + 3 && (norm(p.title) !== norm(r.a) || /album|soundtrack/.test(p.title)); }).sort((p, q) => words(p.title).length - words(q.title).length);
  if (L[0]) return ['w' + L[0].thumbnail.source, L[0].title, 'Wikipedia'];
}
async function look(r) { let shy = 0; // -> [picture, matched title, matched artist], or -2 for none
  const fix = FIX[r.a + '|' + r.t]; if (fix === 0 || (/visible/.test(r.t) && !fix)) return -2; if (fix && fix[0] === '!') return await brainz(r, fix) || (deep && (await wiki(r, fix).catch(() => 0) || await archive(r, fix).catch(() => 0))) || -2;
  const a = /^various/i.test(r.a) ? '' : r.a.split(/[;,]| & | with | and (?=the |his )| featuring | plus /i)[0].trim(), t = bare(r.t).split(' / ')[0];
  const near = x => words(r.a).some(w => w.length > 2 && !STOP.has(w) && words(x.a + ' ' + x.t).includes(w)) ? 2 : 0;
  const best = L => L.map(x => [fix ? near(x) : score(r, x.t, x.a), x]).filter(x => x[0] >= .8).sort((p, q) => q[0] - p[0])[0];
  let w; for (const [f, q] of fix ? [[deezer, fix], [apple, fix]] : [[deezer, (a + ' ' + t).trim()], ...(a ? [[deezer, 'artist:"' + a + '" album:"' + t + '"']] : []), [apple, (a + ' ' + t).trim()]]) { let L; try { L = await f(q); } catch (e) { if (f === deezer) throw e; if (deep && !r.held) { r.held = 1; await wait(65000); return look(r); } rest = Date.now() + 60000; shy = 1; continue; } const b = best(L); if (b && (!w || b[0] > w[0])) w = b; if (w && w[0] >= .95) break; }
  if (!w) { w = await brainz(r) || (deep && (await wiki(r).catch(() => 0) || await archive(r).catch(() => 0))); if (w) return w; if (shy) return null; return -2; } return w ? [w[1].p, w[1].t, w[1].a] : 0; // null = ask again another time
}
const src = (p, s) => p[0] === 'w' ? p.slice(1) : p[0] === 'a' ? 'https://archive.org/services/img/' + p.slice(1) : p[0] === 'm' || p[0] === 'g' ? 'https://coverartarchive.org/release' + (p[0] === 'g' ? '-group' : '') + '/' + p.slice(1) + '/front-250' : p[0] === 'd' ? 'https://cdn-images.dzcdn.net/images/cover/' + p.slice(1) + '/' + s + 'x' + s + '-000000-80-0-0.jpg' : p + s + 'x' + s + 'bb.jpg';
const id = r => r.a + '|' + r.t, memo = r => { const f = FIX[id(r)]; return id(r) + (f === undefined ? '' : '#' + f); }, busy = {};
const find = r => { if (r.p) return Promise.resolve([r.p, r.t, 'chosen']); const k = memo(r); if (PIN[id(r)]) return Promise.resolve([PIN[id(r)], r.t, 'pinned']); if (NONE.has(id(r))) return Promise.resolve(-2); if (mem[k] && !(deep && mem[k] === -2)) return Promise.resolve(mem[k]); return busy[k] || (busy[k] = look(r).then(v => { if (v !== null) { mem[k] = v; save(); } return v; }).finally(() => delete busy[k])); };
let off = 0, live = 0; const line = [];
function pump() { while (live < 6 && line.length) { const [box, r] = line.pop(); if (!box.isConnected || Date.now() < off) continue; live++; find(r).then(v => paint(box, v), () => { off = Date.now() + 60000; }).finally(() => { live--; pump(); }); } }
function paint(box, v) { if (!v || v === -2 || box.firstChild) return; const m = new Image(); m.alt = ''; m.decoding = 'async'; m.onload = () => m.className = 'in'; m.onerror = () => m.remove(); m.src = src(v[0], 120); box.append(m); }
const eye = new IntersectionObserver(L => { for (const e of L) if (e.isIntersecting) { eye.unobserve(e.target); line.push([e.target, e.target.rec]); } pump(); }, { rootMargin: '300px' });
window.SLEEVE = (box, r) => { // the larger cover on a record's card; the box stays hidden if there is no picture
  const k = r.oid + '|' + r.seen; if (box.dataset.k === k) return; box.dataset.k = k; box.replaceChildren(); box.style.background = r.c; box.hidden = false; const mine = () => box.dataset.k === k, gone = () => { if (mine()) box.hidden = true; };
  find(r).then(v => { if (!mine()) return; if (!v || v === -2) return gone(); const add = (s, last) => { const m = new Image(); m.alt = last ? 'Cover of ' + r.t : ''; m.onload = () => { if (mine()) { box.append(m); m.offsetWidth; m.className = 'in'; } }; m.onerror = () => { if (last && !box.firstChild) gone(); }; m.src = src(v[0], s); }; add(120); add(300, 1); }, gone);
};
window.ART = r => find(r).then(v => v && v !== -2 ? src(v[0], 500) : null).catch(() => null); // address of the cover shown on the stand
window.ALBUMS = async q => { // album search for the "Add a record" form
  const [d, a] = (await Promise.allSettled([deezer(q), apple(q)])).map(x => x.value || []), out = [], at = {}; if (!d.length && !a.length) return [];
  for (const x of [...d.slice(0, 6), ...a.slice(0, 6), ...d.slice(6), ...a.slice(6)]) { const t = x.t.replace(/ - (Single|EP)$/, ''), k = norm(bare(t) + ' ' + x.a); if (at[k]) { at[k].g = at[k].g || x.g; continue; } out.push(at[k] = { t, a: x.a, g: x.g, p: x.p, src: src(x.p, 120) }); } return out.slice(0, 8);
};
window.COVER = (box, r) => { box.rec = r; eye.observe(box); };
if (location.search === '?covers') addEventListener('load', async () => { // checking page
  const R = window.RECORDS, p = document.createElement('pre'); document.body.replaceChildren(p); document.body.style.cssText = 'display:block;overflow:auto;padding:12px;font:13px monospace'; const seen = new Set(), L = R.filter(r => !seen.has(id(r)) && seen.add(id(r))), miss = [], odd = [], rare = []; let i = 0, ok = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (i < L.length) { const k = i++, r = L[k]; try { const v = await find(r); if (!v || v === -2) miss.push((v === null ? 'LATER ' : '') + id(r)); else { ok++; if (v[0][0] !== 'd') rare.push([r, v]); else if (FIX[id(r)] || norm(bare(v[1])) !== norm(bare(r.t))) odd.push(id(r) + '  >>  ' + v[2] + '|' + v[1]); } } catch (e) { miss.push('ERR ' + id(r)); } if (k % 20 === 0) p.textContent = k + ' of ' + L.length; } }));
  p.textContent = 'DONE ' + ok + ' found, ' + miss.length + ' missing\n\nMISSING\n' + miss.sort().join('\n') + '\n\nTITLE DIFFERS\n' + odd.sort().join('\n') + '\n\nRARE\n' + rare.map(([r, v]) => id(r) + '  >>  ' + v[2] + '|' + v[1] + ' [' + v[0] + ']').join('\n');
  if (rare.length) { const w = document.createElement('div'); w.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px'; for (const [r, v] of rare) { const f = document.createElement('div'), m = new Image(); f.style.width = '118px'; m.width = m.height = 118; m.src = src(v[0], 118); f.append(m, r.a.slice(0, 16) + ': ' + r.t.slice(0, 24)); w.append(f); } document.body.prepend(w); }
});
}
