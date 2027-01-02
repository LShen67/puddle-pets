// Everything that is said, in one place. Run `node tools/lines.mjs` after a change: it writes voice/lines.json, from which
// tools/voice.py makes the recordings. "n" is the storyteller, "p" the pet (the same voice, a little higher).
import { writeFileSync } from 'node:fs';
import { ALL } from '../letters.js';

const N = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const Cap = (s) => s[0].toUpperCase() + s.slice(1);
const out = {};
const n = (id, t) => { out[id] = { t, v: 'n' }; };
const p = (id, t) => { out[id] = { t, v: 'p' }; };

for (let i = 1; i <= 20; i += 1) n(`n${i}`, `${Cap(N[i])}.`);
for (let i = 1; i <= 10; i += 1) n(`is${i}`, `That's ${N[i]}.`);
for (let i = 1; i <= 10; i += 1) n(`find${i}`, `Can you find number ${N[i]}?`);
for (let a = 1; a <= 9; a += 1) for (let b = 1; a + b <= 10; b += 1) n(`f${a}_${b}`, `${Cap(N[a])} and ${N[b]} makes ${N[a + b]}!`);
for (let a = 1; a <= 9; a += 1) {
  const one = a === 1;
  n(`puddle${a}`, `${Cap(N[a])} ${one ? 'friend wants' : 'friends want'} to jump in!`);
  n(`bus${a}`, `${Cap(N[a])} ${one ? 'friend is' : 'friends are'} waiting for the bus.`);
  n(`apples${a}`, `Let's pick ${N[a]} red ${one ? 'apple' : 'apples'}.`);
  n(`rocket${a}`, `The rocket needs ${N[a]} yellow ${one ? 'star' : 'stars'}.`);
  n(`more${a}`, `Here ${one ? 'comes' : 'come'} ${N[a]} more!`);
  n(`green${a}`, `Now pick ${N[a]} green ${one ? 'apple' : 'apples'}.`);
  n(`pink${a}`, `And ${N[a]} pink ${one ? 'star' : 'stars'}!`);
  n(`need${a}`, `You need ${N[a]} more ${one ? 'coin' : 'coins'}.`);
}
// taking away: first so many are there, then some leave, and how many are left?
for (let a = 2; a <= 10; a += 1) {
  n(`in.puddle${a}`, `${Cap(N[a])} friends are in the puddle.`);
  n(`in.bus${a}`, `${Cap(N[a])} friends are on the bus.`);
  n(`in.apples${a}`, `There are ${N[a]} apples in the box.`);
  n(`in.rocket${a}`, `There are ${N[a]} stars in the rocket.`);
  for (let b = 1; b < a; b += 1) n(`t${a}_${b}`, `${Cap(N[a])} take away ${N[b]} leaves ${N[a - b]}!`);
}
for (let b = 1; b <= 9; b += 1) {
  const one = b === 1;
  n(`go.puddle${b}`, `${Cap(N[b])} ${one ? 'wants' : 'want'} to go home. Tap ${N[b]} ${one ? 'friend' : 'friends'}!`);
  n(`go.bus${b}`, `${Cap(N[b])} ${one ? 'wants' : 'want'} to get off. Tap ${N[b]} ${one ? 'friend' : 'friends'}!`);
  n(`go.rocket${b}`, `${Cap(N[b])} ${one ? 'wants' : 'want'} to fly away. Tap ${N[b]} ${one ? 'star' : 'stars'}!`);
  p(`go.apples${b}`, `I'm hungry! Can I have ${N[b]} ${one ? 'apple' : 'apples'}?`);
}
n('left.friends', 'How many friends are left?');
n('left.apples', 'How many apples are left?');
n('left.stars', 'How many stars are left?');
n('q.puddle', 'How many friends are in the puddle?');
n('q.bus', 'How many friends are on the bus?');
n('q.apples', 'How many apples are in the box?');
n('q.rocket', 'How many stars are in the rocket?');
n('tap.friends', 'Tap the friends!');
n('tap.apples', 'Tap the apples!');
n('tap.stars', 'Tap the stars!');
n('tap.number', 'Which number is it?');
n('together', "Let's count them together.");
n('coin', 'A coin for you!');
['Well done!', 'You did it!', 'Hooray!', 'Brilliant!', 'Great counting!', 'You worked it out!'].forEach((t, i) => n(`praise${i + 1}`, t));
p('win.puddle', 'Splish, splash, splosh! Hooray!');
p('win.apples', 'Munch, munch, munch! Yummy!');
p('win.pardon', 'Oops! Pardon me!');
n('win.bus', 'Beep beep! Off we go!');
n('win.rocket', 'Three, two, one, blast off!');

n('who', 'Hello! Who would you like to take home?');
n('a.piglet', 'A little piglet!');
n('a.puppy', 'A little puppy!');
n('a.kitten', 'A little kitten!');
n('a.bunny', 'A little bunny!');
n('a.dino', 'A little dinosaur!');
n('a.duckling', 'A little duckling!');
n('a.dragon', 'A little red dragon!');
n('a.stego', 'A little stegosaurus!');
p('please', "Win five coins, and I can come home with you!");
p('mine', "Hooray! I'm coming home with you!");
p('noise.piglet', 'Oink, oink! Hello!');
p('noise.puppy', 'Woof, woof! Hello!');
p('noise.kitten', 'Meow, meow! Hello!');
p('noise.bunny', 'Boing, boing! Hello!');
p('noise.dino', 'Roar! Roar! Hello!');
p('noise.duckling', 'Quack, quack! Hello!');
p('noise.dragon', 'Flap, flap! Hello!');
p('noise.stego', 'Stomp, stomp! Hello!');
p('hello1', 'Hello! I missed you!');
p('hello2', "Hello! Let's play!");
p('want.apple', "I'm hungry! Can I have an apple?");
p('want.carrot', "I'm hungry! Can I have a carrot?");
p('want.lolly', "I'm hot! Can I have an ice lolly?");
p('want.cake', 'Can I have some cake, please?');
p('muddy', "Oh no! I'm all muddy! Rub, rub, rub!");
p('clean', 'All clean! That tickles!');
p('yum1', 'Yum yum! Thank you!');
p('yum2', 'Mmm! That was delicious!');
p('thanks', 'Thank you! I love it!');
p('bigger', "Look! I'm getting bigger!");
p('giggle', 'Hee hee hee! That tickles!');
p('sleepy', "I'm sleepy now. Night night!");
p('shh', "Shh! I'm sleeping.");
p('morning', "Good morning! Let's play!");
n('letsplay', "Let's play, and win some coins!");
n('bank', "Let's put your coins in the piggy bank.");
n('full', "Your piggy bank is full! Let's go to the shop!");
n('five', 'Five sums! Well done, you!');
n('gift', 'And here are two coins for the shop!');
n('shop', "Welcome to the shop! What would you like?");
n('cat.food', 'Food!');
n('cat.toys', 'Toys!');
n('cat.wear', 'Dressing up!');
n('cat.garden', 'For the garden!');
n('cat.pets', 'New pets!');
for (let i = 1; i <= 10; i += 1) n(`pay${i}`, `That's ${N[i]} ${i === 1 ? 'coin' : 'coins'}. Tap your coins!`);
n('yours', "Here you are. It's yours!");
Object.entries({ apple: 'An apple!', carrot: 'A carrot!', lolly: 'An ice lolly!', cake: 'A birthday cake!', ball: 'A ball!', teddy: 'A teddy bear!', drum: 'A drum!', kite: 'A kite!', partyhat: 'A party hat!', crown: 'A golden crown!', bow: 'A big red bow!', glasses: 'Sunglasses!', scarf: 'A warm scarf!', wellies: 'Yellow wellies!', flowers: 'Flowers!', pinwheel: 'A windmill!', tent: 'A little tent!', slide: 'A slide!' }).forEach(([id, t]) => n(`i.${id}`, t));

// a quick look
n('look.watch', 'Look carefully!');
n('look.again', "Let's look again!");
n('look.more', 'Where are there more friends?');
n('look.many', 'How many did you see?');
for (let a = 2; a <= 9; a += 1) for (let b = 1; b < a; b += 1) n(`gt${a}_${b}`, `${Cap(N[a])} is more than ${N[b]}!`);
for (let i = 1; i <= 10; i += 1) n(`saw${i}`, `You saw ${N[i]}!`);

// letters and their sounds. The sounds themselves are in tools/letters/ (see the README); what stands here is only for a device that can't play them
n('abc.new', 'Here is a new letter!');
n('abc.tap', 'Tap the letter!');
n('abc.first', 'Which one begins with this sound?');
n('abc.find', 'Which letter makes this sound?');
n('abc.again', 'Listen again.');
n('abc.blocks', 'Tap the letters, one by one.');
n('abc.which', 'Which one is it?');
n('abc.five', 'Five letter games! Well done, you!');
Object.entries({ s: 'sss', a: 'a', t: 't', p: 'p', i: 'i', n: 'nnn', m: 'mmm', d: 'd', g: 'g', o: 'o', c: 'k', e: 'e', u: 'u', r: 'rrr', h: 'h', b: 'b', f: 'fff', l: 'lll' }).forEach(([c, t]) => n(`l.${c}`, t));
for (const w of ALL) n(`w.${w}`, `${Cap(w)}.`);

writeFileSync(new URL('../voice/lines.json', import.meta.url), `${JSON.stringify(out, null, 0).replace(/\},"/g, '},\n"')}\n`);
console.log(Object.keys(out).length, 'lines');
