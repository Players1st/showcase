// Shows the current year (Japan time) in the footer copyright of every page.
// The year written in the HTML stays as the fallback, and is never moved backwards
// (e.g. when the visitor's clock is wrong).
(function () {
  'use strict';

  var year = new Date(Date.now() + 9 * 60 * 60 * 1000).getUTCFullYear();
  var pattern = /(©\s*)(\d{4})(?=\s+(?:Players1st Inc\.|株式会社プレイヤーズファースト))/;
  var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);

  while (walker.nextNode()) {
    var node = walker.currentNode;
    var match = node.nodeValue.match(pattern);
    if (match && year > Number(match[2])) {
      node.nodeValue = node.nodeValue.replace(pattern, '$1' + year);
    }
  }
})();
