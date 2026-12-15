import assert from "node:assert/strict";

import { filterChangedFiles } from "./filtering/file-filter.js";

const sampleFiles = [
  {
    sha: "1",
    filename: "src/app.js",
    status: "modified",
    additions: 10,
    deletions: 2,
    changes: 12,
    patch: "@@ -1 +1 @@",
    previousFilename: null,
    blobUrl: "",
    rawUrl: "",
  },
  {
    sha: "2",
    filename: "src/User.php",
    status: "added",
    additions: 20,
    deletions: 0,
    changes: 20,
    patch: null,
    previousFilename: null,
    blobUrl: "",
    rawUrl: "",
  },
  {
    sha: "3",
    filename: "node_modules/test.js",
    status: "modified",
    additions: 5,
    deletions: 0,
    changes: 5,
    patch: null,
    previousFilename: null,
    blobUrl: "",
    rawUrl: "",
  },
  {
    sha: "4",
    filename: "src/deleted.js",
    status: "removed",
    additions: 0,
    deletions: 10,
    changes: 10,
    patch: null,
    previousFilename: null,
    blobUrl: "",
    rawUrl: "",
  },
  {
    sha: "5",
    filename: "src/style.css",
    status: "modified",
    additions: 5,
    deletions: 0,
    changes: 5,
    patch: null,
    previousFilename: null,
    blobUrl: "",
    rawUrl: "",
  },
];

const result = filterChangedFiles(sampleFiles);

assert.equal(result.length, 2);
assert.equal(result[0].language, "javascript");
assert.equal(result[1].language, "php");

console.log("All file-filter tests passed!");
console.log("Analyzable files:", result.map((file) => file.filename));