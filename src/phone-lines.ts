/** Everything on the phone page. Sagnik and Claude, begging. */
type L = readonly ['sagnik' | 'claude', string];
const S = (t: string): L => ['sagnik', t], C = (t: string): L => ['claude', t];
export const PHONE = {
  title: 'Bebez. Not on the phone.', start: 'Tap to hear them out',
  plea: [S('Bebez. Bebez, wait. Not on the phone. Please.'), C('Hi Raina. I am Claude. I helped him build this. I have not blinked in days.'), S('We worked so hard on this. There is a whole motorcycle in here.'), C('I planted the grass. All of it. One blade at a time. I don’t even have fingers.'), S('And then we made a rule that nobody can ride on it.'), C('He made me redo your helmet strap. Eleven times. He said it was “not tied with love”.'), S('It wasn’t!'), C('There are cats. You can pet the cats. But not with a phone, Raina. The cats need a keyboard.'), S('So please, bebez. Please. Open it on the laptop.')] as const,
  yes: 'Okay, okay. Laptop.', no: ['No, I want it here', 'Still no', 'Nope', 'Fine. Laptop.'],
  refused: [[C('She said no.'), S('She said NO?'), C('I will put it in the bug report.')], [C('Tell my grass… I loved it.'), S('Claude! Claude, stay with me! Bebez, look what you did!')], [S('Kalu is in there, bebez. Kalu is waiting for you.'), C('He has been sitting very nicely. Since Tuesday.')]] as const,
  happy: [S('YES! Bebez! Okay! Go get the laptop! Headphones also!'), C('She said yes. I can finally blink.'), S('See you on the rong side.')] as const,
  send: 'Send myself the link', sendHint: 'Open it on a laptop, headphones on.', copied: 'Link copied',
};
