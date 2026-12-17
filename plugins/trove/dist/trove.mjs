#!/usr/bin/env node
// trove 0.13.1: bundled CLI and engine (@trove/core, marked). Node 22+, no dependencies.

// bin/trove.mjs
import { existsSync as existsSync4, readFileSync as readFileSync5, realpathSync as realpathSync4, statSync as statSync3 } from "node:fs";
import { basename as basename5, dirname as dirname4, join as join6, relative as relative2, resolve as resolve2, sep as sep2 } from "node:path";
import { text as stdin } from "node:stream/consumers";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

// ../core/src/types.ts
var DEFAULT_DOC_TYPES = [
  { id: "md", label: "Markdown", extensions: [".md", ".markdown"], kind: "markdown", enabled: true },
  { id: "html", label: "HTML", extensions: [".html", ".htm"], kind: "html", enabled: true },
  { id: "mdx", label: "MDX", extensions: [".mdx"], kind: "markdown", enabled: false },
  { id: "txt", label: "Plain text", extensions: [".txt"], kind: "text", enabled: false }
];
var DEFAULT_SETTINGS = {
  types: {},
  exclude: [],
  theme: "system",
  scope: "uncommitted",
  base: null,
  showNew: true
};
var AGENT_LABELS = { claude: "Claude", codex: "Codex", other: "the agent" };

// ../core/src/app.ts
import { execFile } from "node:child_process";
import { appendFileSync, existsSync as existsSync2, mkdirSync as mkdirSync3, readFileSync as readFileSync3, realpathSync as realpathSync2, rmSync as rmSync3, statSync as statSync2, writeFileSync as writeFileSync3 } from "node:fs";
import { createServer, request } from "node:http";
import { randomUUID } from "node:crypto";
import { basename as basename3, dirname as dirname2, extname, join as join4, relative, resolve, sep } from "node:path";

// ../core/src/vendor/marked.esm.mjs
function I() {
  return { async: false, breaks: false, extensions: null, gfm: true, hooks: null, pedantic: false, renderer: null, silent: false, tokenizer: null, walkTokens: null };
}
var y = I();
function W(l3) {
  y = l3;
}
var A = { exec: () => null };
function C(l3) {
  let e = [];
  return (t) => {
    let n = Math.max(0, Math.min(3, t - 1)), s = e[n];
    return s || (s = l3(n), e[n] = s), s;
  };
}
function h(l3, e = "") {
  let t = typeof l3 == "string" ? l3 : l3.source, n = { replace: (s, r) => {
    let o = typeof r == "string" ? r : r.source;
    return o = o.replace(x.caret, "$1"), t = t.replace(s, o), n;
  }, getRegex: () => new RegExp(t, e) };
  return n;
}
var _e = ((l3 = "") => {
  try {
    return !!new RegExp("(?<=1)(?<!1)" + l3);
  } catch {
    return false;
  }
})();
var x = { codeRemoveIndent: /^(?: {0,3}\t| {1,4})/gm, outputLinkReplace: /\\([\[\]])/g, indentCodeCompensation: /^(\s+)(?:```)/, beginningSpace: /^\s+/, endingHash: /#$/, startingSpaceChar: /^ /, endingSpaceChar: / $/, endingSpaceTabChar: /[ \t]$/, nonSpaceChar: /[^ ]/, newLineCharGlobal: /\n/g, tabCharGlobal: /\t/g, leadingSpaceTab: /^[ \t]+/, multipleSpaceGlobal: /\s+/g, blankLine: /^[ \t]*$/, doubleBlankLine: /\n[ \t]*\n[ \t]*$/, blockquoteStart: /^ {0,3}>/, blockquoteSetextReplace: /\n {0,3}((?:=+|-+) *)(?=\n|$)/g, blockquoteSetextReplace2: /^ {0,3}>[ \t]?/gm, listReplaceNesting: /^ {1,4}(?=( {4})*[^ ])/g, listIsTask: /^\[[ xX]\] +\S/, listReplaceTask: /^\[[ xX]\] +/, listTaskCheckbox: /\[[ xX]\]/, anyLine: /\n.*\n/, hrefBrackets: /^<(.*)>$/, tableDelimiter: /[:|]/, tableAlignChars: /^\||\| *$/g, tableRowBlankLine: /\n[ \t]*$/, tableAlignRight: /^ *-+: *$/, tableAlignCenter: /^ *:-+: *$/, tableAlignLeft: /^ *:-+ *$/, startATag: /^<a /i, endATag: /^<\/a>/i, startPreScriptTag: /^<(pre|code|kbd|script)(\s|>)/i, endPreScriptTag: /^<\/(pre|code|kbd|script)(\s|>)/i, startAngleBracket: /^</, endAngleBracket: />$/, pedanticHrefTitle: /^([^'"]*[^\s])\s+(['"])(.*)\2/, unicodeAlphaNumeric: /[\p{L}\p{N}]/u, numericCharacterReference: /&#(?:(\d{1,7})|[Xx]([A-Fa-f0-9]{1,6}));/g, escapeTest: /[&<>"']/, escapeReplace: /[&<>"']/g, escapeTestNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/, escapeReplaceNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g, caret: /(^|[^\[])\^/g, percentDecode: /%25/g, findPipe: /\|/g, splitPipe: / \|/, slashPipe: /\\\|/g, carriageReturn: /\r\n|\r/g, spaceLine: /^ +$/gm, notSpaceStart: /^\S*/, endingNewline: /\n$/, listItemRegex: (l3) => new RegExp(`^( {0,3}${l3})((?:[	 ][^\\n]*)?(?:\\n|$))`), nextBulletRegex: C((l3) => new RegExp(`^ {0,${l3}}(?:[*+-]|\\d{1,9}[.)])((?:[ 	][^\\n]*)?(?:\\n|$))`)), hrRegex: C((l3) => new RegExp(`^ {0,${l3}}((?:-[ 	]*){3,}|(?:_[ 	]*){3,}|(?:\\*[ 	]*){3,})(?:\\n+|$)`)), fencesBeginRegex: C((l3) => new RegExp(`^ {0,${l3}}(?:\`\`\`|~~~)`)), headingBeginRegex: C((l3) => new RegExp(`^ {0,${l3}}#`)), htmlBeginRegex: C((l3) => new RegExp(`^ {0,${l3}}(?:</?(?:${N})(?: +|$|/?>)|<(?:script|pre|style|textarea|!--))`, "i")), blockquoteBeginRegex: C((l3) => new RegExp(`^ {0,${l3}}>`)) };
var $e = /^(?:[ \t]*(?:\n|$))+/;
var Le = /^((?: {4}| {0,3}\t)[^\n]+(?:\n(?:[ \t]*(?:\n|$))*)?)+/;
var ze = /^ {0,3}(`{3,}(?=[^`\n]*(?:\n|$))|~{3,})([^\n]*)(?:\n|$)(?:|([\s\S]*?)(?:\n|$))(?: {0,3}\1[~`]* *(?=\n|$)|$)/;
var G = /^ {0,3}((?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/;
var Ae = /^ {0,3}(#{1,6})(?=\s|$)(.*)(?:\n+|$)/;
var J = / {0,3}(?:[*+-]|\d{1,9}[.)])/;
var ce = /^(?!bull |blockCode|fences|blockquote|heading|html|table)((?:.|\n(?!\s*?\n|bull |fences|blockquote|heading|hr|html|table))+?)\n {0,3}(=+|-+) *(?:\n+|$)/;
var he = h(ce).replace(/bull/g, J).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, / {0,3}#{1,6}(?:\s|$)/).replace(/hr/g, / {0,3}(?:(?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/).replace(/html/g, / {0,3}<[^\n>]+>\n/).replace(/\|table/g, "").getRegex();
var Ee = h(ce).replace(/bull/g, J).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, / {0,3}#{1,6}(?:\s|$)/).replace(/hr/g, / {0,3}(?:(?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/).replace(/html/g, / {0,3}<[^\n>]+>\n/).replace(/table/g, / {0,3}\|?(?:[:\- ]*\|)+[\:\- ]*\n/).getRegex();
var V = /^([^\n]+(?:\n(?!hr|heading|lheading|blockquote|fences|list|html|table|[ \t]+\n)[^\n]+)*)/;
var Me = /^[^\n]+/;
var Y = /(?!\s*\])(?:\\[\s\S]|[^\[\]\\])+/;
var Ie = h(/^ {0,3}\[(label)\]: *(?:\n[ \t]*)?([^<\s][^\s]*|<.*?>)(?:(?: +(?:\n[ \t]*)?| *\n[ \t]*)(title))? *(?:\n+|$)/).replace("label", Y).replace("title", /(?:"(?:\\"?|[^"\\])*"|'[^'\n]*(?:\n[^'\n]+)*\n?'|\([^()]*\))/).getRegex();
var Ce = h(/^(bull)([ \t][^\n]*?)?(?:\n|$)/).replace(/bull/g, J).getRegex();
var N = "address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|meta|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul";
var ee = /<!--(?:-?>|[\s\S]*?(?:-->|$))/;
var Be = h("^ {0,3}(?:<(script|pre|style|textarea)[\\s>][\\s\\S]*?(?:</\\1>[^\\n]*\\n*|$)|comment[^\\n]*(\\n+|$)|<\\?[\\s\\S]*?(?:\\?>[^\\n]*\\n*|$)|<![A-Z][\\s\\S]*?(?:>[^\\n]*\\n*|$)|<!\\[CDATA\\[[\\s\\S]*?(?:\\]\\]>[^\\n]*\\n*|$)|</?(tag)(?: +|\\n|/?>)[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|<(?!script|pre|style|textarea)([a-z][a-z0-9-]*)(?:attribute)*? */?>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|</(?!script|pre|style|textarea)[a-z][a-z0-9-]*\\s*>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$))", "i").replace("comment", ee).replace("tag", N).replace("attribute", / +[a-zA-Z:_][\w.:-]*(?: *= *"[^"\n]*"| *= *'[^'\n]*'| *= *[^\s"'=<>`]+)?/).getRegex();
var de = (l3) => h(V).replace("hr", G).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("|lheading", "").replace("|table", "").replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace("list", l3).replace("html", "</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag", N).getRegex();
var De = de(/ {0,3}(?:[*+-]|1[.)])[ \t]+[^ \t\n]/);
var qe = de(/ {0,3}(?:[*+-]|\d{1,9}[.)])(?:[ \t]|\n|$)/);
var ve = h(/^( {0,3}> ?(paragraph|[^\n]*)(?:\n|$))+/).replace("paragraph", qe).getRegex();
var te = { blockquote: ve, code: Le, def: Ie, fences: ze, heading: Ae, hr: G, html: Be, lheading: he, list: Ce, newline: $e, paragraph: De, table: A, text: Me };
var le = h("^ *([^\\n ].*)\\n {0,3}((?:\\| *)?:?-+:? *(?:\\| *:?-+:? *)*(?:\\| *)?)(?:\\n((?:(?! *\\n|hr|heading|blockquote|code|fences|list|html).*(?:\\n|$))*)\\n*|$)").replace("hr", G).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("blockquote", " {0,3}>").replace("code", "(?: {4}| {0,3}	)[^\\n]").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace("list", " {0,3}(?:[*+-]|1[.)])[ \\t]").replace("html", "</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag", N).getRegex();
var Ze = { ...te, lheading: Ee, table: le, paragraph: h(V).replace("hr", G).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("|lheading", "").replace("table", le).replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace("list", " {0,3}(?:[*+-]|1[.)])[ \\t]+[^ \\t\\n]").replace("html", "</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag", N).getRegex() };
var He = { ...te, html: h(`^ *(?:comment *(?:\\n|\\s*$)|<(tag)[\\s\\S]+?</\\1> *(?:\\n{2,}|\\s*$)|<tag(?:"[^"]*"|'[^']*'|\\s[^'"/>\\s]*)*?/?> *(?:\\n{2,}|\\s*$))`).replace("comment", ee).replace(/tag/g, "(?!(?:a|em|strong|small|s|cite|q|dfn|abbr|data|time|code|var|samp|kbd|sub|sup|i|b|u|mark|ruby|rt|rp|bdi|bdo|span|br|wbr|ins|del|img)\\b)\\w+(?!:|[^\\w\\s@]*@)\\b").getRegex(), def: /^ *\[([^\]]+)\]: *<?([^\s>]+)>?(?: +(["(][^\n]+[")]))? *(?:\n+|$)/, heading: /^(#{1,6})(.*)(?:\n+|$)/, fences: A, lheading: /^(.+?)\n {0,3}(=+|-+) *(?:\n+|$)/, paragraph: h(V).replace("hr", G).replace("heading", ` *#{1,6} *[^
]`).replace("lheading", he).replace("|table", "").replace("blockquote", " {0,3}>").replace("|fences", "").replace("|list", "").replace("|html", "").replace("|tag", "").getRegex() };
var Ge = /^\\([!"#$%&'()*+,\-./:;<=>?@\[\]\\^_`{|}~])/;
var Ne = /^(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/;
var ke = /^( {2,}|\\)\n(?!\s*$)[ \t]*/;
var Qe = /^(`+|[^`])(?:(?= {2,}\n)|[\s\S]*?(?:(?=[\\<!\[`*_]|\b_|$)|[^ ](?= {2,}\n)))/;
var $ = /[\p{P}\p{S}]/u;
var B = /[\s\p{P}\p{S}]/u;
var Q = /[^\s\p{P}\p{S}]/u;
var je = h(/^((?![*_])punctSpace)/, "u").replace(/punctSpace/g, B).getRegex();
var Fe = /[\p{Pi}\p{Ps}"']/u;
var ge = /(?!~)[\p{P}\p{S}]/u;
var Ue = /(?!~)[\s\p{P}\p{S}]/u;
var Ke = /(?:[^\s\p{P}\p{S}]|~)/u;
var We = h(/link|precode-code|html/, "g").replace("link", /\[(?:[^\[\]`]|(?<a>`+)[^`]+\k<a>(?!`))*?\]\((?:\\[\s\S]|[^\\\(\)]|\((?:\\[\s\S]|[^\\\(\)])*\))*\)/).replace("precode-", _e ? "(?<!`)()" : "(^^|[^`])").replace("code", /(?<b>`+)[^`]+\k<b>(?!`)/).replace("html", /<(?! )[^<>]*?>/).getRegex();
var fe = /^(?:\*+(?:((?!\*)punct)|([^\s*]))?)|^_+(?:((?!_)punct)|([^\s_]))?/;
var Xe = h(fe, "u").replace(/punct/g, $).getRegex();
var Je = h(fe, "u").replace(/punct/g, ge).getRegex();
var Ve = /^(?:\*+(?:((?!\*)(?!openQuote)punct)|([^\s*]))?)|^_+(?:((?!_)(?!openQuote)punct)|([^\s_]))?/;
var Ye = h(Ve, "u").replace(/openQuote/g, Fe).replace(/punct/g, $).getRegex();
var me = "^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)punctSpace(\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|notPunctSpace(\\*+)(?=notPunctSpace)";
var et = h(me, "gu").replace(/notPunctSpace/g, Q).replace(/punctSpace/g, B).replace(/punct/g, $).getRegex();
var tt = h(me, "gu").replace(/notPunctSpace/g, Ke).replace(/punctSpace/g, Ue).replace(/punct/g, ge).getRegex();
var nt = "^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)[\\s](\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|(?:(?!\\*)punct|notPunctSpace)(\\*+)(?!\\*)(?=notPunctSpace)";
var rt = h(nt, "gu").replace(/notPunctSpace/g, Q).replace(/punctSpace/g, B).replace(/punct/g, $).getRegex();
var st = h("^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)punctSpace(_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)", "gu").replace(/notPunctSpace/g, Q).replace(/punctSpace/g, B).replace(/punct/g, $).getRegex();
var it = "^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)[\\s](_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)|(?:(?!_)punct|notPunctSpace)(_+)(?!_)(?=notPunctSpace)";
var ot = h(it, "gu").replace(/notPunctSpace/g, Q).replace(/punctSpace/g, B).replace(/punct/g, $).getRegex();
var at = h(/^~~?(?:((?!~)punct)|[^\s~])/, "u").replace(/punct/g, $).getRegex();
var lt = "^[^~]+(?=[^~])|(?!~)punct(~~?)(?=[\\s]|$)|notPunctSpace(~~?)(?!~)(?=punctSpace|$)|(?!~)punctSpace(~~?)(?=notPunctSpace)|[\\s](~~?)(?!~)(?=punct)|(?!~)punct(~~?)(?!~)(?=punct)|notPunctSpace(~~?)(?=notPunctSpace)";
var ut = h(lt, "gu").replace(/notPunctSpace/g, Q).replace(/punctSpace/g, B).replace(/punct/g, $).getRegex();
var pt = h(/\\(punct)/, "gu").replace(/punct/g, $).getRegex();
var ct = h(/^<(scheme:[^\s\x00-\x1f<>]*|email)>/).replace("scheme", /[a-zA-Z][a-zA-Z0-9+.-]{1,31}/).replace("email", /[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+(@)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+(?![-_])/).getRegex();
var ht = h(ee).replace("(?:-->|$)", "-->").getRegex();
var dt = h("^comment|^</[a-zA-Z][a-zA-Z0-9-]*\\s*>|^<[a-zA-Z][a-zA-Z0-9-]*(?:attribute)*?\\s*/?>|^<\\?[\\s\\S]*?\\?>|^<![a-zA-Z]+\\s[\\s\\S]*?>|^<!\\[CDATA\\[[\\s\\S]*?\\]\\]>").replace("comment", ht).replace("attribute", /\s+[a-zA-Z:_][\w.:-]*(?:\s*=\s*"[^"]*"|\s*=\s*'[^']*'|\s*=\s*[^\s"'=<>`]+)?/).getRegex();
var xe = /\[(?:\\[\s\S]|[^\[\]\\])*\]/;
var U = h(/(?:\[(?:brackets|\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+(?!`)[^`]*?`+(?!`)|``+(?=\])|[^\[\]\\`])*?/).replace("brackets", xe).getRegex();
var kt = h(/^!?\[(label)\]\(\s*(href)(?:(?:[ \t]+(?:\n[ \t]*)?|\n[ \t]*)(title))?\s*\)/).replace("label", U).replace("href", /<(?:\\.|[^\n<>\\])+>|[^ \t\n\x00-\x1f]+|(?=\))/).replace("title", /"(?:\\"?|[^"\\])*"|'(?:\\'?|[^'\\])*'|\((?:\\\)?|[^)\\])*\)/).getRegex();
var gt = h(/^!?\[(label)\]\[(ref)\]/).replace("label", U).replace("ref", Y).getRegex();
var ft = h(/^!?\[(ref)\](?:\[\])?/).replace("ref", Y).getRegex();
var ue = /(?!\s*\])(?:\\[\s\S]|[^\[\]\\]){1,999}/;
var mt = h(/(?:[^\[\]\\`]*(?:\[(?:brackets|\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+(?!`)[^`]*?`+(?!`)|``+(?=\]))){0,999}?[^\[\]\\`]*?/).replace("brackets", xe).getRegex();
var xt = h("reflink|nolink(?!\\()", "g").replace("reflink", h(/^!?\[(label)\]\[(ref)\]/).replace("label", mt).replace("ref", ue).getRegex()).replace("nolink", h(/^!?\[(ref)\](?:\[\])?/).replace("ref", ue).getRegex()).getRegex();
var pe = /[hH][tT][tT][pP][sS]?|[fF][tT][pP]/;
var bt = /[A-Za-z0-9._+-]+@[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![\w-])/;
var Rt = h(/(?:mailto:email|xmpp:email(?:\/[A-Za-z0-9@.]+)?)/).replace(/email/g, bt).getRegex();
var ne = { _backpedal: A, anyPunctuation: pt, autolink: ct, blockSkip: We, br: ke, code: Ne, del: A, delLDelim: A, delRDelim: A, emStrongLDelim: Xe, emStrongRDelimAst: et, emStrongRDelimUnd: st, escape: Ge, link: kt, nolink: ft, punctuation: je, reflink: gt, reflinkSearch: xt, tag: dt, text: Qe, url: A };
var Tt = { ...ne, emStrongLDelim: Ye, emStrongRDelimAst: rt, emStrongRDelimUnd: ot, link: h(/^!?\[(label)\]\((.*?)\)/).replace("label", U).getRegex(), reflink: h(/^!?\[(label)\]\s*\[([^\]]*)\]/).replace("label", U).getRegex() };
var X = { ...ne, emStrongRDelimAst: tt, emStrongLDelim: Je, delLDelim: at, delRDelim: ut, url: h(/^emailProtocol|^((?:protocol):\/\/|www\.)(?:[a-zA-Z0-9\-]+\.?)+[^\s<]*|^email/).replace("emailProtocol", Rt).replace("protocol", pe).replace("email", /[A-Za-z0-9._+-]+(@)[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![\w-])/).getRegex(), _backpedal: /(?:[^?!.,:;*_'"~()&]+|\([^)]*\)|&(?![a-zA-Z0-9]+;$)|[?!.,:;*_'"~)]+(?!$))+/, del: /^(~~?)(?=[^\s~])((?:\\[\s\S]|[^\\])*?(?:\\[\s\S]|[^\s~\\]))\1(?=[^~]|$)/, text: h(/^(?:[^a-zA-Z0-9](?=emailProtocol)|(`+|~+|[^`~])(?:(?=[`~])|(?= {2,}\n)|(?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)|[\s\S]*?(?:(?=[\\<!\[`*~_]|\b_|protocol:\/\/|www\.|$)|[^ ](?= {2,}\n)|[^a-zA-Z0-9](?=emailProtocol)|[^a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-](?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@))))/).replace("protocol", pe).replace(/emailProtocol/g, /(?:mailto|xmpp):/).getRegex() };
var Ot = { ...X, br: h(ke).replace("{2,}", "*").getRegex(), text: h(X.text).replace("\\b_", "\\b_| {2,}\\n").replace(/\{2,\}/g, "*").getRegex() };
var j = { normal: te, gfm: Ze, pedantic: He };
var D = { normal: ne, gfm: X, breaks: Ot, pedantic: Tt };
var wt = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
var be = (l3) => wt[l3];
function O(l3, e) {
  if (e) {
    if (x.escapeTest.test(l3)) return l3.replace(x.escapeReplace, be);
  } else if (x.escapeTestNoEncode.test(l3)) return l3.replace(x.escapeReplaceNoEncode, be);
  return l3;
}
function Re(l3) {
  return l3.replace(x.numericCharacterReference, (e, t, n) => {
    let s = t === void 0 ? Number.parseInt(n, 16) : Number.parseInt(t, 10);
    return s === 0 || s > 1114111 || s >= 55296 && s <= 57343 ? "\uFFFD" : String.fromCodePoint(s);
  });
}
function re(l3) {
  try {
    l3 = encodeURI(l3).replace(x.percentDecode, "%");
  } catch {
    return null;
  }
  return l3;
}
function se(l3, e) {
  let t = l3.replace(x.findPipe, (r, o, i) => {
    let u = false, a = o;
    for (; --a >= 0 && i[a] === "\\"; ) u = !u;
    return u ? "|" : " |";
  }), n = t.split(x.splitPipe), s = 0;
  if (n[0].trim() || n.shift(), n.length > 0 && !n.at(-1)?.trim() && n.pop(), e) if (n.length > e) n.splice(e);
  else for (; n.length < e; ) n.push("");
  for (; s < n.length; s++) n[s] = n[s].trim().replace(x.slashPipe, "|");
  return n;
}
function L(l3, e, t) {
  let n = l3.length;
  if (n === 0) return "";
  let s = 0;
  for (; s < n; ) {
    let r = l3.charAt(n - s - 1);
    if (r === e && !t) s++;
    else if (r !== e && t) s++;
    else break;
  }
  return l3.slice(0, n - s);
}
function ie(l3) {
  let e = l3.split(`
`), t = e.length - 1;
  for (; t >= 0 && x.blankLine.test(e[t]); ) t--;
  return e.length - t <= 2 ? l3 : e.slice(0, t + 1).join(`
`);
}
function q(l3) {
  return l3.trim().toLowerCase().toUpperCase().toLowerCase();
}
function Te(l3, e) {
  if (l3.indexOf(e[1]) === -1) return -1;
  let t = 0;
  for (let n = 0; n < l3.length; n++) if (l3[n] === "\\") n++;
  else if (l3[n] === e[0]) t++;
  else if (l3[n] === e[1] && (t--, t < 0)) return n;
  return t > 0 ? -2 : -1;
}
function oe(l3, e = 0) {
  let t = e, n = "";
  for (let s of l3) if (s === "	") {
    let r = 4 - t % 4;
    n += " ".repeat(r), t += r;
  } else n += s, t++;
  return n;
}
function Oe(l3, e, t, n, s) {
  let r = e.href, o = e.title || null, i = l3[1].replace(s.other.outputLinkReplace, "$1"), u = l3[0].charAt(0) === "!";
  n.state.inLink = true;
  let a = n.state.linkEmitted, p = n.state.inRawBlock;
  n.state.linkEmitted = false;
  let c = n.inlineTokens(i), d = n.state.linkEmitted;
  if (n.state.linkEmitted = a, n.state.inLink = false, !u) {
    if (d) {
      n.state.inRawBlock = p;
      return;
    }
    n.state.linkEmitted = true;
  }
  return { type: u ? "image" : "link", raw: t, href: r, title: o, text: i, tokens: c };
}
function yt(l3, e, t) {
  let n = l3.match(t.other.indentCodeCompensation);
  if (n === null) return e;
  let s = n[1];
  return e.split(`
`).map((r) => {
    let o = r.match(t.other.beginningSpace);
    if (o === null) return r;
    let [i] = o;
    return r.slice(Math.min(i.length, s.length));
  }).join(`
`);
}
function we(l3, e, t, n) {
  if (!e.includes("<")) return false;
  for (let s = 0; s < e.length; s++) {
    if (e[s] === "\\") {
      s++;
      continue;
    }
    if (e[s] === "`") {
      let i = n.inline.code.exec(e.slice(s));
      if (i) {
        s += i[0].length - 1;
        continue;
      }
    }
    if (e[s] !== "<") continue;
    let r = l3.slice(t + s), o = n.inline.tag.exec(r) || n.inline.autolink.exec(r);
    if (o) {
      if (o[0].length > e.length - s) return true;
      s += o[0].length - 1;
    }
  }
  return false;
}
var P = class {
  options;
  rules;
  lexer;
  constructor(e) {
    this.options = e || y;
  }
  space(e) {
    let t = this.rules.block.newline.exec(e);
    if (t && t[0].length > 0) return { type: "space", raw: t[0] };
  }
  code(e) {
    let t = this.rules.block.code.exec(e);
    if (t) {
      let n = this.options.pedantic ? t[0] : ie(t[0]), s = n.replace(this.rules.other.codeRemoveIndent, "");
      return { type: "code", raw: n, codeBlockStyle: "indented", text: s };
    }
  }
  fences(e) {
    let t = this.rules.block.fences.exec(e);
    if (t) {
      let n = t[0], s = yt(n, t[3] || "", this.rules);
      return { type: "code", raw: n, lang: t[2] ? t[2].trim().replace(this.rules.inline.anyPunctuation, "$1") : t[2], text: s };
    }
  }
  heading(e) {
    let t = this.rules.block.heading.exec(e);
    if (t) {
      let n = t[2].trim();
      if (this.rules.other.endingHash.test(n)) {
        let s = L(n, "#");
        (this.options.pedantic || !s || this.rules.other.endingSpaceTabChar.test(s)) && (n = s.trim());
      }
      return { type: "heading", raw: L(t[0], `
`), depth: t[1].length, text: n, tokens: this.lexer.inline(n) };
    }
  }
  hr(e) {
    let t = this.rules.block.hr.exec(e);
    if (t) return { type: "hr", raw: L(t[0], `
`) };
  }
  blockquote(e) {
    let t = this.rules.block.blockquote.exec(e);
    if (t) {
      let n = L(t[0], `
`).split(`
`), s = "", r = "", o = [];
      for (; n.length > 0; ) {
        let i = false, u = [], a;
        for (a = 0; a < n.length; a++) if (this.rules.other.blockquoteStart.test(n[a])) u.push(n[a]), i = true;
        else if (!i) u.push(n[a]);
        else break;
        n = n.slice(a);
        let p = u.join(`
`), c = p.replace(this.rules.other.blockquoteSetextReplace, `
    $1`).replace(this.rules.other.blockquoteSetextReplace2, "");
        s = s ? `${s}
${p}` : p, r = r ? `${r}
${c}` : c;
        let d = this.lexer.state.top;
        if (this.lexer.state.top = true, this.lexer.blockTokens(c, o, true), this.lexer.state.top = d, n.length === 0) break;
        let m = o.at(-1);
        if (m?.type === "code") break;
        if (m?.type === "blockquote") {
          let b = m, g = n.join(`
`), w = b.raw + `
` + g.replace(this.rules.other.blockquoteSetextReplace2, ""), f = this.blockquote(w);
          o[o.length - 1] = f;
          let M = w.substring(f.raw.length).replace(/^\n/, ""), v = M ? M.split(`
`).length : 0, Z = v ? n.slice(0, -v) : n;
          Z.length > 0 && (s = `${s}
${Z.join(`
`)}`), r = r.substring(0, r.length - b.text.length) + f.text;
          break;
        } else if (m?.type === "list") {
          let b = m, g = b.raw + `
` + n.join(`
`), w = this.list(g);
          o[o.length - 1] = w, s = s.substring(0, s.length - m.raw.length) + w.raw, r = r.substring(0, r.length - b.raw.length) + w.raw, n = g.substring(o.at(-1).raw.length).split(`
`);
          continue;
        }
      }
      return { type: "blockquote", raw: s, tokens: o, text: r };
    }
  }
  list(e) {
    let t = this.rules.block.list.exec(e);
    if (t) {
      let n = t[1].trim(), s = n.length > 1, r = { type: "list", raw: "", ordered: s, start: s ? +n.slice(0, -1) : "", loose: false, items: [] };
      n = s ? `\\d{1,9}\\${n.slice(-1)}` : `\\${n}`, this.options.pedantic && (n = s ? n : "[*+-]");
      let o = this.rules.other.listItemRegex(n), i = false;
      for (; e; ) {
        let a = false, p = "", c = "";
        if (!(t = o.exec(e)) || this.rules.block.hr.test(e)) break;
        p = t[0], e = e.substring(p.length);
        let d = t[2].split(`
`, 1)[0], m = t[1].length, b = this.options.pedantic ? oe(d, m) : d.replace(this.rules.other.leadingSpaceTab, (M) => oe(M, m)), g = e.split(`
`, 1)[0], w = !b.trim(), f = 0;
        if (this.options.pedantic ? (f = 2, c = b.trimStart()) : w ? f = m + 1 : (f = b.search(this.rules.other.nonSpaceChar), f = f > 4 ? 1 : f, c = b.slice(f), f += m), w && this.rules.other.blankLine.test(g) && (p += g + `
`, e = e.substring(g.length + 1), a = true), !a) {
          let M = this.rules.other.nextBulletRegex(f), v = this.rules.other.hrRegex(f), Z = this.rules.other.fencesBeginRegex(f), ae = this.rules.other.headingBeginRegex(f), ye = this.rules.other.htmlBeginRegex(f), Pe = this.rules.other.blockquoteBeginRegex(f);
          for (; e; ) {
            let K = e.split(`
`, 1)[0], H;
            if (g = K, this.options.pedantic ? (g = g.replace(this.rules.other.listReplaceNesting, "  "), H = g) : H = g.replace(this.rules.other.leadingSpaceTab, (Se) => Se.replace(this.rules.other.tabCharGlobal, "    ")), Z.test(g) || ae.test(g) || ye.test(g) || Pe.test(g) || M.test(g) || v.test(g)) break;
            if (H.search(this.rules.other.nonSpaceChar) >= f || !g.trim()) c += `
` + H.slice(f);
            else {
              if (w || b.replace(this.rules.other.tabCharGlobal, "    ").search(this.rules.other.nonSpaceChar) >= 4 || Z.test(b) || ae.test(b) || v.test(b)) break;
              c += `
` + g;
            }
            w = !g.trim(), p += K + `
`, e = e.substring(K.length + 1), b = H.slice(f);
          }
        }
        r.loose || (i ? r.loose = true : this.rules.other.doubleBlankLine.test(p) && (i = true)), r.items.push({ type: "list_item", raw: p, task: !!this.options.gfm && this.rules.other.listIsTask.test(c), loose: false, text: c, tokens: [] }), r.raw += p;
      }
      let u = r.items.at(-1);
      if (u) u.raw = u.raw.trimEnd(), u.text = u.text.trimEnd();
      else return;
      r.raw = r.raw.trimEnd();
      for (let a of r.items) if (this.lexer.state.top = false, a.tokens = this.lexer.blockTokens(a.text, []), !r.loose) {
        let p = a.tokens.filter((d) => d.type === "space"), c = p.length > 0 && p.some((d) => this.rules.other.anyLine.test(d.raw));
        r.loose = c;
      }
      for (let a of r.items) {
        let p = a.tokens[0];
        if (a.task && (p?.type === "text" || p?.type === "paragraph")) {
          a.text = a.text.replace(this.rules.other.listReplaceTask, ""), p.raw = p.raw.replace(this.rules.other.listReplaceTask, ""), p.text = p.text.replace(this.rules.other.listReplaceTask, "");
          for (let d = this.lexer.inlineQueue.length - 1; d >= 0; d--) if (this.rules.other.listIsTask.test(this.lexer.inlineQueue[d].src)) {
            this.lexer.inlineQueue[d].src = this.lexer.inlineQueue[d].src.replace(this.rules.other.listReplaceTask, "");
            break;
          }
          let c = this.rules.other.listTaskCheckbox.exec(a.raw);
          if (c) {
            let d = { type: "checkbox", raw: c[0] + " ", checked: c[0] !== "[ ]" };
            a.checked = d.checked, r.loose ? a.tokens[0] && ["paragraph", "text"].includes(a.tokens[0].type) && "tokens" in a.tokens[0] && a.tokens[0].tokens ? (a.tokens[0].raw = d.raw + a.tokens[0].raw, a.tokens[0].text = d.raw + a.tokens[0].text, a.tokens[0].tokens.unshift(d)) : a.tokens.unshift({ type: "paragraph", raw: d.raw, text: d.raw, tokens: [d] }) : a.tokens.unshift(d);
          }
        } else a.task && (a.task = false);
      }
      if (r.loose) for (let a of r.items) {
        a.loose = true;
        for (let p of a.tokens) p.type === "text" && (p.type = "paragraph");
      }
      return r;
    }
  }
  html(e) {
    let t = this.rules.block.html.exec(e);
    if (t) {
      let n = ie(t[0]);
      return { type: "html", block: true, raw: n, pre: t[1] === "pre" || t[1] === "script" || t[1] === "style", text: n };
    }
  }
  def(e) {
    let t = this.rules.block.def.exec(e);
    if (t) {
      let n = q(t[1]).replace(this.rules.other.multipleSpaceGlobal, " "), s = t[2] ? t[2].replace(this.rules.other.hrefBrackets, "$1").replace(this.rules.inline.anyPunctuation, "$1") : "", r = t[3] ? t[3].substring(1, t[3].length - 1).replace(this.rules.inline.anyPunctuation, "$1") : t[3];
      return { type: "def", tag: n, raw: L(t[0], `
`), href: s, title: r };
    }
  }
  table(e) {
    let t = this.rules.block.table.exec(e);
    if (!t || !this.rules.other.tableDelimiter.test(t[2])) return;
    let n = se(t[1]), s = t[2].replace(this.rules.other.tableAlignChars, "").split("|"), r = t[3]?.trim() ? t[3].replace(this.rules.other.tableRowBlankLine, "").split(`
`) : [], o = { type: "table", raw: L(t[0], `
`), header: [], align: [], rows: [] };
    if (n.length === s.length) {
      for (let i of s) this.rules.other.tableAlignRight.test(i) ? o.align.push("right") : this.rules.other.tableAlignCenter.test(i) ? o.align.push("center") : this.rules.other.tableAlignLeft.test(i) ? o.align.push("left") : o.align.push(null);
      for (let i = 0; i < n.length; i++) o.header.push({ text: n[i], tokens: this.lexer.inline(n[i]), header: true, align: o.align[i] });
      for (let i of r) o.rows.push(se(i, o.header.length).map((u, a) => ({ text: u, tokens: this.lexer.inline(u), header: false, align: o.align[a] })));
      return o;
    }
  }
  lheading(e) {
    let t = this.rules.block.lheading.exec(e);
    if (t) {
      let n = t[1].trim();
      return { type: "heading", raw: L(t[0], `
`), depth: t[2].charAt(0) === "=" ? 1 : 2, text: n, tokens: this.lexer.inline(n) };
    }
  }
  paragraph(e) {
    let t = this.rules.block.paragraph.exec(e);
    if (t) {
      let n = t[1].charAt(t[1].length - 1) === `
` ? t[1].slice(0, -1) : t[1];
      return { type: "paragraph", raw: t[0], text: n, tokens: this.lexer.inline(n) };
    }
  }
  text(e) {
    let t = this.rules.block.text.exec(e);
    if (t) return { type: "text", raw: t[0], text: t[0], tokens: this.lexer.inline(t[0]) };
  }
  escape(e) {
    let t = this.rules.inline.escape.exec(e);
    if (t) return { type: "escape", raw: t[0], text: t[1] };
  }
  tag(e) {
    let t = this.rules.inline.tag.exec(e);
    if (t) return !this.lexer.state.inLink && this.rules.other.startATag.test(t[0]) ? this.lexer.state.inLink = true : this.lexer.state.inLink && this.rules.other.endATag.test(t[0]) && (this.lexer.state.inLink = false), !this.lexer.state.inRawBlock && this.rules.other.startPreScriptTag.test(t[0]) ? this.lexer.state.inRawBlock = true : this.lexer.state.inRawBlock && this.rules.other.endPreScriptTag.test(t[0]) && (this.lexer.state.inRawBlock = false), { type: "html", raw: t[0], inLink: this.lexer.state.inLink, inRawBlock: this.lexer.state.inRawBlock, block: false, text: t[0] };
  }
  link(e) {
    let t = this.rules.inline.link.exec(e);
    if (t) {
      let n = t[0].charAt(0) === "!" ? 2 : 1;
      if (!this.options.pedantic && we(e, t[1], n, this.rules)) return;
      let s = t[2].trim();
      if (!this.options.pedantic && this.rules.other.startAngleBracket.test(s)) {
        if (!this.rules.other.endAngleBracket.test(s)) return;
        let i = L(s.slice(0, -1), "\\");
        if ((s.length - i.length) % 2 === 0) return;
      } else {
        let i = Te(t[2], "()");
        if (i === -2) return;
        if (i > -1) {
          let a = (t[0].indexOf("!") === 0 ? 5 : 4) + t[1].length + i;
          t[2] = t[2].substring(0, i), t[0] = t[0].substring(0, a).trim(), t[3] = "";
        }
      }
      let r = t[2], o = "";
      if (this.options.pedantic) {
        let i = this.rules.other.pedanticHrefTitle.exec(r);
        i && (r = i[1], o = i[3]);
      } else o = t[3] ? t[3].slice(1, -1) : "";
      return r = r.trim(), this.rules.other.startAngleBracket.test(r) && (this.options.pedantic && !this.rules.other.endAngleBracket.test(s) ? r = r.slice(1) : r = r.slice(1, -1)), Oe(t, { href: r && r.replace(this.rules.inline.anyPunctuation, "$1"), title: o && o.replace(this.rules.inline.anyPunctuation, "$1") }, t[0], this.lexer, this.rules);
    }
  }
  reflink(e, t) {
    let n;
    if ((n = this.rules.inline.reflink.exec(e)) || (n = this.rules.inline.nolink.exec(e))) {
      let s = n[0].charAt(0) === "!" ? 2 : 1;
      if (!this.options.pedantic && we(e, n[1], s, this.rules)) return;
      let r = (n[2] || n[1]).replace(this.rules.other.multipleSpaceGlobal, " "), o = t[q(r)];
      if (!o) {
        let i = n[0].charAt(0);
        return { type: "text", raw: i, text: i };
      }
      return Oe(n, o, n[0], this.lexer, this.rules);
    }
  }
  emStrong(e, t, n = "") {
    let s = this.rules.inline.emStrongLDelim.exec(e);
    if (!s || !s[1] && !s[2] && !s[3] && !s[4] || s[4] && n.match(this.rules.other.unicodeAlphaNumeric)) return;
    if (!(s[1] || s[3] || "") || !n || this.rules.inline.punctuation.exec(n)) {
      let o = [...s[0]].length - 1, i, u, a = o, p = 0, c = s[0][0], d = n === c, m = c === "*" ? this.rules.inline.emStrongRDelimAst : this.rules.inline.emStrongRDelimUnd;
      for (m.lastIndex = 0, t = t.slice(-1 * e.length + o); (s = m.exec(t)) !== null; ) {
        if (i = s[1] || s[2] || s[3] || s[4] || s[5] || s[6], !i) continue;
        if (u = [...i].length, s[3] || s[4]) {
          a += u;
          continue;
        } else if (s[5] || s[6]) {
          if (o % 3 && !((o + u) % 3)) {
            p += u;
            continue;
          }
          if (d) break;
        }
        if (a -= u, a > 0) continue;
        u = Math.min(u, u + a + p);
        let b = [...s[0]][0].length, g = e.slice(0, o + s.index + b + u);
        if (Math.min(o, u) % 2) {
          let f = g.slice(1, -1);
          return { type: "em", raw: g, text: f, tokens: this.lexer.inlineTokens(f) };
        }
        let w = g.slice(2, -2);
        return { type: "strong", raw: g, text: w, tokens: this.lexer.inlineTokens(w) };
      }
    }
  }
  codespan(e) {
    let t = this.rules.inline.code.exec(e);
    if (t) {
      let n = t[2].replace(this.rules.other.newLineCharGlobal, " "), s = this.rules.other.nonSpaceChar.test(n), r = this.rules.other.startingSpaceChar.test(n) && this.rules.other.endingSpaceChar.test(n);
      return s && r && (n = n.substring(1, n.length - 1)), { type: "codespan", raw: t[0], text: n };
    }
  }
  br(e) {
    let t = this.rules.inline.br.exec(e);
    if (t) return { type: "br", raw: t[0] };
  }
  del(e, t, n = "") {
    let s = this.rules.inline.delLDelim.exec(e);
    if (!s) return;
    if (!(s[1] || "") || !n || this.rules.inline.punctuation.exec(n)) {
      let o = [...s[0]].length - 1, i, u, a = o, p = this.rules.inline.delRDelim;
      for (p.lastIndex = 0, t = t.slice(-1 * e.length + o); (s = p.exec(t)) !== null; ) {
        if (i = s[1] || s[2] || s[3] || s[4] || s[5] || s[6], !i || (u = [...i].length, u !== o)) continue;
        if (s[3] || s[4]) {
          a += u;
          continue;
        }
        if (a -= u, a > 0) continue;
        u = Math.min(u, u + a);
        let c = [...s[0]][0].length, d = e.slice(0, o + s.index + c + u), m = d.slice(o, -o);
        return { type: "del", raw: d, text: m, tokens: this.lexer.inlineTokens(m) };
      }
    }
  }
  autolink(e) {
    let t = this.rules.inline.autolink.exec(e);
    if (t) {
      let n, s;
      return t[2] === "@" ? (n = t[1], s = "mailto:" + n) : (n = t[1], s = n), { type: "link", raw: t[0], text: n, href: s, autolink: true, tokens: [{ type: "text", raw: n, text: n }] };
    }
  }
  url(e) {
    let t;
    if (t = this.rules.inline.url.exec(e)) {
      let n, s;
      if (t[2] === "@") n = t[0], s = "mailto:" + n;
      else {
        let r;
        do
          r = t[0], t[0] = this.rules.inline._backpedal.exec(t[0])?.[0] ?? "";
        while (r !== t[0]);
        n = t[0], t[1] === "www." ? s = "http://" + t[0] : s = t[0];
      }
      return { type: "link", raw: t[0], text: n, href: s, autolink: true, tokens: [{ type: "text", raw: n, text: n }] };
    }
  }
  inlineText(e) {
    let t = this.rules.inline.text.exec(e);
    if (t) {
      let n = this.lexer.state.inRawBlock;
      return { type: "text", raw: t[0], text: n ? t[0] : Re(t[0]), escaped: n };
    }
  }
};
var R = class l {
  tokens;
  options;
  state;
  inlineQueue;
  tokenizer;
  constructor(e) {
    this.tokens = [], this.tokens.links = /* @__PURE__ */ Object.create(null), this.options = e || y, this.options.tokenizer = this.options.tokenizer || new P(), this.tokenizer = this.options.tokenizer, this.tokenizer.options = this.options, this.tokenizer.lexer = this, this.inlineQueue = [], this.state = { inLink: false, inRawBlock: false, linkEmitted: false, top: true };
    let t = { other: x, block: j.normal, inline: D.normal };
    this.options.pedantic ? (t.block = j.pedantic, t.inline = D.pedantic) : this.options.gfm && (t.block = j.gfm, this.options.breaks ? t.inline = D.breaks : t.inline = D.gfm), this.tokenizer.rules = t;
  }
  static get rules() {
    return { block: j, inline: D };
  }
  static lex(e, t) {
    return new l(t).lex(e);
  }
  static lexInline(e, t) {
    return new l(t).inlineTokens(e);
  }
  lex(e) {
    e = e.replace(x.carriageReturn, `
`), this.blockTokens(e, this.tokens);
    for (let t = 0; t < this.inlineQueue.length; t++) {
      let n = this.inlineQueue[t];
      this.inlineTokens(n.src, n.tokens);
    }
    return this.inlineQueue = [], this.tokens;
  }
  blockTokens(e, t = [], n = false) {
    this.tokenizer.lexer = this, this.options.pedantic && (e = e.replace(x.tabCharGlobal, "    ").replace(x.spaceLine, ""));
    let s = 1 / 0;
    for (; e; ) {
      if (e.length < s) s = e.length;
      else {
        this.infiniteLoopError(e.charCodeAt(0));
        break;
      }
      let r;
      if (this.options.extensions?.block?.some((i) => (r = i.call({ lexer: this }, e, t)) ? (e = e.substring(r.raw.length), t.push(r), true) : false)) continue;
      if (r = this.tokenizer.space(e)) {
        e = e.substring(r.raw.length);
        let i = t.at(-1);
        r.raw.length === 1 && i !== void 0 ? i.raw += `
` : t.push(r);
        continue;
      }
      if (r = this.tokenizer.code(e)) {
        e = e.substring(r.raw.length);
        let i = t.at(-1);
        i?.type === "paragraph" || i?.type === "text" ? (i.raw += (i.raw.endsWith(`
`) ? "" : `
`) + r.raw, i.text += `
` + r.text, this.inlineQueue.at(-1).src = i.text) : t.push(r);
        continue;
      }
      if (r = this.tokenizer.fences(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      if (r = this.tokenizer.heading(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      if (r = this.tokenizer.hr(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      if (r = this.tokenizer.blockquote(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      if (r = this.tokenizer.list(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      if (r = this.tokenizer.html(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      if (r = this.tokenizer.def(e)) {
        e = e.substring(r.raw.length);
        let i = t.at(-1);
        i?.type === "paragraph" || i?.type === "text" ? (i.raw += (i.raw.endsWith(`
`) ? "" : `
`) + r.raw, i.text += `
` + r.raw, this.inlineQueue.at(-1).src = i.text) : this.tokens.links[r.tag] || (this.tokens.links[r.tag] = { href: r.href, title: r.title }, t.push(r));
        continue;
      }
      if (r = this.tokenizer.table(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      if (r = this.tokenizer.lheading(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      let o = e;
      if (this.options.extensions?.startBlock) {
        let i = 1 / 0, u = e.slice(1), a;
        this.options.extensions.startBlock.forEach((p) => {
          a = p.call({ lexer: this }, u), typeof a == "number" && a >= 0 && (i = Math.min(i, a));
        }), i < 1 / 0 && i >= 0 && (o = e.substring(0, i + 1));
      }
      if (this.state.top && (r = this.tokenizer.paragraph(o))) {
        let i = t.at(-1);
        n && i?.type === "paragraph" ? (i.raw += (i.raw.endsWith(`
`) ? "" : `
`) + r.raw, i.text += `
` + r.text, this.inlineQueue.pop(), this.inlineQueue.at(-1).src = i.text) : t.push(r), n = o.length !== e.length, e = e.substring(r.raw.length);
        continue;
      }
      if (r = this.tokenizer.text(e)) {
        e = e.substring(r.raw.length);
        let i = t.at(-1);
        i?.type === "text" ? (i.raw += (i.raw.endsWith(`
`) ? "" : `
`) + r.raw, i.text += `
` + r.text, this.inlineQueue.pop(), this.inlineQueue.at(-1).src = i.text) : t.push(r);
        continue;
      }
      if (e) {
        this.infiniteLoopError(e.charCodeAt(0));
        break;
      }
    }
    return this.state.top = true, t;
  }
  inline(e, t = []) {
    return this.inlineQueue.push({ src: e, tokens: t }), t;
  }
  linkInText(e) {
    if (!e.includes("[")) return false;
    let t = this.tokenizer.rules.inline.link;
    for (let n of e.matchAll(this.tokenizer.rules.inline.blockSkip)) if (t.test(n[0]) && e.charAt(n.index - 1) !== "!") return true;
    for (let n of e.matchAll(this.tokenizer.rules.inline.reflinkSearch)) {
      let s = n[0], r = s.lastIndexOf("[");
      if (!(s.charAt(0) === "!" || !Object.hasOwn(this.tokens.links, q(s.slice(r + 1, -1)))) && !(r > 1 && this.linkInText(s.slice(1, r - 1)))) return true;
    }
    return false;
  }
  inlineTokens(e, t = []) {
    this.tokenizer.lexer = this;
    let n = e;
    if (this.tokens.links && e.includes("[")) {
      let i = this.tokenizer.rules.inline.reflinkSearch, u = (a) => {
        let p = a.lastIndexOf("[");
        if (!Object.hasOwn(this.tokens.links, q(a.slice(p + 1, -1)))) return a;
        if (p > 1 && a.charAt(0) !== "!") {
          let c = a.slice(1, p - 1);
          if (this.linkInText(c)) return "[" + c.replace(i, u) + "][" + "a".repeat(a.length - p - 2) + "]";
        }
        return "[" + "a".repeat(a.length - 2) + "]";
      };
      n = n.replace(i, u);
    }
    n = n.replace(this.tokenizer.rules.inline.anyPunctuation, (i) => "+".repeat(i.length)), n = n.replace(this.tokenizer.rules.inline.blockSkip, (i, u, a) => {
      let p = a ? a.length : 0;
      return i.slice(0, p) + "[" + "a".repeat(i.length - p - 2) + "]";
    }), n = this.options.hooks?.emStrongMask?.call({ lexer: this }, n) ?? n;
    let s = false, r = "", o = 1 / 0;
    for (; e; ) {
      if (e.length < o) o = e.length;
      else {
        this.infiniteLoopError(e.charCodeAt(0));
        break;
      }
      s || (r = ""), s = false;
      let i;
      if (this.options.extensions?.inline?.some((a) => (i = a.call({ lexer: this }, e, t)) ? (e = e.substring(i.raw.length), t.push(i), true) : false)) continue;
      if (i = this.tokenizer.escape(e)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (i = this.tokenizer.tag(e)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (i = this.tokenizer.link(e)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (i = this.tokenizer.reflink(e, this.tokens.links)) {
        e = e.substring(i.raw.length);
        let a = t.at(-1);
        i.type === "text" && a?.type === "text" ? (a.raw += i.raw, a.text += i.text) : t.push(i);
        continue;
      }
      if (i = this.tokenizer.emStrong(e, n, r)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (i = this.tokenizer.codespan(e)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (i = this.tokenizer.br(e)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (i = this.tokenizer.del(e, n, r)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (i = this.tokenizer.autolink(e)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (!this.state.inLink && (i = this.tokenizer.url(e))) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      let u = e;
      if (this.options.extensions?.startInline) {
        let a = 1 / 0, p = e.slice(1), c;
        this.options.extensions.startInline.forEach((d) => {
          c = d.call({ lexer: this }, p), typeof c == "number" && c >= 0 && (a = Math.min(a, c));
        }), a < 1 / 0 && a >= 0 && (u = e.substring(0, a + 1));
      }
      if (i = this.tokenizer.inlineText(u)) {
        e = e.substring(i.raw.length), i.raw.slice(-1) !== "_" && (r = i.raw.slice(-1)), s = true;
        let a = t.at(-1);
        a?.type === "text" ? (a.raw += i.raw, a.text += i.text) : t.push(i);
        continue;
      }
      if (e) {
        this.infiniteLoopError(e.charCodeAt(0));
        break;
      }
    }
    return t;
  }
  infiniteLoopError(e) {
    let t = "Infinite loop on byte: " + e;
    if (this.options.silent) console.error(t);
    else throw new Error(t);
  }
};
var S = class {
  options;
  parser;
  constructor(e) {
    this.options = e || y;
  }
  space(e) {
    return "";
  }
  code({ text: e, lang: t, escaped: n }) {
    let s = (t || "").match(x.notSpaceStart)?.[0], r = e ? e.replace(x.endingNewline, "") + `
` : "";
    return s ? '<pre><code class="language-' + O(s) + '">' + (n ? r : O(r, true)) + `</code></pre>
` : "<pre><code>" + (n ? r : O(r, true)) + `</code></pre>
`;
  }
  blockquote({ tokens: e }) {
    return `<blockquote>
${this.parser.parse(e)}</blockquote>
`;
  }
  html({ text: e }) {
    return e;
  }
  def(e) {
    return "";
  }
  heading({ tokens: e, depth: t }) {
    return `<h${t}>${this.parser.parseInline(e)}</h${t}>
`;
  }
  hr(e) {
    return `<hr>
`;
  }
  list(e) {
    let t = e.ordered, n = e.start, s = "";
    for (let i = 0; i < e.items.length; i++) {
      let u = e.items[i];
      s += this.listitem(u);
    }
    let r = t ? "ol" : "ul", o = t && n !== 1 ? ' start="' + n + '"' : "";
    return "<" + r + o + `>
` + s + "</" + r + `>
`;
  }
  listitem(e) {
    return `<li>${this.parser.parse(e.tokens)}</li>
`;
  }
  checkbox({ checked: e }) {
    return "<input " + (e ? 'checked="" ' : "") + 'disabled="" type="checkbox"> ';
  }
  paragraph({ tokens: e }) {
    return `<p>${this.parser.parseInline(e)}</p>
`;
  }
  table(e) {
    let t = "", n = "";
    for (let r = 0; r < e.header.length; r++) n += this.tablecell(e.header[r]);
    t += this.tablerow({ text: n });
    let s = "";
    for (let r = 0; r < e.rows.length; r++) {
      let o = e.rows[r];
      n = "";
      for (let i = 0; i < o.length; i++) n += this.tablecell(o[i]);
      s += this.tablerow({ text: n });
    }
    return s && (s = `<tbody>${s}</tbody>`), `<table>
<thead>
` + t + `</thead>
` + s + `</table>
`;
  }
  tablerow({ text: e }) {
    return `<tr>
${e}</tr>
`;
  }
  tablecell(e) {
    let t = this.parser.parseInline(e.tokens), n = e.header ? "th" : "td";
    return (e.align ? `<${n} align="${e.align}">` : `<${n}>`) + t + `</${n}>
`;
  }
  strong({ tokens: e }) {
    return `<strong>${this.parser.parseInline(e)}</strong>`;
  }
  em({ tokens: e }) {
    return `<em>${this.parser.parseInline(e)}</em>`;
  }
  codespan({ text: e }) {
    return `<code>${O(e, true)}</code>`;
  }
  br(e) {
    return "<br>";
  }
  del({ tokens: e }) {
    return `<del>${this.parser.parseInline(e)}</del>`;
  }
  link({ href: e, title: t, text: n, tokens: s, autolink: r }) {
    let o = r ? O(n, true) : this.parser.parseInline(s), i = re(e);
    if (i === null) return o;
    e = O(i, r);
    let u = '<a href="' + e + '"';
    return t && (u += ' title="' + O(t) + '"'), u += ">" + o + "</a>", u;
  }
  image({ href: e, title: t, text: n, tokens: s }) {
    s && (n = this.parser.parseInline(s, this.parser.textRenderer));
    let r = re(e);
    if (r === null) return O(n);
    e = r;
    let o = `<img src="${O(e)}" alt="${O(n)}"`;
    return t && (o += ` title="${O(t)}"`), o += ">", o;
  }
  text(e) {
    return "tokens" in e && e.tokens ? this.parser.parseInline(e.tokens) : "escaped" in e && e.escaped ? e.text : O(e.text);
  }
};
var z = class {
  strong({ text: e }) {
    return e;
  }
  em({ text: e }) {
    return e;
  }
  codespan({ text: e }) {
    return e;
  }
  del({ text: e }) {
    return e;
  }
  html({ text: e }) {
    return e;
  }
  text({ text: e }) {
    return e;
  }
  link({ text: e }) {
    return "" + e;
  }
  image({ text: e }) {
    return "" + e;
  }
  br() {
    return "";
  }
  checkbox({ raw: e }) {
    return e;
  }
};
var T = class l2 {
  options;
  renderer;
  textRenderer;
  constructor(e) {
    this.options = e || y, this.options.renderer = this.options.renderer || new S(), this.renderer = this.options.renderer, this.renderer.options = this.options, this.renderer.parser = this, this.textRenderer = new z();
  }
  static parse(e, t) {
    return new l2(t).parse(e);
  }
  static parseInline(e, t) {
    return new l2(t).parseInline(e);
  }
  parse(e) {
    this.renderer.parser = this;
    let t = "";
    for (let n = 0; n < e.length; n++) {
      let s = e[n];
      if (this.options.extensions?.renderers?.[s.type]) {
        let o = s, i = this.options.extensions.renderers[o.type].call({ parser: this }, o);
        if (i !== false || !["space", "hr", "heading", "code", "table", "blockquote", "list", "checkbox", "html", "def", "paragraph", "text"].includes(o.type)) {
          t += i || "";
          continue;
        }
      }
      let r = s;
      switch (r.type) {
        case "space": {
          t += this.renderer.space(r);
          break;
        }
        case "hr": {
          t += this.renderer.hr(r);
          break;
        }
        case "heading": {
          t += this.renderer.heading(r);
          break;
        }
        case "code": {
          t += this.renderer.code(r);
          break;
        }
        case "table": {
          t += this.renderer.table(r);
          break;
        }
        case "blockquote": {
          t += this.renderer.blockquote(r);
          break;
        }
        case "list": {
          t += this.renderer.list(r);
          break;
        }
        case "checkbox": {
          t += this.renderer.checkbox(r);
          break;
        }
        case "html": {
          t += this.renderer.html(r);
          break;
        }
        case "def": {
          t += this.renderer.def(r);
          break;
        }
        case "paragraph": {
          t += this.renderer.paragraph(r);
          break;
        }
        case "text": {
          t += this.renderer.text(r);
          break;
        }
        default: {
          let o = 'Token with "' + r.type + '" type was not found.';
          if (this.options.silent) return console.error(o), "";
          throw new Error(o);
        }
      }
    }
    return t;
  }
  parseInline(e, t = this.renderer) {
    this.renderer.parser = this;
    let n = "";
    for (let s = 0; s < e.length; s++) {
      let r = e[s];
      if (this.options.extensions?.renderers?.[r.type]) {
        let i = this.options.extensions.renderers[r.type].call({ parser: this }, r);
        if (i !== false || !["escape", "html", "link", "image", "checkbox", "strong", "em", "codespan", "br", "del", "text"].includes(r.type)) {
          n += i || "";
          continue;
        }
      }
      let o = r;
      switch (o.type) {
        case "escape": {
          n += t.text(o);
          break;
        }
        case "html": {
          n += t.html(o);
          break;
        }
        case "link": {
          n += t.link(o);
          break;
        }
        case "image": {
          n += t.image(o);
          break;
        }
        case "checkbox": {
          n += t.checkbox(o);
          break;
        }
        case "strong": {
          n += t.strong(o);
          break;
        }
        case "em": {
          n += t.em(o);
          break;
        }
        case "codespan": {
          n += t.codespan(o);
          break;
        }
        case "br": {
          n += t.br(o);
          break;
        }
        case "del": {
          n += t.del(o);
          break;
        }
        case "text": {
          n += t.text(o);
          break;
        }
        default: {
          let i = 'Token with "' + o.type + '" type was not found.';
          if (this.options.silent) return console.error(i), "";
          throw new Error(i);
        }
      }
    }
    return n;
  }
};
var _ = class {
  options;
  block;
  constructor(e) {
    this.options = e || y;
  }
  static passThroughHooks = /* @__PURE__ */ new Set(["preprocess", "postprocess", "processAllTokens", "emStrongMask"]);
  static passThroughHooksRespectAsync = /* @__PURE__ */ new Set(["preprocess", "postprocess", "processAllTokens"]);
  preprocess(e) {
    return e;
  }
  postprocess(e) {
    return e;
  }
  processAllTokens(e) {
    return e;
  }
  emStrongMask(e) {
    return e;
  }
  provideLexer(e = this.block) {
    return e ? R.lex : R.lexInline;
  }
  provideParser(e = this.block) {
    return e ? T.parse : T.parseInline;
  }
};
var F = class {
  defaults = I();
  options = this.setOptions;
  parse = this.parseMarkdown(true);
  parseInline = this.parseMarkdown(false);
  Parser = T;
  Renderer = S;
  TextRenderer = z;
  Lexer = R;
  Tokenizer = P;
  Hooks = _;
  constructor(...e) {
    this.use(...e);
  }
  walkTokens(e, t) {
    let n = [];
    for (let s of e) switch (n = n.concat(t.call(this, s)), s.type) {
      case "table": {
        let r = s;
        for (let o of r.header) n = n.concat(this.walkTokens(o.tokens, t));
        for (let o of r.rows) for (let i of o) n = n.concat(this.walkTokens(i.tokens, t));
        break;
      }
      case "list": {
        let r = s;
        n = n.concat(this.walkTokens(r.items, t));
        break;
      }
      default: {
        let r = s;
        this.defaults.extensions?.childTokens?.[r.type] ? this.defaults.extensions.childTokens[r.type].forEach((o) => {
          let i = r[o].flat(1 / 0);
          n = n.concat(this.walkTokens(i, t));
        }) : r.tokens && (n = n.concat(this.walkTokens(r.tokens, t)));
      }
    }
    return n;
  }
  use(...e) {
    let t = this.defaults.extensions || { renderers: {}, childTokens: {} };
    return e.forEach((n) => {
      let s = { ...n };
      if (s.async = this.defaults.async || s.async || false, n.extensions && (n.extensions.forEach((r) => {
        if (!r.name) throw new Error("extension name required");
        if ("renderer" in r) {
          let o = t.renderers[r.name];
          o ? t.renderers[r.name] = function(...i) {
            let u = r.renderer.apply(this, i);
            return u === false && (u = o.apply(this, i)), u;
          } : t.renderers[r.name] = r.renderer;
        }
        if ("tokenizer" in r) {
          if (!r.level || r.level !== "block" && r.level !== "inline") throw new Error("extension level must be 'block' or 'inline'");
          let o = t[r.level];
          o ? o.unshift(r.tokenizer) : t[r.level] = [r.tokenizer], r.start && (r.level === "block" ? t.startBlock ? t.startBlock.push(r.start) : t.startBlock = [r.start] : r.level === "inline" && (t.startInline ? t.startInline.push(r.start) : t.startInline = [r.start]));
        }
        "childTokens" in r && r.childTokens && (t.childTokens[r.name] = r.childTokens);
      }), s.extensions = t), n.renderer) {
        let r = this.defaults.renderer || new S(this.defaults);
        for (let o in n.renderer) {
          if (!(o in r)) throw new Error(`renderer '${o}' does not exist`);
          if (["options", "parser"].includes(o)) continue;
          let i = o, u = n.renderer[i], a = r[i];
          r[i] = (...p) => {
            let c = u.apply(r, p);
            return c === false && (c = a.apply(r, p)), c || "";
          };
        }
        s.renderer = r;
      }
      if (n.tokenizer) {
        let r = this.defaults.tokenizer || new P(this.defaults);
        for (let o in n.tokenizer) {
          if (!(o in r)) throw new Error(`tokenizer '${o}' does not exist`);
          if (["options", "rules", "lexer"].includes(o)) continue;
          let i = o, u = n.tokenizer[i], a = r[i];
          r[i] = (...p) => {
            let c = u.apply(r, p);
            return c === false && (c = a.apply(r, p)), c;
          };
        }
        s.tokenizer = r;
      }
      if (n.hooks) {
        let r = this.defaults.hooks || new _();
        for (let o in n.hooks) {
          if (!(o in r)) throw new Error(`hook '${o}' does not exist`);
          if (["options", "block"].includes(o)) continue;
          let i = o, u = n.hooks[i], a = r[i];
          _.passThroughHooks.has(o) ? r[i] = (p) => {
            if (this.defaults.async && _.passThroughHooksRespectAsync.has(o)) return (async () => {
              let d = await u.call(r, p);
              return a.call(r, d);
            })();
            let c = u.call(r, p);
            return a.call(r, c);
          } : r[i] = (...p) => {
            if (this.defaults.async) return (async () => {
              let d = await u.apply(r, p);
              return d === false && (d = await a.apply(r, p)), d;
            })();
            let c = u.apply(r, p);
            return c === false && (c = a.apply(r, p)), c;
          };
        }
        s.hooks = r;
      }
      if (n.walkTokens) {
        let r = this.defaults.walkTokens, o = n.walkTokens;
        s.walkTokens = function(i) {
          let u = [];
          return u.push(o.call(this, i)), r && (u = u.concat(r.call(this, i))), u;
        };
      }
      this.defaults = { ...this.defaults, ...s };
    }), this;
  }
  setOptions(e) {
    return this.defaults = { ...this.defaults, ...e }, this;
  }
  lexer(e, t) {
    return R.lex(e, t ?? this.defaults);
  }
  parser(e, t) {
    return T.parse(e, t ?? this.defaults);
  }
  parseMarkdown(e) {
    return (n, s) => {
      let r = { ...s }, o = { ...this.defaults, ...r }, i = this.onError(!!o.silent, !!o.async);
      if (this.defaults.async === true && r.async === false) return i(new Error("marked(): The async option was set to true by an extension. Remove async: false from the parse options object to return a Promise."));
      if (typeof n > "u" || n === null) return i(new Error("marked(): input parameter is undefined or null"));
      if (typeof n != "string") return i(new Error("marked(): input parameter is of type " + Object.prototype.toString.call(n) + ", string expected"));
      if (o.hooks && (o.hooks.options = o, o.hooks.block = e), o.async) return (async () => {
        let u = o.hooks ? await o.hooks.preprocess(n) : n, p = await (o.hooks ? await o.hooks.provideLexer(e) : e ? R.lex : R.lexInline)(u, o), c = o.hooks ? await o.hooks.processAllTokens(p) : p;
        o.walkTokens && await Promise.all(this.walkTokens(c, o.walkTokens));
        let m = await (o.hooks ? await o.hooks.provideParser(e) : e ? T.parse : T.parseInline)(c, o);
        return o.hooks ? await o.hooks.postprocess(m) : m;
      })().catch(i);
      try {
        o.hooks && (n = o.hooks.preprocess(n));
        let a = (o.hooks ? o.hooks.provideLexer(e) : e ? R.lex : R.lexInline)(n, o);
        o.hooks && (a = o.hooks.processAllTokens(a)), o.walkTokens && this.walkTokens(a, o.walkTokens);
        let c = (o.hooks ? o.hooks.provideParser(e) : e ? T.parse : T.parseInline)(a, o);
        return o.hooks && (c = o.hooks.postprocess(c)), c;
      } catch (u) {
        return i(u);
      }
    };
  }
  onError(e, t) {
    return (n) => {
      if (n.message += `
Please report this to https://github.com/markedjs/marked.`, e) {
        let s = "<p>An error occurred:</p><pre>" + O(n.message + "", true) + "</pre>";
        return t ? Promise.resolve(s) : s;
      }
      if (t) return Promise.reject(n);
      throw n;
    };
  }
};
var E = new F();
function k(l3, e) {
  return E.parse(l3, e);
}
k.options = k.setOptions = function(l3) {
  return E.setOptions(l3), k.defaults = E.defaults, W(k.defaults), k;
};
k.getDefaults = I;
k.defaults = y;
function Pt(...l3) {
  return E.use(...l3), k.defaults = E.defaults, W(k.defaults), k;
}
k.use = Pt;
k.walkTokens = function(l3, e) {
  return E.walkTokens(l3, e);
};
k.parseInline = E.parseInline;
k.Parser = T;
k.parser = T.parse;
k.Renderer = S;
k.TextRenderer = z;
k.Lexer = R;
k.lexer = R.lex;
k.Tokenizer = P;
k.Hooks = _;
k.parse = k;
var gn = k.options;
var fn = k.setOptions;
var mn = k.walkTokens;
var xn = k.parseInline;
var Rn = T.parse;
var Tn = R.lex;

// ../core/src/anchor.ts
var FRONT_MATTER = /^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/;
var CONTEXT = 32;
function blocks(src) {
  const out2 = [];
  const fm = src.match(FRONT_MATTER);
  if (fm) out2.push({ type: "frontmatter", raw: fm[0], path: [] });
  const tokens = Tn(src.slice(fm ? fm[0].length : 0));
  const path = [];
  for (const token of tokens) {
    if (token.type === "space" && out2.length) {
      out2[out2.length - 1].raw += token.raw;
      continue;
    }
    if (token.type === "heading") {
      path.length = token.depth - 1;
      path[token.depth - 1] = token.text;
    }
    out2.push({ type: token.type, raw: token.raw, token, path: path.filter((h2) => h2 !== void 0) });
  }
  out2.links = tokens.links;
  return out2;
}
function splice(src, i, raw2) {
  const all = blocks(src);
  if (!Number.isInteger(i) || !all[i]) throw new RangeError(`no block ${i}`);
  all[i].raw = raw2.trimEnd() + all[i].raw.match(/\s*$/)[0];
  return all.map((b) => b.raw).join("");
}
function makeAnchor(text, start, end, path, raw2 = "") {
  return {
    quote: text.slice(start, end),
    prefix: text.slice(Math.max(0, start - CONTEXT), start),
    suffix: text.slice(end, end + CONTEXT),
    path,
    raw: raw2.slice(0, 400)
  };
}
function findAnchor(items, anchor) {
  if (!anchor?.quote) return null;
  const key = anchor.path.join("\n");
  for (const inSection of [true, false]) {
    let best = null;
    items.forEach(({ text, path }, i) => {
      if (inSection && path.join("\n") !== key) return;
      for (let s = text.indexOf(anchor.quote); s !== -1; s = text.indexOf(anchor.quote, s + 1)) {
        const end = s + anchor.quote.length;
        const score = shared(text.slice(0, s), anchor.prefix, true) + shared(text.slice(end), anchor.suffix, false);
        if (!best || score > best.score) best = { i, start: s, end, score };
      }
    });
    if (best) return best;
  }
  return null;
}
var stateOf = (f) => f.state !== "queue" ? f.state : f.updated ? "updated" : f.edited ? "edited" : f.drafts ? "drafts" : "pending";
var countStates = (files) => files.reduce(
  (c, f) => (c[stateOf(f)]++, c),
  { accepted: 0, rejected: 0, skipped: 0, updated: 0, edited: 0, drafts: 0, working: 0, pending: 0 }
);
function matchBlocks(oldRaws, newRaws) {
  const key = (r) => r.trim();
  const changed = /* @__PURE__ */ new Map();
  const removed = [];
  let i = 0, j2 = 0;
  for (const [pi, pj] of [...lcs(oldRaws.map(key), newRaws.map(key)), [oldRaws.length, newRaws.length]]) {
    let from = i;
    for (; j2 < pj; j2++) {
      let best = -1, score = 0.5;
      for (let k2 = from; k2 < pi; k2++) {
        const s = similarity(oldRaws[k2], newRaws[j2]);
        if (s >= score) [best, score] = [k2, s];
      }
      if (best === -1) {
        changed.set(j2, null);
        continue;
      }
      for (; from < best; from++) removed.push({ before: j2, raw: oldRaws[from] });
      changed.set(j2, oldRaws[best]);
      from = best + 1;
    }
    for (; from < pi; from++) removed.push({ before: pj, raw: oldRaws[from] });
    [i, j2] = [pi + 1, pj + 1];
  }
  return { changed, removed };
}
function wordDiff(a, b) {
  const split = (s) => s.match(/[\p{L}\p{N}_]+\s*|[^\p{L}\p{N}_\s]+\s*|\s+/gu) ?? [];
  const x2 = split(a), y2 = split(b);
  const out2 = [];
  const push = (op, text, old = "") => {
    const last = out2[out2.length - 1];
    if (last?.op !== op) return out2.push(op === "=" ? { op, text, old } : { op, text });
    last.text += text;
    if (last.op === "=") last.old += old;
  };
  const trim = (t) => t.trimEnd();
  let i = 0, j2 = 0;
  for (const [pi, pj] of [...lcs(x2.map(trim), y2.map(trim)), [x2.length, y2.length]]) {
    while (i < pi) push("-", x2[i++]);
    while (j2 < pj) push("+", y2[j2++]);
    if (i < x2.length) push("=", y2[j2++], x2[i++]);
  }
  return out2;
}
function addedSpans(ops) {
  const out2 = [];
  let at2 = 0;
  for (const { op, text } of ops) {
    if (op === "-") continue;
    const end = at2 + text.trimEnd().length;
    if (op === "+" && end > at2) out2.push([at2, end]);
    at2 += text.length;
  }
  return out2;
}
function subtractSpans(a, b) {
  const out2 = [];
  for (let [s, e] of a) {
    for (const [bs, be2] of b) {
      if (be2 <= s || bs >= e) continue;
      if (bs > s) out2.push([s, bs]);
      s = Math.max(s, be2);
    }
    if (s < e) out2.push([s, e]);
  }
  return out2;
}
var similarity = (a, b) => {
  const ops = wordDiff(a, b);
  const len = (op) => ops.reduce((n, o) => n + (o.op === op ? o.text.length : 0), 0);
  return 2 * len("=") / (a.length + b.length || 1);
};
function lcs(a, b) {
  const t = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j2 = b.length - 1; j2 >= 0; j2--) t[i][j2] = a[i] === b[j2] ? t[i + 1][j2 + 1] + 1 : Math.max(t[i + 1][j2], t[i][j2 + 1]);
  const out2 = [];
  for (let i = 0, j2 = 0; i < a.length && j2 < b.length; ) {
    if (a[i] === b[j2]) out2.push([i++, j2++]);
    else if (t[i + 1][j2] >= t[i][j2 + 1]) i++;
    else j2++;
  }
  return out2;
}
function shared(a, b, fromEnd) {
  let n = 0;
  while (n < a.length && n < b.length && (fromEnd ? a[a.length - 1 - n] === b[b.length - 1 - n] : a[n] === b[n])) n++;
  return n;
}

// ../core/src/settings.ts
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
var settingsFile = (stateDir) => join(stateDir, "settings.json");
function loadSettings(stateDir) {
  let saved = {};
  try {
    saved = JSON.parse(readFileSync(settingsFile(stateDir), "utf8"));
  } catch {
  }
  let s = DEFAULT_SETTINGS;
  for (const [k2, v] of Object.entries(saved ?? {})) try {
    s = mergeSettings(s, { [k2]: v });
  } catch {
  }
  return s;
}
var saveSettings = (stateDir, s) => writeFileSync(settingsFile(stateDir), JSON.stringify(s, null, 1));
function mergeSettings(base, patch) {
  if (patch === null || typeof patch !== "object" || Array.isArray(patch)) throw new TypeError("settings must be an object");
  const p = patch;
  const out2 = { ...base, types: { ...base.types }, exclude: [...base.exclude] };
  const bad = (key) => {
    throw new TypeError(`bad setting: ${key}`);
  };
  if ("types" in p) {
    if (!p.types || typeof p.types !== "object" || Array.isArray(p.types) || !Object.values(p.types).every((v) => typeof v === "boolean")) bad("types");
    Object.assign(out2.types, p.types);
  }
  if ("exclude" in p) {
    if (!Array.isArray(p.exclude) || !p.exclude.every((g) => typeof g === "string" && g.trim())) bad("exclude");
    out2.exclude = p.exclude.map((g) => g.trim());
  }
  if ("theme" in p) {
    if (!["system", "light", "dark"].includes(p.theme)) bad("theme");
    out2.theme = p.theme;
  }
  if ("scope" in p) {
    if (!["uncommitted", "branch"].includes(p.scope)) bad("scope");
    out2.scope = p.scope;
  }
  if ("base" in p) {
    if (p.base !== null && (typeof p.base !== "string" || !p.base.trim())) bad("base");
    out2.base = p.base === null ? null : p.base.trim();
  }
  if ("showNew" in p) {
    if (typeof p.showNew !== "boolean") bad("showNew");
    out2.showNew = p.showNew;
  }
  return out2;
}
var enabledTypes = (s) => DEFAULT_DOC_TYPES.filter((t) => s.types[t.id] ?? t.enabled);
function kindOf(path, s) {
  const name = path.slice(path.lastIndexOf("/") + 1).toLowerCase();
  return enabledTypes(s).find((t) => t.extensions.some((e) => name.endsWith(e) && name.length > e.length))?.kind ?? null;
}
var globRe = (g) => new RegExp("^" + g.replace(/\*\*\/|\/\*\*$|\*\*|\*|\?|[.+^${}()|[\]\\]/g, (m) => m === "**/" ? "(?:.*/)?" : m === "/**" ? "/.*" : m === "**" ? ".*" : m === "*" ? "[^/]*" : m === "?" ? "[^/]" : "\\" + m) + "$");
var excluded = (path, s) => s.exclude.some((g) => globRe(g).test(path));
var included = (path, s) => kindOf(path, s) !== null && !excluded(path, s);

// ../core/src/presence.ts
import { execFileSync } from "node:child_process";
import { basename } from "node:path";
var out = (cmd, args) => {
  try {
    return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 3e3 });
  } catch {
    return null;
  }
};
function peerOf(port) {
  const pids = (out("lsof", ["-nP", "-t", `-iTCP:${port}`, "-sTCP:ESTABLISHED"]) ?? "").split("\n").map(Number);
  return pids.find((p) => p > 0 && p !== process.pid) ?? null;
}
function agentAbove(pid, id) {
  if (id === "other") return null;
  for (let hops = 0; pid && pid > 1 && hops < 30; hops++) {
    const line = out("ps", ["-o", "ppid=", "-o", "comm=", "-p", String(pid)])?.trim();
    if (!line) return null;
    const [, ppid, comm] = line.match(/^(\d+)\s+(.*)$/) ?? [];
    const exe = basename(comm ?? "");
    if (exe === id) return pid;
    if (exe === "node" && new RegExp(`/${id}(?:-code)?[/\\s]|/${id}$`).test(out("ps", ["-o", "args=", "-p", String(pid)]) ?? "")) return pid;
    pid = Number(ppid);
  }
  return null;
}
function hostApp(pid) {
  for (let hops = 0; pid && pid > 1 && hops < 30; hops++) {
    const line = out("ps", ["-o", "ppid=", "-o", "comm=", "-p", String(pid)])?.trim();
    const [, ppid, comm] = line?.match(/^(\d+)\s+(.*)$/) ?? [];
    if (!ppid) return null;
    if (hops > 0) {
      const app = /^(\/.*?\.app)\//.exec(comm ?? "")?.[1];
      if (app) return app;
    }
    pid = Number(ppid);
  }
  return null;
}
var alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === "EPERM";
  }
};

// ../core/src/source.ts
import { execFileSync as execFileSync2 } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, realpathSync, renameSync, rmSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename as basename2, dirname, join as join2 } from "node:path";
var sha = (text) => createHash("sha1").update(text).digest("hex");
function gitAt(cwd) {
  const git = (...args) => execFileSync2("git", args, { cwd, encoding: "utf8", maxBuffer: 64 << 20, stdio: "pipe" });
  const tryGit = (...args) => {
    try {
      return git(...args);
    } catch {
      return null;
    }
  };
  const branch = () => tryGit("symbolic-ref", "--short", "-q", "HEAD")?.trim() || null;
  const defaultBase = () => {
    const origin = tryGit("rev-parse", "--abbrev-ref", "origin/HEAD")?.trim();
    if (origin && origin !== "origin/HEAD") return origin;
    return ["main", "master"].find((b) => tryGit("rev-parse", "--verify", "--quiet", `refs/heads/${b}`)) ?? null;
  };
  const real = (p) => {
    try {
      return realpathSync(p);
    } catch {
      return p;
    }
  };
  const head = () => tryGit("rev-parse", "--short", "HEAD")?.trim() ?? "";
  const place = (top) => {
    const blocks2 = (tryGit("worktree", "list", "--porcelain") ?? "").split("\n\n").map((block) => new Map(block.split("\n").filter(Boolean).map((l3) => [l3.split(" ")[0], l3.slice(l3.indexOf(" ") + 1)]))).filter((kv) => kv.has("worktree"));
    const main2 = blocks2[0] ? real(blocks2[0].get("worktree")) : top;
    const worktrees = blocks2.filter((kv) => !kv.has("bare")).map((kv) => {
      const path = real(kv.get("worktree"));
      return { path, name: basename2(path), branch: kv.get("branch")?.replace(/^refs\/heads\//, "") ?? null, head: (kv.get("HEAD") ?? "").slice(0, 7), current: path === top, main: path === main2 };
    });
    const here2 = worktrees.find((w) => w.current);
    return {
      repo: { root: main2, name: basename2(main2) },
      worktree: { path: top, name: basename2(top), branch: here2 ? here2.branch : branch(), main: top === main2 },
      worktrees
    };
  };
  const branches = (top) => (tryGit("for-each-ref", "--format=%(refname:short)%00%(HEAD)%00%(worktreepath)%00%(upstream:short)%00%(committerdate:iso-strict)", "refs/heads") ?? "").split("\n").filter(Boolean).map((l3) => {
    const [name, star, wt2, upstream, date] = l3.split("\0");
    const path = wt2 ? real(wt2) : null;
    return { name, current: star === "*", worktree: path && path !== top ? path : null, ...upstream ? { upstream } : {}, lastCommit: date };
  });
  return { git, tryGit, branch, defaultBase, head, place, branches };
}
var pathspec = (s) => {
  const exts = enabledTypes(s).flatMap((t) => t.extensions.map((e) => `*${e}`));
  return exts.length ? [...exts, ...s.exclude.map((e) => `:(exclude,glob)${e}`)] : null;
};
function changesIn(git, s) {
  const spec = pathspec(s);
  if (!spec) return 0;
  const parts = git("status", "--porcelain=v1", "-z", "-uall", "--", ...spec).split("\0");
  let n = 0;
  for (let k2 = 0; k2 < parts.length; k2++) if (parts[k2]) {
    n++;
    if (/^[RC]/.test(parts[k2])) k2++;
  }
  return n;
}
function withChanges(worktrees) {
  return worktrees.map((w) => {
    const g = gitAt(w.path);
    const dir = g.tryGit("rev-parse", "--absolute-git-dir")?.trim();
    let changes = 0;
    try {
      if (dir) changes = changesIn(g.git, loadSettings(join2(dir, "trove")));
    } catch {
    }
    return { ...w, changes };
  });
}
var gitTop = (dir) => {
  try {
    return realpathSync(gitAt(dir).git("rev-parse", "--show-toplevel").trim());
  } catch {
    return null;
  }
};
var folderOf = (path) => statSync(path).isDirectory() ? path : dirname(path);
var inGit = (path) => {
  try {
    return gitTop(folderOf(path)) !== null;
  } catch {
    return false;
  }
};
function probeGit(path) {
  let dir = path;
  try {
    if (!statSync(path).isDirectory()) dir = dirname(path);
  } catch {
    return null;
  }
  const top = gitTop(dir);
  if (!top) return null;
  const g = gitAt(top);
  const branches = (g.tryGit("for-each-ref", "--format=%(refname:short)%00%(symref)", "refs/heads", "refs/remotes") ?? "").split("\n").map((l3) => l3.split("\0")).filter(([name, sym]) => name && !sym).map(([name]) => name);
  const place = g.place(top);
  return { branch: g.branch(), branches, defaultBase: g.defaultBase(), local: g.branches(top), ...place, worktrees: withChanges(place.worktrees) };
}
function openSource(root) {
  const top = gitTop(folderOf(root));
  if (!top) throw new Error(`not a git repository: ${root}`);
  const g = gitAt(top);
  const { git, tryGit, branch, defaultBase } = g;
  const gitDir = git("rev-parse", "--absolute-git-dir").trim();
  const stateDir = join2(gitDir, "trove");
  if (!existsSync(stateDir) && existsSync(join2(gitDir, "doc-review"))) renameSync(join2(gitDir, "doc-review"), stateDir);
  mkdirSync(stateDir, { recursive: true });
  const show = (spec) => tryGit("show", spec);
  const resolveBase = (s) => s.base ?? defaultBase();
  const mergeBase = (s) => {
    const b = resolveBase(s);
    return b && tryGit("merge-base", b, "HEAD")?.trim() || null;
  };
  const unstage = (rel) => {
    try {
      git("restore", "--staged", "--", rel);
    } catch {
    }
  };
  const entry = (path, kind, untracked, staged) => ({ path, kind, untracked, staged });
  return {
    kind: "git",
    root: top,
    // realpath of the toplevel
    stateDir,
    /** The branch scope's base ref: Settings.base, or auto. */
    resolveBase,
    /** The commit HEAD forks from the base at, or null with no base. It moves when the base's work is pulled in, or HEAD's is pushed to it. */
    mergeBase,
    branch,
    head: g.head,
    branches: () => g.branches(top),
    /** The repository, this root as a worktree of it, and every worktree (main checkout first). */
    place: () => g.place(top),
    /** Changed paths of the enabled doc types, staged or not: what a switch carries along or trips on. */
    dirty: (s) => changesIn(git, s),
    /** `git switch <branch>`; null when done, else git's own message. Never stashes, never discards. */
    switchTo(name) {
      try {
        git("switch", "--no-guess", name);
        return null;
      } catch (e) {
        return String(e.stderr || e.message).trim();
      }
    },
    unstage,
    unaccept: unstage,
    accept: (...rels) => {
      if (rels.length) git("add", "--", ...rels);
    },
    /** The index copy (`:path`), or null when untracked. */
    indexed: (rel) => show(`:${rel}`),
    /** Take the file out of the change set: back to HEAD in index and worktree, or, if HEAD lacks it, out of the index and off disk. */
    reject(rel) {
      if (show(`HEAD:${rel}`) !== null) return void git("restore", "--source=HEAD", "--staged", "--worktree", "--", rel);
      try {
        git("rm", "--cached", "-q", "--", rel);
      } catch {
      }
      rmSync(join2(top, rel), { force: true });
    },
    /**
     * The queue. What git lists is added to `seen`, and seen files stay listed (as committed) after
     * git stops reporting them, while the branch is ahead of its base by them. Paths in `hide` (rejected ones) are listed only when git status
     * reports them, never from `seen` or the branch diff.
     */
    list(s, seen, hide = /* @__PURE__ */ new Set()) {
      const spec = pathspec(s);
      if (!spec) return [];
      const parts = git("status", "--porcelain=v1", "-z", "-uall", "--", ...spec).split("\0");
      const out2 = [];
      for (let k2 = 0; k2 < parts.length; k2++) {
        const [x2, y2, path] = [parts[k2][0], parts[k2][1], parts[k2].slice(3)];
        if (!path) continue;
        if (x2 === "R" || x2 === "C") k2++;
        if (y2 === "D" || x2 === "D" && y2 === " ") continue;
        const kind = kindOf(path, s);
        if (kind) out2.push(entry(path, kind, x2 === "?", y2 === " "));
      }
      const have = new Set(out2.map((f) => f.path));
      const gone = [...seen].filter((path) => !have.has(path));
      const mb = s.scope === "branch" || gone.length ? mergeBase(s) : null;
      const ahead = new Set(mb ? git("diff", "--name-only", "-z", "--diff-filter=d", mb, "HEAD", "--", ...spec).split("\0") : []);
      for (const path of gone) {
        if (mb && !ahead.has(path)) seen.delete(path);
        else if (!hide.has(path) && included(path, s) && existsSync(join2(top, path))) out2.push({ ...entry(path, kindOf(path, s), false, true), committed: true });
      }
      for (const f of out2) {
        seen.add(f.path);
        have.add(f.path);
      }
      if (s.scope === "branch") {
        for (const path of ahead) {
          const kind = path && !have.has(path) && !hide.has(path) && existsSync(join2(top, path)) ? kindOf(path, s) : null;
          if (kind) out2.push(entry(path, kind, false, true));
        }
      }
      return out2;
    },
    // What `text` is new against, for the page's Show new: the staged copy, or HEAD's once the file
    // is staged as it is (accepted). In branch scope a file committed as it is diffs against the
    // merge-base, so the branch's own changes show. Null for a file git has no earlier copy of.
    baseOf(rel, text, s) {
      const staged = show(`:${rel}`);
      if (staged !== null && staged !== text) return staged;
      const head = show(`HEAD:${rel}`);
      const mb = s.scope === "branch" && head === text ? mergeBase(s) : null;
      return mb ? show(`${mb}:${rel}`) : head;
    }
  };
}
var folderStateDir = (top) => join2(homedir(), ".trove", "folders", sha(top).slice(0, 12));
var MAX_PATHS = 1e4;
function walk(top, s, git) {
  const keep = (p) => included(p, s) && !p.split("/").slice(0, -1).some((d) => d.startsWith(".") || d === "node_modules");
  const spec = pathspec(s);
  if (spec && git) {
    try {
      const listed = execFileSync2("git", ["ls-files", "-co", "--exclude-standard", "-z", "--", ...spec], { cwd: top, encoding: "utf8", maxBuffer: 64 << 20, stdio: "pipe" }).split("\0").filter((p) => p && keep(p) && existsSync(join2(top, p)));
      if (listed.length) return [...new Set(listed)].slice(0, MAX_PATHS);
    } catch {
    }
  }
  const out2 = [];
  const dirs = [""];
  let seen = 0;
  for (let k2 = 0; k2 < dirs.length && seen < MAX_PATHS; k2++) {
    let entries;
    try {
      entries = readdirSync(join2(top, dirs[k2]), { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (++seen > MAX_PATHS) break;
      const rel = dirs[k2] ? `${dirs[k2]}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (!e.name.startsWith(".") && e.name !== "node_modules") dirs.push(rel);
      } else if (e.isFile() && keep(rel)) out2.push(rel);
    }
  }
  return out2;
}
function openFolder(root) {
  const top = realpathSync(folderOf(root));
  const stateDir = folderStateDir(top);
  mkdirSync(stateDir, { recursive: true });
  const self = { root: top, name: basename2(top) };
  const git = inGit(top);
  return {
    kind: "folder",
    root: top,
    stateDir,
    place: () => ({ repo: self, worktree: { path: top, name: self.name, branch: null, main: true } }),
    branch: () => null,
    list: (s) => walk(top, s, git).map((path) => ({ path, kind: kindOf(path, s), untracked: false, staged: false })),
    /** Save and Send: nothing is staged here. */
    unstage: (_rel) => {
    },
    baseOf: (_rel, _text, _s) => null
  };
}

// ../core/src/versions.ts
import { mkdirSync as mkdirSync2, readdirSync as readdirSync2, readFileSync as readFileSync2, rmSync as rmSync2, writeFileSync as writeFileSync2 } from "node:fs";
import { join as join3 } from "node:path";
var KEEP_VERSIONS = 50;
function versionStore(stateDir) {
  const dirOf = (rel) => join3(stateDir, "versions", sha(rel));
  const numbers = (rel) => {
    try {
      return readdirSync2(dirOf(rel)).map((f) => parseInt(f, 10)).filter((n) => n > 0).sort((a, b) => b - a);
    } catch {
      return [];
    }
  };
  const get = (rel, n) => {
    try {
      return JSON.parse(readFileSync2(join3(dirOf(rel), `${n}.json`), "utf8"));
    } catch {
      return null;
    }
  };
  const list = (rel) => numbers(rel).flatMap((n) => {
    const v = get(rel, n);
    return v ? [{ n: v.n, at: v.at, by: v.by }] : [];
  });
  function add(rel, by, text) {
    const [last] = numbers(rel);
    const prev = last ? get(rel, last) : null;
    if (prev && prev.text === text) return { n: prev.n, at: prev.at, by: prev.by };
    const v = { n: (last ?? 0) + 1, at: (/* @__PURE__ */ new Date()).toISOString(), by, text };
    mkdirSync2(dirOf(rel), { recursive: true });
    writeFileSync2(join3(dirOf(rel), `${v.n}.json`), JSON.stringify(v));
    for (const old of numbers(rel).slice(KEEP_VERSIONS)) rmSync2(join3(dirOf(rel), `${old}.json`), { force: true });
    return { n: v.n, at: v.at, by };
  }
  const notice = (rel, text) => add(rel, numbers(rel).length ? "agent" : "original", text);
  return { list, get, add, notice };
}

// ../core/src/app.ts
var MAX_BYTES = 512 * 1024;
var OPENER = process.platform === "darwin" ? "open" : process.platform === "win32" ? "explorer" : "xdg-open";
var CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self'";
var TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".map": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8"
};
function locate(text, needle, hint) {
  let best = -1;
  for (let i = text.indexOf(needle); i !== -1; i = text.indexOf(needle, i + 1)) {
    if (best === -1 || Math.abs(i - hint) < Math.abs(best - hint)) best = i;
    if (!needle) break;
  }
  return needle ? best : Math.min(hint, text.length);
}
function jsonl(file) {
  let text = "";
  try {
    text = readFileSync3(file, "utf8");
  } catch {
    return [];
  }
  return text.split("\n").flatMap((l3) => {
    try {
      return l3 ? [JSON.parse(l3)] : [];
    } catch {
      return [];
    }
  });
}
var sourceFor = (root, folder) => folder || !inGit(root) ? openFolder(root) : openSource(root);
function createApp(o) {
  const asked = resolve(o.root);
  const source = sourceFor(asked, o.folder);
  const { root: top, stateDir: dir } = source;
  const log = o.log ?? console.log;
  const quietMs = o.quietMs ?? 5e3;
  const uiDir = o.uiDir ? realpathSync2(o.uiDir) : null;
  const files = { unsaved: join4(dir, "unsaved.json"), drafts: join4(dir, "drafts.json"), edits: join4(dir, "edits.json"), batches: join4(dir, "batches.jsonl"), events: join4(dir, "events.log"), state: join4(dir, "state.json"), server: join4(dir, "server.json"), activity: join4(dir, "activity.jsonl") };
  let stored = loadSettings(dir);
  const overrides = {};
  if (o.scope !== void 0) overrides.scope = o.scope;
  if (o.base !== void 0) overrides.base = o.base;
  if (o.exclude !== void 0) overrides.exclude = o.exclude;
  let current = mergeSettings(stored, overrides);
  function enableTypeFor(path) {
    const type = kindOf(path, current) ? void 0 : DEFAULT_DOC_TYPES.find((t) => t.extensions.some((e) => path.toLowerCase().endsWith(e)));
    if (!type) return;
    stored = mergeSettings(stored, { types: { [type.id]: true } });
    saveSettings(dir, stored);
    current = mergeSettings(stored, overrides);
  }
  if (source.kind === "folder" && statSync2(asked).isFile()) enableTypeFor(asked);
  const versions = source.kind === "folder" ? versionStore(dir) : null;
  let saved = {};
  try {
    saved = JSON.parse(readFileSync3(files.state, "utf8"));
  } catch {
  }
  const working = new Map(
    Object.entries(saved.working ?? {}).map(([p, w]) => [p, { ...w, last: w.hash, at: 0 }])
  );
  let question = saved.question ?? null;
  const updated = new Map(Object.entries(saved.updated ?? {}));
  const seen = new Set(saved.seen ?? []);
  const skipped = new Set(saved.skipped ?? []);
  const rejected = new Map(Object.entries(saved.rejected ?? {}));
  const to = () => agent?.token ? ` for ${agent.token}` : "";
  const attached = (id, label, pid) => {
    const app = hostApp(pid);
    return { id, label: label || AGENT_LABELS[id], at: (/* @__PURE__ */ new Date()).toISOString(), ...pid ? { pid } : {}, ...app ? { app } : {} };
  };
  const serving = o.agent === void 0 ? process.env.CLAUDECODE ? "claude" : null : o.agent;
  let agent = serving ? { ...attached(serving, void 0, agentAbove(process.pid, serving)), ...process.env.CLAUDE_CODE_SESSION_ID ? { session: process.env.CLAUDE_CODE_SESSION_ID } : {} } : saved.agent ?? null;
  const foreign = /* @__PURE__ */ new Map();
  const ours = (session, req, found) => {
    if (found === true && (!agent?.session || typeof session !== "string" || !session)) return false;
    if (!agent?.session || typeof session !== "string" || !session || session === agent.session) return true;
    let other = foreign.get(session);
    if (other === void 0) {
      other = !(agent.pid && req && agentAbove(peerOf(req.socket.remotePort), agent.id) === agent.pid);
      foreign.set(session, other);
    }
    if (!other) {
      agent.session = session;
      saveState();
    }
    return !other;
  };
  let attachedHere = !!serving;
  let signal2 = { waiting: null, since: null };
  const unwait = () => {
    signal2 = { waiting: null, since: (/* @__PURE__ */ new Date()).toISOString() };
  };
  const flying = /* @__PURE__ */ new Map();
  const resumed = () => {
    if (signal2.waiting === "idle") unwait();
  };
  let heard = true;
  let starting;
  const hear = (session) => {
    if (starting && typeof session === "string" && session !== starting) return;
    heard = true;
    if (signal2.waiting === "terminal") unwait();
  };
  const agentInfo = () => ({
    ...agent ? { id: agent.id, label: agent.label, at: agent.at, connected: agent.pid ? alive(agent.pid) : attachedHere, ...agent.app ? { app: agent.app } : {} } : { id: "other", label: AGENT_LABELS.other, connected: false, at: null },
    waiting: signal2.waiting,
    ...signal2.text ? { waitingText: signal2.text } : {},
    since: signal2.since,
    ...flying.size ? { now: [...flying.values()] } : {}
  });
  const Who = () => {
    const l3 = agentInfo().label;
    return l3[0].toUpperCase() + l3.slice(1);
  };
  const BUSY = () => [409, { error: `${Who()} is working on this file` }];
  const saveState = () => writeFileSync3(files.state, JSON.stringify({
    working: Object.fromEntries([...working].map(([p, w]) => [p, { hash: w.hash, text: w.text }])),
    updated: Object.fromEntries(updated),
    question,
    seen: [...seen],
    skipped: [...skipped],
    rejected: Object.fromEntries(rejected),
    agent
  }));
  if (serving) saveState();
  const REJECTED = [409, { error: "Rejected: restore it first" }];
  const KEEP = 600;
  const activity = [];
  const persist = (e) => appendFileSync(files.activity, `${JSON.stringify(e)}
`);
  const note = (kind, text, more = {}) => {
    const e = { id: randomUUID().slice(0, 8), at: (/* @__PURE__ */ new Date()).toISOString(), kind, text, ...more };
    activity.push(e);
    activity.splice(0, activity.length - KEEP);
    persist(e);
    return e;
  };
  const counts = (items) => {
    const n = {};
    for (const c of items) n[c.path] = (n[c.path] ?? 0) + 1;
    return n;
  };
  const explains = (items) => items.filter((c) => c.kind === "explain").length;
  const sentEntry = (b) => ({ id: b.id, at: b.sentAt, kind: "batch", text: b.id, comments: b.items.length, explains: explains(b.items), paths: Object.keys(counts(b.items)), counts: counts(b.items) });
  const byId = /* @__PURE__ */ new Map();
  let cleared = "";
  for (const e of jsonl(files.activity)) if (e?.cleared) {
    byId.clear();
    cleared = e.cleared;
  } else if (e?.id) byId.set(e.id, e);
  for (const b of jsonl(files.batches)) if (b?.id && !byId.has(b.id) && b.sentAt > cleared) byId.set(b.id, sentEntry(b));
  activity.push(...[...byId.values()].sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0).slice(-KEEP));
  function list() {
    const before = seen.size;
    let dropped = false;
    if (source.kind === "git" && rejected.size) {
      const base = source.mergeBase(current);
      for (const [path, r] of rejected) {
        if (r.base === void 0) r.base = base;
        else if (!base || !r.base || r.base === base) continue;
        else rejected.delete(path);
        dropped = true;
      }
    }
    const out2 = source.kind === "git" ? source.list(current, seen, new Set(rejected.keys())) : source.list(current);
    for (const f of out2) {
      if (rejected.delete(f.path)) dropped = true;
      if (skipped.has(f.path)) f.skipped = true;
    }
    for (const path of rejected.keys()) if (included(path, current)) out2.push({ path, kind: kindOf(path, current), untracked: false, staged: false, rejected: true });
    if (seen.size !== before || dropped) saveState();
    return out2.sort((a, b) => a.path < b.path ? -1 : 1);
  }
  function find(p) {
    if (typeof p !== "string") return null;
    let abs = resolve(top, p);
    try {
      abs = realpathSync2(abs);
    } catch {
    }
    const rel = relative(top, abs).split(sep).join("/");
    return list().find((f) => f.path === rel) ?? null;
  }
  const listed = (p) => find(p)?.path ?? null;
  const read = (rel) => readFileSync3(join4(top, rel), "utf8");
  const write = (rel, text) => writeFileSync3(join4(top, rel), text);
  const hashOf = (rel) => {
    try {
      return sha(read(rel));
    } catch {
      return null;
    }
  };
  const drafts = () => {
    try {
      return JSON.parse(readFileSync3(files.drafts, "utf8"));
    } catch {
      return {};
    }
  };
  const saveDrafts = (d) => writeFileSync3(files.drafts, JSON.stringify(d, null, 1));
  const unsaved = () => {
    try {
      return JSON.parse(readFileSync3(files.unsaved, "utf8"));
    } catch {
      return {};
    }
  };
  const setUnsaved = (rel, edit) => {
    const u = unsaved();
    if (edit) u[rel] = edit;
    else if (!u[rel]) return;
    else delete u[rel];
    writeFileSync3(files.unsaved, JSON.stringify(u));
  };
  const edits = () => {
    try {
      return JSON.parse(readFileSync3(files.edits, "utf8"));
    } catch {
      return {};
    }
  };
  const saveEdits = (e) => writeFileSync3(files.edits, JSON.stringify(e));
  const dropEdit = (rel) => {
    const e = edits();
    if (e[rel]) {
      delete e[rel];
      saveEdits(e);
    }
  };
  const editRows = (rel, text) => (edits()[rel]?.blocks ?? []).map((b) => ({ ...b, ok: locate(text, b.after, b.at) !== -1 }));
  function release(rel, body) {
    const said = body ? { from: "agent", body } : {};
    const w = working.get(rel);
    if (!w) {
      const last = activity.findLast((e) => e.kind === "release" && e.text === rel);
      if (body && last && !last.body) persist(Object.assign(last, said));
      else if (body) note("message", "", { ...said, paths: [rel] });
      return false;
    }
    working.delete(rel);
    if (hashOf(rel) !== w.hash) {
      updated.set(rel, w.text);
      versions?.notice(rel, w.text);
      if (existsSync2(join4(top, rel))) versions?.add(rel, "agent", read(rel));
    }
    saveState();
    note("release", rel, { paths: [rel], ...said });
    return true;
  }
  function tick(now = Date.now()) {
    for (const [rel, w] of working) {
      const h2 = hashOf(rel);
      if (h2 === w.hash) continue;
      if (h2 !== w.last) Object.assign(w, { last: h2, at: now });
      else if (now - w.at >= quietMs) release(rel);
    }
    follow();
  }
  const size = (f) => {
    try {
      return statSync2(f).size;
    } catch {
      return 0;
    }
  };
  let eventsAt = size(files.events);
  function follow() {
    const n = size(files.events);
    if (n === eventsAt) return;
    if (n < eventsAt) eventsAt = 0;
    const tail = readFileSync3(files.events).subarray(eventsAt);
    const end = tail.lastIndexOf(10) + 1;
    eventsAt += end;
    for (const line of tail.subarray(0, end).toString("utf8").split("\n")) if (line && !/^(batch|message|attach) /.test(line)) note("event", line);
  }
  const port = () => {
    const a = server.address();
    return a && typeof a === "object" ? a.port : 0;
  };
  const pick = ({ repo: repo2, worktree }) => ({ repo: repo2, worktree });
  const info = () => ({
    kind: source.kind,
    root: top,
    name: basename3(top),
    ...pick(source.place()),
    branch: source.branch(),
    base: source.kind === "git" && current.scope === "branch" ? source.resolveBase(current) : null,
    scope: source.kind === "git" ? current.scope : "uncommitted",
    agent: agent?.id === "claude" ? "claude" : "other",
    agentInfo: agentInfo(),
    port: port(),
    stateDir: dir,
    eventsLog: files.events,
    batchesLog: files.batches,
    doneCommand: (o.doneCommand ?? ((p) => `trove done <file> --port ${p}`))(port())
  });
  const git = () => {
    if (source.kind !== "git") return null;
    const place = source.place();
    return {
      root: top,
      ...place,
      worktrees: withChanges(place.worktrees),
      branch: source.branch(),
      head: source.head(),
      branches: source.branches(),
      dirty: source.dirty(current),
      base: current.scope === "branch" ? source.resolveBase(current) : null
    };
  };
  const GIT_ONLY = {
    "POST /api/accept": "accept",
    "POST /api/unaccept": "accept",
    "POST /api/accept-all": "accept",
    "POST /api/skip": "skip",
    "POST /api/reject": "reject",
    "POST /api/pr": "pull request",
    "GET /api/git": null,
    "POST /api/switch": null
  };
  const repo = source;
  const NOT_GIT = (what) => what ? [409, { error: `No ${what} in a folder: ${basename3(top)} is edited in place` }] : [404, { error: `${basename3(top)} is open as a folder, without git` }];
  const routes = {
    "GET /api/files": () => {
      const d = drafts();
      const e = edits();
      const all = list().map((f) => ({
        ...f,
        state: working.has(f.path) ? "working" : f.rejected ? "rejected" : f.staged ? "accepted" : f.skipped ? "skipped" : "queue",
        updated: updated.has(f.path),
        edited: !!e[f.path],
        drafts: d[f.path]?.length ?? 0
      }));
      return [200, { files: all, question }];
    },
    // Every listed file's drafts, for the page's All files view; drafts for paths no longer in the
    // review set are left out.
    "GET /api/drafts": () => {
      const d = drafts();
      const listedPaths = new Set(list().map((f) => f.path));
      const edited = Object.keys(edits()).filter((p) => listedPaths.has(p));
      return [200, {
        drafts: Object.fromEntries(Object.entries(d).filter(([p]) => listedPaths.has(p))),
        edits: Object.fromEntries(edited.map((p) => [p, editRows(p, read(p))]))
      }];
    },
    "GET /api/file": (q2) => {
      const f = find(q2.get("path"));
      if (!f) return [404, { error: "not in the review set" }];
      const rel = f.path;
      const gone = rejected.get(rel);
      if (gone) return [200, {
        path: rel,
        kind: f.kind,
        text: gone.text,
        base: existsSync2(join4(top, rel)) ? read(rel) : null,
        since: null,
        hash: sha(gone.text),
        locked: true,
        rejected: true,
        drafts: [],
        edited: false,
        revertable: false,
        edits: []
      }];
      const text = read(rel);
      const edit = edits()[rel];
      return [200, {
        path: rel,
        kind: f.kind,
        text,
        base: source.baseOf(rel, text, current),
        since: updated.get(rel) ?? null,
        hash: sha(text),
        locked: working.has(rel),
        drafts: drafts()[rel] ?? [],
        edited: !!edit,
        revertable: edit?.saved === sha(text),
        edits: editRows(rel, text),
        ...versions ? { version: versions.notice(rel, text).n } : {}
      }];
    },
    "POST /api/drafts": (_2, { path, drafts: list2 }) => {
      const rel = listed(path);
      if (!rel || !Array.isArray(list2)) return [400, { error: "path and drafts[] required" }];
      if (rejected.has(rel)) return REJECTED;
      const d = drafts();
      if (list2.length) d[rel] = list2;
      else delete d[rel];
      saveDrafts(d);
      return [200, { ok: true }];
    },
    // Accepts only the text the user last saw: a file that changed since is refused.
    "POST /api/accept": (_2, { path, hash }) => {
      const rel = listed(path);
      if (!rel) return [404, { error: "not in the review set" }];
      if (working.has(rel)) return BUSY();
      if (rejected.has(rel)) return REJECTED;
      const now = hashOf(rel);
      if (now !== hash) return [409, { error: "The file changed; read it again before accepting", hash: now }];
      repo.accept(rel);
      updated.delete(rel);
      skipped.delete(rel);
      saveState();
      dropEdit(rel);
      return [200, { ok: true }];
    },
    // Skip: come back to it later. Only the editor's mark; git is untouched.
    "POST /api/skip": (_2, { path, on }) => {
      const rel = listed(path);
      if (!rel || typeof on !== "boolean") return [400, { error: "path and on required" }];
      if (working.has(rel)) return BUSY();
      if (rejected.has(rel)) return REJECTED;
      if (on) skipped.add(rel);
      else skipped.delete(rel);
      saveState();
      return [200, { ok: true }];
    },
    // Reject: take the change out of the change set (see the source's reject). The working text, the index
    // copy and the file's drafts are saved first, so Restore can put them back. Refused on a version
    // the user did not see. Its edits are dropped.
    "POST /api/reject": (_2, { path, hash }) => {
      const rel = listed(path);
      if (!rel) return [404, { error: "not in the review set" }];
      if (working.has(rel)) return BUSY();
      if (rejected.has(rel)) return [409, { error: "Already rejected" }];
      const text = read(rel);
      if (sha(text) !== hash) return [409, { error: "The file changed; read it again before rejecting", hash: sha(text) }];
      const d = drafts();
      rejected.set(rel, { text, staged: repo.indexed(rel), drafts: d[rel] ?? [], at: (/* @__PURE__ */ new Date()).toISOString(), base: repo.mergeBase(current) });
      updated.delete(rel);
      skipped.delete(rel);
      saveState();
      repo.reject(rel);
      if (d[rel]) {
        delete d[rel];
        saveDrafts(d);
      }
      dropEdit(rel);
      return [200, { ok: true }];
    },
    // Restore a rejected file: the index copy (staged), then the working text, then its drafts.
    "POST /api/restore": (_2, { path }) => {
      const rel = listed(path);
      const gone = rel && rejected.get(rel);
      if (!rel || !gone) return [404, { error: "not rejected" }];
      mkdirSync3(dirname2(join4(top, rel)), { recursive: true });
      if (gone.staged !== null && source.kind === "git") {
        write(rel, gone.staged);
        source.accept(rel);
      }
      write(rel, gone.text);
      if (gone.drafts.length) saveDrafts({ ...drafts(), [rel]: gone.drafts });
      rejected.delete(rel);
      saveState();
      return [200, { ok: true }];
    },
    // Discard a rejected file's backup for good: it leaves the list, and Restore has nothing to bring back.
    "POST /api/discard": (_2, { path }) => {
      const rel = listed(path);
      if (!rel || !rejected.delete(rel)) return [404, { error: "not rejected" }];
      saveState();
      return [200, { ok: true }];
    },
    // Accept all: the listed, free (not working, not rejected) paths given, in one git add. No hash check:
    // the user chose to accept files as they are now, seen or not.
    "POST /api/accept-all": (_2, { paths }) => {
      if (!Array.isArray(paths)) return [400, { error: "paths required" }];
      const rels = [...new Set(paths.map(listed).filter((r) => !!r && !working.has(r) && !rejected.has(r)))];
      repo.accept(...rels);
      for (const rel of rels) {
        updated.delete(rel);
        skipped.delete(rel);
        dropEdit(rel);
      }
      saveState();
      return [200, { accepted: rels.length }];
    },
    "POST /api/unaccept": (_2, { path }) => {
      const rel = listed(path);
      if (!rel) return [404, { error: "not in the review set" }];
      if (working.has(rel)) return BUSY();
      if (rejected.has(rel)) return REJECTED;
      repo.unaccept(rel);
      return [200, { ok: true }];
    },
    "POST /api/save": (_2, { path, hash, index, raw: raw2 }) => {
      const f = find(path);
      if (!f || typeof raw2 !== "string") return [400, { error: "path and raw required" }];
      const rel = f.path;
      if (working.has(rel)) return BUSY();
      if (rejected.has(rel)) return REJECTED;
      const text = read(rel);
      versions?.notice(rel, text);
      if (sha(text) !== hash) return [409, { error: "The file changed since you started editing", hash: sha(text) }];
      let next = raw2;
      let block = { before: text, after: raw2, path: [], index: null, at: 0 };
      if (f.kind === "markdown" && index !== void 0) {
        try {
          next = splice(text, index, raw2);
        } catch {
          return [400, { error: `no block ${index}` }];
        }
        const all = blocks(text);
        block = {
          before: all[index].raw.trimEnd(),
          after: raw2.trimEnd(),
          path: all[index].path,
          index,
          at: all.slice(0, index).reduce((n, b) => n + b.raw.length, 0)
        };
      }
      source.unstage(rel);
      write(rel, next);
      note("edit", rel, { from: "user", paths: [rel] });
      if (versions) return versions.add(rel, "user", next), setUnsaved(rel, null), [200, { hash: sha(next) }];
      const e = edits();
      const rec = e[rel] ??= { before: text, blocks: [] };
      rec.saved = sha(next);
      rec.blocks ??= [];
      const same = rec.blocks.filter((b) => b.after === block.before).sort((x2, y2) => Math.abs(x2.at - block.at) - Math.abs(y2.at - block.at))[0];
      if (same) Object.assign(same, { after: block.after, index: block.index, at: block.at, time: (/* @__PURE__ */ new Date()).toISOString() });
      else rec.blocks.push({ id: randomUUID().slice(0, 8), ...block, time: (/* @__PURE__ */ new Date()).toISOString() });
      rec.blocks = rec.blocks.filter((b) => b.before !== b.after);
      saveEdits(e);
      return [200, { hash: sha(next) }];
    },
    // Back to the text before the user's first edit in this review, never to the index or HEAD, so
    // the agent's and earlier uncommitted work is kept. Refused once the file changed after the edit.
    // With `edit` (an id), reverts that one block edit: puts its `before` back where its `after` now
    // sits (nearest its old position), touching nothing else. Hash-checked like Save when `hash`
    // is given. Never accepts.
    "POST /api/revert": (_2, { path, edit: id, hash }) => {
      const rel = listed(path);
      if (rel && rejected.has(rel)) return REJECTED;
      const e = edits();
      const edit = rel && e[rel];
      if (!rel || !edit) return [404, { error: "no edits to revert" }];
      if (working.has(rel)) return BUSY();
      const text = read(rel);
      if (id === void 0) {
        if (sha(text) !== edit.saved) return [409, { error: "The file changed since your edit" }];
        write(rel, edit.before);
        dropEdit(rel);
        return [200, { hash: sha(edit.before) }];
      }
      const one = edit.blocks?.find((b) => b.id === id);
      if (!one) return [404, { error: "no such edit" }];
      if (hash !== void 0 && sha(text) !== hash) return [409, { error: "The file changed; read it again", hash: sha(text) }];
      const at2 = locate(text, one.after, one.at);
      if (at2 === -1) return [409, { error: "The text changed since your edit" }];
      const next = text.slice(0, at2) + one.before + text.slice(at2 + one.after.length);
      write(rel, next);
      edit.blocks = edit.blocks.filter((b) => b !== one);
      if (edit.blocks.length) {
        edit.saved = sha(next);
        saveEdits(e);
      } else dropEdit(rel);
      return [200, { hash: sha(next) }];
    },
    // Sends drafts, skipping files the agent is working on and rejected ones. Optional filters: `paths` (only these
    // files, each checked like any other path) and `kind` ('change' or 'explain'). What is not
    // sent stays a draft.
    "POST /api/send": (_2, { paths, kind }) => {
      if (paths !== void 0 && !Array.isArray(paths)) return [400, { error: "paths must be a list" }];
      if (kind !== void 0 && kind !== "change" && kind !== "explain") return [400, { error: "kind is change or explain" }];
      const only = paths && new Set(paths.map(listed).filter(Boolean));
      const d = drafts();
      const items = [];
      const keep = {};
      for (const [path, list2] of Object.entries(d)) {
        const rel = listed(path);
        const take = rel && !working.has(rel) && !rejected.has(rel) && (!only || only.has(rel)) ? list2.filter((c) => !kind || c.kind === kind) : [];
        items.push(...take.map((c) => ({ path: rel, kind: c.kind, note: c.note, anchor: c.anchor })));
        const rest = list2.filter((c) => !take.includes(c));
        if (rest.length) keep[path] = rest;
      }
      if (!items.length) return [400, { error: "no comments to send" }];
      const changed = [...new Set(items.filter((c) => c.kind === "change").map((c) => c.path))];
      for (const rel of changed) {
        source.unstage(rel);
        if (source.kind === "folder") updated.delete(rel);
        const h2 = hashOf(rel);
        working.set(rel, { hash: h2, last: h2, at: 0, text: read(rel) });
      }
      saveState();
      const id = randomUUID().slice(0, 8);
      const sentPaths = new Set(items.map((c) => c.path));
      const sentAt = (/* @__PURE__ */ new Date()).toISOString();
      appendFileSync(files.batches, `${JSON.stringify({ id, sentAt, items })}
`);
      note("batch", id, { id, at: sentAt, comments: items.length, explains: explains(items), paths: [...sentPaths], counts: counts(items) });
      resumed();
      saveDrafts(keep);
      const notice = `batch ${id}${to()}: ${items.length} ${items.length === 1 ? "comment" : "comments"} on ${sentPaths.size} ${sentPaths.size === 1 ? "file" : "files"}. Read it with: grep -F ${id} '${files.batches}'`;
      appendFileSync(files.events, `${notice}
`);
      log(notice);
      return [200, { id, comments: items.length, files: sentPaths.size, locked: changed }];
    },
    // Create PR: once nothing waits for review, ask the agent to commit what is staged and open a pull
    // request. Trove itself never commits; this is one line in the events log, like a batch's notice.
    "POST /api/pr": () => {
      const rows = list();
      if (rows.some((f) => working.has(f.path) || !f.staged && !f.rejected && !f.skipped)) return [409, { error: "Files are still waiting for review" }];
      const staged = rows.filter((f) => f.staged && !f.committed).length;
      if (!staged) return [400, { error: "nothing staged" }];
      const id = randomUUID().slice(0, 8);
      const notice = `pr ${id}${to()}: the review is done; commit the ${staged} staged ${staged === 1 ? "file" : "files"} and open a pull request.`;
      appendFileSync(files.events, `${notice}
`);
      log(notice);
      return [200, { id, files: staged }];
    },
    // `ask` (kind 'question') or `reply` (kind 'reply') from the agent: the page shows that something
    // waits for the user in the agent's session. An empty text (`ask --clear`, or the page's dismiss)
    // takes it down.
    "POST /api/ask": (_2, { text, kind = "question" }) => {
      if (typeof text !== "string" || !["question", "reply"].includes(kind)) return [400, { error: "text, and kind question or reply" }];
      question = text.trim() ? { text: text.trim().slice(0, 300), kind, at: (/* @__PURE__ */ new Date()).toISOString() } : null;
      saveState();
      if (question) note(kind, question.text, { from: "agent" });
      return [200, { question }];
    },
    // `done <file> [--note <markdown>]` from the agent and the page's Unlock button.
    "POST /api/release": (_2, { path, note: body }) => {
      const rel = listed(path);
      if (!rel) return [404, { error: `not in the review set: ${path}` }];
      if (body !== void 0 && typeof body !== "string") return [400, { error: "note is text" }];
      return [200, { released: release(rel, body?.trim() || void 0), updated: updated.has(rel) }];
    },
    // A message in History: the agent's (`trove say`), or the user's from the page. The user's gets one line in
    // the events log, like a batch's notice: the text itself may run to many lines, and the agent greps for it.
    // typed: the page also typed it into the agent's terminal, so History records it and the events log stays quiet.
    "POST /api/message": (_2, { text, re: re2, paths = [], from = "user", typed = false }) => {
      if (typeof text !== "string" || !text.trim()) return [400, { error: "text required" }];
      if (re2 !== void 0 && (typeof re2 !== "string" || !/^[\w-]{1,40}$/.test(re2))) return [400, { error: "re is an entry id" }];
      if (!Array.isArray(paths) || from !== "user" && from !== "agent") return [400, { error: "paths is a list, from is agent or user" }];
      const rels = [];
      for (const p of paths) {
        const rel = listed(p);
        if (!rel) return [404, { error: `not in the review set: ${p}` }];
        if (!rels.includes(rel)) rels.push(rel);
      }
      const e = note("message", "", { from, body: text.trim(), ...re2 ? { re: re2 } : {}, ...rels.length ? { paths: rels } : {} });
      if (from === "user") resumed();
      if (from === "user" && !typed) {
        const notice = `message ${e.id}${to()}: from the reviewer${re2 ? `, re ${re2}` : ""}. Read it with: grep -F ${e.id} '${files.activity}'`;
        appendFileSync(files.events, `${notice}
`);
        log(notice);
      }
      return [200, e];
    },
    // One send's comments, for History's expanded batch.
    "GET /api/batch": (q2) => {
      const b = jsonl(files.batches).find((x2) => x2?.id === q2.get("id"));
      return b ? [200, b] : [404, { error: "no such batch" }];
    },
    "GET /api/source": () => [200, info()],
    "GET /api/versions": (q2) => {
      const rel = listed(q2.get("path"));
      return rel ? [200, versions?.list(rel) ?? []] : [404, { error: "not in the review set" }];
    },
    // A folder's unsaved edits (UnsavedEdit), for every listed file.
    "GET /api/unsaved": () => {
      const have = new Set(list().map((f) => f.path));
      return [200, Object.fromEntries(Object.entries(unsaved()).filter(([p]) => have.has(p)))];
    },
    "POST /api/unsaved": (_2, { path, edit }) => {
      const rel = listed(path);
      if (!rel) return [404, { error: "not in the review set" }];
      const ok = edit === null || edit && typeof edit === "object" && ["text", "base", "was"].every((k2) => typeof edit[k2] === "string");
      if (!ok) return [400, { error: "edit is {text, base, was} or null" }];
      setUnsaved(rel, edit && { text: edit.text, base: edit.base, was: edit.was });
      return [200, { ok: true }];
    },
    "GET /api/version": (q2) => {
      const rel = listed(q2.get("path"));
      const v = rel && versions?.get(rel, Number(q2.get("n")));
      return v ? [200, v] : [404, { error: "no such version" }];
    },
    "GET /api/activity": () => (follow(), [200, { entries: activity }]),
    "POST /api/activity/clear": () => {
      activity.length = 0;
      writeFileSync3(files.activity, `${JSON.stringify({ cleared: (/* @__PURE__ */ new Date()).toISOString() })}
`);
      return [200, { ok: true }];
    },
    // `trove signal` from the agent's hooks, and the desktop's terminal: what the agent waits on the user for. The last one wins.
    // end: the agent's turn is over (Claude Code's Stop hook), reply its last message.
    "POST /api/signal": (_2, { kind, text, reply, end, error, notice, session, found, start }, req) => {
      if (!["permission", "question", "idle", "login", "terminal", "working", "ended"].includes(kind)) return [400, { error: "kind is permission, question, idle, login, terminal, working or ended" }];
      if (kind === "ended") {
        if (!agent || typeof session !== "string" || session !== agent.session) return [202, agentInfo()];
        flying.clear();
        note(text === "logout" ? "login" : "detach", agent.label);
        if (text === "logout") signal2 = { waiting: "login", since: (/* @__PURE__ */ new Date()).toISOString() };
        agent = null;
        saveState();
        return [200, agentInfo()];
      }
      if (text !== void 0 && typeof text !== "string" || reply !== void 0 && typeof reply !== "string" || error !== void 0 && typeof error !== "string") return [400, { error: "text, reply and error are strings" }];
      if (kind === "terminal" && heard) return [202, agentInfo()];
      if (kind === "working" && start) {
        heard = false;
        starting = typeof start === "string" ? start : void 0;
      } else if (kind !== "terminal" && kind !== "login") hear(session);
      if (!ours(session, req, found)) return [202, agentInfo()];
      if (end === true) {
        flying.clear();
        const body = reply?.trim().slice(0, 2e4);
        note("end", "", { from: "agent", ...body ? { body } : {}, ...error?.trim() ? { error: error.trim().slice(0, 300) } : {} });
      }
      if (kind === "login" && signal2.waiting !== "login") note("login", agentInfo().label);
      if (kind === "working") unwait();
      else if (notice && (signal2.waiting === "permission" || signal2.waiting === "question") && kind !== "idle" && signal2.text) {
      } else signal2 = { waiting: kind, ...text?.trim() ? { text: text.trim().slice(0, 800) } : {}, since: (/* @__PURE__ */ new Date()).toISOString() };
      return [200, agentInfo()];
    },
    // Claude Code's hooks: a prompt submitted, a tool call finished. Activity groups them into turns.
    "POST /api/turn": (_2, { event, text, tool, added, removed, failed, error, agent: agent2, use, session, found }, req) => {
      hear(session);
      if (!ours(session, req, found)) return [202, agentInfo()];
      const count = (n) => n === void 0 || Number.isInteger(n) && n >= 0;
      if (!["prompt", "step", "start", "cancel"].includes(event) || typeof text !== "string" || tool !== void 0 && typeof tool !== "string" || event === "start" && !tool || !count(added) || !count(removed) || failed !== void 0 && typeof failed !== "boolean" || error !== void 0 && typeof error !== "string" || agent2 !== void 0 && typeof agent2 !== "string" || use !== void 0 && typeof use !== "string")
        return [400, { error: "event is prompt, step, start or cancel, text a string, a tool on start, added and removed counts, failed a boolean, error, agent and use strings" }];
      if (event === "cancel") {
        flying.clear();
        return [200, agentInfo()];
      }
      resumed();
      if (event === "start") {
        if (flying.size >= 30) flying.delete(flying.keys().next().value);
        flying.set(use?.slice(0, 100) || `${tool}:${text}`, { tool: tool.slice(0, 60), text: text.trim().slice(0, 500), at: (/* @__PURE__ */ new Date()).toISOString(), ...agent2 ? { agent: agent2.slice(0, 60) } : {} });
        return [200, agentInfo()];
      }
      if (event === "step" && use) flying.delete(use.slice(0, 100));
      else flying.clear();
      if (signal2.waiting === "permission" || signal2.waiting === "question" || signal2.waiting === "terminal") unwait();
      const e = note(event, text.trim().slice(0, event === "prompt" ? 4e3 : 500), {
        ...tool ? { tool: tool.slice(0, 60) } : {},
        ...added !== void 0 ? { added } : {},
        ...removed !== void 0 ? { removed } : {},
        ...failed ? { failed: true } : {},
        ...typeof error === "string" && error.trim() ? { error: error.trim().slice(0, 300) } : {},
        ...typeof agent2 === "string" && agent2 ? { agent: agent2.slice(0, 60) } : {}
      });
      return [200, e];
    },
    // `trove attach` / `trove detach`: who is on the other end of the loop. id null clears it.
    // The file in the system's file manager. Never a shell: the path is one argument.
    "POST /api/reveal": (_2, { path }) => {
      const rel = listed(path);
      if (!rel) return [404, { error: "not in the review set" }];
      const abs = join4(top, rel);
      execFile(OPENER, process.platform === "darwin" ? ["-R", abs] : process.platform === "win32" ? [`/select,${abs}`] : [dirname2(abs)], () => {
      });
      return [200, {}];
    },
    // An HTML file in the default browser as this server serves it, the frame's URL, so its relative assets resolve and
    // the browser opens it whatever app owns .html. Nothing else opens: Trove may be the system's app for markdown.
    "POST /api/open": (_2, { path }) => {
      const rel = listed(path);
      if (!rel) return [404, { error: "not in the review set" }];
      if (kindOf(rel, current) !== "html") return [400, { error: "only HTML files open in the browser" }];
      const url = `http://127.0.0.1:${port()}/raw/${rel.split("/").map(encodeURIComponent).join("/")}`;
      execFile(OPENER, [url], () => {
      });
      return [200, { url }];
    },
    "POST /api/agent": (_2, { id, label, session }, req) => {
      if (id !== null && !Object.hasOwn(AGENT_LABELS, id)) return [400, { error: "id is claude, codex, other or null" }];
      if (label !== void 0 && (typeof label !== "string" || label.length > 40)) return [400, { error: "label is a short string" }];
      if (session !== void 0 && (typeof session !== "string" || session.length > 100)) return [400, { error: "session is a short string" }];
      if (id === null && agent) note("detach", agent.label);
      foreign.clear();
      agent = id === null ? null : { ...attached(id, label?.trim(), agentAbove(peerOf(req.socket.remotePort), id)), token: randomUUID().slice(0, 8), ...session ? { session } : {} };
      attachedHere = id !== null;
      signal2 = { waiting: null, since: null };
      heard = true;
      starting = void 0;
      flying.clear();
      saveState();
      if (agent) {
        note("attach", agent.label);
        const notice = `attach ${agent.token}: ${agent.label} handles this Trove from now on. An agent that attached as anything else stops streaming.`;
        appendFileSync(files.events, `${notice}
`);
        log(notice);
      }
      return [200, { ...agentInfo(), ...agent ? { token: agent.token } : {} }];
    },
    "GET /api/git": () => [200, git()],
    // The same as running `git switch <branch>` by hand, no more: no stash, no discard. Git itself
    // refuses when uncommitted changes would be overwritten; its message is the answer.
    "POST /api/switch": (_2, { branch }) => {
      const target = typeof branch === "string" ? repo.branches().find((b) => b.name === branch) : void 0;
      if (!target) return [404, { error: `no such branch: ${branch}` }];
      if (target.current) return [200, git()];
      if (target.worktree) return [409, { error: `${branch} is checked out in ${target.worktree}`, worktree: target.worktree }];
      if (working.size) return [409, { error: `${Who()} is working on a file` }];
      const failed = repo.switchTo(branch);
      if (failed) return [409, { error: failed }];
      seen.clear();
      list();
      saveState();
      return [200, git()];
    },
    // A new markdown file `name`.<ext> in `dir` (a folder under the root, '' for the root). Turns the type on so it lists.
    "POST /api/create": (_2, { ext, dir: dir2 = "", name }) => {
      if (ext !== "md" && ext !== "mdx") return [400, { error: "ext is md or mdx" }];
      const base = typeof name === "string" ? name.trim().replace(/\.mdx?$/i, "") : "";
      if (!base || /[\\/]/.test(base) || base.startsWith(".")) return [400, { error: "name is a file name, without a folder" }];
      let at2;
      try {
        at2 = realpathSync2(resolve(top, String(dir2)));
      } catch {
        return [404, { error: "no such folder" }];
      }
      const folder = relative(top, at2).split(sep).join("/");
      if (folder.startsWith("..") || folder === ".git" || folder.startsWith(".git/") || !statSync2(at2).isDirectory()) return [400, { error: "folder is inside the root" }];
      const rel = `${folder ? folder + "/" : ""}${base}.${ext}`;
      if (existsSync2(join4(top, rel))) return [409, { error: `${rel} already exists` }];
      write(rel, `# ${base}

`);
      enableTypeFor(rel);
      return [200, { path: rel }];
    },
    "GET /api/settings": () => [200, current],
    // A partial merge. Keys this run got from options (--scope, --exclude) give way to the user's
    // choice. Types, exclude, scope and base apply on the next list(), which every request runs.
    "POST /api/settings": (_2, body) => {
      try {
        stored = mergeSettings(stored, body);
      } catch (error) {
        return [400, { error: error.message }];
      }
      for (const key of Object.keys(body)) delete overrides[key];
      saveSettings(dir, stored);
      current = mergeSettings(stored, overrides);
      return [200, current];
    }
  };
  function asset(pathname) {
    if (!uiDir) return null;
    let rel;
    try {
      rel = decodeURIComponent(pathname);
    } catch {
      return null;
    }
    const abs = resolve(uiDir, `.${rel === "/" ? "/index.html" : rel}`);
    if (!abs.startsWith(uiDir + sep)) return null;
    try {
      return statSync2(abs).isFile() ? abs : null;
    } catch {
      return null;
    }
  }
  const handle = (req, res) => {
    const { pathname, searchParams } = new URL(req.url ?? "/", "http://x");
    const local = req.socket.localPort;
    const reply = (status, body, headers = {}) => res.writeHead(status, { "cache-control": "no-store", ...headers }).end(body);
    const json = ([status, body]) => reply(status, JSON.stringify(body), { "content-type": "application/json" });
    if (![`127.0.0.1:${local}`, `localhost:${local}`].includes(req.headers.host ?? "")) return reply(403);
    if (!pathname.startsWith("/api/")) {
      if (req.method !== "GET") return reply(404);
      if (pathname.startsWith("/raw/")) {
        let rel;
        try {
          rel = decodeURIComponent(pathname.slice(5));
        } catch {
          return reply(404);
        }
        const abs = resolve(top, rel);
        if (!abs.startsWith(top + sep) || abs.startsWith(join4(top, ".git") + sep)) return reply(404);
        let body = rejected.get(relative(top, abs).split(sep).join("/"))?.text;
        if (body == null) try {
          if (statSync2(abs).isFile()) body = readFileSync3(abs);
        } catch {
        }
        if (body == null) return reply(404);
        return reply(200, body, { "content-type": TYPES[extname(abs).toLowerCase()] ?? "application/octet-stream" });
      }
      const file = asset(pathname);
      if (file) return reply(200, readFileSync3(file), { "content-type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream", "content-security-policy": CSP });
      if (pathname === "/" && !uiDir) return reply(404, "No UI is built for this server; it answers /api/ only. Pass --ui <dir>.\n", { "content-type": "text/plain; charset=utf-8" });
      return reply(404);
    }
    const key = `${req.method} ${pathname}`;
    const route = routes[key];
    if (!route) return reply(404);
    if (source.kind !== "git" && key in GIT_ONLY) return json(NOT_GIT(GIT_ONLY[key]));
    const run = (body) => {
      try {
        json(route(searchParams, body, req));
      } catch (error) {
        json([500, { error: error.message }]);
      }
    };
    if (req.method === "GET") return run();
    if (req.headers.origin !== `http://${req.headers.host}`) return reply(403);
    if (!/^application\/json\b/i.test(req.headers["content-type"] ?? "")) return reply(415);
    const chunks = [];
    let bytes = 0;
    req.on("data", (chunk) => {
      bytes += chunk.length;
      if (bytes <= MAX_BYTES) chunks.push(chunk);
    });
    req.on("end", () => {
      if (bytes > MAX_BYTES) return reply(413);
      let body;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      } catch {
        return reply(400);
      }
      if (body === null || typeof body !== "object" || Array.isArray(body)) return reply(400);
      run(body);
    });
  };
  const server = createServer((req, res) => {
    try {
      handle(req, res);
    } catch {
      if (!res.headersSent) res.writeHead(500).end();
    }
  });
  const record = () => ({ port: port(), pid: process.pid, startedAt: (/* @__PURE__ */ new Date()).toISOString(), by: o.by ?? "cli" });
  server.on("listening", () => writeFileSync3(files.server, JSON.stringify(record())));
  const forget = () => {
    try {
      if (JSON.parse(readFileSync3(files.server, "utf8")).port === port()) rmSync3(files.server);
    } catch {
    }
  };
  return {
    server,
    info,
    list,
    tick,
    git,
    enableTypeFor,
    settings: () => current,
    close: () => new Promise((ok) => {
      forget();
      server.close(() => ok());
      server.closeAllConnections();
    })
  };
}
async function recordIn(stateDir, top, kind) {
  let r;
  try {
    r = JSON.parse(readFileSync3(join4(stateDir, "server.json"), "utf8"));
  } catch {
    return null;
  }
  if (!alive(r.pid)) return null;
  const answer = await call(r.port, "GET", "/api/source").catch(() => null);
  return answer?.status === 200 && answer.body?.root === top && (answer.body.kind ?? "git") === kind ? r : null;
}
async function running(root) {
  const abs = resolve(root);
  try {
    const source = openSource(abs);
    const r = await recordIn(source.stateDir, source.root, "git");
    if (r) return r;
  } catch {
  }
  let dir;
  try {
    dir = realpathSync2(statSync2(abs).isDirectory() ? abs : dirname2(abs));
  } catch {
    return null;
  }
  for (; ; ) {
    const r = await recordIn(folderStateDir(dir), dir, "folder");
    if (r || dirname2(dir) === dir) return r;
    dir = dirname2(dir);
  }
}
async function serve(options) {
  const at2 = options.force ? null : sourceFor(resolve(options.root), options.folder);
  const other = at2 && await recordIn(at2.stateDir, at2.root, at2.kind);
  if (other) {
    throw new Error(`Trove is already serving this ${at2.kind === "git" ? "repository" : "folder"} at http://127.0.0.1:${other.port} (${other.by === "desktop" ? "desktop app" : "trove serve"}).
Attach with: trove attach --port ${other.port} --agent claude. Pass --force to start another.`);
  }
  const app = createApp(options);
  await new Promise((ok, fail) => {
    app.server.once("error", fail).listen(options.port ?? 0, "127.0.0.1", () => {
      app.server.off("error", fail);
      ok();
    });
  });
  const timer = setInterval(() => app.tick(), 1e3).unref();
  app.server.on("close", () => clearInterval(timer));
  const port = app.server.address().port;
  return { app, port, url: `http://127.0.0.1:${port}` };
}
function call(port, method, path, body, headers = {}) {
  return new Promise((ok, fail) => {
    const req = request(
      { host: "127.0.0.1", port, method, path, headers: { "content-type": "application/json", origin: `http://127.0.0.1:${port}`, ...headers } },
      (res) => {
        let text = "";
        res.setEncoding("utf8").on("data", (c) => text += c).on("end", () => {
          let parsed = null;
          try {
            parsed = text ? JSON.parse(text) : null;
          } catch {
            parsed = text;
          }
          ok({ status: res.statusCode ?? 0, body: parsed });
        });
      }
    );
    req.on("error", fail).end(body === void 0 ? void 0 : JSON.stringify(body));
  });
}

// ../core/src/selftest.ts
import assert from "node:assert/strict";
import { execFileSync as execFileSync3 } from "node:child_process";
import { appendFileSync as appendFileSync2, existsSync as existsSync3, mkdirSync as mkdirSync4, mkdtempSync, readFileSync as readFileSync4, realpathSync as realpathSync3, rmSync as rmSync4, symlinkSync, writeFileSync as writeFileSync4 } from "node:fs";
import { request as request2 } from "node:http";
import { homedir as homedir2, tmpdir } from "node:os";
import { basename as basename4, dirname as dirname3, join as join5 } from "node:path";
var listen = async (o) => {
  const app = createApp({ log: () => {
  }, agent: "other", ...o });
  await new Promise((ok) => app.server.listen(0, "127.0.0.1", ok));
  return { app, port: app.server.address().port };
};
var raw = (port, path) => new Promise((ok) => request2({ host: "127.0.0.1", port, path }, (res) => {
  let text = "";
  res.setEncoding("utf8").on("data", (c) => text += c).on("end", () => ok({ status: res.statusCode ?? 0, type: String(res.headers["content-type"]), csp: String(res.headers["content-security-policy"]), text }));
}).end());
var gitIn = (root) => (...args) => execFileSync3("git", args, { cwd: root, encoding: "utf8" });
var newRepo = (prefix) => {
  const root = mkdtempSync(join5(tmpdir(), prefix));
  const sh = gitIn(root);
  sh("init", "-q", "-b", "main");
  sh("config", "user.email", "t@t");
  sh("config", "user.name", "t");
  return { root, sh };
};
async function selftest() {
  const temps = [];
  try {
    await pure();
    await gitCase(temps);
    await branchCase(temps);
    await switchCase(temps);
    await agentCase(temps);
    await folderCase(temps);
    await historyCase(temps);
  } finally {
    for (const t of temps) rmSync4(t, { recursive: true, force: true });
  }
}
async function pure() {
  assert.deepEqual(countStates([
    { state: "working", drafts: 2, updated: true, edited: true },
    { state: "rejected", updated: false, edited: false, drafts: 0 },
    { state: "skipped", updated: true, edited: false, drafts: 1 },
    { state: "accepted", updated: true, edited: true, drafts: 0 },
    { state: "queue", updated: true, edited: true, drafts: 1 },
    { state: "queue", updated: false, edited: true, drafts: 1 },
    { state: "queue", updated: false, edited: false, drafts: 1 },
    { state: "queue", updated: false, edited: false, drafts: 0 }
  ]), { working: 1, rejected: 1, skipped: 1, accepted: 1, updated: 1, edited: 1, drafts: 1, pending: 1 });
  const items = [
    { text: "Intro says use a badge here.", path: ["A"] },
    { text: "Use a badge for counts. Use a badge for status.", path: ["A", "B"] }
  ];
  const a = makeAnchor(items[1].text, 24, 47, ["A", "B"]);
  assert.equal(a.quote, "Use a badge for status.");
  const edited = [items[0], { text: "New first line. " + items[1].text, path: ["A", "B"] }];
  assert.deepEqual(findAnchor(edited, a), { i: 1, start: 40, end: 63, score: 24 });
  const tie = makeAnchor(items[1].text, 0, 11, ["A", "B"]);
  assert.equal(findAnchor(items, tie)?.start, 0);
  const second = makeAnchor(items[1].text, 24, 35, ["A", "B"]);
  assert.equal(findAnchor(items, second)?.start, 24, "prefix picks the second occurrence");
  const moved = { ...makeAnchor(items[0].text, 0, 5, ["Old heading"]) };
  assert.equal(findAnchor(items, moved)?.i, 0, "a renamed section falls back to the whole file");
  assert.equal(findAnchor(items, { ...a, quote: "gone" }), null);
  const b = blocks(DOC);
  assert.equal(b.map((x2) => x2.raw).join(""), DOC);
  assert.deepEqual(b.map((x2) => x2.type), ["frontmatter", "heading", "paragraph", "heading", "list"]);
  assert.deepEqual(b[4].path, ["A", "B"]);
  assert.equal(splice(DOC, 2, "Para 1."), DOC.replace("Para one.", "Para 1."));
  const m = matchBlocks(
    ["# A\n\n", "Use a badge for counts.\n\n", "Old aside.\n\n", "End.\n"],
    ["# A\n\n", "Use a badge for status counts.\n\n", "Brand new section here.\n\n", "End.\n"]
  );
  assert.deepEqual([...m.changed], [[1, "Use a badge for counts.\n\n"], [2, null]]);
  assert.deepEqual(m.removed, [{ before: 3, raw: "Old aside.\n\n" }]);
  assert.deepEqual(matchBlocks(["x\n"], ["x\n"]), { changed: /* @__PURE__ */ new Map(), removed: [] });
  assert.deepEqual(
    wordDiff("Use a badge for counts.", "Use a badge for status counts."),
    [{ op: "=", text: "Use a badge for ", old: "Use a badge for " }, { op: "+", text: "status " }, { op: "=", text: "counts.", old: "counts." }]
  );
  assert.deepEqual(
    wordDiff("hide content.", "hide content more"),
    [{ op: "=", text: "hide content ", old: "hide content" }, { op: "-", text: "." }, { op: "+", text: "more" }],
    "trailing space does not break a match, and the old spelling is kept"
  );
  assert.deepEqual(addedSpans(wordDiff("Use a badge.", "Use a big badge now.")), [[6, 9], [16, 19]]);
  assert.deepEqual(subtractSpans([[0, 10], [20, 30]], [[2, 4], [8, 22]]), [[0, 2], [4, 8], [22, 30]], "cuts holes and trims ends");
  assert.deepEqual(subtractSpans([[5, 9]], [[0, 20]]), [], "a span covered whole is gone");
}
var DOC = "---\ntitle: T\n---\n# A\n\nPara one.\n\n## B\n\n- x\n- y\n";
async function gitCase(temps) {
  const doc = DOC;
  const { root, sh } = newRepo("trove-git-");
  temps.push(root);
  writeFileSync4(join5(root, "a.md"), doc);
  mkdirSync4(join5(root, "gen"));
  writeFileSync4(join5(root, "gen/x.md"), "# gen\n");
  writeFileSync4(join5(root, "r.md"), "# R\n");
  sh("add", ".");
  sh("commit", "-qm", "base");
  sh("update-ref", "refs/remotes/origin/main", "HEAD");
  sh("symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/main");
  sh("mv", "r.md", "r \xE9 \xF1.md");
  writeFileSync4(join5(root, "a.md"), doc.replace("Para one.", "Para one, changed."));
  writeFileSync4(join5(root, "b.md"), "# B\n");
  for (const out2 of ["x.mdx", "t.txt", "c.html"]) writeFileSync4(join5(root, out2), "<h1>C</h1><p>Hi</p>\n");
  writeFileSync4(join5(root, "gen/x.md"), "# gen 2\n");
  const gitDir = join5(root, ".git");
  mkdirSync4(join5(gitDir, "doc-review"));
  writeFileSync4(join5(gitDir, "doc-review", "events.log"), "old\n");
  const ui = mkdtempSync(join5(tmpdir(), "trove-ui-"));
  temps.push(ui);
  mkdirSync4(join5(ui, "assets"));
  writeFileSync4(join5(ui, "index.html"), "<!doctype html><title>Trove</title>");
  writeFileSync4(join5(ui, "assets", "app.js"), "export {};\n");
  writeFileSync4(join5(tmpdir(), "trove-outside.txt"), "secret");
  const lines2 = [];
  const opts = { root, exclude: ["gen/**"] };
  const { app, port } = await listen({ ...opts, quietMs: 300, log: (l3) => lines2.push(l3), uiDir: ui });
  const stateDir = app.info().stateDir;
  const files = { drafts: join5(stateDir, "drafts.json"), edits: join5(stateDir, "edits.json"), batches: join5(stateDir, "batches.jsonl") };
  assert.equal(readFileSync4(join5(gitDir, "trove", "events.log"), "utf8"), "old\n", "doc-review/ became trove/");
  assert.equal(existsSync3(join5(gitDir, "doc-review")), false);
  const post = (path, body, headers) => call(port, "POST", path, body, headers);
  const get = (path, p = port) => call(p, "GET", path);
  const states = async () => Object.fromEntries((await get("/api/files")).body.files.map((f) => [f.path, f.state]));
  const staged = () => sh("diff", "--cached", "--name-only").trim();
  const restart = async () => await listen(opts);
  assert.deepEqual(await states(), { "a.md": "queue", "b.md": "queue", "c.html": "queue", "r \xE9 \xF1.md": "accepted" }, "only .md and .html; excluded and committed files stay out; a rename lists its new path once");
  sh("commit", "-qm", "rename");
  const baseOfFile = async (p) => (await get(`/api/file?path=${encodeURIComponent(p)}`)).body.base;
  assert.equal(await baseOfFile("a.md"), doc, "base: the staged copy");
  assert.equal(await baseOfFile("b.md"), null, "base: nothing for an untracked file");
  assert.equal((await get("/api/file?path=c.html")).body.kind, "html");
  assert.equal((await get("/api/file?path=a.md")).body.kind, "markdown");
  const info = (await get("/api/source")).body;
  assert.deepEqual(
    [info.kind, info.branch, info.scope, info.base, info.agent, info.port, info.doneCommand],
    ["git", "main", "uncommitted", null, "other", port, `trove done <file> --port ${port}`]
  );
  assert.equal(info.eventsLog, join5(stateDir, "events.log"));
  assert.deepEqual((await get("/api/settings")).body.exclude, ["gen/**"], "options override settings for this run");
  assert.equal((await post("/api/settings", { theme: "loud" })).status, 400);
  assert.equal((await post("/api/settings", { theme: "dark" }, { origin: "https://evil.example" })).status, 403);
  const s1 = await post("/api/settings", { theme: "dark", types: { txt: true } });
  assert.deepEqual([s1.status, s1.body.theme, s1.body.exclude], [200, "dark", ["gen/**"]]);
  assert.equal((await states())["t.txt"], "queue", "turning a type on lists it on the next request");
  assert.equal((await get("/api/file?path=t.txt")).body.kind, "text");
  await post("/api/settings", { types: { txt: false } });
  assert.equal((await states())["t.txt"], void 0);
  assert.equal(JSON.parse(readFileSync4(join5(stateDir, "settings.json"), "utf8")).theme, "dark", "saved per source");
  assert.equal(JSON.parse(readFileSync4(join5(stateDir, "settings.json"), "utf8")).exclude.length, 0, "a run override is not saved");
  assert.deepEqual(probeGit(join5(root, "gen"))?.branch, "main");
  symlinkSync(join5(root, "gone.md"), join5(root, "l.md"));
  assert.equal((await get("/api/file?path=l.md")).status, 500);
  assert.equal((await get("/api/files")).status, 200);
  rmSync4(join5(root, "l.md"));
  const page = await raw(port, "/");
  assert.deepEqual([page.status, page.type, page.text], [200, "text/html; charset=utf-8", "<!doctype html><title>Trove</title>"]);
  assert.match(page.csp, /script-src 'self';/, "no inline scripts");
  assert.equal((await raw(port, "/assets/app.js")).type, "text/javascript; charset=utf-8");
  for (const p of ["/../trove-outside.txt", "/%2e%2e/trove-outside.txt", "/assets/nope.js", "/api/nope"]) assert.equal((await raw(port, p)).status, 404, p);
  const frame = await raw(port, "/raw/c.html");
  assert.deepEqual([frame.status, frame.type, frame.csp, frame.text], [200, "text/html; charset=utf-8", "undefined", "<h1>C</h1><p>Hi</p>\n"]);
  for (const p of ["/raw/../trove-outside.txt", "/raw/%2e%2e/trove-outside.txt", "/raw/.git/config", "/raw/nope.html", "/raw/gen"]) assert.equal((await raw(port, p)).status, 404, p);
  const bare = await listen(opts);
  assert.equal((await raw(bare.port, "/")).status, 404, "no uiDir: no page");
  assert.equal((await get("/api/files", bare.port)).status, 200, "but the API answers");
  await bare.app.close();
  const html = (await get("/api/file?path=c.html")).body;
  assert.equal((await post("/api/save", { path: "c.html", hash: html.hash, raw: "<p>Whole</p>\n" })).status, 200);
  assert.equal(readFileSync4(join5(root, "c.html"), "utf8"), "<p>Whole</p>\n");
  assert.equal(staged(), "", "an HTML save does not stage");
  assert.equal((await post("/api/accept", { path: "c.html", hash: sha("<p>Whole</p>\n") })).status, 200);
  assert.equal((await states())["c.html"], "accepted");
  assert.equal((await post("/api/unaccept", { path: "c.html" })).status, 200);
  assert.equal((await states())["c.html"], "queue", "undo accept unstages");
  assert.equal(staged(), "");
  const all = await post("/api/accept-all", { paths: ["a.md", "c.html", "c.html", "nope.md", "../etc/passwd"] });
  assert.deepEqual([all.status, all.body], [200, { accepted: 2 }], "accept all: listed paths once, the rest passed over");
  assert.deepEqual(await states(), { "a.md": "accepted", "b.md": "queue", "c.html": "accepted", "r \xE9 \xF1.md": "accepted" });
  for (const path of ["a.md", "c.html"]) assert.equal((await post("/api/unaccept", { path })).status, 200);
  assert.equal(staged(), "");
  assert.equal((await post("/api/reveal", { path: "../etc/passwd" })).status, 404, "reveal: only a file in the set");
  assert.equal((await post("/api/open", { path: "../etc/passwd" })).status, 404, "open: only a file in the set");
  assert.equal((await post("/api/open", { path: "nope.html" })).status, 404, "open: an unlisted file");
  assert.equal((await post("/api/open", { path: "a.md" })).status, 400, "open: HTML only; Trove may be the app for markdown");
  assert.equal((await post("/api/open", { path: "c.html" }, { origin: "https://evil.example" })).status, 403, "open: same origin only");
  assert.equal((await post("/api/accept", { path: "a.md" }, { host: "evil.example" })).status, 403);
  assert.equal((await post("/api/accept", { path: "a.md" }, { origin: "https://evil.example" })).status, 403);
  assert.equal((await post("/api/accept", { path: "a.md" }, { origin: "" })).status, 403);
  assert.equal((await post("/api/accept", { path: "a.md" }, { "content-type": "text/plain" })).status, 415);
  assert.equal((await post("/api/drafts", { path: "a.md", drafts: ["x".repeat(600 * 1024)] })).status, 413);
  for (const path of ["../etc/passwd", "gen/x.md", join5(root, ".git/config")]) {
    assert.equal((await get(`/api/file?path=${encodeURIComponent(path)}`)).status, 404, path);
  }
  assert.equal(staged(), "", "nothing refused touched the index");
  const shown = (await get("/api/file?path=a.md")).body.hash;
  assert.deepEqual([(await get("/api/file?path=a.md")).body.version, (await get("/api/versions?path=a.md")).body], [void 0, []], "a repository keeps no versions: git has them");
  const stale = await post("/api/accept", { path: "a.md", hash: "stale" });
  assert.deepEqual([stale.status, stale.body.hash], [409, shown], "accepting a version the user did not see is refused");
  assert.equal(staged(), "", "a refused accept leaves the index alone");
  assert.equal((await post("/api/accept", { path: "a.md", hash: shown })).status, 200);
  assert.equal(staged(), "a.md");
  assert.equal((await states())["a.md"], "accepted");
  sh("commit", "-qm", "committed elsewhere");
  assert.equal((await states())["a.md"], "accepted", "a file seen this session stays listed after git stops reporting it");
  const committedRow = async (p) => (await get("/api/files", p)).body.files.find((f) => f.path === "a.md");
  assert.equal((await committedRow(port)).committed, true, "and is marked committed");
  const later2 = await restart();
  assert.equal((await committedRow(later2.port))?.committed, true, "still listed as committed after a restart");
  await later2.app.close();
  const file = (await get("/api/file?path=a.md")).body;
  assert.equal((await post("/api/save", { path: "a.md", hash: "stale", index: 2, raw: "X" })).status, 409);
  sh("add", "a.md");
  const beforeEdit = readFileSync4(join5(root, "a.md"), "utf8");
  const saved = await post("/api/save", { path: "a.md", hash: file.hash, index: 2, raw: "Para one, edited." });
  assert.equal(saved.status, 200);
  assert.equal(staged(), "", "a save unstages and does not stage");
  const row = async (p) => (await get("/api/files")).body.files.find((f) => f.path === p);
  assert.deepEqual([(await row("a.md")).state, (await row("a.md")).edited], ["queue", true]);
  const again = await restart();
  assert.equal((await get("/api/files", again.port)).body.files.find((f) => f.path === "a.md").edited, true, "Edited survives a restart");
  await again.app.close();
  assert.equal((await post("/api/save", { path: "a.md", hash: saved.body.hash, index: 2, raw: "Para one, twice." })).status, 200);
  assert.equal((await post("/api/revert", { path: "a.md" })).status, 200);
  assert.equal(readFileSync4(join5(root, "a.md"), "utf8"), beforeEdit, "revert restores the text before the first edit");
  assert.deepEqual([(await row("a.md")).edited, staged()], [false, ""]);
  assert.equal((await post("/api/revert", { path: "a.md" })).status, 404, "nothing left to revert");
  const s2 = await post("/api/save", { path: "a.md", hash: sha(beforeEdit), index: 2, raw: "Para two." });
  assert.equal(s2.status, 200);
  writeFileSync4(join5(root, "a.md"), readFileSync4(join5(root, "a.md"), "utf8") + "\nMore.\n");
  assert.equal((await get("/api/file?path=a.md")).body.revertable, false);
  assert.equal((await post("/api/revert", { path: "a.md" })).status, 409);
  writeFileSync4(join5(root, "a.md"), doc.replace("Para one.", "Para two."));
  const now = (await get("/api/file?path=a.md")).body.hash;
  assert.equal((await post("/api/accept", { path: "a.md", hash: now })).status, 200);
  assert.deepEqual([(await row("a.md")).state, (await row("a.md")).edited], ["accepted", false]);
  assert.equal(JSON.parse(readFileSync4(files.edits, "utf8"))["a.md"], void 0, "the snapshot is gone");
  const base = readFileSync4(join5(root, "a.md"), "utf8");
  const saveBlock = async (index, raw2) => post("/api/save", { path: "a.md", hash: sha(readFileSync4(join5(root, "a.md"), "utf8")), index, raw: raw2 });
  await saveBlock(2, "Para X.");
  await saveBlock(2, "Para Y.");
  await saveBlock(4, "- z");
  const editsNow = (await get("/api/file?path=a.md")).body.edits;
  assert.deepEqual(editsNow.map((x2) => [x2.index, x2.before, x2.after, x2.ok]), [[2, "Para two.", "Para Y.", true], [4, "- x\n- y", "- z", true]]);
  const later = await restart();
  assert.equal((await get("/api/file?path=a.md", later.port)).body.edits.length, 2, "edits survive a restart");
  await later.app.close();
  const withList = readFileSync4(join5(root, "a.md"), "utf8");
  assert.equal((await post("/api/revert", { path: "a.md", edit: editsNow[0].id, hash: sha(withList) })).status, 200);
  assert.equal(readFileSync4(join5(root, "a.md"), "utf8"), withList.replace("Para Y.", "Para two."), "only that block changed");
  assert.equal(staged(), "", "reverting does not stage");
  writeFileSync4(join5(root, "a.md"), readFileSync4(join5(root, "a.md"), "utf8").replace("- z", "- w"));
  assert.equal((await get("/api/file?path=a.md")).body.edits[0].ok, false);
  assert.equal((await post("/api/revert", { path: "a.md", edit: editsNow[1].id })).status, 409, "refused once the text changed");
  writeFileSync4(join5(root, "a.md"), readFileSync4(join5(root, "a.md"), "utf8").replace("- w", "- z"));
  assert.equal((await post("/api/revert", { path: "a.md", edit: editsNow[1].id })).status, 200);
  assert.equal(readFileSync4(join5(root, "a.md"), "utf8"), base, "both reverts give back the original bytes");
  assert.equal((await row("a.md")).edited, false, "the last revert clears Edited");
  await saveBlock(2, "Para Z.");
  assert.equal((await post("/api/accept", { path: "a.md", hash: sha(readFileSync4(join5(root, "a.md"), "utf8")) })).status, 200);
  assert.deepEqual((await get("/api/file?path=a.md")).body.edits, [], "Accept clears the edits");
  const anchor = makeAnchor("Para two.", 0, 4, ["A"]);
  await post("/api/drafts", { path: "a.md", drafts: [{ kind: "change", note: "shorter", anchor }] });
  await post("/api/drafts", { path: "b.md", drafts: [{ kind: "explain", note: "why?", anchor }] });
  assert.equal(JSON.parse(readFileSync4(files.drafts, "utf8"))["a.md"][0].note, "shorter");
  const stored = JSON.parse(readFileSync4(files.drafts, "utf8"));
  writeFileSync4(files.drafts, JSON.stringify({ ...stored, "gone.md": [{ kind: "change", note: "x", anchor }] }));
  assert.deepEqual(Object.keys((await get("/api/drafts")).body.drafts).sort(), ["a.md", "b.md"], "only listed files");
  assert.equal((await call(port, "GET", "/api/drafts", void 0, { host: "evil.example" })).status, 403);
  writeFileSync4(files.drafts, JSON.stringify(stored));
  const atSend = readFileSync4(join5(root, "a.md"), "utf8");
  const sent = await post("/api/send", {});
  assert.deepEqual([sent.body.comments, sent.body.files, sent.body.locked], [2, 2, ["a.md"]]);
  assert.deepEqual(await states(), { "a.md": "working", "b.md": "queue", "c.html": "queue", "r \xE9 \xF1.md": "accepted" }, "explain-only files do not lock");
  assert.equal(staged(), "", "sending unstages");
  assert.deepEqual(lines2, [`batch ${sent.body.id}: 2 comments on 2 files. Read it with: grep -F ${sent.body.id} '${files.batches}'`]);
  assert.equal(readFileSync4(join5(stateDir, "events.log"), "utf8"), `old
${lines2[0]}
`, "the notice goes to the events log");
  assert.equal(JSON.parse(readFileSync4(files.batches, "utf8")).items.length, 2);
  assert.deepEqual(JSON.parse(readFileSync4(files.drafts, "utf8")), {});
  const busy = await post("/api/accept", { path: "a.md", hash: sha(readFileSync4(join5(root, "a.md"), "utf8")) });
  assert.deepEqual([busy.status, busy.body.error], [409, "The agent is working on this file"], "locked: no accept");
  assert.equal((await post("/api/unaccept", { path: "a.md" })).status, 409, "locked: no undo accept");
  assert.equal((await post("/api/save", { path: "a.md", hash: sha(readFileSync4(join5(root, "a.md"), "utf8")), index: 2, raw: "Y" })).status, 409, "locked: no edit");
  assert.equal((await post("/api/send", {})).status, 400, "nothing left to send");
  await post("/api/drafts", { path: "a.md", drafts: [{ kind: "change", note: "later", anchor }] });
  await post("/api/drafts", { path: "b.md", drafts: [{ kind: "explain", note: "now", anchor }] });
  const partial = await post("/api/send", {});
  assert.deepEqual([partial.body.comments, partial.body.locked], [1, []]);
  assert.equal(JSON.parse(readFileSync4(files.batches, "utf8").trim().split("\n").at(-1)).items[0].path, "b.md");
  assert.deepEqual(Object.keys((await get("/api/drafts")).body.drafts), ["a.md"], "the locked file keeps its drafts");
  const ex = { kind: "explain", note: "why", anchor };
  const ch = { kind: "change", note: "fix", anchor };
  await post("/api/drafts", { path: "b.md", drafts: [ch, ex] });
  await post("/api/drafts", { path: "c.html", drafts: [ex] });
  const onlyC = await post("/api/send", { paths: ["c.html"] });
  assert.deepEqual([onlyC.body.comments, onlyC.body.files], [1, 1]);
  assert.deepEqual((await get("/api/drafts")).body.drafts["b.md"].length, 2, "other files keep their drafts");
  const explains = await post("/api/send", { kind: "explain" });
  assert.deepEqual([explains.body.comments, explains.body.locked], [1, []]);
  assert.deepEqual((await get("/api/drafts")).body.drafts["b.md"], [ch], "the change comment stays a draft");
  assert.equal((await post("/api/send", { kind: "nope" })).status, 400);
  assert.equal((await post("/api/send", { paths: ["../x.md"] })).status, 400, "a path outside the set sends nothing");
  await post("/api/drafts", { path: "b.md", drafts: [] });
  assert.equal((await post("/api/ask", { text: "Which tier?" }, { origin: "https://evil.example" })).status, 403);
  assert.equal((await post("/api/ask", { text: "  Which tier?  " })).body.question.text, "Which tier?");
  assert.equal((await get("/api/files")).body.question.text, "Which tier?");
  const reopened = await restart();
  assert.equal((await get("/api/files", reopened.port)).body.question.text, "Which tier?", "a waiting question survives a restart");
  await reopened.app.close();
  assert.equal((await post("/api/ask", { text: "Answered 2 explain comments", kind: "reply" })).body.question.kind, "reply");
  assert.equal((await post("/api/ask", { text: "x", kind: "nope" })).status, 400);
  await post("/api/ask", { text: "" });
  assert.equal((await get("/api/files")).body.question, null, "an empty text clears it");
  writeFileSync4(join5(root, "a.md"), doc.replace("Para one.", "Para, by the agent."));
  assert.deepEqual((await post("/api/release", { path: join5(root, "a.md") })).body, { released: true, updated: true });
  const after = (await get("/api/files")).body.files.find((f) => f.path === "a.md");
  assert.deepEqual([after.state, after.updated], ["queue", true]);
  assert.equal((await get("/api/file?path=a.md")).body.since, atSend, "an updated file keeps its text from the send");
  const restarted = await restart();
  assert.equal((await get("/api/file?path=a.md", restarted.port)).body.since, atSend, "the snapshot survives a restart");
  await restarted.app.close();
  const working = async () => Object.values(await states()).filter((s) => s === "working").length;
  await post("/api/drafts", { path: "a.md", drafts: [{ kind: "change", note: "again", anchor }] });
  await post("/api/send", {});
  app.tick(0);
  assert.equal(await working(), 1, "unchanged stays locked");
  writeFileSync4(join5(root, "a.md"), "edited\n");
  app.tick(1e3);
  assert.equal(await working(), 1, "still changing stays locked");
  app.tick(1200);
  assert.equal(await working(), 1);
  app.tick(1300);
  assert.equal(await working(), 0, "quiet long enough releases");
  await post("/api/drafts", { path: "b.md", drafts: [{ kind: "change", note: "x", anchor }] });
  await post("/api/send", {});
  const relaunched = await restart();
  assert.equal((await get("/api/files", relaunched.port)).body.files.find((f) => f.path === "b.md").state, "working", "a lock survives a restart");
  await relaunched.app.close();
  assert.deepEqual((await post("/api/release", { path: "b.md" })).body, { released: true, updated: false });
  const indexed = (p) => sh("diff", "--cached", "--name-only", "--", p).trim();
  assert.equal((await post("/api/skip", { path: "b.md", on: true })).status, 200);
  assert.deepEqual([(await states())["b.md"], indexed("b.md")], ["skipped", ""], "skipping touches no git state");
  await post("/api/skip", { path: "b.md", on: false });
  assert.equal((await states())["b.md"], "queue");
  writeFileSync4(join5(root, "a.md"), doc.replace("Para one.", "Para, to reject."));
  const aText = readFileSync4(join5(root, "a.md"), "utf8");
  await post("/api/skip", { path: "a.md", on: true });
  assert.equal((await post("/api/reject", { path: "a.md", hash: "stale" })).status, 409);
  assert.equal((await post("/api/reject", { path: "a.md", hash: sha(aText) })).status, 200);
  assert.equal(readFileSync4(join5(root, "a.md"), "utf8"), sh("show", "HEAD:a.md"), "a tracked file goes back to HEAD");
  assert.deepEqual([(await states())["a.md"], indexed("a.md")], ["rejected", ""]);
  const shownGone = (await get("/api/file?path=a.md")).body;
  assert.deepEqual([shownGone.text, shownGone.locked, shownGone.rejected, shownGone.base], [aText, true, true, sh("show", "HEAD:a.md")], "a rejected file shows what was rejected, read-only, against the file now");
  assert.deepEqual((await post("/api/accept", { path: "a.md", hash: sha(aText) })).body, { error: "Rejected: restore it first" }, "no accepting a rejected file");
  assert.equal((await post("/api/save", { path: "a.md", hash: sha(aText), index: 2, raw: "X" })).status, 409, "no editing a rejected file");
  assert.equal((await post("/api/reject", { path: "a.md", hash: sha(aText) })).status, 409, "already rejected");
  assert.equal((await post("/api/restore", { path: "a.md" })).status, 200);
  assert.deepEqual([readFileSync4(join5(root, "a.md"), "utf8"), (await states())["a.md"]], [aText, "queue"], "restore puts it back, no longer skipped");
  await post("/api/drafts", { path: "b.md", drafts: [{ kind: "change", note: "keep me", anchor }] });
  const bText = readFileSync4(join5(root, "b.md"), "utf8");
  assert.equal((await post("/api/reject", { path: "b.md", hash: sha(bText) })).status, 200);
  assert.equal(existsSync3(join5(root, "b.md")), false, "a new file is deleted");
  assert.equal((await get("/api/drafts")).body.drafts["b.md"], void 0, "its drafts go with it");
  assert.equal((await post("/api/send", { paths: ["b.md"] })).status, 400, "nothing of a rejected file is sent");
  const afterRestart = await restart();
  assert.equal((await get("/api/files", afterRestart.port)).body.files.find((f) => f.path === "b.md")?.state, "rejected", "the backup survives a restart");
  await afterRestart.app.close();
  assert.equal((await post("/api/activity/clear", {})).status, 200);
  assert.equal((await get("/api/activity")).body.entries.length, 0, "Clear empties Activity");
  const cleared = await restart();
  assert.equal((await get("/api/activity", cleared.port)).body.entries.length, 0, "and earlier sends stay cleared after a restart");
  await cleared.app.close();
  assert.equal((await post("/api/restore", { path: "b.md" })).status, 200);
  assert.equal(readFileSync4(join5(root, "b.md"), "utf8"), bText);
  assert.equal((await get("/api/drafts")).body.drafts["b.md"][0].note, "keep me", "and its drafts come back");
  assert.equal((await post("/api/reject", { path: "b.md", hash: sha(bText) })).status, 200);
  writeFileSync4(join5(root, "b.md"), "# B, regenerated\n");
  assert.equal((await states())["b.md"], "queue");
  assert.equal((await post("/api/restore", { path: "b.md" })).status, 404);
  const gone = async (p, text) => {
    writeFileSync4(join5(root, p), text);
    assert.equal((await post("/api/reject", { path: p, hash: sha(text) })).status, 200);
  };
  await gone("b.md", "# B, to discard\n");
  assert.equal((await post("/api/discard", { path: "b.md" })).status, 200);
  assert.deepEqual([(await states())["b.md"], (await post("/api/restore", { path: "b.md" })).status, (await post("/api/discard", { path: "b.md" })).status], [void 0, 404, 404], "discarded: not listed, nothing to restore");
  await gone("b.md", "# B, to outlive\n");
  const pushed = sh("rev-parse", "origin/main").trim();
  sh("update-ref", "refs/remotes/origin/main", "HEAD");
  assert.equal((await states())["b.md"], void 0, "the base moved: the rejection went with its review");
  sh("update-ref", "refs/remotes/origin/main", pushed);
  assert.equal((await post("/api/pr", {})).status, 409, "pending files: no PR");
  await post("/api/accept-all", { paths: Object.keys(await states()) });
  const head = sh("rev-parse", "HEAD");
  const pr = await post("/api/pr", {});
  assert.equal(pr.status, 200);
  assert.equal(lines2.at(-1), `pr ${pr.body.id}: the review is done; commit the ${pr.body.files} staged files and open a pull request.`);
  assert.equal(readFileSync4(join5(stateDir, "events.log"), "utf8").trim().split("\n").at(-1), lines2.at(-1), "the request goes to the events log");
  assert.equal(sh("rev-parse", "HEAD"), head, "Trove never commits");
  await app.close();
  rmSync4(join5(tmpdir(), "trove-outside.txt"), { force: true });
}
async function branchCase(temps) {
  const { root, sh } = newRepo("trove-branch-");
  temps.push(root);
  for (const f of ["old.md", "same.md", "edit.md"]) writeFileSync4(join5(root, f), `# ${f}
`);
  sh("add", ".");
  sh("commit", "-qm", "base");
  sh("checkout", "-qb", "feature");
  writeFileSync4(join5(root, "edit.md"), "# edit.md\n\nOn the branch.\n");
  writeFileSync4(join5(root, "new.md"), "# new\n");
  sh("add", ".");
  sh("commit", "-qm", "branch work");
  writeFileSync4(join5(root, "old.md"), "# old.md, uncommitted\n");
  const probe = probeGit(root);
  assert.deepEqual(
    [probe.branch, probe.branches, probe.defaultBase, probe.local.map((b) => [b.name, b.current, b.worktree])],
    ["feature", ["feature", "main"], "main", [["feature", true, null], ["main", false, null]]]
  );
  const { app, port } = await listen({ root });
  const rows = async () => Object.fromEntries((await call(port, "GET", "/api/files")).body.files.map((f) => [f.path, f.state]));
  assert.deepEqual(await rows(), { "old.md": "queue" }, "uncommitted: the working tree only");
  const s = await call(port, "POST", "/api/settings", { scope: "branch" });
  assert.equal(s.body.scope, "branch");
  assert.deepEqual(await rows(), { "edit.md": "accepted", "new.md": "accepted", "old.md": "queue" }, "branch: committed changes list as accepted");
  const info = (await call(port, "GET", "/api/source")).body;
  assert.deepEqual([info.scope, info.base, info.branch], ["branch", "main", "feature"]);
  const edit = (await call(port, "GET", "/api/file?path=edit.md")).body;
  assert.equal(edit.base, "# edit.md\n", "Show new marks against the merge-base");
  assert.equal((await call(port, "GET", "/api/file?path=new.md")).body.base, null, "a file the branch added has no earlier copy");
  const saved = await call(port, "POST", "/api/save", { path: "edit.md", hash: edit.hash, index: 1, raw: "Edited on review." });
  assert.equal(saved.status, 200);
  assert.equal((await rows())["edit.md"], "queue");
  assert.equal((await call(port, "POST", "/api/accept", { path: "edit.md", hash: saved.body.hash })).status, 200);
  assert.equal((await rows())["edit.md"], "accepted");
  await call(port, "POST", "/api/settings", { base: "feature" });
  assert.deepEqual(Object.keys(await rows()), ["edit.md", "old.md"], "base = HEAD: only uncommitted work (and what was seen)");
  await call(port, "POST", "/api/settings", { scope: "uncommitted", base: null });
  assert.equal((await rows())["new.md"], void 0, "back to uncommitted: branch files never seen are not listed as committed");
  await app.close();
  const cli = await listen({ root, scope: "branch" });
  assert.equal(cli.app.settings().scope, "branch");
  assert.equal(JSON.parse(readFileSync4(join5(cli.app.info().stateDir, "settings.json"), "utf8")).scope, "uncommitted");
  await cli.app.close();
  sh("commit", "-qm", "reviewed");
  const last = await listen({ root });
  const committed = async () => (await call(last.port, "GET", "/api/files")).body.files.filter((f) => f.committed).map((f) => f.path);
  assert.deepEqual(await committed(), ["edit.md"], "committed on the branch: listed as committed");
  sh("branch", "-f", "main", "HEAD");
  assert.deepEqual(await committed(), [], "the base has it: gone from the list");
  await last.app.close();
}
async function switchCase(temps) {
  const { root, sh } = newRepo("trove-switch-");
  const wtDir = mkdtempSync(join5(tmpdir(), "trove-wt-"));
  temps.push(root, wtDir);
  writeFileSync4(join5(root, "a.md"), "# A\n");
  writeFileSync4(join5(root, "b.md"), "# B\n");
  sh("add", ".");
  sh("commit", "-qm", "base");
  sh("branch", "wt");
  sh("checkout", "-qb", "free");
  writeFileSync4(join5(root, "a.md"), "# A on free\n");
  sh("commit", "-qam", "free");
  sh("checkout", "-q", "main");
  rmSync4(wtDir, { recursive: true });
  sh("worktree", "add", "-q", wtDir, "wt");
  const wtPath = realpathSync3(wtDir);
  const { app, port } = await listen({ root });
  const get = async (path) => (await call(port, "GET", path)).body;
  const sw = (branch) => call(port, "POST", "/api/switch", { branch });
  const paths = async () => (await get("/api/files")).files.map((f) => f.path);
  const info = await get("/api/git");
  assert.deepEqual(
    [info.branch, info.branches.map((b) => [b.name, b.current, b.worktree])],
    ["main", [["free", false, null], ["main", true, null], ["wt", false, wtPath]]],
    "the worktree branch says where it is checked out"
  );
  assert.deepEqual(info.worktrees.map((w) => [w.path, w.branch, w.current]), [[realpathSync3(root), "main", true], [wtPath, "wt", false]]);
  assert.equal(info.dirty, 0);
  assert.equal(probeGit(wtDir)?.branch, "wt", "a worktree is a repository of its own");
  const main2 = realpathSync3(root);
  assert.deepEqual([info.repo, info.worktree], [{ root: main2, name: basename4(main2) }, { path: main2, name: basename4(main2), branch: "main", main: true }]);
  sh("worktree", "add", "-q", "-b", "nested", join5(root, ".claude/worktrees/nested"));
  const nested = realpathSync3(join5(root, ".claude/worktrees/nested"));
  mkdirSync4(join5(nested, "docs"));
  const probe = probeGit(join5(nested, "docs"));
  assert.deepEqual([probe.branch, probe.repo, probe.worktree], ["nested", { root: main2, name: basename4(main2) }, { path: nested, name: "nested", branch: "nested", main: false }]);
  const rows = (list) => list.map((w) => [w.path, w.name, w.branch, w.current, w.main]).sort((a, b) => Number(b[4]) - Number(a[4]) || a[0].localeCompare(b[0]));
  assert.deepEqual(rows(probe.worktrees), rows([
    { path: main2, name: basename4(main2), branch: "main", current: false, main: true },
    { path: wtPath, name: basename4(wtPath), branch: "wt", current: false, main: false },
    { path: nested, name: "nested", branch: "nested", current: true, main: false }
  ]));
  assert.equal(probe.worktrees[0].path, main2, "the main checkout first");
  const nestedApp = await listen({ root: join5(nested, "docs") });
  const nestedSource = (await call(nestedApp.port, "GET", "/api/source")).body;
  assert.deepEqual([nestedSource.root, nestedSource.repo.name, nestedSource.worktree.name, nestedSource.worktree.main], [nested, basename4(main2), "nested", false]);
  await nestedApp.app.close();
  const again = await get("/api/git");
  assert.deepEqual([again.worktrees.length, again.dirty, again.worktree.main], [3, 0, true]);
  writeFileSync4(join5(root, "b.md"), "# B, uncommitted\n");
  writeFileSync4(join5(root, "a.md"), "# A, uncommitted\n");
  assert.equal((await get("/api/git")).dirty, 2);
  assert.deepEqual(
    (await get("/api/git")).worktrees.map((w) => [w.path, w.changes]).filter(([p]) => p !== nested),
    [[main2, 2], [wtPath, 0]],
    "each worktree counts its own changes"
  );
  assert.equal(probeGit(wtDir).worktrees.find((w) => w.main).changes, 2, "a probe from another worktree sees them too");
  const refused = await sw("free");
  assert.equal(refused.status, 409);
  assert.match(refused.body.error, /overwritten/, "git's own message");
  assert.deepEqual([(await get("/api/git")).branch, readFileSync4(join5(root, "a.md"), "utf8")], ["main", "# A, uncommitted\n"], "nothing changed");
  sh("checkout", "--", "a.md");
  const busy = await sw("wt");
  assert.deepEqual([busy.status, busy.body.worktree], [409, wtPath], "a branch checked out elsewhere: open that worktree instead");
  assert.equal((await sw("nope")).status, 404);
  await call(port, "POST", "/api/drafts", { path: "b.md", drafts: [{ kind: "change", note: "n", anchor: { quote: "B", prefix: "", suffix: "", path: [], raw: "" } }] });
  assert.equal((await call(port, "POST", "/api/send", {})).status, 200);
  assert.match((await sw("free")).body.error, /working on a file/, "no switching under the agent");
  await call(port, "POST", "/api/release", { path: "b.md" });
  assert.deepEqual(await paths(), ["b.md"]);
  const done = await sw("free");
  assert.deepEqual([done.status, done.body.branch, done.body.dirty], [200, "free", 1]);
  assert.deepEqual(
    [await paths(), readFileSync4(join5(root, "a.md"), "utf8"), (await get("/api/source")).branch],
    [["b.md"], "# A on free\n", "free"],
    "the queue re-lists on the new branch; uncommitted work comes along, as with git switch"
  );
  assert.equal((await sw("free")).status, 200, "the current branch is a no-op");
  await app.close();
  sh("worktree", "remove", "--force", wtDir);
  sh("worktree", "remove", "--force", nested);
}
async function agentCase(temps) {
  const { root } = newRepo("trove-agent-");
  temps.push(root);
  writeFileSync4(join5(root, "a.md"), "# A\n\nText.\n");
  assert.deepEqual([alive(process.pid), alive(2 ** 22 + 7), agentAbove(process.pid, "other")], [true, false, null]);
  const opts = { root, agent: null };
  let { app, port } = await listen(opts);
  const source = async () => (await call(port, "GET", "/api/source")).body;
  const none = { id: "other", label: "the agent", connected: false, at: null, waiting: null, since: null };
  assert.deepEqual([(await source()).agentInfo, (await source()).agent], [none, "other"], "nothing attached");
  assert.equal((await call(port, "POST", "/api/agent", { id: "cursor" })).status, 400);
  const codex = await call(port, "POST", "/api/agent", { id: "codex" });
  assert.deepEqual([codex.status, codex.body.id, codex.body.label, codex.body.connected], [200, "codex", "Codex", true]);
  const { token, ...codexInfo } = codex.body;
  assert.match(token, /^\w{8}$/);
  assert.deepEqual([(await source()).agentInfo, (await source()).agent], [codexInfo, "other"], "/api/source reflects it");
  const anchor = { quote: "Text", prefix: "", suffix: "", path: [], raw: "" };
  await call(port, "POST", "/api/drafts", { path: "a.md", drafts: [{ kind: "change", note: "n", anchor }] });
  const sent = (await call(port, "POST", "/api/send", {})).body;
  assert.match(readFileSync4((await source()).eventsLog, "utf8"), new RegExp(`^batch ${sent.id} for ${token}: `, "m"), "a batch names the agent it is for");
  const hash = sha(readFileSync4(join5(root, "a.md"), "utf8"));
  assert.equal((await call(port, "POST", "/api/accept", { path: "a.md", hash })).body.error, "Codex is working on this file", "BUSY names it");
  await call(port, "POST", "/api/agent", { id: "other", label: "Cursor" });
  assert.equal((await call(port, "POST", "/api/accept", { path: "a.md", hash })).body.error, "Cursor is working on this file", "a label of its own");
  const { token: _2, ...claude } = (await call(port, "POST", "/api/agent", { id: "claude" })).body;
  await app.close();
  ({ app, port } = await listen(opts));
  assert.deepEqual(
    [(await source()).agentInfo, (await source()).agent],
    [{ ...claude, connected: false }, "claude"],
    "who attached survives a restart; with no process to follow, connected does not"
  );
  assert.deepEqual((await call(port, "POST", "/api/agent", { id: null })).body, none, "detach");
  appendFileSync2((await source()).eventsLog, "pr 7: opened\n");
  const activity = (await call(port, "GET", "/api/activity")).body.entries.map((e) => [e.kind, e.text, e.comments]);
  assert.deepEqual(activity, [
    ["attach", "Codex", void 0],
    ["batch", sent.id, 1],
    ["attach", "Cursor", void 0],
    ["attach", "Claude", void 0],
    ["detach", "Claude", void 0],
    ["event", "pr 7: opened", void 0]
  ]);
  assert.equal((await call(port, "GET", "/api/activity", void 0, { host: "evil.example" })).status, 403);
  assert.equal((await call(port, "POST", "/api/accept", { path: "a.md", hash })).body.error, "The agent is working on this file");
  await app.close();
  ({ app, port } = await listen(opts));
  assert.deepEqual((await source()).agentInfo, none, "detach survives a restart");
  const signal2 = async (body) => (await call(port, "POST", "/api/signal", body)).body;
  assert.equal((await call(port, "POST", "/api/signal", { kind: "nap" })).status, 400);
  assert.equal((await call(port, "POST", "/api/signal", { kind: "idle", text: 7 })).status, 400);
  const asked = await signal2({ kind: "permission", text: " Bash " });
  assert.deepEqual([asked.waiting, asked.waitingText, typeof asked.since], ["permission", "Bash", "string"]);
  assert.equal((await signal2({ kind: "permission", text: "Claude needs your permission to use Bash", notice: true })).waitingText, "Bash", "a notification keeps the prompt's own text");
  assert.deepEqual([(await signal2({ kind: "idle" })).waitingText, (await source()).agentInfo.waiting], [void 0, "idle"], "the last signal wins");
  await call(port, "POST", "/api/message", { text: "Go on." });
  assert.equal((await source()).agentInfo.waiting, null, "the user's message ends an idle wait");
  await signal2({ kind: "question", text: "Which one?" });
  await call(port, "POST", "/api/message", { text: "Also this." });
  assert.equal((await source()).agentInfo.waiting, "question", "but not a question");
  assert.equal((await signal2({ kind: "working" })).waiting, null);
  assert.equal((await call(port, "POST", "/api/signal", { kind: "idle", reply: 7 })).status, 400);
  assert.equal((await call(port, "POST", "/api/turn", { event: "nap", text: "x" })).status, 400);
  assert.equal((await call(port, "POST", "/api/turn", { event: "step", text: "a.md", added: -1 })).status, 400);
  await call(port, "POST", "/api/turn", { event: "prompt", text: " Shorten it " });
  await call(port, "POST", "/api/turn", { event: "step", text: "a.md", tool: "Edit", added: 2, removed: 5 });
  await signal2({ kind: "idle", reply: " Shortened. ", end: true });
  await signal2({ kind: "idle", reply: "Not a turn end." });
  const turn = (await call(port, "GET", "/api/activity")).body.entries.filter((e) => ["prompt", "step", "end"].includes(e.kind));
  assert.deepEqual(
    turn.map((e) => [e.kind, e.text, e.tool, e.added, e.removed, e.body]),
    [["prompt", "Shorten it", void 0, void 0, void 0, void 0], ["step", "a.md", "Edit", 2, 5, void 0], ["end", "", void 0, void 0, void 0, "Shortened."]]
  );
  await call(port, "POST", "/api/turn", { event: "prompt", text: "Again" });
  await signal2({ kind: "idle", end: true, error: " rate_limit " });
  assert.equal((await call(port, "GET", "/api/activity")).body.entries.findLast((e) => e.kind === "end").error, "rate_limit");
  await call(port, "POST", "/api/turn", { event: "step", text: "npm test", tool: "Bash", failed: true, error: " exit 1 " });
  const failedStep = (await call(port, "GET", "/api/activity")).body.entries.at(-1);
  assert.deepEqual([failedStep.failed, failedStep.error], [true, "exit 1"]);
  assert.equal((await call(port, "POST", "/api/turn", { event: "step", text: "x", failed: "yes" })).status, 400);
  const entriesBefore = (await call(port, "GET", "/api/activity")).body.entries.length;
  const started = await call(port, "POST", "/api/turn", { event: "start", text: "npm test", tool: "Bash" });
  assert.equal(started.body.now[0].tool, "Bash");
  assert.equal((await source()).agentInfo.now[0].text, "npm test");
  assert.equal((await call(port, "GET", "/api/activity")).body.entries.length, entriesBefore, "a start logs nothing");
  await call(port, "POST", "/api/turn", { event: "step", text: "a.md", tool: "Edit", added: 1, removed: 0 });
  assert.equal((await source()).agentInfo.now, void 0, "a step without an id ends them all");
  await call(port, "POST", "/api/turn", { event: "start", text: "a.md", tool: "Read", use: "t1" });
  await call(port, "POST", "/api/turn", { event: "start", text: "pnpm test", tool: "Bash", use: "t2", agent: "Explore" });
  await call(port, "POST", "/api/turn", { event: "step", text: "a.md", tool: "Read", use: "t1" });
  assert.deepEqual((await source()).agentInfo.now.map((n) => [n.tool, n.agent]), [["Bash", "Explore"]], "the other call is still in flight");
  await signal2({ kind: "idle" });
  assert.equal((await call(port, "POST", "/api/turn", { event: "cancel", text: "" })).body.now, void 0);
  assert.equal((await source()).agentInfo.waiting, "idle", "Esc ends the rows, not the wait");
  await signal2({ kind: "working" });
  assert.equal((await call(port, "POST", "/api/turn", { event: "start", text: "x" })).status, 400, "a start names its tool");
  await call(port, "POST", "/api/turn", { event: "step", text: "x.md", tool: "Read", agent: "Explore" });
  assert.equal((await call(port, "GET", "/api/activity")).body.entries.at(-1).agent, "Explore", "a subagent step names its agent");
  await call(port, "POST", "/api/turn", { event: "prompt", text: "p".repeat(600) });
  assert.equal((await call(port, "GET", "/api/activity")).body.entries.at(-1).text.length, 600, "a prompt keeps up to 4000 characters");
  assert.equal((await call(port, "POST", "/api/turn", { event: "step", text: "x", agent: 7 })).status, 400);
  assert.equal((await signal2({ kind: "permission", text: "Edit" })).waiting, "permission");
  await call(port, "POST", "/api/turn", { event: "start", text: "a.md", tool: "Edit" });
  assert.equal((await source()).agentInfo.waiting, "permission", "a tool starting leaves its permission prompt up");
  await call(port, "POST", "/api/turn", { event: "step", text: "a.md", tool: "Edit" });
  assert.equal((await source()).agentInfo.waiting, null, "the tool ran, so its prompt was answered");
  assert.equal((await call(port, "POST", "/api/signal", { kind: "idle", error: 7 })).status, 400);
  assert.equal((await call(port, "POST", "/api/agent", { id: "claude", session: 7 })).status, 400);
  await call(port, "POST", "/api/agent", { id: "claude", session: "s-attached" });
  const last = async () => (await call(port, "GET", "/api/activity")).body.entries.at(-1).text;
  assert.equal((await call(port, "POST", "/api/turn", { event: "prompt", text: "elsewhere", session: "s-other" })).status, 202);
  assert.equal((await call(port, "POST", "/api/signal", { kind: "idle", session: "s-other" })).status, 202);
  assert.notEqual(await last(), "elsewhere", "another session stays out of Activity");
  assert.equal((await source()).agentInfo.waiting, null, "and out of the waiting state");
  await call(port, "POST", "/api/turn", { event: "prompt", text: "here", session: "s-attached" });
  assert.equal(await last(), "here", "the attached session is in");
  await call(port, "POST", "/api/turn", { event: "prompt", text: "no session" });
  assert.equal(await last(), "no session", "a report without a session (an older plugin) still counts");
  await call(port, "POST", "/api/turn", { event: "prompt", text: "found, no session", found: true });
  assert.equal(await last(), "no session", "a session that found this server by its folder counts only with its session");
  await call(port, "POST", "/api/turn", { event: "prompt", text: "found", session: "s-attached", found: true });
  assert.equal(await last(), "found", "and does when it is the attached one");
  await call(port, "POST", "/api/agent", { id: null });
  await call(port, "POST", "/api/turn", { event: "prompt", text: "found, none attached", session: "s-attached", found: true });
  assert.notEqual(await last(), "found, none attached", "with no agent attached, a found session is not in Activity");
  await call(port, "POST", "/api/agent", { id: "claude", session: "s-attached" });
  const kinds = async () => (await call(port, "GET", "/api/activity")).body.entries.map((e) => e.kind).at(-1);
  assert.equal((await call(port, "POST", "/api/signal", { kind: "ended", text: "other", session: "s-other" })).status, 202);
  assert.equal((await source()).agentInfo.id, "claude", "another session ending leaves the attached one");
  await call(port, "POST", "/api/signal", { kind: "ended", text: "prompt_input_exit", session: "s-attached" });
  assert.deepEqual([await kinds(), (await source()).agentInfo.connected], ["detach", false], "the attached session quitting detaches it");
  await call(port, "POST", "/api/agent", { id: "claude", session: "s-attached" });
  await call(port, "POST", "/api/signal", { kind: "ended", text: "logout", session: "s-attached" });
  assert.deepEqual([await kinds(), (await source()).agentInfo.waiting], ["login", "login"], "signing out asks for sign-in");
  await call(port, "POST", "/api/turn", { event: "start", tool: "Compact", text: "automatic", use: "compact:s1" });
  assert.equal((await source()).agentInfo.now?.[0]?.tool, "Compact", "a compaction shows while it runs");
  await call(port, "POST", "/api/turn", { event: "step", tool: "Compact", text: "automatic", use: "compact:s1" });
  assert.equal((await source()).agentInfo.now, void 0, "and ends as a step");
  await call(port, "POST", "/api/agent", { id: "claude", session: "s-attached" });
  assert.equal((await call(port, "POST", "/api/signal", { kind: "terminal", text: "Trust this folder?" })).status, 202, "the hooks have reported, so not");
  await signal2({ kind: "working", start: "s-pty" });
  assert.deepEqual(await signal2({ kind: "terminal", text: " Trust this folder?\n\u276F Yes " }).then((i) => [i.waiting, i.waitingText]), ["terminal", "Trust this folder?\n\u276F Yes"]);
  await call(port, "POST", "/api/turn", { event: "prompt", text: "Elsewhere", session: "s-other" });
  assert.equal((await source()).agentInfo.waiting, "terminal", "another session reporting says nothing about this screen");
  await call(port, "POST", "/api/turn", { event: "prompt", text: "Start", session: "s-pty" });
  assert.equal((await source()).agentInfo.waiting, null, "the started session reported, though not the attached one: the screen was answered");
  assert.equal((await call(port, "POST", "/api/signal", { kind: "terminal", text: "x" })).status, 202, "and the terminal stays quiet after");
  await app.close();
  ({ app, port } = await listen({ root, agent: "claude" }));
  assert.deepEqual([(await source()).agentInfo.label, (await source()).agentInfo.connected], ["Claude", true], "the serving agent is attached");
  await app.close();
}
async function historyCase(temps) {
  const { root } = newRepo("trove-history-");
  temps.push(root);
  writeFileSync4(join5(root, "a.md"), "# A\n\nText.\n");
  writeFileSync4(join5(root, "b.md"), "# B\n\nText.\n");
  const anchor = { quote: "Text", prefix: "", suffix: "", path: [], raw: "" };
  mkdirSync4(join5(root, ".git", "trove"));
  appendFileSync2(
    join5(root, ".git", "trove", "batches.jsonl"),
    `${JSON.stringify({ id: "old1", sentAt: "2026-01-01T00:00:00.000Z", items: [{ path: "a.md", kind: "explain", note: "Why?", anchor }] })}
`
  );
  let { app, port } = await listen({ root, quietMs: 50 });
  const post = (path, body) => call(port, "POST", path, body);
  const entries = async () => (await call(port, "GET", "/api/activity")).body.entries;
  const { eventsLog, stateDir } = (await call(port, "GET", "/api/source")).body;
  const log = join5(stateDir, "activity.jsonl");
  const events = () => existsSync3(eventsLog) ? readFileSync4(eventsLog, "utf8") : "";
  assert.deepEqual((await entries()).map((e) => [e.id, e.kind, e.paths]), [["old1", "batch", ["a.md"]]], "an older state dir: its sends");
  assert.equal((await call(port, "GET", "/api/batch?id=old1")).body.items[0].note, "Why?");
  assert.equal((await call(port, "GET", "/api/batch?id=nope")).status, 404);
  const long = 'Line one, "quoted".\n\n- a list\n- of `code`\n';
  const said = (await post("/api/message", { text: long, from: "agent", paths: [join5(root, "a.md"), "a.md"], re: "old1" })).body;
  assert.deepEqual([said.kind, said.from, said.body, said.paths, said.re, said.text], ["message", "agent", long.trim(), ["a.md"], "old1", ""]);
  assert.equal((await post("/api/message", { text: "x", paths: ["nope.md"] })).status, 404);
  assert.equal((await post("/api/message", { text: "  " })).status, 400);
  assert.equal((await post("/api/message", { text: "x", re: "not an id!" })).status, 400);
  assert.equal((await post("/api/message", { text: "x", from: "robot" })).status, 400);
  assert.equal(events(), "");
  const mine = (await post("/api/message", { text: "Thanks.\nAlso: shorten it.", re: said.id })).body;
  assert.deepEqual([mine.from, mine.re], ["user", said.id]);
  assert.equal(events(), `message ${mine.id}: from the reviewer, re ${said.id}. Read it with: grep -F ${mine.id} '${log}'
`);
  assert.deepEqual(readFileSync4(log, "utf8").split("\n").filter((l3) => l3.includes(mine.id)).map((l3) => JSON.parse(l3).body), ["Thanks.\nAlso: shorten it."]);
  const plain = (await post("/api/message", { text: "Start on b.md", paths: ["b.md"] })).body;
  assert.ok(events().endsWith(`message ${plain.id}: from the reviewer. Read it with: grep -F ${plain.id} '${log}'
`));
  for (const p of ["a.md", "b.md"]) await post("/api/drafts", { path: p, drafts: [{ kind: "change", note: "n", anchor }] });
  const sent = (await post("/api/send", {})).body;
  writeFileSync4(join5(root, "a.md"), "# A\n\nBetter text.\n");
  assert.equal((await post("/api/release", { path: "a.md", note: 7 })).status, 400);
  assert.deepEqual((await post("/api/release", { path: "a.md", note: "Rewrote the **intro**." })).body, { released: true, updated: true });
  writeFileSync4(join5(root, "b.md"), "# B\n\nShorter.\n");
  app.tick(Date.now());
  app.tick(Date.now() + 100);
  assert.deepEqual((await post("/api/release", { path: "b.md", note: "Shortened it." })).body, { released: false, updated: true });
  await post("/api/release", { path: "b.md", note: "And again." });
  const shape = (es) => es.map((e) => [e.kind, e.from ?? null, e.body ?? e.text, e.paths ?? null]);
  const expected = [
    ["batch", null, "old1", ["a.md"]],
    ["message", "agent", long.trim(), ["a.md"]],
    ["message", "user", "Thanks.\nAlso: shorten it.", null],
    ["message", "user", "Start on b.md", ["b.md"]],
    ["batch", null, sent.id, ["a.md", "b.md"]],
    ["release", "agent", "Rewrote the **intro**.", ["a.md"]],
    ["release", "agent", "Shortened it.", ["b.md"]],
    ["message", "agent", "And again.", ["b.md"]]
  ];
  assert.deepEqual(shape(await entries()), expected, "events-log lines for batches and messages are not entries of their own");
  assert.deepEqual((await entries()).filter((e) => e.kind === "batch").map((e) => e.counts), [{ "a.md": 1 }, { "a.md": 1, "b.md": 1 }], "comments per file");
  await app.close();
  ({ app, port } = await listen({ root }));
  assert.deepEqual(shape(await entries()), expected, "all of it survives a restart, each send once");
  await app.close();
}
async function folderCase(temps) {
  const root = realpathSync3(mkdtempSync(join5(tmpdir(), "trove-folder-")));
  temps.push(root);
  const seed = {
    "a.md": "# A\n\nOne.\n",
    "docs/b.md": "# B\n",
    "docs/c.html": "<p>C</p>\n",
    ".hidden/x.md": "# x\n",
    "node_modules/y/z.md": "# z\n",
    "gen/g.md": "# g\n",
    "notes.txt": "notes\n",
    "pic.png": "x"
  };
  const plant = (dir, files) => {
    for (const [p, text] of Object.entries(files)) {
      mkdirSync4(dirname3(join5(dir, p)), { recursive: true });
      writeFileSync4(join5(dir, p), text);
    }
  };
  plant(root, seed);
  assert.equal(probeGit(root), null);
  const opts = { root, exclude: ["gen/**"] };
  let { app, port } = await listen(opts);
  temps.push(app.info().stateDir);
  assert.equal(dirname3(app.info().stateDir), join5(homedir2(), ".trove", "folders"), "state outside the folder");
  const get = async (path, p = port) => (await call(p, "GET", path)).body;
  const post = (path, body) => call(port, "POST", path, body);
  const rows = async (p = port) => Object.fromEntries((await get("/api/files", p)).files.map((f) => [f.path, [f.state, f.updated, f.edited, f.drafts].join(" ")]));
  const info = await get("/api/source");
  assert.deepEqual(
    [info.kind, info.branch, info.base, info.scope, info.repo, info.worktree],
    ["folder", null, null, "uncommitted", { root, name: basename4(root) }, { path: root, name: basename4(root), branch: null, main: true }]
  );
  assert.deepEqual(
    await rows(),
    { "a.md": "queue false false 0", "docs/b.md": "queue false false 0", "docs/c.html": "queue false false 0" },
    "every doc of the enabled types, recursively: no dot-folders, node_modules, excluded paths or other types"
  );
  assert.equal((await call(port, "GET", "/api/git")).status, 404);
  assert.equal((await post("/api/switch", { branch: "main" })).status, 404);
  assert.equal((await get("/api/file?path=a.md")).base, null, "nothing to mark new against before an update");
  const a = await get("/api/file?path=a.md");
  const refused = [
    ["accept", { path: "a.md", hash: a.hash }],
    ["unaccept", { path: "a.md" }],
    ["accept-all", { paths: ["a.md"] }],
    ["skip", { path: "a.md", on: true }],
    ["reject", { path: "a.md", hash: a.hash }],
    ["pr", {}]
  ];
  for (const [route, body] of refused) assert.equal((await post(`/api/${route}`, body)).status, 409, route);
  assert.deepEqual(
    [(await post("/api/accept", { path: "a.md", hash: a.hash })).body.error, readFileSync4(join5(root, "a.md"), "utf8")],
    [`No accept in a folder: ${basename4(root)} is edited in place`, seed["a.md"]]
  );
  const anchor = { quote: "B", prefix: "", suffix: "", path: [], raw: "" };
  await post("/api/drafts", { path: "docs/b.md", drafts: [{ kind: "change", note: "n", anchor }] });
  assert.equal((await rows())["docs/b.md"], "queue false false 1");
  assert.deepEqual((await post("/api/send", {})).body.locked, ["docs/b.md"]);
  assert.equal((await rows())["docs/b.md"], "working false false 0");
  writeFileSync4(join5(root, "docs/b.md"), "# B, by the agent\n");
  assert.deepEqual((await post("/api/release", { path: join5(root, "docs/b.md") })).body, { released: true, updated: true });
  assert.deepEqual([(await get("/api/file?path=docs%2Fb.md")).since, (await rows())["docs/b.md"]], [seed["docs/b.md"], "queue true false 0"]);
  await post("/api/drafts", { path: "docs/b.md", drafts: [{ kind: "change", note: "again", anchor }] });
  await post("/api/send", {});
  assert.deepEqual((await post("/api/release", { path: "docs/b.md" })).body, { released: true, updated: false });
  assert.equal((await rows())["docs/b.md"], "queue false false 0");
  const saved = await post("/api/save", { path: "docs/c.html", hash: sha(seed["docs/c.html"]), raw: "<p>C2</p>\n" });
  assert.deepEqual([saved.status, readFileSync4(join5(root, "docs/c.html"), "utf8"), (await rows())["docs/c.html"]], [200, "<p>C2</p>\n", "queue false false 0"]);
  assert.equal((await post("/api/revert", { path: "docs/c.html" })).status, 404);
  writeFileSync4(join5(root, "new.md"), "# New\n");
  assert.equal((await rows())["new.md"], "queue false false 0", "a new file lists on the next request");
  const vs = async (p) => (await get(`/api/versions?path=${encodeURIComponent(p)}`)).map((v) => `${v.n} ${v.by}`);
  assert.deepEqual(await vs("docs/b.md"), ["2 agent", "1 original"], "the release: the text at send, then the agent's");
  assert.deepEqual(await vs("docs/c.html"), ["2 user", "1 original"], "a Save is the user's");
  assert.equal(a.version, 1);
  const two = "# A\n\nTwo.\n";
  assert.equal((await post("/api/save", { path: "a.md", hash: a.hash, raw: two })).status, 200, "markdown saves whole without an index");
  assert.equal(readFileSync4(join5(root, "a.md"), "utf8"), two);
  const three = "# A\n\nThree.\n";
  writeFileSync4(join5(root, "a.md"), three);
  const conflict = await post("/api/save", { path: "a.md", hash: sha(two), raw: "# A\n\nMine.\n" });
  assert.deepEqual([conflict.status, conflict.body.hash, readFileSync4(join5(root, "a.md"), "utf8")], [409, sha(three), three], "no silent overwrite");
  assert.deepEqual(await vs("a.md"), ["3 agent", "2 user", "1 original"]);
  assert.deepEqual([(await get("/api/version?path=a.md&n=2")).text, (await get("/api/file?path=a.md")).version], [two, 3]);
  assert.equal((await call(port, "GET", "/api/version?path=a.md&n=9")).status, 404);
  assert.equal((await post("/api/save", { path: "a.md", hash: conflict.body.hash, raw: "# A\n\nMine.\n" })).status, 200, "Save mine");
  assert.deepEqual((await vs("a.md"))[0], "4 user");
  for (let k2 = 5; k2 <= 60; k2++) await post("/api/save", { path: "a.md", hash: sha(readFileSync4(join5(root, "a.md"), "utf8")), raw: `# A

${k2}
` });
  const kept = await vs("a.md");
  assert.deepEqual([kept.length, kept[0], kept.at(-1)], [50, "60 user", "11 user"], "numbering goes on past the cap");
  const onDisk = readFileSync4(join5(root, "a.md"), "utf8");
  const edit = { text: "# A\n\nUnsaved.\n", base: sha(onDisk), was: onDisk };
  assert.equal((await post("/api/unsaved", { path: "a.md", edit: { text: 1 } })).status, 400);
  assert.equal((await post("/api/unsaved", { path: "a.md", edit })).status, 200);
  await app.close();
  ({ app, port } = await listen(opts));
  assert.deepEqual(await get("/api/unsaved"), { "a.md": edit }, "kept across a restart");
  assert.equal((await post("/api/save", { path: "a.md", hash: edit.base, raw: edit.text })).status, 200);
  assert.deepEqual(await get("/api/unsaved"), {}, "Save clears it");
  await post("/api/unsaved", { path: "a.md", edit });
  await post("/api/unsaved", { path: "a.md", edit: null });
  assert.deepEqual(await get("/api/unsaved"), {}, "Don't save clears it");
  await app.close();
  ({ app, port } = await listen({ root: join5(root, "notes.txt") }));
  assert.deepEqual([app.info().root, (await rows())["notes.txt"], app.settings().types.txt], [root, "queue false false 0", true]);
  await app.close();
  const { root: repo, sh } = newRepo("trove-folder-git-");
  temps.push(repo);
  plant(repo, { ".gitignore": "docs/out/\n", "docs/a.md": "# A\n", "docs/out/x.md": "# x\n" });
  sh("add", ".");
  sh("commit", "-qm", "a");
  plant(repo, { "docs/new.md": "# new\n" });
  const docs = await listen({ root: join5(repo, "docs"), folder: true });
  temps.push(docs.app.info().stateDir);
  assert.deepEqual(Object.keys(await rows(docs.port)), ["a.md", "new.md"], ".gitignore holds");
  const edited = await call(docs.port, "POST", "/api/save", { path: "a.md", hash: sha("# A\n"), index: 0, raw: "# A, edited" });
  assert.equal(edited.status, 200);
  await call(docs.port, "POST", "/api/drafts", { path: "new.md", drafts: [{ kind: "change", note: "n", anchor }] });
  assert.equal((await call(docs.port, "POST", "/api/send", {})).status, 200);
  assert.equal((await call(docs.port, "POST", "/api/accept", { path: "a.md", hash: edited.body.hash })).status, 409);
  assert.deepEqual(
    [sh("diff", "--cached", "--name-only"), sh("status", "--porcelain"), existsSync3(join5(repo, ".git", "trove"))],
    ["", " M docs/a.md\n?? docs/new.md\n", false],
    "nothing staged, nothing in the git dir: only the edit itself"
  );
  await docs.app.close();
  const out2 = await listen({ root: join5(repo, "docs/out"), folder: true });
  temps.push(out2.app.info().stateDir);
  assert.deepEqual(Object.keys(await rows(out2.port)), ["x.md"], "a folder git ignores whole is walked");
  await out2.app.close();
  assert.equal(createApp({ root: join5(repo, "docs"), log: () => {
  } }).info().kind, "git", "without folder, the repository");
}

// bin/trove.mjs
var USAGE = 'usage: trove serve [--root <path>] [--folder] [--port 4824] [--exclude <glob>]... [--scope uncommitted|branch] [--base <ref>] [--ui <dir>] [--force] | attach [--root <repo> | --port N] [--agent claude|codex|other] | detach [--root <repo> | --port N] | info [--root <repo> | --port N] | done <file> [--note "<markdown>" | --note -] [--root <repo> | --port N] | say "<markdown>" | say - [--file <path>]... [--re <entry id>] [--root <repo> | --port N] | ask "<question>" | reply "<summary>" | ask --clear [--root <repo> | --port N] | --selftest';
var here = dirname4(fileURLToPath(import.meta.url));
var invoked = () => {
  const script = process.argv[1] ?? "";
  if (basename5(script) === "trove") return "trove";
  const path = realpathSync4(script);
  return /[\s'"$`\\]/.test(path) ? `node '${path.replaceAll("'", String.raw`'\''`)}'` : `node ${path}`;
};
var defaultUi = () => [join6(here, "ui"), resolve2(here, "../../ui/dist")].find((d) => existsSync4(join6(d, "index.html"))) ?? null;
async function firstLine(port, file = null) {
  const [source, files] = await Promise.all(["/api/source", "/api/files"].map((p) => call(port, "GET", p)));
  const folder = source.body?.kind === "folder";
  const git = folder ? null : await call(port, "GET", "/api/git");
  if ([source, files, git ?? source].some((r) => r.status !== 200) || !source.body?.eventsLog) throw new Error(`port ${port} is not a Trove server`);
  const queued = files.body.files.filter((f) => !f.staged).length;
  const what = git ? `reviewing ${queued} files on ${git.body.branch ?? git.body.head}${git.body.worktree && !git.body.worktree.main ? ` (${git.body.worktree.name})` : ""}` : `editing ${files.body.files.length} files in ${source.body.name}`;
  return `${what} at http://127.0.0.1:${port}${file ? `/?file=${encodeURIComponent(file)}` : ""}; notices in ${source.body.eventsLog}; after each file run: ${invoked()} done <file> --port ${port}`;
}
function lastReply(input) {
  if (typeof input.last_assistant_message === "string") return input.last_assistant_message;
  if (typeof input.transcript_path !== "string") return void 0;
  let lines2;
  try {
    lines2 = readFileSync5(input.transcript_path, "utf8").trimEnd().split("\n");
  } catch {
    return void 0;
  }
  for (let i = lines2.length - 1; i >= 0; i--) {
    let e;
    try {
      e = JSON.parse(lines2[i]);
    } catch {
      continue;
    }
    const c = e.message?.content;
    if (e.type === "user" && !e.isMeta && (typeof c === "string" || c?.some?.((b) => b.type === "text"))) return void 0;
    if (e.type === "assistant" && Array.isArray(c)) {
      const t = c.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
      if (t) return t;
    }
  }
  return void 0;
}
var QUIET = /* @__PURE__ */ new Set(["TodoWrite", "ToolSearch", "Monitor", "TaskOutput", "TaskCreate", "TaskUpdate", "TaskList", "TaskGet"]);
var lines = (t) => typeof t === "string" && t ? t.split("\n").length : 0;
function stepOf(input) {
  const tool = input.tool_name, i = input.tool_input ?? {};
  if (typeof tool !== "string" || QUIET.has(tool)) return null;
  if (tool === "Bash" && /trove\.mjs|\btrove (attach|info|done|say|signal)\b/.test(String(i.command))) return null;
  const file = i.file_path ?? i.notebook_path;
  const inside = typeof file === "string" && typeof input.cwd === "string" ? relative2(input.cwd, file) : "";
  const text = String((typeof file === "string" ? inside && !inside.startsWith("..") ? inside : basename5(file) : null) ?? i.command ?? i.pattern ?? i.url ?? i.query ?? i.description ?? i.skill ?? i.questions?.[0]?.question ?? "").split("\n")[0];
  const edits = tool === "MultiEdit" && Array.isArray(i.edits) ? i.edits : tool === "Edit" ? [i] : null;
  const diff = edits ? { added: edits.reduce((n, e) => n + lines(e.new_string), 0), removed: edits.reduce((n, e) => n + lines(e.old_string), 0) } : tool === "Write" ? { added: lines(i.content) } : {};
  return { event: "step", tool, text, ...diff, ...typeof input.agent_id === "string" ? { agent: String(input.agent_type ?? "agent") } : {}, ...typeof input.tool_use_id === "string" ? { use: input.tool_use_id } : {} };
}
var HOUSEKEEPING = /^\/(login|logout|clear|exit|quit|help|status|model|config|resume|cost|doctor|permissions|hooks|mcp|plugin|theme|compact|context|memory|usage|agents|add-dir|export|ide|vim|rewind|fast|effort|stats|tasks|skills|output-style|statusline|upgrade|terminal-setup|release-notes|bug|feedback|rename|copy)(?=\s|$)/;
var NOTIFIED = { permission_prompt: "permission", elicitation_dialog: "question", elicitation_url_dialog: "question", agent_needs_input: "question", idle_prompt: "idle" };
async function signal(kind, values) {
  let input = {};
  if (!process.stdin.isTTY) {
    const text2 = await Promise.race([stdin(process.stdin).catch(() => ""), new Promise((ok) => setTimeout(ok, 1e3, "").unref())]);
    process.stdin.destroy();
    try {
      input = JSON.parse(String(text2)) ?? {};
    } catch {
    }
  }
  const what = kind === "notification" ? NOTIFIED[
    /** @type {keyof typeof NOTIFIED} */
    input.notification_type
  ] : kind === "permission" && input.tool_name === "AskUserQuestion" ? "question" : kind;
  if (!["permission", "question", "idle", "working", "prompt", "tool", "step", "step-failed", "failed", "ended", "compacting", "compacted"].includes(what ?? "")) return;
  const pinned = Number(values.port) || Number(process.env.TROVE_PORT);
  const root = process.env.CLAUDE_PROJECT_DIR || (typeof input.cwd === "string" ? input.cwd : "");
  const port = pinned || (root ? (await running(root).catch(() => null))?.port : 0);
  if (!port) return;
  const post = (path, body) => call(port, "POST", path, { ...body, ...typeof input.session_id === "string" ? { session: input.session_id } : {}, ...pinned ? {} : { found: true } });
  if (what === "ended") {
    if (input.reason !== "clear" && input.reason !== "resume") await post("/api/signal", { kind: "ended", text: String(input.reason ?? "other") });
    return;
  }
  if (what === "compacting" || what === "compacted") {
    const use = `compact:${input.session_id ?? ""}`;
    await post("/api/turn", { event: what === "compacting" ? "start" : "step", tool: "Compact", text: input.trigger === "auto" ? "automatic" : "", use });
    return;
  }
  if (what === "step") {
    const step = stepOf(input);
    if (step) await post("/api/turn", step);
    return;
  }
  if (what === "tool") {
    const step = stepOf(input);
    if (step) await post("/api/turn", { event: "start", tool: step.tool, text: step.text, ...step.use ? { use: step.use } : {}, ...step.agent ? { agent: step.agent } : {} });
    return;
  }
  if (what === "step-failed") {
    const step = stepOf(input);
    const error = (typeof input.error === "string" ? input.error.trim().split("\n")[0] : "") || (input.is_interrupt === true ? "interrupted" : "");
    if (step) await post("/api/turn", { event: "step", tool: step.tool, text: step.text, failed: true, ...error ? { error } : {}, ...step.agent ? { agent: step.agent } : {}, ...step.use ? { use: step.use } : {} });
    return;
  }
  if (what === "prompt") {
    if (typeof input.prompt === "string" && input.prompt.trim() && !HOUSEKEEPING.test(input.prompt.trim())) await post("/api/turn", { event: "prompt", text: input.prompt });
    await post("/api/signal", { kind: "working" });
    return;
  }
  if (what === "failed") {
    const reply2 = lastReply(input);
    const error = [input.error, input.error_details].filter((x2) => typeof x2 === "string" && x2.trim()).join(": ") || "error";
    await post("/api/signal", { kind: "idle", end: true, error, ...reply2 ? { reply: reply2 } : {} });
    return;
  }
  const asked = Array.isArray(input.tool_input?.questions) ? input.tool_input.questions.map((q2) => q2?.question).filter((q2) => typeof q2 === "string" && q2.trim()).join("\n") : "";
  const detail = asked || typeof input.tool_name !== "string" ? "" : typeof input.tool_input?.command === "string" ? input.tool_input.command.trim() : stepOf(input)?.text ?? "";
  const text = asked || (typeof input.tool_name === "string" ? detail ? `${input.tool_name}
${detail}` : input.tool_name : typeof input.message === "string" ? input.message : void 0);
  const end = kind === "idle";
  const reply = end ? lastReply(input) : void 0;
  await post("/api/signal", { kind: what, ...text ? { text } : {}, ...end ? { end } : {}, ...reply ? { reply } : {}, ...kind === "notification" ? { notice: true } : {} });
}
async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (command === "--selftest") {
    await selftest();
    console.log("selftest ok");
    return;
  }
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      root: { type: "string", default: "." },
      port: { type: "string" },
      force: { type: "boolean" },
      folder: { type: "boolean" },
      exclude: { type: "string", multiple: true },
      scope: { type: "string" },
      base: { type: "string" },
      ui: { type: "string" },
      clear: { type: "boolean" },
      agent: { type: "string", default: "claude" },
      note: { type: "string" },
      file: { type: "string", multiple: true },
      re: { type: "string" }
    }
  });
  if (command === "signal") return signal(positionals[0], values).catch(() => {
  });
  const finds = ["attach", "detach", "info", "done", "say", "ask", "reply"].includes(command);
  const port = values.port ? Number(values.port) : finds ? Number(process.env.TROVE_PORT) || (await running(values.root))?.port : 4824;
  if (port === void 0) {
    console.log(`nothing is serving ${resolve2(values.root)}: start one with trove serve, or pass --port`);
    process.exitCode = 1;
    return;
  }
  const failed = (e) => ({ status: 0, body: { error: e.message } });
  if ((command === "ask" || command === "reply") && (positionals[0] || values.clear)) {
    const kind = command === "reply" ? "reply" : "question";
    const r = await call(port, "POST", "/api/ask", { text: values.clear ? "" : positionals.join(" "), kind }).catch(failed);
    console.log(r.status === 200 ? r.body.question ? `the page shows your ${kind} is waiting` : "cleared" : `${command} failed: ${r.body?.error ?? r.status}`);
    process.exitCode = r.status === 200 ? 0 : 1;
    return;
  }
  const pathOf = (p) => existsSync4(p) ? resolve2(p) : p;
  if (command === "done" && positionals[0]) {
    const note = values.note === "-" ? await stdin(process.stdin) : values.note;
    const r = await call(port, "POST", "/api/release", { path: pathOf(positionals[0]), ...note ? { note } : {} }).catch(failed);
    const noted = note ? ", with your note in History" : "";
    console.log(r.status === 200 ? r.body.released ? `released ${positionals[0]}${noted}` : `${positionals[0]} was not locked${noted}` : `done failed: ${r.body?.error ?? r.status}`);
    process.exitCode = r.status === 200 ? 0 : 1;
    return;
  }
  if (command === "say" && positionals.length) {
    const text = positionals.join(" ") === "-" ? await stdin(process.stdin) : positionals.join(" ");
    const r = await call(port, "POST", "/api/message", { text, from: "agent", paths: (values.file ?? []).map(pathOf), ...values.re ? { re: values.re } : {} }).catch(failed);
    console.log(r.status === 200 ? `message ${r.body.id} is in History` : `say failed: ${r.body?.error ?? r.status}`);
    process.exitCode = r.status === 200 ? 0 : 1;
    return;
  }
  if (command === "attach" || command === "detach" || command === "info") {
    if (command === "attach" && !["claude", "codex", "other"].includes(values.agent)) {
      console.log(USAGE);
      process.exitCode = 1;
      return;
    }
    try {
      let token = "";
      if (command !== "info") {
        const session = command === "attach" ? process.env.CLAUDE_CODE_SESSION_ID : void 0;
        const r = await call(port, "POST", "/api/agent", { id: command === "attach" ? values.agent : null, ...session ? { session } : {} });
        if (r.status !== 200) throw new Error(`port ${port} is not a Trove server`);
        token = r.body?.token ?? "";
      }
      console.log(command === "detach" ? `detached from port ${port}` : `${token ? `attached as ${token}; ` : ""}${await firstLine(port)}`);
    } catch (error) {
      console.log(error.code === "ECONNREFUSED" ? `nothing is serving on port ${port}: start one with trove serve, or pass the right --port` : `${command} failed: ${error.message}`);
      process.exitCode = 1;
    }
    return;
  }
  if (command !== "serve" || values.scope && !["uncommitted", "branch"].includes(values.scope)) {
    console.log(USAGE);
    process.exitCode = 1;
    return;
  }
  const cmd = invoked();
  const root = resolve2(values.root);
  try {
    const { app, port: bound } = await serve({
      root,
      folder: values.folder,
      port,
      force: values.force,
      by: "cli",
      exclude: values.exclude,
      scope: (
        /** @type {'uncommitted' | 'branch' | undefined} */
        values.scope
      ),
      base: values.base,
      uiDir: values.ui ? resolve2(values.ui) : defaultUi(),
      doneCommand: (p) => `${cmd} done <file> --port ${p}`
    });
    const file = statSync3(root).isFile() ? relative2(app.info().root, realpathSync4(root)).split(sep2).join("/") : null;
    console.log(await firstLine(bound, file));
  } catch (error) {
    console.log(error.code === "EADDRINUSE" ? `port ${port} is busy: another session is probably serving. Stop it, or pass --port.` : /^(not a git repository|Trove is already serving)/.test(error.message) ? error.message : `server failed: ${error.message}`);
    process.exitCode = 1;
  }
}
main();
