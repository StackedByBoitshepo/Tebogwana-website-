import test from "node:test";
import assert from "node:assert/strict";
import { documentMimes, inspectFile } from "../src/lib/files";
import { webLink } from "../src/lib/links";
import { deadline } from "../src/lib/opportunities";
import { due } from "../src/lib/tasks";
import { officeFile, wordFile } from "./helpers/office.mjs";

const look = (data: Buffer | string, allowed?: string[]) =>
  inspectFile(new Blob([data as BlobPart]), allowed);
const problem = async (data: Buffer | string, allowed?: string[]) => {
  const found = await look(data, allowed);
  return "problem" in found ? found.problem : "";
};
test("the files a school uses every day are accepted by what is in them", async () => {
  const office = "application/vnd.openxmlformats-officedocument.";
  assert.deepEqual(await look(wordFile()), {
    mime: `${office}wordprocessingml.document`,
  });
  assert.deepEqual(await look(officeFile("ppt/presentation.xml")), {
    mime: `${office}presentationml.presentation`,
  });
  assert.deepEqual(await look(officeFile("xl/workbook.xml")), {
    mime: `${office}spreadsheetml.sheet`,
  });
  assert.deepEqual(await look("%PDF-1.7\n"), { mime: "application/pdf" });
});
test("anything else is refused with a reason", async () => {
  assert.match(
    await problem(officeFile("word/document.xml", "word/vbaProject.bin")),
    /macros/,
  );
  assert.match(await problem(officeFile("evil.exe")), /not accepted/);
  assert.match(await problem("<script>alert(1)</script>"), /not accepted/);
  assert.match(await problem(""), /empty/);
  assert.match(
    await problem(Buffer.from("d0cf11e0a1b11ae1", "hex")),
    /older Office/,
  );
  assert.match(await problem("\0\0\0\x18ftypheic"), /HEIC/);
  assert.match(await problem("\0\0\0\x18ftypisom", documentMimes), /photo\.$/);
  assert.match(await problem(Buffer.alloc(21 * 1024 * 1024, "%PDF-")), /21 MB/);
});
test("web links are tidied, and unsafe ones refused", () => {
  assert.equal(webLink.parse("www.nsfas.org.za"), "https://www.nsfas.org.za/");
  assert.equal(webLink.parse("http://a.co.za/x"), "https://a.co.za/x");
  assert.equal(webLink.parse(""), null);
  for (const bad of [
    "javascript:alert(1)",
    "data:text/html,x",
    "https://user:pass@a.co.za",
    "not a link",
    "localhost",
  ])
    assert.equal(webLink.safeParse(bad).success, false, bad);
});
test("closing dates are said plainly", () => {
  const today = "2026-12-23";
  const say = (opens_on: string | null, closes_on: string | null) =>
    deadline({ opens_on, closes_on }, today);
  assert.equal(say(null, "2026-12-23").text, "Closes today");
  assert.equal(say(null, "2026-12-22").state, "closed");
  assert.match(say(null, "2026-12-24").text, /^Closes in 1 day, /);
  assert.equal(say("2027-01-05", "2027-02-01").state, "waiting");
  assert.equal(say(null, "2027-02-01").state, "open");
  assert.match(say(null, null).text, /Check the closing date/);
});
test("a task is late only while it is not done", () => {
  const at = (due_on: string | null, status: "todo" | "done") =>
    due({ due_on, status }, "2026-12-23");
  assert.equal(at("2026-12-22", "todo")?.late, true);
  assert.equal(at("2026-12-22", "done")?.late, false);
  assert.equal(at("2026-12-23", "todo")?.text, "Due today");
  assert.equal(at("2026-12-24", "todo")?.late, false);
  assert.equal(at(null, "todo"), null);
});
