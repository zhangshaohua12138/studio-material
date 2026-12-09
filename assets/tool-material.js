/* 小系统 · 会议物料生成器 */
(function(){
  "use strict";

  var SAMPLE = "张建国,区委办公室\n李海涛,区应急管理局\n王丽娟,区应急管理局\n陈志强,区公安分局\n赵明远,区消防救援大队\n刘 洋,区市场监管局\n孙晓红,区住建局\n周文斌,城东街道办事处\n吴秀兰,城西街道办事处\n郑国庆,区交通运输局";

  var $ = function(id){ return document.getElementById(id); };
  var elTitle = $("mTitle"), elOrg = $("mOrg"), elDate = $("mDate"), elPlace = $("mPlace"), elList = $("mList");
  var cardsGrid = $("cardsGrid"), signBody = $("signBody"), badgeGrid = $("badgeGrid");
  var curTab = "cards";

  function esc(s){
    return String(s).replace(/[&<>"']/g, function(c){
      return ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c];
    });
  }

  function parseList(){
    return elList.value.split(/\r?\n/).map(function(line){
      var t = line.trim();
      if (!t) return null;
      var parts = t.split(/[,，\t]+/);
      var name = (parts.shift() || "").replace(/\s+/g, "");
      if (!name) return null;
      return { name: name, org: (parts.join(" ") || "—").trim() };
    }).filter(Boolean);
  }

  /* 伪二维码：确定性图案，仅用于排版效果 */
  function fakeQR(seed){
    var n = 21, cell = 100 / n, h = 2166136261;
    for (var i = 0; i < seed.length; i++){ h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    function rnd(){ h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; }
    var rects = [], x, y;
    function finder(ox, oy){
      rects.push('<rect x="' + ox * cell + '" y="' + oy * cell + '" width="' + 7 * cell + '" height="' + 7 * cell + '" fill="#0b1a26"/>');
      rects.push('<rect x="' + (ox + 1) * cell + '" y="' + (oy + 1) * cell + '" width="' + 5 * cell + '" height="' + 5 * cell + '" fill="#fff"/>');
      rects.push('<rect x="' + (ox + 2) * cell + '" y="' + (oy + 2) * cell + '" width="' + 3 * cell + '" height="' + 3 * cell + '" fill="#0b1a26"/>');
    }
    for (y = 0; y < n; y++){
      for (x = 0; x < n; x++){
        var inFinder = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
        if (inFinder) continue;
        if (rnd() > .52) rects.push('<rect x="' + (x * cell).toFixed(2) + '" y="' + (y * cell).toFixed(2) + '" width="' + cell.toFixed(2) + '" height="' + cell.toFixed(2) + '" fill="#0b1a26"/>');
      }
    }
    finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
    return '<svg class="qr" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#fff"/>' + rects.join("") + '</svg>';
  }

  function render(){
    var people = parseList();
    var title = elTitle.value.trim() || "会议名称未填";
    var org = elOrg.value.trim() || "主办单位未填";
    var date = elDate.value.trim() || "时间未定";
    var place = elPlace.value.trim() || "地点未定";
    var sub = org + " · " + date + " · " + place;

    $("cardsTitle").textContent = title;
    $("cardsSub").textContent = sub;
    $("cardsN").textContent = people.length;
    $("signTitle").textContent = title + " · 签到表";
    $("signSub").textContent = org + " · 时间：" + date + " · 地点：" + place;
    $("signFoot").textContent = "应到 " + people.length + " 人 · 实到 ______ 人";
    $("badgeTitle").textContent = title;
    $("badgeSub").textContent = org + " · " + date + " · " + place;
    $("badgeN").textContent = people.length;
    $("mCount").innerHTML = "共 <b>" + people.length + "</b> 人";

    /* 桌牌 */
    cardsGrid.innerHTML = people.length
      ? people.map(function(p){
          return '<div class="table-card"><span class="fold">对折线</span>' +
                 '<span class="nm">' + esc(p.name) + '</span>' +
                 '<span class="org">' + esc(p.org) + '</span></div>';
        }).join("")
      : '<p class="sub" style="grid-column:1/-1;color:#6b7885">名单为空，先在左侧填人名</p>';

    /* 签到表：不够一页时补空行 */
    var blanks = Math.max(0, 18 - people.length);
    var rows = people.map(function(p, i){
      return '<tr><td class="num">' + (i + 1) + '</td><td>' + esc(p.name) + '</td><td>' + esc(p.org) + '</td><td class="sign"></td></tr>';
    });
    for (var i = 0; i < blanks; i++){
      rows.push('<tr class="empty-row"><td class="num">' + (people.length + i + 1) + '</td><td></td><td></td><td class="sign"></td></tr>');
    }
    signBody.innerHTML = rows.join("");

    /* 参会证 */
    badgeGrid.innerHTML = people.length
      ? people.map(function(p, i){
          var code = "A-" + String(i + 1).padStart(3, "0");
          return '<div class="badge"><span class="cap">参会证</span>' +
                 '<div class="bd-name">' + esc(p.name) + '</div>' +
                 '<div class="bd-org">' + esc(p.org) + '</div>' +
                 fakeQR(p.name + code) +
                 '<div class="bd-code">' + code + ' · 演示码</div></div>';
        }).join("")
      : '<p class="sub" style="grid-column:1/-1;color:#6b7885">名单为空，先在左侧填人名</p>';
  }

  /* 打印：按当前物料设置纸张方向 */
  function setPageOrientation(){
    var st = $("pageStyle");
    if (!st){ st = document.createElement("style"); st.id = "pageStyle"; document.head.appendChild(st); }
    st.textContent = curTab === "cards" ? "@page{size:A4 landscape;margin:10mm}" : "@page{size:A4 portrait;margin:12mm}";
  }

  function switchTab(tab){
    curTab = tab;
    [].slice.call(document.querySelectorAll(".tl-tabs button")).forEach(function(b){
      b.setAttribute("aria-pressed", b.getAttribute("data-tab") === tab ? "true" : "false");
    });
    [["cards","view-cards"],["sign","view-sign"],["badge","view-badge"]].forEach(function(pair){
      $(pair[1]).hidden = pair[0] !== tab;
    });
    setPageOrientation();
  }

  /* 导出签到表 CSV（带 BOM，Excel 直接认） */
  function exportCsv(){
    var people = parseList();
    var title = elTitle.value.trim() || "会议";
    var lines = [
      [title + " 签到表"],
      ["会议时间", elDate.value.trim()],
      ["会议地点", elPlace.value.trim()],
      ["主办单位", elOrg.value.trim()],
      [],
      ["序号", "姓名", "单位", "签名"]
    ];
    people.forEach(function(p, i){ lines.push([i + 1, p.name, p.org, ""]); });
    for (var i = 0; i < 8; i++) lines.push(["", "", "", ""]);
    var csv = lines.map(function(row){
      return row.map(function(c){
        var s = String(c == null ? "" : c);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(",");
    }).join("\r\n");
    var blob = new Blob(["\ufeff" + csv], {type: "text/csv;charset=utf-8"});
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "签到表_" + title.replace(/[\\/:*?"<>|]/g, "") + ".csv";
    document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1200);
  }

  [elTitle, elOrg, elDate, elPlace].forEach(function(el){
    el.addEventListener("input", render);
  });
  elList.addEventListener("input", render);
  [].slice.call(document.querySelectorAll(".tl-tabs button")).forEach(function(b){
    b.addEventListener("click", function(){ switchTab(b.getAttribute("data-tab")); });
  });
  $("mPrint").addEventListener("click", function(){ setPageOrientation(); window.print(); });
  $("mCsv").addEventListener("click", exportCsv);
  $("mReset").addEventListener("click", function(){
    elTitle.value = "全区安全生产工作会议";
    elOrg.value = "XX 区应急管理局";
    elDate.value = "2026-12-18 09:00";
    elPlace.value = "区政务中心 3 号楼报告厅";
    elList.value = SAMPLE;
    render();
  });

  setPageOrientation();
  render();
})();
