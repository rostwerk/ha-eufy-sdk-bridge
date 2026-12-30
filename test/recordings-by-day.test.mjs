// A station read only by day (HomeBase 2): the list spans the recent days, and a download names the row's account.
import { test } from "node:test";
import assert from "node:assert/strict";

import { PAGED_DAYS } from "../src/recordings.mjs";
import { row, setup, get } from "./helpers/recordings-fixture.mjs";

const HB2 = "T8010P0000000000";
const NOW = Date.parse("2026-01-20T12:00:00Z");

const history = () => [
  row("CAM1", "20260119100000", { account: "OWNER" }),
  row("CAM1", "20260120100000", { storage_path: "/media/mmcblk0p1/Camera00/h264_20260120100000.dat" }),
];

test("/recordings: a HomeBase 2 lists the recent days, newest first, without the whole-table read", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const { handler, calls } = setup({ stationSn: HB2, history });
  const out = await get(handler, "/recordings/CAM1");
  assert.equal(out.code, 200);
  assert.deepEqual(
    JSON.parse(out.body).recordings.map((r) => r.name),
    ["h264_20260120100000", "20260119100000"],
  );
  assert.equal(calls.history.length, PAGED_DAYS + 1);
  assert.equal(calls.table, 0);
});

test("/recording: a HomeBase 2 download passes the account its row names", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const { handler, calls } = setup({
    stationSn: HB2,
    history,
    muxClip: async (clip, file) => (await import("node:fs")).promises.writeFile(file, "mp4"),
  });
  const out = await get(handler, "/recording/CAM1/20260119100000.mp4?cipher=10");
  assert.equal(out.code, 200);
  assert.deepEqual(calls.download, [{ sn: "CAM1", recording: "20260119100000", cipherId: 10, cipherUserId: "OWNER" }]);
});
