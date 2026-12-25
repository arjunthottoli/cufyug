/* Question paper archive
   Reads window.PAPERS (data/papers.js) and builds the page.
   Each entry only needs: { name, program, semester, url }.
   Title, codes, exam and "scheme" are read from the file name:
     [scheme ]title - CODE1-CODE2 -month year.pdf                              */

(function () {
  "use strict";

  var MONTHS = {
    january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
    july: 7, august: 8, september: 9, october: 10, november: 11, december: 12
  };
  var SEMESTER_NAMES = ["", "1", "2", "3", "4", "5", "6", "7", "8"];
  var NAME_RE = /^(?:(scheme)\s+)?(.+?)\s-\s(\S+)\s-([^\s\d]+)\s(\d{4})$/i;

  /* ---------- Read the data ---------- */

  function parse(entry) {
    var base = String(entry.name || "").replace(/\.pdf$/i, "").trim();
    var m = NAME_RE.exec(base);
    var paper = {
      program: entry.program || "FYUG",
      semester: Number(entry.semester) || 0,
      url: entry.url,
      raw: base
    };
    if (m) {
      var monthName = m[4].toLowerCase();
      paper.kind = m[1] ? "scheme" : "paper";
      paper.title = m[2].trim();
      paper.codes = m[3].split("-").filter(Boolean);
      paper.exam = monthName + " " + m[5];
      paper.examLabel = monthName.charAt(0).toUpperCase() + monthName.slice(1) + " " + m[5];
      paper.sortKey = Number(m[5]) * 100 + (MONTHS[monthName] || 0);
    } else {
      /* A name in a different format: still list it, just without the details. */
      paper.kind = /^scheme\b/i.test(base) ? "scheme" : "paper";
      paper.title = base;
      paper.codes = [];
      paper.exam = "";
      paper.examLabel = "";
      paper.sortKey = 0;
    }
    paper.haystack = (paper.title + " " + paper.codes.join(" ") + " " +
      paper.exam + " " + paper.program + " semester " + paper.semester +
      " " + paper.kind).toLowerCase();
    return paper;
  }

  var papers = (window.PAPERS || []).map(parse);

  /* ---------- State (kept in the address bar so filtered views can be shared) ---------- */

  var state = { q: "", program: "", semester: "", exam: "", kind: "", sort: "newest" };

  function readUrl() {
    var p = new URLSearchParams(location.search);
    Object.keys(state).forEach(function (k) {
      if (p.has(k)) state[k] = p.get(k);
    });
  }

  function writeUrl() {
    var p = new URLSearchParams();
    Object.keys(state).forEach(function (k) {
      var def = k === "sort" ? "newest" : "";
      if (state[k] && state[k] !== def) p.set(k, state[k]);
    });
    var qs = p.toString();
    history.replaceState(null, "", qs ? "?" + qs : location.pathname);
  }

  /* ---------- Small helpers ---------- */

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") node.textContent = attrs[k];
      else if (k === "class") node.className = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { node.appendChild(c); });
    return node;
  }

  function unique(list) {
    return list.filter(function (v, i) { return v && list.indexOf(v) === i; });
  }

  /* Wrap the searched words in <mark>, without ever using innerHTML. */
  function highlight(text, words) {
    var frag = document.createDocumentFragment();
    if (!words.length) { frag.appendChild(document.createTextNode(text)); return frag; }
    var lower = text.toLowerCase();
    var spans = [];
    words.forEach(function (w) {
      var from = 0, at;
      while ((at = lower.indexOf(w, from)) !== -1) {
        spans.push([at, at + w.length]);
        from = at + w.length;
      }
    });
    spans.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [];
    spans.forEach(function (s) {
      var last = merged[merged.length - 1];
      if (last && s[0] <= last[1]) last[1] = Math.max(last[1], s[1]);
      else merged.push(s.slice());
    });
    var pos = 0;
    merged.forEach(function (s) {
      if (s[0] > pos) frag.appendChild(document.createTextNode(text.slice(pos, s[0])));
      frag.appendChild(el("mark", { text: text.slice(s[0], s[1]) }));
      pos = s[1];
    });
    if (pos < text.length) frag.appendChild(document.createTextNode(text.slice(pos)));
    return frag;
  }

  /* ---------- Filters ---------- */

  function chipGroup(containerId, key, options) {
    var box = document.getElementById(containerId);
    box.textContent = "";
    options.forEach(function (opt) {
      var b = el("button", { type: "button", class: "chip", text: opt.label });
      b.setAttribute("aria-pressed", String(state[key] === opt.value));
      b.addEventListener("click", function () {
        state[key] = opt.value;
        update();
      });
      box.appendChild(b);
    });
  }

  function buildFilters() {
    chipGroup("f-program", "program", [
      { value: "", label: "All" },
      { value: "FYUG", label: "Degree (FYUG)" },
      { value: "PG", label: "PG" }
    ]);

    var sems = unique(papers.map(function (p) { return p.semester; }))
      .sort(function (a, b) { return a - b; });
    chipGroup("f-semester", "semester",
      [{ value: "", label: "All" }].concat(sems.map(function (s) {
        return { value: String(s), label: String(s) };
      })));

    var exams = unique(papers.map(function (p) { return p.exam; }))
      .map(function (e) {
        var p = papers.filter(function (x) { return x.exam === e; })[0];
        return { value: e, label: p.examLabel, key: p.sortKey };
      })
      .sort(function (a, b) { return b.key - a.key; });
    chipGroup("f-exam", "exam", [{ value: "", label: "All" }].concat(exams));

    chipGroup("f-kind", "kind", [
      { value: "", label: "All" },
      { value: "paper", label: "Question papers" },
      { value: "scheme", label: "Schemes" }
    ]);
  }

  /* ---------- Filtering, sorting, drawing ---------- */

  function matches(p, words) {
    if (state.program && p.program !== state.program) return false;
    if (state.semester && String(p.semester) !== state.semester) return false;
    if (state.exam && p.exam !== state.exam) return false;
    if (state.kind && p.kind !== state.kind) return false;
    return words.every(function (w) { return p.haystack.indexOf(w) !== -1; });
  }

  function sorter() {
    if (state.sort === "title") {
      return function (a, b) { return a.title.localeCompare(b.title); };
    }
    if (state.sort === "code") {
      return function (a, b) {
        return (a.codes[0] || "").localeCompare(b.codes[0] || "") || a.title.localeCompare(b.title);
      };
    }
    return function (a, b) { return b.sortKey - a.sortKey || a.title.localeCompare(b.title); };
  }

  function paperRow(p, words) {
    var code = el("div", { class: "code" });
    code.appendChild(highlight(p.codes[0] || "No code", words));
    if (p.codes.length > 1) {
      code.appendChild(el("small", { text: "also " + p.codes.slice(1).join(", ") }));
    }

    var title = el("h3", { class: "title" });
    title.appendChild(highlight(p.title, words));
    if (p.kind === "scheme") title.appendChild(el("span", { class: "badge", text: "Scheme" }));

    var metaText = p.examLabel ? "Exam: " + p.examLabel : "Exam month not in file name";
    var info = el("div", {}, [title, el("p", { class: "meta", text: metaText })]);

    var open = el("a", {
      class: "open",
      href: p.url,
      target: "_blank",
      rel: "noopener",
      "aria-label": "Open PDF: " + p.title
    });
    open.textContent = "Open PDF";

    return el("li", { class: "paper" }, [code, info, open]);
  }

  function draw() {
    var words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    var shown = papers.filter(function (p) { return matches(p, words); }).sort(sorter());
    var out = document.getElementById("results");
    out.textContent = "";

    document.getElementById("count").textContent =
      shown.length === 0 ? "No papers match." :
      shown.length === 1 ? "1 paper" : shown.length + " papers";

    if (!shown.length) {
      var msg = el("div", { class: "empty" });
      msg.appendChild(document.createTextNode(
        papers.length ? "Nothing matches these filters. Try fewer words, or " :
                        "No papers have been added yet. Add them to data/papers.js, as described in the README. "));
      if (papers.length) {
        var b = el("button", { type: "button", text: "clear the filters" });
        b.addEventListener("click", reset);
        msg.appendChild(b);
        msg.appendChild(document.createTextNode("."));
      }
      out.appendChild(msg);
      return;
    }

    /* Group by programme and semester, in reading order. */
    var groups = {};
    shown.forEach(function (p) {
      var key = p.program + "|" + p.semester;
      (groups[key] = groups[key] || []).push(p);
    });
    Object.keys(groups).sort(function (a, b) {
      var A = a.split("|"), B = b.split("|");
      if (A[0] !== B[0]) return A[0] === "FYUG" ? -1 : 1;
      return Number(A[1]) - Number(B[1]);
    }).forEach(function (key) {
      var parts = key.split("|");
      var label = (parts[0] === "FYUG" ? "Degree" : "PG") +
        (parts[1] !== "0" ? ", semester " + parts[1] : "");
      var list = el("ul", { class: "papers" });
      groups[key].forEach(function (p) { list.appendChild(paperRow(p, words)); });
      var head = el("div", { class: "group-head" }, [
        el("h2", { text: label }),
        el("span", { text: groups[key].length === 1 ? "1 paper" : groups[key].length + " papers" })
      ]);
      out.appendChild(el("section", { class: "group" }, [head, list]));
    });
  }

  function update() {
    buildFilters();
    writeUrl();
    draw();
  }

  function reset() {
    state = { q: "", program: "", semester: "", exam: "", kind: "", sort: "newest" };
    document.getElementById("q").value = "";
    document.getElementById("sort").value = "newest";
    update();
  }

  /* ---------- Start ---------- */

  readUrl();
  var q = document.getElementById("q");
  var sort = document.getElementById("sort");
  q.value = state.q;
  sort.value = state.sort;

  q.addEventListener("input", function () { state.q = q.value; writeUrl(); draw(); });
  sort.addEventListener("change", function () { state.sort = sort.value; writeUrl(); draw(); });
  document.getElementById("reset").addEventListener("click", reset);

  update();
})();
