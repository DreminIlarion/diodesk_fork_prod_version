export type Segment =
  | { type: 'text'; value: string }
  | { type: 'image'; attachmentId: string }
  | { type: 'local-image'; localId: string };

// Consume the complete image token, including its closing delimiter.
const imageToken = /!\[[^\]\n]*\]\((media:\/\/|attachment:|local:)([^()\s]+)\)|\[\[(image|local-image):([^\]\s]+)\]\]/g;

export function parseContent(text: string): Segment[] {
  const segments: Segment[] = [];
  let offset = 0;
  for (const match of text.matchAll(imageToken)) {
    const start = match.index!;
    if (start > offset) segments.push({type:'text', value:text.slice(offset, start)});
    const id = match[2] ?? match[4];
    segments.push(match[1] === 'local:' || match[3] === 'local-image'
      ? {type:'local-image', localId:id}
      : {type:'image', attachmentId:id});
    offset = start + match[0].length;
  }
  if (offset < text.length) segments.push({type:'text', value:text.slice(offset)});
  return segments;
}

export function formattedRuns(text: string) {
  const parts: { text: string; bold?: boolean; italic?: boolean }[] = [];
  let offset = 0;
  for (const match of text.matchAll(/(\*{1,3})([^*\n]+?)\1/g)) {
    if (match.index! > offset) parts.push({text:text.slice(offset, match.index)});
    const n = match[1].length;
    parts.push({text:match[2], bold:n >= 2, italic:n !== 2});
    offset = match.index! + match[0].length;
  }
  if (offset < text.length) parts.push({text:text.slice(offset)});
  return parts;
}
