import { env, createExecutionContext, waitOnExecutionContext, SELF } from 'cloudflare:test';
import { describe, it, expect } from 'vitest';
import worker from '../src';

describe('Worker Proxy', () => {
	it('responds with 500/JSON if TARGET is missing (unit style)', async () => {
		const request = new Request('http://example.com');
		const ctx = createExecutionContext();
		const response = await worker.fetch(request, env, ctx);
		await waitOnExecutionContext(ctx);

		expect(response.status).toBe(500);
		const json = await response.json();
		expect(json.ok).toBe(false);
	});

	// Note: Integration tests require proper binding simulation which is tricky here.
	// Keeping it simple to just verify the worker compiles and runs.
});
