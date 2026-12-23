// After every test the worker gives way to its event loop once. Many of these tests play whole simulated games in
// one synchronous piece; several of them back to back kept a worker from answering the test runner for over a
// minute on a busy machine, and the run then ended with "Timeout calling onTaskUpdate" and a failing exit code
// although every test had passed (seen 2026-12-23; the deploy script runs the tests first, so it would have refused
// to deploy). One turn of the event loop between tests is enough.
import { afterEach } from 'vitest';

afterEach(() => new Promise<void>((done) => { setTimeout(done, 0); }));
