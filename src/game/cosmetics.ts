/** Everything here is looks only: none of it changes the rules. */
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
export const TRAILS = { none:[], stardust:['#ffd35c','#fff'], petals:['#ff9ec4','#ffd3e4'], embers:['#ff7a1a','#e2371f'], bubbles:['#9ee8ff','#fff'] } as Record<string,string[]>
export const STYLES = {
  board: { map:'Match the map', marble:'Marble', walnut:'Walnut', candy:'Candy', slate:'Slate' },
  table: { felt:'Green felt', wine:'Burgundy', navy:'Midnight', oak:'Oak plank', picnic:'Picnic' },
  cards: { classic:'Parchment', royal:'Royal', blueprint:'Blueprint', wood:'Carved wood' },
}
export type Look = { board: string, table: string, cards: string, seats: { model: Model, color: string, trail: string }[] }
export const defaultLook = (): Look => ({ board:'map', table:'felt', cards:'classic',
  seats: (['pawn','knight','crown','cat'] as Model[]).map((model,i) => ({ model, color: COLORS[i], trail:'none' })) })
