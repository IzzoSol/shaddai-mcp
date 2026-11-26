'use strict';
// Deterministic, offline unit tests for NVIDIA skill body reads and paging.
// Uses test/fixtures/nvidia-skills and never talks to a network or paid API.
const path = require('path');

const FIXTURES = path.join(__dirname, 'fixtures', 'nvidia-skills');
process.env.SHADDAI_NVIDIA_SKILLS_ROOT = FIXTURES;

const nv = require('../nvidia-skills-tools');

let pass = 0;
let fail = 0;
function ok(cond, label) {
  if (cond) {
    pass++;
    console.log('  [PASS] ' + label);
  } else {
    fail++;
    console.log('  [FAIL] ' + label);
  }
}

ok(nv.skillsRoot() === path.resolve(FIXTURES), 'skillsRoot honors SHADDAI_NVIDIA_SKILLS_ROOT');

const one = nv.nvidiaSkills({ skill: 'rag-blueprint' });
ok(one.ok === true, 'rag-blueprint reads successfully');
ok(!!one.text && one.text.includes('NVIDIA RAG Blueprint'), 'rag-blueprint body includes expected marker');
ok(!!one.text && one.text.includes('# NVIDIA RAG Blueprint'), 'rag-blueprint returns the fixture SKILL.md');

const p1 = nv.nvidiaSkills({ skill: 'tao-launch-workflow', part: 1 }, { maxChars: nv.UNIFIED_MAX_CHARS });
ok(p1.ok === true && /part 1 of \d+/.test(p1.text), 'long skill announces part 1 of N');
ok(!!p1.text && p1.text.length <= 12000, 'budgeted part 1 fits the unified cap');
const totalParts = Number((p1.text.match(/part 1 of (\d+)/) || [])[1] || 0);
ok(totalParts >= 2, 'long fixture splits into multiple parts (' + totalParts + ')');

const p2 = nv.nvidiaSkills({ skill: 'tao-launch-workflow', part: 2 }, { maxChars: nv.UNIFIED_MAX_CHARS });
ok(p2.ok === true && /part 2 of \d+/.test(p2.text), 'part 2 is retrievable');
ok(p1.text !== p2.text, 'part 1 and part 2 differ');
ok(!!p1.text && p1.text.includes('START_OF_BODY') && !p2.text.includes('START_OF_BODY'), 'part 1 contains the start marker only');
ok(!!p2.text && p2.text.includes('SECTION_TWO_MARKER'), 'part 2 contains the mid-body marker');

const last = nv.nvidiaSkills({ skill: 'tao-launch-workflow', part: totalParts }, { maxChars: nv.UNIFIED_MAX_CHARS });
ok(last.ok === true && last.text.includes('END_OF_BODY'), 'last part contains the end marker');

const full = nv.nvidiaSkills({ skill: 'tao-launch-workflow' });
ok(full.ok === true && full.text.includes('START_OF_BODY') && full.text.includes('SECTION_TWO_MARKER') && full.text.includes('END_OF_BODY'), 'unbudgeted call returns the full fixture body');

const missing = nv.nvidiaSkills({ skill: 'earth2studio-deterministic-forecast' });
ok(missing.ok === false, 'missing SKILL.md for a valid id is fail-closed');
ok(!!missing.error && /Could not read SKILL.md/.test(missing.error) && /SHADDAI_NVIDIA_SKILLS_ROOT/.test(missing.error), 'missing-body error names the catalog env var');

const unknown = nv.nvidiaSkills({ skill: 'not-a-real-skill' });
ok(!unknown.ok && /Unknown NVIDIA skill/.test(unknown.error), 'unknown skill is rejected');

ok(nv.nvidiaSkillFile('../../etc/passwd') === null, 'nvidiaSkillFile rejects path traversal');
ok(nv.nvidiaSkillFile('foo/bar') === null, 'nvidiaSkillFile rejects ids with slashes');
ok(nv.nvidiaSkillFile('') === null, 'nvidiaSkillFile rejects an empty id');
const trav = nv.nvidiaSkills({ skill: '../../etc/passwd' });
ok(!trav.ok && /Unknown NVIDIA skill/.test(trav.error), 'tools reject traversal ids before filesystem access');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
