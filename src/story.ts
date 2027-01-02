import type { Line } from './ui';
/** Every spoken line in chapter 1 lives here, so it is easy to rewrite in your own words. */
const S = (t: string, phone = false): Line => ({ who: 'sagnik', t, phone }), R = (t: string, phone = false): Line => ({ who: 'raina', t, phone }), N = (t: string): Line => ({ who: 'note', t }), O = (name: string, t: string): Line => ({ who: 'other', name, t });
export const TEXT = {
  title: 'Rong Side Romance', chapter: ['Chapter 1', 'Rong side, bebez'], /** On the welcome page. When Hyderabad arrives, this follows the saved chapter. */ chapterName: 'Chapter 1: Kolkata', chapterDone: 'Chapter 1: Kolkata, complete',
  arriveSagnik: [S('I’m here! I’m standing right next to Mio Amore.', true), R('Mio Amore? I don’t see you.', true), S('Big purple sign. You can’t miss it.', true), R('Sagnik… I can see the purple sign.', true), R('It’s across the road. You’re on the other side.', true)],
  arriveRaina: [S('I’m here! I’m standing right next to Mio Amore.', true), R('Look across the road. The cream building, with the red letters.', true), S('…the one on the opposite side?', true), R('Yes, Sagnik. The other side.', true)],
  /** The traffic police, after a red light. One `stop`, one `ask`, then you explain yourself. */
  police: {
    stop: [O('Police', 'Ei Ronin! Side-e esho!'), O('Police', 'Dariye, dariye! Bike side-e rakho!'), O('Police', 'Ei je hero! Ektu eidike!')],
    ask: [O('Police', 'Laal mane ki?'), O('Police', 'Signal ta ki Durga Pujo-r lighting?'), O('Police', 'Eto tara kisher? Biriyani thanda hoye jacche?')],
    her: [R('I told him it was red, sir.'), O('Police', 'Didi thik bolechen. Didi-r kotha shono.'), S('Yes, sir. Every day, sir.')],
    choice: 'What do you tell him?', options: [{ h: '“It was orange.”', s: 'Confidence. Maybe.' }, { h: '“There was a cat.”', s: 'There is always a cat' }, { h: '“Sorry, sir.”', s: 'The adult option' }],
    say: [[S('It was orange, sir. Basically orange.'), O('Police', 'Amar chokh ache, bhai. Laal chhilo. Tomato-r moto laal.'), O('Police', 'Panchsho taka. Smile please.')],
      [S('There was a cat, sir. A very small cat.'), O('Police', 'Beral? Kothay beral?'), O('Police', 'Thik ache. Beral-er jonno ekbar maaf.')],
      [S('Sorry, sir. My mistake.'), O('Police', 'Sotti kotha bolle. Bhalo chhele.'), O('Police', 'Ebar chhere dilam. Porer baar challan.')]],
    bye: [O('Police', 'Jao. Aaste chalao. Helmet ta bhalo.')],
    slip: ['e-Challan', 'Red light, jumped with style', '₹500'],
  },
  fah: 'FAHHH!', afterFah: [S('Okay. Okay. I’m going around. Don’t move.', true)],
  meet: [S('…Hi.'), R('Hi. You found it.'), S('Eventually. Wait, before you get on. Come here a second.')],
  helmetPrompt: 'Hold E to tie her helmet', helmetPromptR: 'Hold E to let him tie it',
  helmetDone: [N('Click.'), S('There. Perfect fit.'), R('You could have just handed it to me, you know.'), S('Yeah. I could have.')],
  nextDay: ['The very next day', '“Fuck the rules.”'],
  dayTwo: [R('So we’re really hanging out again? Two days in a row?'), S('Is there a rule against it?'), R('Probably.'), S('Crackpot?'), R('Crackpot.')],
  order: [R('One Irish coffee, please.'), S('And for me…')], orderChoice: 'You don’t drink coffee. What’ll it be?',
  picks: [{ h: 'Virgin mojito', s: 'Looks like a cocktail. Isn’t.' }, { h: 'Just fries', s: 'To share. Allegedly.' }],
  mojito: [R('You came to a coffee place… for a mojito.'), S('A virgin mojito. I have self-respect.')], fries: [R('Those are for sharing, right?'), S('They were. You’ve eaten half of them.')],
  balcony: [N('The same table, the same balcony. It was only the second day, and it already felt like theirs.')],
  // the same evening
  /** The first ride together: one pair of earbuds, two people. */
  buds: { before: [S('Wait. One more thing before we go.'), R('Another helmet?'), S('Better.')], give: 'Hold E to give her one', take: 'Hold E to take one', after: [S('Left one’s yours. Right one’s mine.'), R('So now I have to like your songs?'), S('You can change them. I’ll only judge you a little.')], nice: '…Okay. This one’s nice.' },
  toMunshi: 'Nobody wants to go home yet. Find Munshi for cha.', toMunshiR: 'Get him to Munshi. You have the map, so it’s on you.', munshi: ['The same evening', 'Munshi Tea'],
  stall: [S('Two cha, please. One for her, one for me.'), R('Cha? Not a coffee person?'), S('Coffee and I are not on speaking terms. Cha is family.'), R('So you brought me to meet the family. On day one.'), S('…I’m going to need a second cha.')],
  yap: ['No wait, listen', 'And THEN', 'Shut up, same!', 'Okay but imagine', 'That’s so specific', 'I have a theory', 'You did NOT', 'One more thing', 'Haan, bolo bolo', 'Arre!', 'Hold on, hold on', 'Nooo, really?', 'Wait, go back', 'I KNEW it'],
  yapPrompt: 'Hold E to keep talking', closing: [N('Three rounds of cha. The last one went cold two stories ago.'), R('Is it weird that this doesn’t feel like a first date?'), S('It feels like the middle of something.'), R('…Tomorrow?'), S('Tomorrow.')],
  // seven days
  seven: ['And the day after that. And after that.', 'Seven days in a row'],
  dayThree: [R('So where are we going today?'), S('My place. It’s called Innovative.'), R('Is it?'), S('There’s nothing innovative about it.')], toFlat: 'Take her home. Past CC2, into the lanes.', toFlatR: 'His place is somewhere in these lanes. Guide him in.',
  parking: 'Someone is asleep on that rug.', kalu: [R('Who is THAT.'), S('That’s Kalu. He runs this building.'), O('Thakuma', 'O kamray na, ma. Khub bhalo chhele.'), R('Hi Kalu. Hi. Hello, sir.')], kaluPrompt: 'Hold E to play with Kalu', kaluAfter: [O('Thakuma', 'Dekho! Tomake pochhondo kore phelechhe.'), S('I live here. He has never once done that for me.'), R('He has taste.')],
  way: 'Second floor. How are we going up?', ways: [{ h: 'The lift', s: 'Slow. Small. Quiet.' }, { h: 'The stairs', s: 'Race you.' }], lift: [N('Two floors. Nobody looked at anybody.'), S('So. Lifts.'), R('Big fan.')], stairs: ['Two floors, forty seconds', '“I let you win.”'],
  home: [O('Subham', 'Oh. You must be Raina.'), O('Aman', 'The famous Raina! He cleaned the entire flat for this.'), S('I clean regularly.'), O('Subham', 'He does not.')], toRoom: 'His room: down the little corridor, on the right.', roomies: ['Bhai, headphones laga le.', 'Who finished my Maggi?', 'We can hear you two laughing, you know.', 'Ek round Valo?', 'Door bandh kar!'],
  room: [S('Okay. One round of Valorant, then we go out.'), R('You said that two rounds ago.')], aim: ['One last round', 'Click them before they click you'],
  aimHe: { good: [S('Bebez, did you see that? Tell me you saw that.'), R('Okay. That was actually good. Don’t make it a thing.')], bad: [R('You missed the one standing still.'), S('That was lag.'), R('It was not lag.')] }, aimShe: { good: [S('Since when can you aim?!'), R('Since always. You never asked.')], bad: [R('Which one is shoot?'), S('The one you’ve been pressing. At the wall.')] },
  later: ['Day four. Day five.', '“Okay, but this is the last round.”'], joke: [S('What do you call a co-operative with nothing innovative in it?'), R('Don’t.'), S('Home.'), R('…Why was that one almost sweet?')],
  // the porch
  porch: ['Most evenings', 'The porch'], naut: 'Switch on the little astronaut.', toRug: ['She’s saving you half the rug.', 'He’s saving you half the rug.'], rug: [R('You’re hogging the rug.'), S('It’s one rug. That’s not hogging. That’s sharing.'), R('My feet are outside, Motkesh.')],
  porchAsk: 'No hurry.', porchOpts: [{ h: 'Watch the dogs', s: 'They’re up to something' }, { h: 'Look at the stars', s: 'Count the planes' }, { h: 'Hum along', s: 'Off key is fine' }], dogs: [R('Is that Kalu barking?'), S('He knows you’re up here. He’s telling everyone.')], stars: [S('That one’s a plane.'), R('Let me have it, Motkesh.')], humPrompt: 'Tap Space to hum along', hum: [R('That is not how it goes.'), S('It’s how it goes now.')], porchEnd: [N('Nothing ever happened on that porch. It was the best part of every day.')],
  // the roof. The line he says is Sagnik's own.
  roof: ['One cold winter night', 'The roof'], toRoof: ['Go and sit with her.', 'Go and sit with him.'], cold: [R('It’s freezing.'), S('You wanted stars, bebez.'), R('I did. …There are so many.')], love: [S('I know that I’m drunk, but trust me. I am starting to fall in love with you.')],
  end: ['End of chapter 1', 'Right girl. Rong side.'], free: 'No plans. Just ride around with her.', freeR: 'No plans. Pick a turn and see what happens.', where: 'Where to?', wheres: [{ h: 'Biswa Bangla', s: 'The Gate, Mio Amore, Crackpot' }, { h: 'Munshi and the flat', s: 'Cha, lanes, Kalu' }],
  /** Names on the Continue button. */
  steps: { wrongSide: 'The wrong side of the road', otherSide: 'Going around again', meet: 'One half helmet', toMunshi: 'The ride to Munshi', munshi: 'Cha at Munshi', nextDay: 'The very next day', crackpot: 'The balcony at Crackpot', dayThree: 'The ride to his place', parking: 'Someone asleep on a rug', up: 'Second floor', flat: 'The flat', gaming: 'One last round', porch: 'One rug on the porch', roof: 'The rooftop', free: 'Riding around, no plans' } as Record<string, string>,
  memories: ['From the very beginning', 'Munshi, that evening', 'Fuck the rules (Crackpot)', 'Kalu, and the flat', 'One rug on the porch', 'The rooftop'],
};
