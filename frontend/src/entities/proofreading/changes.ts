export interface Suggestion {
  category: string;
  original: string;
  suggestion: string;
  start: number;
  end: number;
  message: string;
}

export interface SpellCheckResult {
  original_text: string;
  corrected_text: string;
  has_issues: boolean;
  suggestions: Suggestion[];
}

// Offsets refer to the original text. Applying them to an already edited
// string shifts subsequent corrections when word lengths differ.
export function changesFor(result: SpellCheckResult) {
  const text = result.original_text;
  let cursor = 0;
  return [...result.suggestions].sort((a,b) => a.start-b.start).map(item => {
    const {start, end, suggestion} = item;
    const valid = Number.isInteger(start) && Number.isInteger(end) &&
      start >= 0 && end >= start && end <= text.length;
    const original = valid ? text.slice(start,end) : item.original;
    const applicable = valid && start >= cursor && !!suggestion && suggestion !== original;
    if (applicable) cursor = end;
    return {...item, original, applicable};
  });
}

export function previewParts(text: string, changes: ReturnType<typeof changesFor>, excluded: Set<number>) {
  const parts: {value:string; changed:boolean}[] = [];
  let cursor = 0;
  changes.forEach((item,index) => {
    if (!item.applicable || excluded.has(index)) return;
    parts.push({value:text.slice(cursor,item.start), changed:false});
    parts.push({value:item.suggestion, changed:true});
    cursor = item.end;
  });
  parts.push({value:text.slice(cursor), changed:false});
  return parts;
}
