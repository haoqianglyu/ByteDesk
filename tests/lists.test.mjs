import test from 'node:test';
import assert from 'node:assert/strict';
import { splitReadings } from '../src/lib/readings.ts';
import { monthStarts, routeFitsPhone, routeFitsScale, seriesTicks, splitTitle } from '../src/lib/scale.ts';
import { plainText, search } from '../src/lib/search.ts';

const readings = text => splitReadings(text, true).filter(p => p.reading).map(p => p.text);

test('readings are numbers with a physical unit, not plain counts', () => {
 assert.deepEqual(readings('履带 5 伏转起来，电流 0.128 安。右手臂跑完 24 个动作，还差最后 4 毫米。'), ['5 伏', '0.128 安', '4 毫米']);
 assert.deepEqual(readings('A 6.4 km walk at 2,430 m, 3 months ago, 5 minutes'), ['6.4 km', '2,430 m']);
 assert.deepEqual(splitReadings('5 伏', false), [{ text: '5 伏', reading: false }], 'the switch turns it off');
 const text = '孔 2–3 毫米，重 82 克';
 assert.equal(splitReadings(text, true).map(p => p.text).join(''), text, 'nothing is lost');
});

test('series scale labels every part up to twelve, then only first, current and last', () => {
 assert.ok(seriesTicks(12, 3).every(t => t.labelled));
 assert.deepEqual(seriesTicks(13, 5).filter(t => t.labelled).map(t => t.n), [1, 5, 13]);
 assert.deepEqual(seriesTicks(20, 2).filter(t => t.labelled).map(t => t.n), [2, 20], 'neighbouring numbers would touch');
 assert.deepEqual(seriesTicks(3, 2).map(t => t.current), [false, true, false]);
});

test('a route falls back to text for more than six places or a long name', () => {
 assert.equal(routeFitsScale(['甲', '乙', '丙', '丁', '戊', '己']), true);
 assert.equal(routeFitsScale(['甲', '乙', '丙', '丁', '戊', '己', '庚']), false);
 assert.equal(routeFitsScale(['五个字地名', '乙']), true);
 assert.equal(routeFitsScale(['六个字的地名', '乙']), false);
 assert.equal(routeFitsScale(['Reykjavik1', 'B']), true);
 assert.equal(routeFitsScale(['Reykjavik12', 'B']), false);
});

test('a route that is too tight for a phone is marked', () => {
 assert.equal(routeFitsPhone(['甲镇', '乙湖', '丙山', '丁村', '戊港']), true);
 assert.equal(routeFitsPhone(Array(6).fill('五个字地名')), false);
});

test('the long tick marks the first entry of each month', () => {
 assert.deepEqual(monthStarts(['2026-12-13', '2026-12-11', '2026-10-20', '2025-10-01'].map(d => new Date(d))), [true, false, true, true]);
 assert.deepEqual(monthStarts(['2026-12-13', '2026-02-11', '2025-10-20'].map(d => new Date(d)), 'year'), [true, false, true]);
 assert.deepEqual(splitTitle('小布同学 03｜履带转起来'), { prefix: '小布同学 03', title: '履带转起来' });
 assert.deepEqual(splitTitle('没有前缀'), { title: '没有前缀' });
});

test('search needs every term and ranks title over summary over body', () => {
 const items = [
  { title: '甲', href: '/1', description: 'x', body: '前面有一大段文字，后面才提到舵机这个词，再往后还有别的' },
  { title: '乙', href: '/2', description: '舵机和履带' },
  { title: '舵机', href: '/3', description: 'y' },
 ];
 assert.deepEqual(search(items, '舵机').map(h => h.item.href), ['/3', '/2', '/1']);
 assert.deepEqual(search(items, '舵机 履带').map(h => h.item.href), ['/2']);
 assert.deepEqual(search(items, '  '), []);
 assert.match(search(items, '舵机')[2].snippet, /舵机/);
 assert.equal(plainText('## 标题\n\n![说明](https://a.b/c.jpg)\n\n- **粗**体 [链接](https://a.b)\n'), '标题 说明 粗体 链接');
});
