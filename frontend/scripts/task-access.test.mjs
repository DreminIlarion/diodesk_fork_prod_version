import test from 'node:test';
import assert from 'node:assert/strict';
import { taskStaff, canReviewTask } from '../src/entities/session/model/taskAccess.ts';
import { taskTree } from '../src/entities/task/hierarchy.ts';

test('exclude customers, mixed roles, inactive and unknown accounts', () => {
  for (const user of [{roles:['customer']},{role:'customer_admin'},{roles:['customer','admin']},
    {roles:[]},{roles:['admin'],is_active:false},{role:'unknown'}]) {
    assert.equal(taskStaff(user),false);
    assert.equal(canReviewTask(user),false);
  }
});
test('review permissions are narrower than assignment', () => {
  for (const role of ['developer','support_agent','support_manager','admin','finance','account_manager']) {
    assert.equal(taskStaff({roles:[role]}),true);
    assert.equal(canReviewTask({roles:[role]}),!['finance','account_manager'].includes(role));
  }
});
test('stage tree preserves orphans and collapses only descendants', () => {
  const tasks=[{id:'a'},{id:'b',parentTaskId:'a'},{id:'c',parent_task_id:'b'},{id:'d',parent_task_id:'outside'}];
  assert.deepEqual(taskTree(tasks,new Set()).rows.map(r=>r.depth),[0,1,2,0]);
  assert.deepEqual(taskTree(tasks,new Set(['a'])).rows.map(r=>r.task.id),['a','d']);
});
