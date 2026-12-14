/* Exact pixel cells, with adjoining runs of the same colour merged horizontally
   and vertically. No tracing, interpolation or embedded raster image. */
(function (host) {
  "use strict";
  function shapes(rgba, width, x0, y0, x1, y1) {
    const colours = new Map(),
      rows = new Map();
    let rectangles = 0;
    function paint(v) {
      const { ink, left, top, span, depth } = v;
      if (!colours.has(ink)) colours.set(ink, []);
      colours.get(ink).push("M" + left + " " + top + "h" + span + "v" + depth + "h-" + span + "Z");
      ++rectangles;
    }
    for (let y = y0; y < y1; y++) {
      let pos = (y * width + x0) * 4;
      for (let x = x0; x < x1;) {
        const left = x,
          r = rgba[pos],
          g = rgba[pos + 1],
          b = rgba[pos + 2],
          a = rgba[pos + 3];
        do {
          x++;
          pos += 4;
        } while (x < x1 && r === rgba[pos] && g === rgba[pos + 1] && b === rgba[pos + 2] && a === rgba[pos + 3]);
        if (!a) continue;
        const ink = (r << 16) | (g << 8) | b;
        const prev = rows.get(left);
        if (prev && prev.ink === ink && prev.span === x - left && prev.top + prev.depth === y) prev.depth++;
        else {
          if (prev) paint(prev);
          rows.set(left, { ink, left, top: y, span: x - left, depth: 1 });
        }
      }
    }
    for (const v of rows.values()) paint(v);
    const paths = [];
    for (const [colour, parts] of colours) {
      const fill = colour.toString(16).padStart(6, "0");
      for (let i = 0; i < parts.length; i += 4096)
        paths.push('<path fill="#' + fill + '" d="' + parts.slice(i, i + 4096).join("") + '"/>');
    }
    return { body: paths.join("\n"), rectangles, swatches: colours.size };
  }
  if (typeof module !== "undefined") module.exports = { shapes };
  else host.pixelGeometry = shapes;
})(globalThis);
