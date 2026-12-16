// 확장을 작게 만든다. 원본(extension.js, extension.css)은 읽기 좋게 두고, 등록할 때만 줄인다.
const fs = require("fs");
const path = require("path");
const { deflateTight } = require("./tight.cjs");

/** 눌러 담은 글은 open()이 unpack()을 부른 뒤에야 쓸 수 있다. 그 전에 도는 함수에 적힌 글은 그대로 둔다. */
const EARLY = ["unpack", "open", "onKey", "watchRoom"]; // 켤 때 바로 부르는 함수와 그 함수가 부르는 것은 earlyOf()가 찾는다.
const LATER = new Set(["big"]); // 켤 때 부르지만, 안의 글은 그릴 때 쓰는 함수
const PACK_FROM = 12; // 이 바이트보다 긴 글만 눌러 담는다.
const SPLIT = "/* ========== 여기부터는";
/** 다른 확장이나 테마가 찾을 수 있는 이름과, 실행 중에 이어 붙여 만드는 이름은 줄이지 않는다. */
const KEEP = /^pp-(launcher|root|notice|in|out|tall|wide|square|mini-.*)$/;

const read = (file) => fs.readFileSync(path.join(__dirname, file), "utf8").replace(/\r\n/g, "\n");

/** 13비트를 글자 2개로 적는다(빈칸부터 ~ 까지 93글자, " 와 \ 는 뺀다). */
function toText(bytes) {
  const letter = (n) => String.fromCharCode(n + 32 + (n > 1) + (n > 58));
  let out = "", bits = 0, left = 0;
  const pair = (n) => { out += letter(Math.floor(n / 93)) + letter(n % 93); };
  for (const byte of bytes) {
    bits = (bits << 8) | byte;
    left += 8;
    if (left < 13) continue;
    left -= 13;
    pair(bits >> left);
    bits &= (1 << left) - 1;
  }
  if (left) pair(bits << (13 - left));
  return out;
}

const nameOf = (node, tree) => node.name?.getText(tree) ?? (node.parent.name && node.parent.initializer === node ? node.parent.name.getText(tree) : "");
/** 창을 열기 전에 도는 함수의 이름 */
function earlyOf(ts, tree) {
  const bodies = new Map();
  for (const x of tree.statements) {
    if (ts.isFunctionDeclaration(x)) bodies.set(x.name.text, x.body);
    else if (ts.isVariableStatement(x)) for (const d of x.declarationList.declarations) if (d.initializer && ts.isFunctionLike(d.initializer)) bodies.set(d.name.getText(tree), d.initializer.body);
  }
  const early = new Set(EARLY);
  const follow = (node, deep) => {
    if (!deep && ts.isFunctionLike(node)) return;
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const name = node.expression.text;
      if (bodies.has(name) && !early.has(name) && !LATER.has(name)) {
        early.add(name);
        follow(bodies.get(name), true);
      }
    }
    ts.forEachChild(node, (kid) => follow(kid, deep));
  };
  follow(tree, false);
  follow(bodies.get("watchRoom"), true);
  return early;
}
/** 태그 이름을 줄인 글자. extension.js의 h가 되돌린다. */
const TAGS = { span: "S", button: "B", div: "D", small: "M", label: "L", option: "O" };
/** 이름으로 바로 부르는 함수. this를 쓰지 않는 것만 적는다. */
const STATICS = /^(Math\.(round|max|min|floor)|Object\.(assign|entries|keys|fromEntries)|Array\.(isArray)|Date\.now|JSON\.(stringify|parse))$/;
/** 코드를 나무로 읽어서, 같은 뜻의 더 짧은 코드로 바꾼다. 눌러 담을 글은 words에 모은다. */
function shorten(js, words) {
  const ts = require("typescript");
  const tree = ts.createSourceFile("a.js", js, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const early = earlyOf(ts, tree);
  const edits = [], uses = new Map(), size = (text) => Buffer.byteLength(text);
  const edit = (node, text) => edits.push([node.getStart(tree), node.getEnd(), text]);
  const index = (text) => { if (!words.has(text)) words.set(text, words.size); return `WORDS[${words.get(text)}]`; };
  /** 여러 번 나오는 이름과 글은 한 번만 적고 짧은 이름으로 부른다. saved는 한 번 부를 때 주는 글자 수다. */
  const use = (text, saved, make) => { if (text.includes("|")) return; if (!uses.has(text)) uses.set(text, []); uses.get(text).push({ saved, make }); };
  const GLOBALS = new Set(["Boolean", "Object", "String", "Number", "Promise", "encodeURIComponent", "structuredClone", "marinara", "document", "Math", "Array"]);
  const globals = new Map(), statics = new Map();
  let joins = 0, throws = 0;
  const isClassText = (node) => ts.isPropertyAssignment(node.parent) && node.parent.name.getText(tree) === "class";
  const isTag = (node) => ts.isCallExpression(node.parent) && node.parent.arguments[0] === node && node.parent.expression.getText(tree) === "h";
  const isCall = (node, name) => ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && !node.expression.questionDotToken && node.expression.name.text === name && node.arguments.length === 1;
  const visit = (node, late) => {
    // x.filter(Boolean).join(s)는 $join(x, s)로, throw new Error(x)는 $throw(x)로, Math.round는 $Math_round로 적는다.
    if (isCall(node, "join") && isCall(node.expression.expression, "filter") && node.expression.expression.arguments[0].getText(tree) === "Boolean") {
      const from = node.expression.expression.expression.expression;
      joins++;
      edits.push([from.getStart(tree), from.getStart(tree), "$join("], [from.getEnd(), node.arguments[0].getStart(tree), ","]);
      visit(from, late);
      return visit(node.arguments[0], late);
    }
    if (ts.isThrowStatement(node) && ts.isNewExpression(node.expression) && node.expression.expression.getText(tree) === "Error" && node.expression.arguments?.length === 1) {
      const [text] = node.expression.arguments;
      throws++;
      edits.push([node.getStart(tree), text.getStart(tree), "$throw("]);
      return visit(text, late);
    }
    if (ts.isPropertyAccessExpression(node) && !node.questionDotToken && STATICS.test(node.getText(tree))) {
      const name = node.getText(tree), id = `$${name.replace(".", "_")}`;
      statics.set(name, id);
      return edit(node, id);
    }
    if (ts.isFunctionLike(node) && !late) {
      const name = nameOf(node, tree);
      late = name && !early.has(name) ? "yes" : "no";
    }
    if (ts.isVariableDeclarationList(node) && node.flags & ts.NodeFlags.Const) edits.push([node.getStart(tree), node.getStart(tree) + 5, "let"]);
    if (ts.isCallExpression(node) && node.expression.getText(tree) === "h" && node.arguments[1]?.getText(tree) === "{}") edit(node.arguments[1], "0");
    if (ts.isPropertyAccessExpression(node)) {
      const name = node.name.text, dot = node.questionDotToken;
      const from = (dot ?? node.getChildren(tree).find((x) => x.kind === ts.SyntaxKind.DotToken)).getStart(tree);
      use(name, name.length - (dot ? 4 : 3), (id) => edits.push([from, node.name.getEnd(), `${dot ? "?." : ""}[${id}]`]));
    } else if (ts.isPropertyAssignment(node) && !ts.isComputedPropertyName(node.name) && !ts.isNumericLiteral(node.name) && node.name.text !== "class") {
      const { text } = node.name;
      use(text, text.length - (/^[A-Za-z_$][\w$]*$/.test(text) ? 4 : 2), (id) => edit(node.name, `[${id}]`));
    } else if (ts.isStringLiteral(node) && !isTag(node) && !(ts.isPropertyAssignment(node.parent) && node.parent.name === node) && node.text.length < 20_000) {
      if (late === "yes" && size(node.text) >= PACK_FROM && !isClassText(node)) edit(node, index(node.text));
      else if (!isClassText(node) && node.text) use(node.text, size(node.text), (id) => edit(node, id));
    } else if (node.kind === ts.SyntaxKind.NoSubstitutionTemplateLiteral && late === "yes" && size(node.text) >= PACK_FROM && ts.isExpression(node.parent) && !ts.isTaggedTemplateExpression(node.parent)) edit(node, index(node.text));
    else if (late === "yes" && [ts.SyntaxKind.TemplateHead, ts.SyntaxKind.TemplateMiddle, ts.SyntaxKind.TemplateTail].includes(node.kind) && size(node.text) >= PACK_FROM + 4) {
      const open = node.kind === ts.SyntaxKind.TemplateHead ? "`" : "}", close = node.kind === ts.SyntaxKind.TemplateTail ? "`" : "${";
      edit(node, `${open}\${${index(node.text)}}${close}`);
    } else if (ts.isIdentifier(node) && GLOBALS.has(node.text) && !(ts.isPropertyAccessExpression(node.parent) && node.parent.name === node) && !ts.isShorthandPropertyAssignment(node.parent) && !(ts.isPropertyAssignment(node.parent) && node.parent.name === node)) {
      if (!globals.has(node.text)) globals.set(node.text, []);
      globals.get(node.text).push(node);
    }
    ts.forEachChild(node, (kid) => visit(kid, late));
  };
  visit(tree, "");
  const names = [];
  for (const [text, all] of uses) {
    const good = all.filter((x) => x.saved > 0);
    if (good.reduce((n, x) => n + x.saved, 0) <= size(text) + 4) continue;
    for (const x of good) x.make(`$n${names.length}`);
    names.push(text);
  }
  const short = [...globals].filter(([name, all]) => all.length * (name.length - 2) > name.length + 4);
  for (const [name, all] of short) for (const node of all) edit(node, `$g${name}`);
  let out = js;
  for (const [from, to, text] of edits.sort((x, y) => y[0] - x[0] || y[1] - x[1])) out = out.slice(0, from) + text + out.slice(to);
  const helpers = `${joins ? "let $join = (x, s) => x.filter(Boolean).join(s);\n" : ""}${throws ? "let $throw = (x) => { throw new Error(x); };\n" : ""}let ${[...statics].map(([name, id]) => `${id} = ${name}`)};\n`;
  return `let WORDS = [];\n${helpers}let [${names.map((_, i) => `$n${i}`)}] = ${JSON.stringify(names.join("|"))}.split("|");\nlet ${short.map(([name]) => `$g${name} = ${name}`)};\n${out}`;
}

/** 다른 값을 안 쓰고 적어 둔 표(const 이름 = { … } 또는 [ … ])의 이름. 켤 때 바로 쓰는 표는 뺀다. */
function tablesOf(js) {
  const ts = require("typescript");
  const tree = ts.createSourceFile("a.js", js, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const plain = (node) => ts.isStringLiteralLike(node) || ts.isNumericLiteral(node) || [ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword, ts.SyntaxKind.NullKeyword].includes(node.kind)
    || (ts.isArrayLiteralExpression(node) && node.elements.every(plain)) || (ts.isObjectLiteralExpression(node) && node.properties.every((x) => ts.isPropertyAssignment(x) && !ts.isComputedPropertyName(x.name) && plain(x.initializer)));
  const found = tree.statements.filter((x) => ts.isVariableStatement(x) && x.declarationList.declarations.length === 1).map((x) => [x, x.declarationList.declarations[0]])
    .filter(([x, d]) => d.initializer && x.getText(tree).startsWith("const ") && x.getText(tree).length > 120 && plain(d.initializer) && !ts.isStringLiteral(d.initializer));
  const first = earlyOf(ts, tree), early = new Set(); // 함수 밖에서 부르는 이름과, 창을 열기 전에 도는 함수가 부르는 이름
  const visit = (node) => {
    if (ts.isFunctionLike(node)) {
      const name = nameOf(node, tree);
      if (name && (name === "open" || !first.has(name))) return; // open()은 거의 다 푼 뒤에 돈다.
    }
    if (ts.isIdentifier(node) && !(ts.isVariableDeclaration(node.parent) && node.parent.name === node)) early.add(node.text);
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return found.filter(([, d]) => !early.has(d.name.text)).map(([x, d]) => [x.getText(tree), d.name.text, d.initializer.getText(tree)]);
}

// 비슷한 글끼리 가까이 두면 더 작게 눌린다. 여기 없는 이름은 맨 뒤로 간다.
const NEAR = "LINES GLYPHS HOW LETTER_GLYPHS OS w FOLDER_LABELS LETTER_LABELS SETUP HEATS LABELS BLANK BARE TUNES CALL_RULES THINK_RULES ALBUM_RULES REPLY LANG_AUTO MUSIC_SHAPE KIT_SHAPE MUSIC_RULES CARD_ROWS ALBUM OLDER SYSTEM ADD_SYSTEM SHOTS KIT_RULES PLANT_SHAPE MINE_SYSTEM PLANT_RULES TAKE_SYSTEM ASK_RULES DRAW_RULES LOOKS MADE_SHAPE SHOT_RULES RING_RULES MADE_RULES DEED_RULES".split(" ");
let last = null; // 누르는 데 몇 초가 걸리므로, 파일이 그대로면 만들어 둔 것을 쓴다.
function build() {
  const esbuild = require("esbuild");
  let js = read("extension.js");
  const css = read("extension.css");
  if (last?.from === js + css) return last.made;
  const from = js + css;
  const squeeze = (source, loader, more = {}) => esbuild.transformSync(source, { loader, minify: true, charset: "utf8", legalComments: "none", ...more }).code.trim();

  // 1. 긴 글과 표를 코드에서 떼어 낸다.
  const blocks = [...js.matchAll(/^const ([A-Z][A-Z_]*) = (`[^]*?`);\n/gm)];
  const list = /^const EXTRA_GLYPHS = .*$/m.exec(js)[0];
  const tables = tablesOf(js).filter(([, name]) => name !== "EXTRA_GLYPHS" && !blocks.some((x) => x[1] === name));
  blocks.push(...tables);
  const names = blocks.map(([, name]) => name);
  const values = new Function(`${list}\n${blocks.map(([all]) => all).join("\n")}\nreturn {${names}};`)();
  for (const [all] of blocks) js = js.replace(all, () => "");
  const key = (i) => `t${i.toString(36)}`;

  // 2. 켤 때 바로 쓰는 모양만 따로 두고, 나머지는 함께 눌러 담는다. 클래스 이름은 많이 나오는 것일수록 짧게 바꾼다.
  const at = css.indexOf(SPLIT);
  if (at < 0) throw new Error("extension.css에 나누는 줄이 없어요");
  let head = squeeze(css.slice(0, at), "css"), rest = squeeze(css.slice(at), "css");
  const classes = new Set([...`${head}${rest}`.matchAll(/\.(pp-[\w-]+)/g)].map((m) => m[1]).filter((name) => !KEEP.test(name)));
  const count = new Map();
  for (const [name] of `${js}${rest}${head}`.matchAll(/pp-[\w-]+/g)) if (classes.has(name)) count.set(name, (count.get(name) ?? 0) + 1);
  const short = new Map([...count].sort((x, y) => y[1] - x[1]).map(([name], i) => [name, `_${i.toString(36)}`]));
  [js, head, rest] = [js, head, rest].map((text) => text.replace(/pp-[\w-]+/g, (name) => short.get(name) ?? name));
  const words = new Map();
  const opened = "  skin = document.createElement(";
  if (!js.includes(opened)) throw new Error("눌러 담은 글을 푸는 자리를 찾지 못했어요");
  js = shorten(js.replace(opened, () => `  WORDS = TEXT.w;\n${opened}`), words);
  const place = (name) => (NEAR.indexOf(name) + 1 || Infinity);
  const parts = [["w", "w", [...words.keys()]], ...names.map((name, i) => [name, key(i), values[name]])].sort(([a], [b]) => (place(a) === place(b) ? 0 : place(a) - place(b)));
  const packed = deflateTight(Buffer.from(JSON.stringify({ css: rest, ...Object.fromEntries(parts.map(([, k, value]) => [k, value])) })));
  const empty = 'let PACK = "", PACK_SIZE = 0;';
  if (!js.includes(empty)) throw new Error("PACK 자리를 찾지 못했어요");
  js = js.replace(empty, () => `let PACK = "${toText(packed)}", PACK_SIZE = ${packed.length};`);

  // 3. 줄이고, h("div", { class: "x" })를 h("div x")로 바꾼다.
  let code = squeeze(js, "js", { format: "esm", target: "es2022", define: Object.fromEntries(names.map((name, i) => [name, `TEXT.${key(i)}`])) });
  const calls = new Map();
  const call = /([\w$]+)\("([a-z]+\d?)",\{class:"([^"\\]*)"(,|\})/g;
  for (const [, fn] of code.matchAll(call)) calls.set(fn, (calls.get(fn) ?? 0) + 1);
  const h = [...calls].sort((x, y) => y[1] - x[1])[0][0];
  code = code.replace(call, (all, fn, tag, cls, end) => (fn === h ? `${fn}("${tag} ${cls}",${end === "," ? "{" : "0"}` : all)).replace(/("[a-z]+\d? [^"]*"),0\)/g, "$1)");
  code = code.replace(new RegExp(`(?<![\\w$])${h.replace(/\$/g, "\\$&")}\\("(${Object.keys(TAGS).join("|")})(?=[ "])`, "g"), (all, tag) => `${h}("${TAGS[tag]}`);
  last = { from, made: { js: code, css: head, classes: Object.fromEntries(short) } };
  return last.made;
}

module.exports = { build };
if (require.main === module) {
  const { js, css } = build();
  const size = (text) => `${(Buffer.byteLength(text) / 1024).toFixed(1)}KB`;
  console.log(`js ${size(js)}, css ${size(css)}`);
  if (process.argv[2]) for (const [name, text] of [["extension.js", js], ["extension.css", css]]) fs.writeFileSync(path.join(process.argv[2], name), text);
}
