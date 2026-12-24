// Keep ordinary combining accents, emoji sequences and right-to-left scripts.
// Transparent joiners must not reset the combining-mark limit.
export function displayText(value: string) {
  return value.replace(/[\u202a-\u202e\u2066-\u2069\u206a-\u206f\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/[\p{M}\u061c\u200b-\u200f\u2060\ufeff]{4,}/gu, run=>Array.from(run).slice(0,3).join(''));
}

export function singleLine(value:string) {
  return displayText(value).replace(/[\r\n\t\u0085\u2028\u2029]+/g,' ');
}

const labels = new Set([
  'title','ticket_title','task_title','name','display_name','legal_name','project_name',
  'stage_name','product_name','company_name','counterparty_name','first_name','last_name','middle_name','full_name','author_full_name',
  'actor_full_name','reporter_name','assignee_name','original_filename','filename','position',
  'label','vendor','address','support_group','physical_location','contact_name','responsible_name','customer_name','work_type','status_label',
]);
const paragraphs = new Set([
  'text','description','message','comment','content','body','summary','notes','rejection_reason',
  'completion_criteria','feedback','reason','old_value','new_value',
]);

// Preserve non-JSON objects (files, multipart forms) and opaque fields such as
// credentials and URLs. Array entries inherit their owning field's semantics.
function clean(value:unknown, key:string, attributes=false):unknown {
  if (typeof value==='string') {
    if (labels.has(key)) return singleLine(value);
    if (paragraphs.has(key) || (attributes && !key.endsWith('_url'))) return displayText(value);
    return value;
  }
  if (Array.isArray(value)) return value.map(item=>clean(item,key,attributes));
  if (!value || typeof value!=='object' || Object.getPrototypeOf(value)!==Object.prototype) return value;
  return Object.fromEntries(Object.entries(value).map(([field,item])=>
    [field,clean(item,field,attributes || field==='attributes')]));
}

export function displayFields<T>(data:T):T {
  return clean(data,'') as T;
}
