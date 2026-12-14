import type { JSONContent } from '@tiptap/react';
import { formattedRuns, parseContent } from '@/entities/ticket/description';

export type DescriptionBlock =
  | { id: string; type: 'text'; value: string }
  | { id: string; type: 'image'; localFile?: File; localPreview?: string; attachmentId?: string };

export const makeId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), n => n.toString(16).padStart(2,'0')).join('');

export function serializeBlocks(blocks: DescriptionBlock[]): string {
  return blocks.map(b => b.type === 'text' ? b.value.trim()
    : b.attachmentId ? '![image](media://' + b.attachmentId + ')'
    : b.localFile ? '![image](local:' + b.id + ')' : ''
  ).filter(Boolean).join('\n\n');
}

export function deserializeToBlocks(text: string): DescriptionBlock[] {
  const blocks: DescriptionBlock[] = [];
  for (const part of parseContent(text)) {
    if (part.type === 'text') {
      if (part.value.trim()) blocks.push({id:makeId(), type:'text', value:part.value.trim()});
    } else if (part.type === 'image') {
      blocks.push({id:makeId(), type:'image', attachmentId:part.attachmentId});
    } else {
      blocks.push({id:part.localId, type:'image'});
    }
  }
  return blocks.length ? blocks : [{id:makeId(), type:'text', value:''}];
}

export function imageNode(block: Extract<DescriptionBlock,{type:'image'}>): JSONContent {
  return {type:'image', attrs:{
    blockId:block.id, attachmentId:block.attachmentId ?? null, localFile:block.localFile ?? null,
  }};
}

export function toDocument(blocks: DescriptionBlock[]): JSONContent {
  const content: JSONContent[] = [];
  for (const block of blocks) {
    if (block.type === 'image') {
      content.push(imageNode(block));
      continue;
    }
    for (const paragraph of block.value.split(/\n\n/)) {
      const nodes: JSONContent[] = [];
      paragraph.split('\n').forEach((line, i) => {
        if (i) nodes.push({type:'hardBreak'});
        for (const run of formattedRuns(line)) {
          const marks = [];
          if (run.bold) marks.push({type:'bold'});
          if (run.italic) marks.push({type:'italic'});
          nodes.push({type:'text', text:run.text, marks});
        }
      });
      content.push({type:'paragraph', content:nodes});
    }
  }
  if (!content.length || content.at(-1)?.type === 'image') content.push({type:'paragraph'});
  return {type:'doc', content};
}

export function fromDocument(doc: JSONContent): DescriptionBlock[] {
  const blocks: DescriptionBlock[] = [];
  for (const node of doc.content ?? []) {
    if (node.type === 'image') {
      const {blockId, localFile, attachmentId} = node.attrs ?? {};
      if (blockId) blocks.push({id:blockId, type:'image', localFile, attachmentId});
      continue;
    }
    const value = (node.content ?? []).map(run => {
      if (run.type === 'hardBreak') return '\n';
      const bold = run.marks?.some(m => m.type === 'bold');
      const italic = run.marks?.some(m => m.type === 'italic');
      const marker = (bold ? '**' : '') + (italic ? '*' : '');
      return marker + (run.text ?? '') + marker;
    }).join('');
    if (value.trim()) blocks.push({id:makeId(), type:'text', value});
  }
  return blocks.length ? blocks : [{id:makeId(), type:'text', value:''}];
}
