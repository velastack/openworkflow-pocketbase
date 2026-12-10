import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // The conformance suite is `openworkflow/testing`, run as published. One of
    // its tests moves time with vi.spyOn(Date, "now"), which cannot reach the
    // remote server's clock, so it is skipped by name.
    testNamePattern: /^(?!.*older than the idempotency period)/,
    // Conformance tests exercise real lease/backoff timing against a live
    // server (a couple wait ~2s); give them headroom.
    testTimeout: 20_000,
    hookTimeout: 20_000,
  },
});
