import type { Line } from './ui';
/**
 * The hidden notes, written from Sagnik to Raina.
 * PLACEHOLDERS: Claude wrote these from what Sagnik told it. Sagnik should rewrite every one in their own words.
 * After changing a line, run `npm run voices` so the spoken version matches.
 */
export interface Note { id: string; where: 'gate' | 'munshi' | 'room' | 'parking' | 'roof'; /** metres; for the last three it is the flat's own floor plan */ at: [number, number]; hint: string; t: string }
export const NOTES: Note[] = [
  { id: 'n1', where: 'gate', at: [-48, 285], hint: 'Outside a purple shop', t: 'If you found this one, you are on the wrong side of the road. So was I.' },
  { id: 'n2', where: 'gate', at: [-128, 385], hint: 'Where you waited', t: 'This is where you waited while I went all the way around again. Thank you for not leaving.' },
  { id: 'n3', where: 'gate', at: [-2, 72], hint: 'Under the big ring', t: 'How to find Biswa Bangla: look up. It is the giant ring in the sky. I know. I know.' },
  { id: 'n4', where: 'gate', at: [-405, 864], hint: 'On the way to Crackpot', t: 'The very next day. You said “fuck the rules”, and I have never agreed with anything faster.' },
  { id: 'n5', where: 'gate', at: [200, -100], hint: 'A road we never took', t: 'We never came down this road. You found it, so it is yours now. Give it a good name.' },
  { id: 'n6', where: 'munshi', at: [492, -84], hint: 'Near two cups of cha', t: 'We talked until this place closed. The shop ran out of evening before we ran out of things to say.' },
  { id: 'n7', where: 'munshi', at: [672, 468], hint: 'On the way to Munshi', t: 'Helmet check. Is it tied properly? Come here, let me see. I just like doing it.' },
  { id: 'n8', where: 'munshi', at: [-683, 285], hint: 'In the lanes near my place', t: 'The building is called Innovative. I have lived in it. Nothing is.' },
  { id: 'n9', where: 'munshi', at: [100, 100], hint: 'Somewhere you had no reason to go', t: 'You are completely lost, aren’t you? Good. More time with you.' },
  { id: 'n10', where: 'parking', at: [-5.6, -8.2], hint: 'Kalu is guarding one', t: 'Kalu guards this one. If you are reading it, he let you through. He does not do that for everybody.' },
  { id: 'n11', where: 'room', at: [-1.0, -6.45], hint: 'Somewhere in the flat', t: 'One rug, two people, and dogs shouting at nothing. I would trade most places for that porch.' },
  { id: 'n12', where: 'roof', at: [3.4, -8.6], hint: 'As high as it goes', t: 'You don’t have to say anything up here. We didn’t.' },
];
/** Unlocked once all twelve are found. This is the one to spend time on, Sagnik. */
export const LAST = { hint: 'Find all twelve, and there is one more', t: 'Bebez. You found every single one. I went to the wrong side of the road once, and I still ended up in the right place. Seven days in a row was not enough. Open the album. Look how many of them are us.' };
const S = (t: string): Line => ({ who: 'sagnik', t }), R = (t: string): Line => ({ who: 'raina', t });
/** What they talk about under the plastic sheet. Two take turns, plus a cat. */
export const RAIN: Line[][] = [
  [R('It was sunny. Two minutes ago it was SUNNY.'), S('Kolkata heard you say that.'), R('My hair, Motkesh.'), S('Looks good.'), R('It looks like Kalu.'), S('Kalu looks good.')],
  [S('Five minutes. It’ll stop.'), R('That’s what you say about Valorant.'), S('And does it stop?'), R('It does not stop.')],
  [R('Whose plastic sheet is this?'), S('Ours now.'), R('There’s already someone sitting here.'), S('Then we’re guests. Say hello to the owner.'), R('Hello, sir. Lovely place.')],
  [R('And if it doesn’t stop?'), S('Then we live here now, bebez.'), R('With the cat?'), S('The cat’s name is on the lease.'), R('…Okay. I’m fine with that.')],
];
/** What gets said over a cigarette. PLACEHOLDERS, like everything else said in this game: put your own in. */
export const SMOKE: { both: Line[][]; solo: Line[][] } = {
  both: [
    [S('Mint. Again.'), R('It’s fresh.'), S('It’s a cigarette, bebez.'), R('It’s a FRESH cigarette.')],
    [R('Yours smells like a burnt tyre.'), S('Yours smells like toothpaste.'), R('So mine wins.')],
    [R('One. We said one.'), S('This is one.'), R('This is one EACH.'), S('Maths was not part of the deal.')],
    [S('We should quit.'), R('We should.'), S('Tomorrow?'), R('You said that yesterday, Motkesh.')],
    [R('If my jacket smells, it was you.'), S('It was both of us.'), R('It was YOU.')],
  ],
  solo: [[S('One. Then I go and find her.')], [S('She’s going to smell this on me.'), S('Worth it. No. Not worth it. Okay, a little.')]],
};
