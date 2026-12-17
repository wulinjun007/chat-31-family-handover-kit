/* 家庭数字资料交接 · 核心（浏览器与 Node 共用） */
(function (root) {
  var SENS = [
    { k: "密码字样", re: /(密码|口令|password|passwd|pwd|PIN码|验证码)/i },
    { k: "手机号", re: /(^|[^0-9])1[3-9][0-9]{9}([^0-9]|$)/ },
    { k: "身份证号", re: /(^|[^0-9])[1-9][0-9]{5}(19|20)[0-9]{2}(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])[0-9]{3}[0-9Xx]([^0-9]|$)/ },
    { k: "银行卡号", re: /(^|[^0-9])[0-9]{16,19}([^0-9]|$)/ }
  ];
  function scan(text) { var t = String(text || ""); return SENS.filter(function (s) { return s.re.test(t); }).map(function (s) { return s.k; }); }
  function tree(S, root) {
    var r = (root || "家庭数字资料").trim() || "家庭数字资料";
    return [r + "/"].concat(S.folders.map(function (f, i) { return (i === S.folders.length - 1 ? "└─ " : "├─ ") + f[0] + "/"; }));
  }
  function script(S, root, os) {
    var r = (root || "家庭数字资料").trim() || "家庭数字资料";
    if (os === "ps") return S.folders.map(function (f) { return 'New-Item -ItemType Directory -Force -Path "' + r + "\\" + f[0] + '" | Out-Null'; }).join("\n");
    return S.folders.map(function (f) { return 'mkdir -p "' + r + "/" + f[0] + '"'; }).join("\n");
  }
  function validDate(y, m, d) { var dt = new Date(Date.UTC(y, m - 1, d)); return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d; }
  // 命名规则：YYYYMMDD_描述_版本.ext
  function checkName(name) {
    var n = String(name).trim(), issues = [], dot = n.lastIndexOf("."), ext = dot > 0 ? n.slice(dot + 1) : "", stem = dot > 0 ? n.slice(0, dot) : n;
    if (!ext) issues.push("缺扩展名");
    if (/\s/.test(n)) issues.push("含空格");
    if (/[\\/:*?"<>|]/.test(n)) issues.push("含系统不允许的字符");
    var p = stem.split("_"), date = p[0] || "", ver = p.length >= 3 ? p[p.length - 1] : "", desc = p.length >= 3 ? p.slice(1, -1).join("_") : p.slice(1).join("_");
    if (!/^[0-9]{8}$/.test(date)) issues.push("开头不是 8 位日期");
    else if (!validDate(+date.slice(0, 4), +date.slice(4, 6), +date.slice(6, 8))) issues.push("日期不存在");
    if (!desc) issues.push("缺描述");
    if (!/^v[0-9]{2,3}$/i.test(ver)) issues.push("缺版本号（如 v01）");
    var sens = scan(n); if (sens.length) issues.push("文件名里有敏感信息：" + sens.join("、"));
    var loose = stem.match(/(20[0-9]{2}|19[0-9]{2})[-.\/年]([0-9]{1,2})[-.\/月]([0-9]{1,2})日?/), rest = stem;
    if (!/^[0-9]{8}$/.test(date) && loose && validDate(+loose[1], +loose[2], +loose[3])) { date = loose[1] + ("0" + loose[2]).slice(-2) + ("0" + loose[3]).slice(-2); rest = stem.replace(loose[0], ""); desc = rest.replace(/^[\s_-]+|[\s_-]+$/g, ""); }
    var dateOk = /^[0-9]{8}$/.test(date) && validDate(+date.slice(0, 4), +date.slice(4, 6), +date.slice(6, 8));
    var sd = dateOk ? date : "YYYYMMDD", sdesc = (desc || stem.replace(/^[0-9]{8}_?/, "") || "描述").replace(/(密码|口令|password|passwd|pwd|PIN码|验证码)/ig, "账户说明").replace(/\s+/g, "-").replace(/[\\/:*?"<>|]/g, ""), sv = /^v[0-9]+$/i.test(ver) ? "v" + ("0" + ver.slice(1)).slice(-2) : "v01";
    return { name: n, ok: !issues.length, issues: issues, suggest: issues.length ? sd + "_" + sdesc + "_" + sv + (ext ? "." + ext : "") : n };
  }
  function addMonths(iso, m) { var d = new Date(iso + "T00:00:00Z"); var day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + m); var last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(day, last)); return d.toISOString().slice(0, 10); }
  function days(a, b) { return Math.round((new Date(b + "T00:00:00Z") - new Date(a + "T00:00:00Z")) / 86400000); }
  // last: {q:"2026-09-01", h:..., y:...}
  function backupDue(S, last, today) {
    return S.backup.map(function (b) {
      if (!last[b.id]) return { id: b.id, name: b.name, state: "never", text: "还没做过" };
      var due = addMonths(last[b.id], b.months), left = days(today, due);
      return { id: b.id, name: b.name, due: due, left: left, state: left < 0 ? "overdue" : left <= 14 ? "soon" : "ok", text: left < 0 ? "已逾期 " + (-left) + " 天（应在 " + due + "）" : "下次 " + due + "，还有 " + left + " 天" };
    });
  }
  // 3-2-1：3 份副本、2 种介质、1 份异地（通用经验法则，建议值）
  function rule321(copies, media, offsite) {
    var miss = []; if (copies < 3) miss.push("副本不足 3 份（含原件）"); if (media < 2) miss.push("只有 1 种存储介质"); if (!offsite) miss.push("没有异地副本");
    return { ok: !miss.length, miss: miss };
  }
  // results: [{pass:bool, helped:bool, min:number}]
  function drill(results) {
    var done = results.filter(function (r) { return r.pass != null; }).length, pass = results.filter(function (r) { return r.pass; }).length, helped = results.filter(function (r) { return r.helped; }).length;
    var mins = results.reduce(function (a, r) { return a + (+r.min || 0); }, 0);
    var v = done < results.length ? "未完成" : pass === results.length && !helped ? "家属可独立完成" : pass === results.length ? "完成，但有步骤需要协助" : "未通过，需修改交接材料";
    return { done: done, pass: pass, helped: helped, minutes: mins, verdict: v };
  }
  function audit(S) {
    var f = [];
    f.push({ id: "DIR", ok: false, text: "对话说目录是「00–09 共 10 个文件夹」，但正文没有给出文件夹名称；本站的 10 个名称是补全的建议值" });
    var ex = checkName(S.naming.example);
    f.push({ id: "NAME", ok: true, text: "命名规则 " + S.naming.rule + "：日期在前、8 位补零，按文件名排序即按时间排序；用本站检查器验证示例「" + S.naming.example + "」" + (ex.ok ? "通过" : "不通过") });
    f.push({ id: "DRILL", ok: false, text: "对话说「5 步演练，验证家属仅凭文档能否独立操作」，没有列出 5 步；本站给出的 5 步是建议值" });
    var n = S.backup.reduce(function (a, b) { return a + 12 / b.months; }, 0);
    f.push({ id: "FREQ", ok: true, text: "季度 / 半年 / 年度三档核对，一年共 " + n + " 次（4 + 2 + 1），其中年度那次可以和季度、半年合并做" });
    f.push({ id: "OFF", ok: true, text: "官方渠道对话只点名了 " + S.official.join("、") + "，本站只列名称，不给链接，请在各平台官网搜索该名称" });
    f.push({ id: "SRC", ok: false, text: "对话标了 " + S.sources + " 个来源，正文一条没列。" + S.attachment });
    return f;
  }
  var API = { scan: scan, tree: tree, script: script, checkName: checkName, addMonths: addMonths, backupDue: backupDue, rule321: rule321, drill: drill, audit: audit };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.HK = API;
})(this);
