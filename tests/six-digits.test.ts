import test from "node:test";
import assert from "node:assert/strict";
import { findCode, nextDigits } from "../src/lib/six-digits";

test("a correct code is never altered by the box it goes into", () => {
  // Typed one at a time, keeping leading zeros.
  let box = "";
  for (const digit of "057353") box = nextDigits(box + digit, box);
  assert.equal(box, "057353");
  // As the email shows it.
  assert.equal(nextDigits("123 456", ""), "123456");
  // An address filled in by the browser leaves nothing behind.
  assert.equal(nextDigits("teacher19x@school.example", ""), "");
  assert.equal(nextDigits("teacher19x@school.example", "123"), "123");
  // A new code added before or after an old one replaces it.
  assert.equal(nextDigits("111111222222", "111111"), "222222");
  assert.equal(nextDigits("222222111111", "111111"), "222222");
  assert.equal(nextDigits("19123456", "19"), "123456");
  // One digit too many changes nothing.
  assert.equal(nextDigits("1234567", "123456"), "123456");
  // A phone number is not a code.
  assert.equal(nextDigits("012 882 0851", ""), "");
  // Deleting works.
  assert.equal(nextDigits("12345", "123456"), "12345");
});

test("a code is found inside copied text", () => {
  assert.equal(findCode("123 456 is your Tebogwana sign-in code"), "123456");
  assert.equal(findCode("Expires in 15 minutes. Code 057353"), "057353");
  assert.equal(findCode("012 882 0851"), null);
  assert.equal(findCode("teacher19x@school.example"), null);
});
