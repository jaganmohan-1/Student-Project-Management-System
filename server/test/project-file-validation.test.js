import assert from "node:assert/strict";
import { test } from "node:test";
import { validateProjectFileUpload } from "../src/lib/project-file-validation.js";

const pdf = Buffer.from("%PDF-1.7\n");

function validUpload(overrides = {}) {
  return {
    fileName: "project-report.pdf",
    contentType: "application/pdf",
    size: pdf.length,
    data: pdf.toString("base64"),
    ...overrides,
  };
}

test("accepts a PDF only when its filename, MIME type, size, and signature agree", () => {
  const result = validateProjectFileUpload(validUpload());

  assert.equal(result.ok, true);
  assert.deepEqual(result.buffer, pdf);
});

test("rejects executable names, path-like names, and MIME mismatches", () => {
  assert.equal(validateProjectFileUpload(validUpload({ fileName: "../project-report.pdf" })).ok, false);
  assert.equal(validateProjectFileUpload(validUpload({ fileName: "program.exe" })).ok, false);
  assert.equal(validateProjectFileUpload(validUpload({ contentType: "image/png" })).ok, false);
});

test("rejects invalid base64, forged sizes, and content with a false signature", () => {
  assert.equal(validateProjectFileUpload(validUpload({ data: "not-base64!" })).ok, false);
  assert.equal(validateProjectFileUpload(validUpload({ size: pdf.length + 1 })).ok, false);
  assert.equal(validateProjectFileUpload(validUpload({ data: Buffer.from("not a PDF").toString("base64") })).ok, false);
});

test("rejects files larger than the configured maximum", () => {
  assert.equal(validateProjectFileUpload(validUpload({ size: 10 * 1024 * 1024 + 1 })).ok, false);
});
