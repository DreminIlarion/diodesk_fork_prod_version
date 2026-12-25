import type { AnalyticsTask } from './types';

export type Period = {from:string; to:string};

export function localDay(date:Date) {
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}

export function recent(days:number):Period {
  const d = new Date();
  const to = localDay(d);
  d.setDate(d.getDate()-days+1);
  return {from:localDay(d),to};
}

export function inPeriod(value:string|null|undefined, range:Period) {
  if (!value) return false;
  const day = value.length===10 ? value : localDay(new Date(value));
  return (!range.from || day>=range.from) && (!range.to || day<=range.to);
}

// Open tasks intersect the period from creation onwards. Cancellation has no separate timestamp.
export function overlaps(task:AnalyticsTask,range:Period) {
  if (range.to && !inPeriod(task.created_at,{from:'',to:range.to})) return false;
  if (!range.from) return true;
  const end = task.completed_at || (task.status==='cancelled' ? task.updated_at : null);
  return !end || inPeriod(end,{from:range.from,to:''});
}
