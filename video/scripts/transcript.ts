// Writes the transcript as a file to read, print or record a voice from:
//   npx tsx video/scripts/transcript.ts
import { writeFileSync } from "node:fs";
import { clock, guide, guideParts } from "../../src/lib/portal-guide";

export const transcript = `# How the staff portal works

Transcript of the Tebogwana staff portal video. Length ${clock(guide.seconds)}.

${guideParts
  .map(
    ({ at, title, says, shows }, i) =>
      `## ${clock(at)} to ${clock(guideParts[i + 1]?.at ?? guide.seconds)}: ${title.replace(/^(\d)\./, "Step $1,")}

${says}

_On screen: ${shows}_
`,
  )
  .join("\n")}`;

if (process.argv[1]?.endsWith("transcript.ts"))
  writeFileSync("video/transcript.md", transcript);
