// Syntax-aware autocomplete for the SQL textarea. It looks at the statement
// written so far and only offers what may come next: a statement starts with
// SELECT/INSERT/UPDATE/DELETE (never FROM), FROM is followed by table names,
// WHERE by columns of the tables in the statement, a column by an operator...

// ---------- tokens ----------

const TOKEN_RE = /'(?:[^']|'')*'?|"(?:[^"])*"?|\d+(?:\.\d+)?|[\p{L}_][\p{L}\p{N}_]*|<>|<=|>=|!=|\|\||[=<>*(),;.+\-/%]|\S/gu;

const KEYWORDS = new Set([
  "SELECT", "DISTINCT", "FROM", "WHERE", "AND", "OR", "NOT", "IN", "LIKE", "IS", "NULL", "BETWEEN",
  "ORDER", "GROUP", "BY", "ASC", "DESC", "LIMIT", "OFFSET", "HAVING", "AS", "JOIN", "INNER", "LEFT", "ON",
  "INSERT", "INTO", "VALUES", "UPDATE", "SET", "DELETE", "WITH",
]);

const FUNCTIONS = ["COUNT(", "SUM(", "AVG(", "MIN(", "MAX("];
const OPERATORS = ["=", "<>", "<", ">", "<=", ">=", "LIKE", "IN (", "IS NULL", "IS NOT NULL", "BETWEEN", "NOT"];
const STARTERS = ["SELECT", "INSERT INTO", "UPDATE", "DELETE FROM", "WITH"];

function tokenize(text) {
  return [...text.matchAll(TOKEN_RE)].map((m) => {
    const t = m[0];
    const upper = t.toUpperCase();
    let kind = "punct";
    if (t[0] === "'" || /^\d/.test(t)) kind = "value";
    else if (/^[\p{L}_"]/u.test(t)) kind = KEYWORDS.has(upper) ? "keyword" : "ident";
    else if (/^(=|<>|<=|>=|!=|<|>|\|\||[+\-/%])$/.test(t)) kind = "op";
    return { text: t, upper, kind };
  });
}

// ---------- grammar ----------

// Tables named in the statement and their aliases: { alias -> table }.
function tablesInStatement(tokens, tableNames) {
  const known = new Map(tableNames.map((t) => [t.toLowerCase(), t]));
  const aliases = new Map();
  const tables = [];
  for (let i = 0; i < tokens.length; i++) {
    const prev = tokens[i - 1]?.upper;
    if (!["FROM", "JOIN", "UPDATE", "INTO"].includes(prev)) continue;
    const table = known.get(tokens[i].text.toLowerCase());
    if (!table) continue;
    tables.push(table);
    aliases.set(table.toLowerCase(), table);
    let j = i + 1;
    if (tokens[j]?.upper === "AS") j++;
    if (tokens[j]?.kind === "ident") aliases.set(tokens[j].text.toLowerCase(), table);
  }
  return { tables, aliases };
}

// Which clause the cursor is in, and what the last complete token was.
function analyse(tokens) {
  let clause = null;
  let afterOperator = false;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const next = tokens[i + 1]?.upper;
    if (t.kind === "keyword") {
      if (t.upper === "GROUP" || t.upper === "ORDER") clause = t.upper;
      else if (t.upper === "INSERT") clause = "INSERT";
      else if (t.upper === "DELETE") clause = "DELETE";
      else if (["SELECT", "WHERE", "HAVING", "ON", "SET", "VALUES", "LIMIT", "UPDATE"].includes(t.upper)) clause = t.upper;
      else if (t.upper === "FROM" && clause !== "DELETE") clause = "FROM";
      else if (t.upper === "JOIN") clause = "JOIN";
      else if (t.upper === "INTO" && clause === "INSERT") clause = "INTO";
      if (["AND", "OR", "WHERE", "ON", "HAVING", "SET", "NOT"].includes(t.upper)) afterOperator = false;
      if (["LIKE", "IN", "BETWEEN"].includes(t.upper)) afterOperator = true;
      if (t.upper === "IS" && next !== "NOT") afterOperator = true;
    } else if (t.kind === "op") {
      afterOperator = true;
    } else if (t.text === "(" && tokens[i + 1]?.upper === "SELECT") {
      afterOperator = false;
    }
  }
  return { clause, last: tokens[tokens.length - 1] || null, afterOperator };
}

const kw = (...words) => words.map((w) => ({ text: w, kind: "keyword" }));

// Suggestions for the position right after `tokens` (the partial word excluded).
// `used` are the tables named anywhere in the statement, also after the cursor.
function suggestionsFor(tokens, used, schema, { includeAll }) {
  const columnsOf = (tables) => {
    const list = tables.length ? tables : Object.keys(schema);
    const seen = new Set();
    const out = [];
    for (const t of list) for (const c of schema[t] || []) if (!seen.has(c)) { seen.add(c); out.push({ text: c, kind: "column", detail: tables.length ? t : "" }); }
    return out;
  };
  const tableList = () => Object.keys(schema).map((t) => ({ text: t, kind: "table" }));
  const cols = () => columnsOf(used);
  const fns = () => FUNCTIONS.map((f) => ({ text: f, kind: "function" }));

  if (!tokens.length || tokens[tokens.length - 1].text === ";") return kw(...STARTERS);

  const { clause, last, afterOperator } = analyse(tokens);
  const L = last.upper;
  const isValueEnd = last.kind === "value" || last.text === ")" || L === "NULL" || (last.kind === "ident" && afterOperator);
  const isNameEnd = last.kind === "ident" || last.text === "*" || last.text === ")";

  switch (clause) {
    case "SELECT":
      if (L === "SELECT") return [...kw("DISTINCT", "*"), ...fns(), ...cols()];
      if (L === "DISTINCT" || last.text === "," || last.text === "(") return [...fns(), ...cols()];
      if (L === "AS") return [];
      if (isNameEnd || last.kind === "value") return kw("FROM", "AS");
      return cols();
    case "FROM":
    case "JOIN": {
      if (L === "FROM" || L === "JOIN") return tableList();
      if (L === "INNER" || L === "LEFT") return kw("JOIN");
      if (L === "AS") return [];
      const after = kw("WHERE", "INNER JOIN", "JOIN", "LEFT JOIN", "GROUP BY", "ORDER BY", "LIMIT");
      if (last.kind === "ident") return clause === "JOIN" ? [...kw("ON", "AS"), ...after] : [...kw("AS"), ...after];
      return after;
    }
    case "ON":
    case "WHERE":
    case "HAVING": {
      if (["WHERE", "AND", "OR", "ON", "NOT", "HAVING"].includes(L) || last.text === "(") {
        return clause === "HAVING" ? [...fns(), ...cols()] : [...kw("NOT"), ...cols()];
      }
      if (L === "IS") return kw("NULL", "NOT NULL");
      if (L === "IN") return [{ text: "(", kind: "punct" }];
      if (L === "BETWEEN" || L === "LIKE") return [];
      if (last.kind === "op") return clause === "ON" ? cols() : [];
      if (isValueEnd) {
        const tail = clause === "ON"
          ? kw("AND", "OR", "WHERE", "INNER JOIN", "JOIN", "GROUP BY", "ORDER BY", "LIMIT")
          : clause === "HAVING" ? kw("AND", "OR", "ORDER BY", "LIMIT")
          : kw("AND", "OR", "GROUP BY", "ORDER BY", "LIMIT");
        return tail;
      }
      if (last.kind === "ident" || (last.text === ")" && clause === "HAVING")) {
        return OPERATORS.map((o) => ({ text: o, kind: "operator" }));
      }
      return cols();
    }
    case "GROUP":
    case "ORDER":
      if (L === "GROUP" || L === "ORDER") return kw("BY");
      if (L === "BY" || last.text === ",") return clause === "ORDER" ? [...fns(), ...cols()] : cols();
      if (L === "ASC" || L === "DESC") return kw("LIMIT");
      if (isNameEnd) return clause === "ORDER" ? kw("DESC", "ASC", "LIMIT") : kw("HAVING", "ORDER BY", "LIMIT");
      return [];
    case "LIMIT":
      return last.kind === "value" ? kw("OFFSET") : [];
    case "UPDATE":
      if (L === "UPDATE") return tableList();
      return kw("SET");
    case "SET":
      if (L === "SET" || last.text === ",") return cols();
      if (last.kind === "ident" && !afterOperator) return [{ text: "=", kind: "operator" }];
      if (isValueEnd || last.kind === "value") return kw("WHERE");
      return cols();
    case "INSERT":
      return kw("INTO");
    case "INTO":
      if (L === "INTO") return tableList();
      if (last.text === "(" || last.text === ",") return cols();
      if (last.kind === "ident" && used.map((t) => t.toLowerCase()).includes(last.text.toLowerCase())) {
        return [{ text: "(", kind: "punct" }, ...kw("VALUES")];
      }
      if (last.text === ")") return kw("VALUES");
      return [];
    case "VALUES":
      return last.text === ")" ? [{ text: ",", kind: "punct" }] : [];
    case "DELETE":
      if (L === "DELETE") return kw("FROM");
      if (L === "FROM") return tableList();
      return kw("WHERE");
    default:
      return includeAll ? kw(...STARTERS) : [];
  }
}

// ---------- public API ----------

// Returns { from, to, items } for the text before `cursor`, where from..to is
// the partial word the chosen item replaces.
export function complete(text, cursor, schema, { includeAll = false } = {}) {
  const before = text.slice(0, cursor);
  const statementStart = before.lastIndexOf(";") + 1;
  const stmt = before.slice(statementStart);
  const endIdx = text.indexOf(";", cursor);
  const wholeStmt = text.slice(statementStart, endIdx === -1 ? text.length : endIdx);
  const { tables: used, aliases } = tablesInStatement(tokenize(wholeStmt), Object.keys(schema));

  // The partial word (possibly "alias.col") right before the cursor.
  const m = /([\p{L}_][\p{L}\p{N}_]*)?\.?([\p{L}_][\p{L}\p{N}_]*)?$/u.exec(stmt);
  const word = m ? m[0] : "";
  let qualifier = null;
  let prefix = word;
  if (word.includes(".")) {
    [qualifier, prefix] = word.split(".");
  }
  // Inside a string literal nothing is suggested.
  if (((stmt.match(/'/g) || []).length % 2) === 1) return null;

  const tokens = tokenize(stmt.slice(0, stmt.length - word.length));
  let items;
  if (qualifier !== null) {
    const table = aliases.get(qualifier.toLowerCase());
    items = table ? (schema[table] || []).map((c) => ({ text: c, kind: "column", detail: table })) : [];
  } else {
    items = suggestionsFor(tokens, used, schema, { includeAll });
  }

  if (!prefix && !includeAll && qualifier === null) return null;
  const p = (prefix || "").toLowerCase();
  const matches = items.filter((it) => it.text.toLowerCase().startsWith(p) && it.text.toLowerCase() !== p);
  if (!matches.length) return null;
  const from = cursor - (prefix || "").length;
  return { from, to: cursor, items: matches.slice(0, 10) };
}

// Pixel position of the caret inside a textarea (mirror-div technique).
function caretCoordinates(textarea, position) {
  const div = document.createElement("div");
  const style = getComputedStyle(textarea);
  for (const prop of ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "paddingTop",
    "paddingRight", "paddingBottom", "paddingLeft", "borderTopWidth", "borderLeftWidth", "boxSizing", "tabSize", "whiteSpace", "wordWrap"]) {
    div.style[prop] = style[prop];
  }
  div.style.position = "absolute";
  div.style.visibility = "hidden";
  div.style.whiteSpace = "pre-wrap";
  div.style.overflowWrap = "break-word";
  div.style.width = `${textarea.clientWidth}px`;
  div.textContent = textarea.value.slice(0, position);
  const span = document.createElement("span");
  span.textContent = "\u200b";
  div.appendChild(span);
  document.body.appendChild(div);
  const coords = { top: span.offsetTop - textarea.scrollTop, left: span.offsetLeft, height: parseFloat(style.lineHeight) || 20 };
  div.remove();
  return coords;
}

// Wires autocomplete to a textarea. `getSchema()` returns { table: [columns] }.
export function attachAutocomplete(textarea, getSchema) {
  const list = document.createElement("ul");
  list.className = "autocomplete";
  list.setAttribute("role", "listbox");
  list.hidden = true;
  textarea.parentElement.appendChild(list);

  let current = null; // { from, to, items }
  let selected = 0;

  function close() {
    current = null;
    list.hidden = true;
  }

  function show(result) {
    current = result;
    selected = 0;
    list.innerHTML = result.items
      .map((it, i) => `<li role="option" data-i="${i}" class="${i === 0 ? "active" : ""}">
        <span class="ac-text">${it.text.replace(/</g, "&lt;")}</span><span class="ac-kind">${
          it.kind === "column" ? (it.detail ? `veerg · ${it.detail}` : "veerg") : it.kind === "table" ? "tabel" : it.kind === "function" ? "funktsioon" : ""
        }</span></li>`)
      .join("");
    const pos = caretCoordinates(textarea, result.from);
    list.style.top = `${textarea.offsetTop + pos.top + pos.height + 4}px`;
    list.style.left = `${Math.min(textarea.offsetLeft + pos.left, textarea.offsetLeft + textarea.clientWidth - 220)}px`;
    list.hidden = false;
  }

  function update(includeAll = false) {
    const result = complete(textarea.value, textarea.selectionStart, getSchema(), { includeAll });
    if (result) show(result);
    else close();
  }

  function accept(index) {
    const item = current.items[index];
    const noSpace = item.text.endsWith("(") || item.text === "(" || item.text === ",";
    const insert = item.text + (noSpace ? "" : " ");
    const { from, to } = current;
    textarea.setRangeText(insert, from, to, "end");
    close();
    textarea.focus();
    textarea.dispatchEvent(new Event("input"));
  }

  function highlight(i) {
    selected = (i + current.items.length) % current.items.length;
    list.querySelectorAll("li").forEach((li, j) => li.classList.toggle("active", j === selected));
    list.children[selected]?.scrollIntoView({ block: "nearest" });
  }

  textarea.addEventListener("input", (e) => {
    if (e.isTrusted === false) return close();
    update();
  });
  textarea.addEventListener("keydown", (e) => {
    if (e.key === " " && e.ctrlKey) {
      e.preventDefault();
      update(true);
      return;
    }
    if (!current) return;
    if (e.key === "ArrowDown") { e.preventDefault(); highlight(selected + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); highlight(selected - 1); }
    else if ((e.key === "Tab" || e.key === "Enter") && !e.ctrlKey && !e.metaKey) { e.preventDefault(); accept(selected); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
  });
  textarea.addEventListener("blur", () => setTimeout(close, 150));
  textarea.addEventListener("click", close);
  list.addEventListener("mousedown", (e) => {
    const li = e.target.closest("li");
    if (!li) return;
    e.preventDefault();
    accept(Number(li.dataset.i));
  });
}
