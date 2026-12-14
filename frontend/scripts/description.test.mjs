import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseContent, formattedRuns} from '../src/entities/ticket/description.ts'

test('image syntax consumes one closing parenthesis and keeps surrounding punctuation', () => {
  assert.deepEqual(parseContent('![image](media://abc)'), [{type:'image', attachmentId:'abc'}])
  assert.deepEqual(parseContent('(см. ![image](media://abc))!'), [
    {type:'text',value:'(см. '}, {type:'image',attachmentId:'abc'}, {type:'text',value:')!'},
  ])
})

test('old, local and uploaded attachments may coexist', () => {
  assert.deepEqual(parseContent('[[image:a]]![image](local:b)![image](attachment:c)[[local-image:d]]![фото](media://e)'), [
    {type:'image',attachmentId:'a'}, {type:'local-image',localId:'b'},
    {type:'image',attachmentId:'c'}, {type:'local-image',localId:'d'}, {type:'image',attachmentId:'e'},
  ])
})

test('description preview and editor use the same emphasis markers', () => {
  assert.deepEqual(formattedRuns('**A** *B* ***C***').filter(t => t.text.trim()), [
    {text:'A',bold:true,italic:false}, {text:'B',bold:false,italic:true}, {text:'C',bold:true,italic:true},
  ])
})
