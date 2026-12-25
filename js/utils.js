/* Shared helpers used by every ui-*.js file. Always loaded first. */
"use strict";
var reduceMotion = window.matchMedia
  ? window.matchMedia("(prefers-reduced-motion: reduce)")
  : { matches: false };
function prefersReduced() {
  return !!(reduceMotion && reduceMotion.matches);
}
function $(selector, context) {
  return (context || document).querySelector(selector);
}
function $$(selector, context) {
  return Array.prototype.slice.call(
    (context || document).querySelectorAll(selector),
  );
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, function (ch) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch];
  });
}

/* Escapes text and turns `inline code` into <code>. */
function fmt(text) {
  var escaped = esc(text);
  return escaped
    .split(/(`[^`]+`)/g)
    .map(function (part) {
      if (
        part.length > 1 &&
        part.charAt(0) === "`" &&
        part.charAt(part.length - 1) === "`"
      ) {
        return "<code>" + part.slice(1, -1) + "</code>";
      }
      return part;
    })
    .join("");
}
