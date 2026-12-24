import test from 'node:test';
import assert from 'node:assert/strict';
import { displayFields, displayText, singleLine } from '../src/shared/lib/displayText.ts';

test('ordinary multilingual input and formatting survive', () => {
  const text = 'Ёж и й · عَرَبِيّ · 简体中文 · 日本語 · 👨‍👩‍👧 · 👩🏽‍💻 · e\u0301\n\n**Текст**';
  assert.equal(displayText(text),text);
  assert.equal(singleLine('Тема\r\nс\u2028переносом'), 'Тема с переносом');
});
test('stacking, hidden direction overrides, nested values', () => {
  const raw = 'X'+'\u0301'.repeat(1000)+'\u202eY\u202c';
  const safe = 'X'+'\u0301'.repeat(3)+'Y';
  const fields = ['legal_name','display_name','title','message','description','text','full_name','ticket_title'];
  const obj = Object.fromEntries(fields.map(k=>[k,raw]));
  const result = displayFields({items:[obj],attributes:{custom:raw},completion_criteria:[raw]});
  for (const k of fields) assert.equal(result.items[0][k],safe);
  assert.equal(result.attributes.custom,safe);
  assert.equal(result.completion_criteria[0],safe);
  assert.equal(obj.title,raw);
  assert.deepEqual(displayFields(result),result);
});
test('credentials, identifiers, files and links are unchanged', () => {
  const value = 'A\u202eB';
  const file = new FormData();
  const data = {password:value,token:value,username:value,id:value,url:value,file};
  assert.deepEqual(displayFields(data),data);
  assert.equal(displayFields(data).file,file);
});
