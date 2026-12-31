/** Looks only: nothing here changes a rule. */
export const MODELS = {
  pawn:'M12 2a6 6 0 110 12 6 6 0 010-12M9 13h6l1 9q5 2 5 6H3q0-4 5-6z',
  knight:'M5 28q0-4 4-5c0-6 6-7 5-11l-7 3-3-4 9-9V0l4 4c6 3 6 12 1 19q4 1 4 5z',
  crown:'M3 8l5 5 4-9 4 9 5-5-3 14q4 2 4 6H2q0-4 4-6z',
  cat:'M5 2l5 5h4l5-5v11q0 5-4 7 6 2 6 8H3q0-6 6-8-4-2-4-7z',
  ghost:'M4 28V13C4-2 20-2 20 13v15l-3-3-2.5 3-2.5-3-2.5 3L7 25z',
  rocket:'M12 0c6 5 6 14 4 20l5 6v3l-6-3H9l-6 3v-3l5-6C6 14 6 5 12 0z',
  mushroom:'M2 14C2-2 22-2 22 14h-7v8q5 2 5 6H4q0-4 5-6v-8z',
  tower:'M5 2h3v3h3V2h2v3h3V2h3v8l-3 2v10q4 2 5 6H3q1-4 5-6V12l-3-2z',
}
export type Model = keyof typeof MODELS
export const COLORS = ['#c0392b','#2867a8','#b77905','#6b3f8f','#2f8a57','#d1568f','#14808a','#4a4440']
/** Hats sit on top of the pawn: [path, colour]. */
export const HATS: Record<string,[string,string]> = {
  none:['',''], tophat:['M7 2v-7h10v7h3v2H4V2z','#22170f'], royal:['M6 3L5-5l4 4 3-6 3 6 4-4-1 8z','#ffd35c'], wizard:['M12-10L18 3q-6 2-12 0zM3 3q9 4 18 0v2q-9 4-18 0z','#5a3d9a'],
  party:['M12-8l5 11H7zM12-11a2 2 0 110 4 2 2 0 010-4','#e2604a'], halo:['M12-6c10 0 10 5 0 5s-10-5 0-5m0 1.500c-6 0-6 2 0 2s6-2 0-2','#ffe58a'], bloom:['M9-1a3 3 0 116 0 3 3 0 112 5 3 3 0 11-5 2 3 3 0 11-5-2 3 3 0 112-5','#ff9ec4'], viking:['M6 4q6-9 12 0zM6 3Q0 1 2-6q1 5 6 6zM18 3q6-2 4-9-1 5-6 6z','#cfd4d8'],
}
export const FACES: Record<string,string> = {
  none:'', happy:'M8 7q1.500-2 3 0M13 7q1.500-2 3 0M9 10q3 3 6 0', fierce:'M7 5l4 2M17 5l-4 2M9.500 8v.100M14.500 8v.100M9 11h6', sleepy:'M8 8h3M13 8h3M11 11h2',
  wink:'M8 7.500h3M14.500 6.500v2M9 10q3 3 6 0', shock:'M9 7v.100M15 7v.100M12 10a1.500 1.500 0 110 3 1.500 1.500 0 010-3', monocle:'M9 7v.100M15 4.500a3 3 0 110 6 3 3 0 010-6M18 9l1 6M9 11h5',
}
export const PATTERNS: Record<string,string> = { solid:'', stripes:'M-2 6l30-12M-2 14l30-12M-2 22l30-12M-2 30l30-12M-2 38l30-12', bands:'M0 16h24M0 23h24', dots:'M7 5h.100M16 9h.100M9 17h.100M14 22h.100M7 26h.100M17 27h.100', split:'M18 -4v40' }
export const TRAILS = { none:[], stardust:['#ffd35c','#fff'], petals:['#ff9ec4','#ffd3e4'], embers:['#ff7a1a','#e2371f'], bubbles:['#9ee8ff','#fff'], leaves:['#7fae4a','#d9a23c'], ink:['#2a1b12','#6b3f8f'] } as Record<string,string[]>
export const LANDINGS = { none:[], dust:['#cbb89a','#8a6a48'], sparkle:['#ffd35c','#fff1b0'], splash:['#6db6ff','#e3f4ff'], hearts:['#ff6b8a','#ffc2d1'] } as Record<string,string[]>
export const PARTIES = { confetti:'Confetti', gold:'Gold rain', petals:'Petal storm', fireworks:'Fireworks' }
export const STYLES = {
  board: { map:'Match the map', marble:'Marble hall', walnut:'Old walnut', candy:'Candy shop', slate:'Chalk slate' },
  table: { felt:'Candlelit felt', wine:'Rose parlour', navy:'Firefly night', oak:'Autumn porch', picnic:'Summer picnic' },
  cards: { classic:'Parchment', royal:'Royal court', blueprint:'Blueprint', wood:'Carved wood' },
  back: { plum:'Plum weave', compass:'Compass', tiles:'Falling tiles', crown:'Gilded' },
}
export type SeatLook = { model: Model, color: string, trail: string, hat: string, face: string, pattern: string, landing: string }
export type Look = { board: string, table: string, cards: string, back: string, party: string, seats: SeatLook[] }
export const defaultLook = (): Look => ({ board:'map', table:'felt', cards:'classic', back:'plum', party:'confetti',
  seats: (['pawn','knight','crown','cat'] as Model[]).map((model,i) => ({ model, color: COLORS[i], trail:'none', hat:'none', face:'none', pattern:'solid', landing:'dust' })) })
