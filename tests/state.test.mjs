import test from 'node:test';
import assert from 'node:assert/strict';
import { asleep, bringHome, buy, canBuy, count, dress, earn, fresh, FULL, owns, PETS, priceOf, read, roundDone, SHOP, sizeOf, wakeUp } from '../state.js';

const home = (more = {}) => { const s = fresh(); s.chosen = 'piglet'; bringHome(s); return Object.assign(s, more); };

test('the first pet is won, and then it is hungry', () => {
  const s = home();
  assert.deepEqual(s.pets, [{ kind: 'piglet', fed: 0, wear: {}, muddy: false, wish: 'apple' }]);
  assert.equal(s.chosen, '');
});

test('the piggy bank holds twenty coins, no more', () => {
  const s = home();
  assert.equal(earn(s, 15), 15);
  assert.equal(earn(s, 15), 5);
  assert.equal(s.coins, FULL);
  for (const shelf of Object.values(SHOP)) for (const p of Object.values(shelf)) assert.ok(p >= 1 && p <= 10, 'every price can be counted on ten places');
});

test('buying: food is eaten, clothes are put on, things are kept, and nothing is sold on tick', () => {
  const s = home({ coins: 9 });
  assert.equal(buy(s, 'slide').shelf, 'garden');
  assert.equal(s.coins, 0);
  assert.equal(buy(s, 'apple'), null);
  s.coins = 20;
  assert.equal(buy(s, 'slide'), null, 'it is there already');
  buy(s, 'crown');
  assert.equal(s.pets[0].wear.hat, 'crown');
  buy(s, 'bow');
  assert.deepEqual(s.pets[0].wear, { hat: 'bow' }, 'one hat at a time');
  assert.equal(dress(s, 'bow'), false);
  assert.equal(dress(s, 'crown'), true);
  s.coins = 20;
  buy(s, 'dino');
  assert.equal(s.at, 1);
  assert.ok(owns(s, 'dino') && !owns(s, 'bunny'));
  assert.ok(canBuy(s, 'bunny') && s.coins === 10);
});

test('the pet grows with its meals', () => {
  const s = home();
  const sizes = [];
  for (let i = 0; i < 16; i += 1) { s.coins = 5; const r = buy(s, 'apple'); sizes.push(r.grew ? 'grew' : '-'); }
  assert.equal(sizes.filter((x) => x === 'grew').length, 3);
  assert.equal(sizeOf(s.pets[0]), 3);
  assert.equal(s.pets[0].wish, '');
});

test('after three rounds there is a nap of half an hour, and a pause starts the count afresh', () => {
  const s = home();
  const t = 1e12;
  assert.equal(roundDone(s, true, t), false);
  assert.equal(s.pets[0].muddy, true);
  s.pets[0].muddy = false;
  assert.equal(roundDone(s, true, t + 3 * 60e3), false);
  assert.equal(s.pets[0].muddy, false, 'a bath every other time is enough');
  assert.equal(roundDone(s, false, t + 6 * 60e3), true);
  assert.ok(asleep(s, t + 20 * 60e3) && !asleep(s, t + 37 * 60e3));
  assert.ok(!asleep(s, t - 9e9), 'a clock that was set back does not mean sleeping for days');
  wakeUp(s);
  assert.equal(roundDone(s, false, t + 7 * 60e3), false);
  assert.equal(roundDone(s, false, t + 50 * 60e3), false, 'it was a new go');
  assert.equal(s.go, 1);
  assert.equal(roundDone(s, false, t - 9e9), false);
  assert.equal(s.go, 1, 'the clock was wrong, and was put right: a new go as well');
  s.set.nap = 0;
  for (let i = 0; i < 9; i += 1) assert.equal(roundDone(s, false, t + 51 * 60e3), false);
});

test('the days for the grown-ups: two weeks, no more', () => {
  const s = home();
  for (let d = 0; d < 40; d += 1) { count(s, Date.UTC(2027, 0, 1 + d, 12)); count(s, Date.UTC(2027, 0, 1 + d, 13)); }
  assert.equal(s.sums, 80);
  assert.equal(Object.keys(s.days).length, 14);
  assert.ok(Object.values(s.days).every((n) => n === 2));
});

test('what was kept comes back as it was', () => {
  const s = home({ coins: 20, stage: 3, seen: { '4+3': { n: 4, ok: 2, due: true } }, last: ['4+3', '1+1'], rounds: 2, sums: 11, days: { '2027-01-01': 11 } });
  buy(s, 'crown'); buy(s, 'ball'); buy(s, 'kitten');
  s.set.name = 'Zoë'; s.set.upto = 10; s.stage = 5; s.set.less = 5; s.less = { stage: 4, run: 2, slips: 1 }; s.seen['7-3'] = { n: 2, ok: 1, due: false }; s.last.push('7-3');
  assert.deepEqual(read(JSON.stringify(s)), s);
});

test('whatever is in the storage, it starts', () => {
  const odd = [null, '', 'x', '[]', '7', 'null', '{"coins":-4,"stage":99}', '{"coins":"12","pets":"many","own":{"a":1},"seen":[1,2],"days":"no","last":[1,null,"9+9","2+2"]}',
    '{"pets":[null,{"kind":"peacock"},{"kind":"puppy","fed":-3,"wear":{"hat":"crown","feet":"crown"},"wish":"gold"},{"kind":"puppy"}],"at":7,"chosen":"bunny","won":3}',
    '{"chosen":"bunny","won":9,"set":{"name":{"a":1},"upto":99,"nap":4,"voice":"yes"}}', '{"seen":{"0+3":{"n":1,"ok":1},"9+9":{"n":1,"ok":1},"2+2":{"n":1,"ok":5},"2+3":{"n":2,"ok":1,"due":1}}}', '{"nap":1e99,"goAt":-1,"coins":21}'];
  for (const text of odd) {
    const s = read(text);
    assert.ok(Number.isInteger(s.coins) && s.coins >= 0 && s.coins <= FULL && s.stage >= 0 && s.stage <= 6, text);
    assert.ok(s.pets.every((p) => PETS.includes(p.kind)) && (!s.pets.length || s.pets[s.at]), text);
    assert.deepEqual(read(JSON.stringify(s)), s);
  }
  assert.deepEqual(read(odd[8]).pets, [{ kind: 'puppy', fed: 0, wear: {}, muddy: false, wish: '' }]);
  assert.deepEqual(Object.keys(read(odd[10]).seen), ['2+3']);
  assert.equal(priceOf('apple'), 1);
});
