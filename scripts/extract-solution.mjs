import { readFileSync, writeFileSync } from "node:fs";

const files = [
  "C:/Users/Shahab/.cursor/projects/d-github-rentCar/agent-transcripts/dfe00c54-ec5a-4aae-b4a7-8ea19f21b6c2/dfe00c54-ec5a-4aae-b4a7-8ea19f21b6c2.jsonl",
  "C:/Users/Shahab/.cursor/projects/d-github-rentCar/agent-transcripts/dfe00c54-ec5a-4aae-b4a7-8ea19f21b6c2/compaction/segment_004.md",
  "C:/Users/Shahab/.cursor/projects/d-github-rentCar/agent-transcripts/dfe00c54-ec5a-4aae-b4a7-8ea19f21b6c2/compaction/segment_005.md",
];

for (const file of files) {
  const lines = readFileSync(file, "utf8").split(/\n/);
  const hits = lines
    .map((line, index) => ({ index: index + 1, length: line.length }))
    .filter((_, index) => lines[index].includes("mock-url") || lines[index].includes("hero-note"));
  console.log(file.split("/").pop(), hits.slice(0, 8));
}
