// Standalone test of parseContentSearch logic (JS, runnable under node).
// Mirrors the TS implementation in src/App.tsx one-for-one.
const PARAM_TYPE = {ACTOR:0, GENRE:6, TYPE:12, VIDEO:13, SEASON:14, EPISODE:15};

function parseContentSearch(contentSearch, autoPlay) {
  const parameterList = (contentSearch && contentSearch.getParameterList) ? contentSearch.getParameterList() : [];
  let contentId = null, type = null, title = null, season = null, episode = null;
  const extras = [], rawParams = [];
  for (let i = 0; i < parameterList.length; i++) {
    const p = parameterList[i];
    const pt = p.getParamType();
    const v = p.getValue();
    const el = p.getExternalIdList ? p.getExternalIdList() : [];
    for (let j = 0; j < el.length; j++) {
      const n = el[j].getName(), val = el[j].getValue();
      extras.push({name:n, value:val});
      if (!contentId && (n==='catalogContentId'||n==='contentId'||n==='amzn_id'||n==='gti')) contentId = val;
    }
    switch (pt) {
      case PARAM_TYPE.VIDEO: type='VIDEO'; if (v) title=v; break;
      case PARAM_TYPE.SEASON: season=v; break;
      case PARAM_TYPE.EPISODE: episode=v; break;
      case PARAM_TYPE.ACTOR: type = type ?? 'ACTOR'; if (!title) title=v; break;
      case PARAM_TYPE.GENRE: type = type ?? 'GENRE'; if (!title) title=v; break;
      default: if (!title && v) title=v;
    }
    rawParams.push({paramType:pt, value:v, externalIds: el.map(e=>({name:e.getName(), value:e.getValue()}))});
  }
  return {source:'content-launcher', autoPlay, contentId, type, title, season, episode, extras, rawParams};
}

function mkParam(pt, v, ex) {
  return {getParamType:()=>pt, getValue:()=>v, getExternalIdList:()=>(ex||[]).map(e=>({getName:()=>e.name, getValue:()=>e.value}))};
}
function mkSearch(params) { return {getParameterList:()=>params}; }

function assert(cond, msg) { if (!cond) { console.error('✗ FAIL:', msg); process.exit(1); } else console.log('✓', msg); }

// Test 1: Quickplay movie
const t1 = parseContentSearch(mkSearch([
  mkParam(13, 'Jack Ryan', [{name:'catalogContentId', value:'B09P4B1156'}])
]), true);
assert(t1.autoPlay === true, 'T1 autoPlay');
assert(t1.type === 'VIDEO', 'T1 type');
assert(t1.title === 'Jack Ryan', 'T1 title');
assert(t1.contentId === 'B09P4B1156', 'T1 contentId');

// Test 2: Quickplay episode with season/episode
const t2 = parseContentSearch(mkSearch([
  mkParam(13, 'The Expanse', [{name:'contentId', value:'amzn1.dv.gti.abcde-12345'}]),
  mkParam(14, '1'),
  mkParam(15, '2'),
]), true);
assert(t2.season === '1', 'T2 season');
assert(t2.episode === '2', 'T2 episode');
assert(t2.title === 'The Expanse', 'T2 title');
assert(t2.contentId === 'amzn1.dv.gti.abcde-12345', 'T2 contentId');

// Test 3: Search (no GTI, GENRE + VIDEO ANY-ish)
const t3 = parseContentSearch(mkSearch([
  mkParam(6, 'comedies', []),
  mkParam(13, 'comedies', []),
]), false);
assert(t3.autoPlay === false, 'T3 autoPlay');
assert(t3.contentId === null, 'T3 no contentId');
assert(t3.title === 'comedies', 'T3 title');
// When VIDEO value populated (13='comedies' after GENRE), type becomes VIDEO — fine
assert(t3.type === 'VIDEO', 'T3 type upgraded to VIDEO');

// Test 4: Empty params
const t4 = parseContentSearch(mkSearch([]), false);
assert(t4.contentId === null && t4.title === null && t4.rawParams.length === 0, 'T4 empty');

// Test 5: Actor search (find action movies with Tom Cruise)
const t5 = parseContentSearch(mkSearch([
  mkParam(0, 'Tom Cruise', []),
  mkParam(12, 'Movie', []),
  mkParam(6, 'Action', []),
]), false);
assert(t5.type === 'ACTOR', 'T5 type=ACTOR (first match wins)');
assert(t5.title === 'Tom Cruise', 'T5 title');
assert(t5.contentId === null, 'T5 no contentId');

// Test 6: Multi-GTI (ambiguous — tests extras collection)
const t6 = parseContentSearch(mkSearch([
  mkParam(13, 'Matches', [
    {name:'catalogContentId', value:'a-001'},
    {name:'catalogContentId', value:'a-002'},
  ]),
]), true);
assert(t6.extras.length === 2, 'T6 extras.length=2');
assert(t6.contentId === 'a-001', 'T6 contentId = first match');

console.log('\n✓ 16/16 assertions pass');
