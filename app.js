(function () {
  var S = window.SEED, H = window.HK;
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var LS = "hk31-";
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(LS + k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) {} }
  function download(name, text, type) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function csv(rows) { return "\ufeff" + rows.map(function (r) { return r.map(function (c) { c = String(c == null ? "" : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(","); }).join("\n"); }
  function today() { var d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  var tabs = Array.prototype.slice.call(document.querySelectorAll("#kit [role=tab]"));
  function sel(t, focus) { tabs.forEach(function (b) { var on = b === t; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; document.getElementById(b.getAttribute("aria-controls")).hidden = !on; }); if (focus) t.focus(); save("tab", t.id); }
  tabs.forEach(function (b, i) { b.addEventListener("click", function () { sel(b); }); b.addEventListener("keydown", function (e) { var j = e.key === "ArrowRight" ? (i + 1) % tabs.length : e.key === "ArrowLeft" ? (i - 1 + tabs.length) % tabs.length : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : -1; if (j >= 0) { e.preventDefault(); sel(tabs[j], true); } }); });
  // ① 目录
  function renderDir() {
    var root = $("#d-root").value; save("root", root);
    $("#d-tree").textContent = H.tree(S, root).join("\n");
    $("#d-tab").innerHTML = "<thead><tr><th>文件夹</th><th>放什么（建议值）</th></tr></thead><tbody>" + S.folders.map(function (f) { return "<tr><td>" + esc(f[0]) + "</td><td>" + esc(f[1]) + "</td></tr>"; }).join("") + "</tbody>";
    $("#d-script").textContent = H.script(S, root, $("#d-os").value);
  }
  $("#d-root").value = load("root", "家庭数字资料");
  ["#d-root", "#d-os"].forEach(function (s) { $(s).addEventListener("input", renderDir); });
  $("#d-copy").addEventListener("click", function () { var t = $("#d-script").textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { $("#d-msg").textContent = "已复制 " + S.folders.length + " 行命令"; }, function () { $("#d-msg").textContent = "浏览器不允许自动复制，请手动选中下面的命令"; }); });
  renderDir();
  // ② 命名
  function runName() {
    save("names", $("#n-in").value);
    var rows = $("#n-in").value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean).map(H.checkName);
    var bad = rows.filter(function (r) { return !r.ok; }).length;
    $("#n-sum").textContent = rows.length ? rows.length + " 个文件名，" + (rows.length - bad) + " 个合格，" + bad + " 个要改" : "还没有内容";
    $("#n-tab").innerHTML = rows.length ? "<thead><tr><th>原文件名</th><th>问题</th><th>建议名</th></tr></thead><tbody>" + rows.map(function (r) { return '<tr class="' + (r.ok ? "ok" : "bad") + '"><td>' + esc(r.name) + "</td><td>" + (r.ok ? "合格" : esc(r.issues.join("；"))) + "</td><td><code>" + esc(r.suggest) + "</code></td></tr>"; }).join("") + "</tbody>" : "";
  }
  $("#n-in").value = load("names", "");
  $("#n-run").addEventListener("click", runName); if ($("#n-in").value) runName();
  // ③ 索引
  var idx = load("idx", []), f = $("#i-form");
  f.elements.cat.innerHTML = S.folders.map(function (x) { return "<option>" + esc(x[0]) + "</option>"; }).join("");
  function renderIdx() {
    $("#i-tab").innerHTML = "<thead><tr>" + S.indexFields.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "<th></th></tr></thead><tbody>" + (idx.length ? idx.map(function (r, i) { return "<tr><td>" + esc(r.name) + "</td><td>" + esc(r.cat) + "</td><td>" + esc(r.where) + "</td><td>" + esc(r.tool) + "</td><td>" + esc(r.wish) + "</td><td>" + esc(r.checked) + '</td><td><button type="button" class="lnk" data-del="' + i + '">删除</button></td></tr>'; }).join("") : '<tr><td colspan="7">还没有条目</td></tr>') + "</tbody>";
  }
  f.addEventListener("submit", function (e) {
    e.preventDefault(); var r = {}; ["name", "cat", "where", "tool", "wish", "checked"].forEach(function (k) { r[k] = f.elements[k].value.trim(); });
    var hit = H.scan([r.name, r.where, r.wish].join(" "));
    if (hit.length) { $("#i-msg").textContent = "没有加入：内容里像有" + hit.join("、") + "。索引不记录这类信息。"; $("#i-msg").className = "msg bad"; return; }
    if (!r.name) { $("#i-msg").textContent = "请填资料名称"; return; }
    idx.push(r); save("idx", idx); renderIdx(); f.reset(); f.elements.cat.selectedIndex = 0; $("#i-msg").textContent = "已加入第 " + idx.length + " 条"; $("#i-msg").className = "msg";
  });
  $("#i-tab").addEventListener("click", function (e) { var b = e.target.closest("[data-del]"); if (!b) return; idx.splice(+b.dataset.del, 1); save("idx", idx); renderIdx(); });
  $("#i-csv").addEventListener("click", function () { download("重要资料索引.csv", csv([S.indexFields].concat(idx.map(function (r) { return [r.name, r.cat, r.where, r.tool, r.wish, r.checked]; }))), "text/csv;charset=utf-8"); });
  renderIdx();
  // ④ 备份
  var last = load("last", {});
  $("#b-dates").innerHTML = S.backup.map(function (b) { return "<label>" + b.name + ' <input type="date" data-b="' + b.id + '" value="' + esc(last[b.id] || "") + '"></label>'; }).join("");
  $("#b-today").value = load("today", today());
  function renderBak() {
    document.querySelectorAll("[data-b]").forEach(function (i) { last[i.dataset.b] = i.value; }); save("last", last); save("today", $("#b-today").value);
    var t = $("#b-today").value || today(), res = H.backupDue(S, last, t);
    $("#b-out").innerHTML = res.map(function (r) { var b = S.backup.filter(function (x) { return x.id === r.id; })[0]; return '<li class="st-' + r.state + '" data-id="' + r.id + '"><b>' + r.name + "</b> " + esc(r.text) + "<small>检查：" + esc(b.items.join("；")) + "</small></li>"; }).join("");
    var x = H.rule321(+$("#b-copies").value || 0, +$("#b-media").value || 0, $("#b-off").checked);
    $("#b-321").innerHTML = x.ok ? '<span class="stamp ok">已核对 3-2-1</span>' : '<span class="stamp">未达 3-2-1</span> ' + esc(x.miss.join("；"));
  }
  $("#p-bak").addEventListener("input", renderBak); renderBak();
  // ⑤ 演练
  var dr = load("drill", S.drill.map(function () { return { pass: null, helped: false, min: "" }; }));
  function renderDrill() {
    $("#r-steps").innerHTML = S.drill.map(function (s, i) { var d = dr[i]; return '<li data-i="' + i + '"><p>' + esc(s) + '</p><div class="row"><label><input type="radio" name="dp' + i + '" value="1"' + (d.pass === true ? " checked" : "") + '> 完成</label><label><input type="radio" name="dp' + i + '" value="0"' + (d.pass === false ? " checked" : "") + '> 没完成</label><label><input type="checkbox" data-h="' + i + '"' + (d.helped ? " checked" : "") + '> 需要人提示</label><label>用时（分钟）<input type="number" min="0" data-m="' + i + '" value="' + esc(d.min) + '"></label></div></li>'; }).join("");
    outDrill();
  }
  function outDrill() { var r = H.drill(dr); $("#r-out").innerHTML = '<span class="stamp' + (r.verdict === "家属可独立完成" ? " ok" : "") + '">' + r.verdict + "</span> 完成 " + r.pass + " / " + S.drill.length + " 步，需提示 " + r.helped + " 步，共 " + r.minutes + " 分钟"; save("drill", dr); }
  $("#r-steps").addEventListener("input", function (e) { var t = e.target, li = t.closest("li"), i = +li.dataset.i; if (t.type === "radio") dr[i].pass = t.value === "1"; else if (t.dataset.h) dr[i].helped = t.checked; else if (t.dataset.m) dr[i].min = t.value; outDrill(); });
  $("#r-reset").addEventListener("click", function () { dr = S.drill.map(function () { return { pass: null, helped: false, min: "" }; }); renderDrill(); });
  $("#r-json").addEventListener("click", function () { download("恢复演练记录.json", JSON.stringify({ date: today(), steps: S.drill.map(function (s, i) { return Object.assign({ step: s }, dr[i]); }), result: H.drill(dr) }, null, 1), "application/json"); });
  renderDrill();
  // ⑥ 交接一页纸
  var hf = $("#h-form"), hd = load("hand", {});
  Object.keys(hd).forEach(function (k) { if (hf.elements[k]) hf.elements[k].value = hd[k]; });
  function renderHand() {
    var v = {}; ["from", "to", "index", "media", "pro", "drill"].forEach(function (k) { v[k] = hf.elements[k].value.trim(); }); save("hand", v);
    var hit = H.scan(Object.keys(v).map(function (k) { return v[k]; }).join(" "));
    $("#h-msg").textContent = hit.length ? "请删掉：内容里像有" + hit.join("、") + "。交接单不写这类信息。" : ""; $("#h-msg").className = hit.length ? "msg bad" : "msg";
    $("#h-print").disabled = !!hit.length;
    $("#h-sheet").innerHTML = '<h4>家庭数字资料交接说明</h4><p class="meta">交接人：' + esc(v.from || "＿＿＿") + "　接收人：" + esc(v.to || "＿＿＿") + "　日期：" + today() + "</p><ol><li>资料索引表：" + esc(v.index || "＿＿＿") + "</li><li>备份介质：" + esc(v.media || "＿＿＿") + "</li><li>目录说明：根目录下 00–09 十个文件夹，00 是索引与说明</li><li>账户：本说明不含任何密码；各平台请走官方渠道，如 " + esc(S.official.join("、")) + "（在官网搜索名称）</li><li>继承与授权问题请咨询：" + esc(v.pro || "律师或公证机构") + "</li><li>最近一次恢复演练：" + esc(v.drill || "尚未进行") + "</li></ol><p class=\"meta\">本说明由家属自行保管；整理服务方不保留副本。</p>";
  }
  hf.addEventListener("input", renderHand); $("#h-print").addEventListener("click", function () { window.print(); }); renderHand();
  // 自检
  $("#a-out").innerHTML = H.audit(S).map(function (x) { return '<li data-id="' + x.id + '" class="' + (x.ok ? "ok" : "bad") + '">' + esc(x.text) + "</li>"; }).join("");
  var lt = document.getElementById(load("tab", "t-dir")); if (lt) sel(lt);
})();
