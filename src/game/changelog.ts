export type Demo = 'born'|'cards'|'maps'|'deck'|'chaos'|'super'|'cinema'|'wardrobe'|'tension'|'beyond'|'table'|'phones'|'home'|'book'
export type Entry = { v: string, date: string, title: string, tier: 'milestone'|'update'|'patch', notes: string[], line?: string, demo?: Demo, phases?: [string,string][], era?: Era }
export type Era = 'box'|'table'|'magic'|'beyond'|'hands'|'scrap'
/** Each chapter of the history keeps the look it had at the time. */
export const ERAS: Record<Era,[string,string]> = { scrap:['The Scrapbook Years','Looking back, and forward'], hands:['The Full Table','Phones, QR codes and a lot of shouting'], beyond:['Beyond','Obsidian, gold and a third dimension'], magic:['Spellbook & Cinema','Supercards, wheels and spectacle'], table:['The Tabletop','Wood, felt and real cards'], box:['The Cardboard Days','Where every piece was made by hand'] }
/** X.0 is a milestone (the game becomes something new), X.Y an update, X.Y.Z a patch. */
export const LOG: Entry[] = [
  { era:'scrap', v:'2.3.1', date:'30 Dec 2026', tier:'patch', title:'Calm Down', notes:['After game night: a rebuilt phone screen that never scrolls','Tension effects and most particles removed'] },
  { era:'scrap', v:'2.3', date:'29 Dec 2026', tier:'update', title:'Dress-Up & Handbook', demo:'wardrobe', line:'Hats. Finally.', notes:['A new wardrobe with hats, faces, paint jobs and effects','An illustrated How to Play','Time capsules in the scrapbook','Locked developer tools'] },
  { era:'scrap', v:'2.2', date:'29 Dec 2026', tier:'update', title:'The Scrapbook', demo:'book', line:'Our history, pasted in properly.', notes:['A new update log with live demos','Milestones, updates and patches are told apart'] },
  { era:'scrap', v:'2.1', date:'29 Dec 2026', tier:'update', title:'Back to the Table', demo:'home', line:'Traversal is a tabletop game.', notes:['Beyond retired for good','A far lighter, faster download'] },
  { era:'hands', v:'2.0.1', date:'29 Dec 2026', tier:'patch', title:'Phones on Fire', notes:['Card scenes, dice, jackpots and knockouts on phones','Shaking, foil-shining, candlelit screens'] },
  { era:'hands', v:'2.0', date:'27 Dec 2026', tier:'milestone', title:'The Full Table', demo:'table', line:'Everyone gets a hand. Literally.', notes:['A new home screen for every way to play','One engine shared by every mode'],
    phases:[['Opening the table','Every move becomes a message; lobby and QR codes'],['Phones as hands','Your cards, your screen, your secrets'],['One engine, one table','The big screen becomes the full game'],['The full table','Survives refreshes; absent players skipped or replaced']] },
  { era:'beyond', v:'1.9', date:'26 Dec 2026', tier:'update', title:'The Beyond Experiment', demo:'beyond', line:'We went 3D. We came home.', notes:['Retired in 2.1, remembered here'],
    phases:[['Beyond','The same rules on a 3D board'],['Cataclysm','Power cards in 3D and a world that unravels'],['Alive','Sculpted pawns, coin showers and a real die']] },
  { era:'magic', v:'1.8.1', date:'26 Dec 2026', tier:'patch', title:'Turn Banner Fix', notes:['Removed the black bar covering your hand'] },
  { era:'magic', v:'1.8', date:'26 Dec 2026', tier:'update', title:'Rising Stakes', demo:'tension', line:'The longer it goes, the louder it gets.', notes:['Tension that builds through the match','A far grander Final Destiny','The highlight reel'] },
  { era:'magic', v:'1.7', date:'26 Dec 2026', tier:'update', title:'The Wardrobe', demo:'wardrobe', line:'Look good while falling.', notes:['Eight pawn models, eight colours and trails','Board, table and card styles','Dev mode'] },
  { era:'magic', v:'1.6', date:'26 Dec 2026', tier:'update', title:'Big Personality', demo:'cinema', line:'Every power card gets its moment.', notes:['Unique scenes and sounds for all ten power cards'] },
  { era:'magic', v:'1.5.2', date:'25 Dec 2026', tier:'patch', title:'Back to Cozy', notes:['Neon and tilted-board experiments removed'] },
  { era:'magic', v:'1.5.1', date:'25 Dec 2026', tier:'patch', title:'Holiday Polish', notes:['Special card art','Drag, long-press and phone layout fixes'] },
  { era:'magic', v:'1.5', date:'25 Dec 2026', tier:'update', title:'Supercards', demo:'super', line:'Six ways to ruin a friendship.', notes:['Six Supercards and the Super meter','A 15×15 board','Revenge and ghost revival'] },
  { era:'table', v:'1.4', date:'24 Dec 2026', tier:'update', title:'Chaos Rising', demo:'chaos', line:'Spin it.', notes:['Combos, sudden death and mystery crates','Ghost traps and the jackpot wheel'] },
  { era:'table', v:'1.3', date:'24 Dec 2026', tier:'update', title:'Deck Overhaul', demo:'deck', line:'Ten new tricks.', notes:['Ten new cards and four rarity tiers','The backpack is gone'] },
  { era:'table', v:'1.2', date:'24 Dec 2026', tier:'update', title:'New Horizons', demo:'maps', line:'New floors to fall through.', notes:['Frozen Lake, Ember Forge and Wild maps','Victory podium'] },
  { era:'table', v:'1.1', date:'23 Dec 2026', tier:'update', title:'Rebuilt From the Ground Up', demo:'cards', line:'Now with real cards.', notes:['Rewritten in Svelte and TypeScript','Real cards, dice, sounds and animated pawns'] },
  { era:'box', v:'1.0.1', date:'23 Dec 2026', tier:'patch', title:'First Fixes', notes:['Special cards dealt at random','Final Destiny no longer hides'] },
  { era:'box', v:'1.0', date:'23 Dec 2026', tier:'milestone', title:'Out of the Box', demo:'born', line:'A handmade board game comes alive.', notes:['Traversal goes digital for 2–4 players','Crumbling tiles, jump spaces, swap blocks and two special cards'] },
]
export const VERSION = LOG[0].v
