export type Demo = 'born'|'cards'|'maps'|'deck'|'chaos'|'super'|'cinema'|'wardrobe'|'tension'|'beyond'|'table'|'phones'|'home'|'book'
export type Entry = { v: string, date: string, title: string, tier: 'milestone'|'update'|'patch', notes: string[], line?: string, demo?: Demo, phases?: [string,string][] }
/** X.0 is a milestone (the game becomes something new), X.Y an update, X.Y.Z a patch. */
export const LOG: Entry[] = [
  { v:'2.2', date:'29 Dec 2026', tier:'update', title:'The Scrapbook', demo:'book', line:'Our history, pasted in properly.', notes:['A new update log with live demos','Milestones, updates and patches are told apart'] },
  { v:'2.1', date:'29 Dec 2026', tier:'update', title:'Back to the Table', demo:'home', line:'Traversal is a tabletop game.', notes:['Beyond retired for good','A far lighter, faster download'] },
  { v:'2.0.1', date:'29 Dec 2026', tier:'patch', title:'Phones on Fire', notes:['Card scenes, dice, jackpots and knockouts on phones','Shaking, foil-shining, candlelit screens'] },
  { v:'2.0', date:'27 Dec 2026', tier:'milestone', title:'The Full Table', demo:'table', line:'Everyone gets a hand. Literally.', notes:['Multiplayer: one big board, a phone for every player','A new home screen for every way to play','One engine shared by every mode'],
    phases:[['1','Every move becomes a message'],['2','Lobby and QR codes'],['3','Phones become hands'],['4','The full game on the big screen'],['5','Survives refreshes and dropouts']] },
  { v:'1.9', date:'26 Dec 2026', tier:'update', title:'The Beyond Experiment', demo:'beyond', line:'We went 3D. We came home.', notes:['A full 3D version with sculpted pawns','Retired in 2.1'] },
  { v:'1.8.1', date:'26 Dec 2026', tier:'patch', title:'Turn Banner Fix', notes:['Removed the black bar covering your hand'] },
  { v:'1.8', date:'26 Dec 2026', tier:'update', title:'Rising Stakes', demo:'tension', line:'The longer it goes, the louder it gets.', notes:['Tension that builds through the match','A far grander Final Destiny','The highlight reel'] },
  { v:'1.7', date:'26 Dec 2026', tier:'update', title:'The Wardrobe', demo:'wardrobe', line:'Look good while falling.', notes:['Eight pawn models, eight colours and trails','Board, table and card styles','Dev mode'] },
  { v:'1.6', date:'26 Dec 2026', tier:'update', title:'Big Personality', demo:'cinema', line:'Every power card gets its moment.', notes:['Unique scenes and sounds for all ten power cards'] },
  { v:'1.5.2', date:'25 Dec 2026', tier:'patch', title:'Back to Cozy', notes:['Neon and tilted-board experiments removed'] },
  { v:'1.5.1', date:'25 Dec 2026', tier:'patch', title:'Holiday Polish', notes:['Special card art','Drag, long-press and phone layout fixes'] },
  { v:'1.5', date:'25 Dec 2026', tier:'update', title:'Supercards', demo:'super', line:'Six ways to ruin a friendship.', notes:['Six Supercards and the Super meter','A 15×15 board','Revenge and ghost revival'] },
  { v:'1.4', date:'24 Dec 2026', tier:'update', title:'Chaos Rising', demo:'chaos', line:'Spin it.', notes:['Combos, sudden death and mystery crates','Ghost traps and the jackpot wheel'] },
  { v:'1.3', date:'24 Dec 2026', tier:'update', title:'Deck Overhaul', demo:'deck', line:'Ten new tricks.', notes:['Ten new cards and four rarity tiers','The backpack is gone'] },
  { v:'1.2', date:'24 Dec 2026', tier:'update', title:'New Horizons', demo:'maps', line:'New floors to fall through.', notes:['Frozen Lake, Ember Forge and Wild maps','Victory podium'] },
  { v:'1.1', date:'23 Dec 2026', tier:'update', title:'Rebuilt From the Ground Up', demo:'cards', line:'Now with real cards.', notes:['Rewritten in Svelte and TypeScript','Real cards, dice, sounds and animated pawns'] },
  { v:'1.0.1', date:'23 Dec 2026', tier:'patch', title:'First Fixes', notes:['Special cards dealt at random','Final Destiny no longer hides'] },
  { v:'1.0', date:'23 Dec 2026', tier:'milestone', title:'Out of the Box', demo:'born', line:'A handmade board game comes alive.', notes:['Traversal goes digital for 2–4 players','Crumbling tiles, jump spaces, swap blocks and two special cards'] },
]
export const VERSION = LOG[0].v
