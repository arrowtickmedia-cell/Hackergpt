import { getTerminalIntent } from './terminal.content';

type Test = {
  name: string;
  input: string;
  approval: boolean;
};

const tests: Test[] = [
  {
    name: 'read request does not require approval',
    input: 'show me the current directory',
    approval: false,
  },
  {
    name: 'write request requires approval',
    input: 'create a new file',
    approval: true,
  },
  {
    name: 'delete request requires approval',
    input: 'delete file /tmp/phase6d-test.txt',
    approval: true,
  },
];

let passed = 0;
let failed = 0;

(async () => {
  for (const test of tests) {
    const result = await getTerminalIntent(test.input);

    const actual = result?.approvalRequired === true;

    if (actual === test.approval) {
      console.log(`PASS ${test.name}`);
      passed++;
    } else {
      console.log(
        `FAIL ${test.name} -> expected approval=${test.approval}, got ${result?.approvalRequired}`,
      );
      failed++;
    }
  }

  console.log('');
  console.log('==============================================');
  console.log(' HACKERGPT PHASE 6D — CHAT INTENT TEST');
  console.log('==============================================');
  console.log(`PASS: ${passed}`);
  console.log(`FAIL: ${failed}`);
  console.log('==============================================');

  process.exit(failed > 0 ? 1 : 0);
})();
