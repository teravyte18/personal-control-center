import assert from "node:assert/strict";
import test from "node:test";
import { normalizeItem, updateItemFields, updateProjectAction } from "../src/domain/personal-data.ts";
import { normalizePersonalDataMutation, normalizePersonalDataSnapshot, applyPersonalDataMutation } from "../src/domain/personal-data-snapshot.ts";
import { compareWorkPriority } from "../src/domain/work-priority.ts";
const item = normalizeItem({id:"task",title:"Sort seeds",kind:"task",status:"active"})!;
test("legacy work stays unset and priority is optional and independent of check-in and Week", () => {
  assert.equal(item.priority,undefined);
  const high = updateItemFields(item,{priority:"high"});
  assert.equal(high.checkInDate,undefined);
  assert.equal(high.priority,"high");
  assert.equal(normalizeItem(JSON.parse(JSON.stringify(high)))?.priority,"high");
  assert.equal(updateItemFields(high,{priority:""}).priority,undefined);
  assert.equal(normalizeItem({...item,priority:"urgent"})?.priority,undefined);
  assert.deepEqual([{priority:"" as const},{priority:"low" as const},{priority:"high" as const},{priority:"medium" as const}].sort(compareWorkPriority).map(x=>x.priority),["high","medium","low",""]);
});
test("server mutation normalization keeps priority assignment and explicit clearing for tasks and actions", () => {
 const occurredAt="2026-12-01T12:00:00.000Z";
 for(const priority of ["high","medium","low",""]) {
  const mutation=normalizePersonalDataMutation({type:"update-item",id:item.id,updates:{priority},occurredAt});
  assert.ok(mutation);
  const state=normalizePersonalDataSnapshot({items:[item]});
  const saved=applyPersonalDataMutation(state,mutation);
  assert.equal(saved.items[0].priority,priority||undefined);
  assert.deepEqual(saved.weeklyFocuses,[]);
  const actionMutation=normalizePersonalDataMutation({type:"update-project-action",projectId:"project",actionId:"action",updates:{title:"Measure shelf",targetDate:"",priority},occurredAt});
  assert.ok(actionMutation);
 }
 assert.equal(normalizePersonalDataMutation({type:"update-item",id:item.id,updates:{priority:"urgent"},occurredAt}),null);
 const project=normalizeItem({id:"project",title:"Reading corner",kind:"project",status:"active",actions:[{id:"action",title:"Measure shelf",targetDate:"",openedAt:occurredAt,updatedAt:occurredAt}]})!;
 const high=updateProjectAction(project,"action",{title:"Measure shelf",targetDate:"",priority:"high"});
 assert.equal(high.actions[0].priority,"high");
 assert.equal(high.actions[0].reschedules,undefined);
 assert.equal(updateProjectAction(high,"action",{title:"Measure shelf",targetDate:"",priority:""}).actions[0].priority,undefined);
});
