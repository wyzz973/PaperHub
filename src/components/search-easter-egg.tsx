"use client";

import Script from "next/script";

// 将所有彩蛋逻辑打包为一个自执行字符串，通过 <Script> 注入页面
// 这样完全绕过 React effect/hydration 问题

function buildEasterEggScript(query: string): string {
  const q = query.trim().toLowerCase();
  if (!q) return "";

  return `
(function() {
  if (window.__easterEggFired === ${JSON.stringify(q)}) return;
  window.__easterEggFired = ${JSON.stringify(q)};

  // 注入动画 CSS
  if (!document.getElementById("easter-egg-css")) {
    var s = document.createElement("style");
    s.id = "easter-egg-css";
    s.textContent = \`
      @keyframes easterEggFall { 0%{transform:translateY(0) rotate(0)} 100%{transform:translateY(110vh) rotate(720deg)} }
      @keyframes easterEggStamp { 0%{transform:translate(-50%,-50%) rotate(-15deg) scale(3);opacity:0} 100%{transform:translate(-50%,-50%) rotate(-15deg) scale(1);opacity:1} }
      @keyframes easterEggDogWalk { 0%{left:-50px} 50%{left:50vw;transform:scaleX(1)} 51%{transform:scaleX(-1)} 100%{left:calc(100vw + 50px);transform:scaleX(-1)} }
    \`;
    document.head.appendChild(s);
  }

  function showToast(msg) {
    var old = document.getElementById("easter-egg-toast");
    if (old) old.remove();
    var t = document.createElement("div");
    t.id = "easter-egg-toast";
    t.style.cssText = "position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:9999;background:#242424;color:white;font-size:14px;padding:12px 20px;border-radius:8px;max-width:420px;text-align:center;box-shadow:0 4px 12px rgba(0,0,0,0.15);opacity:1;";
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function() { t.style.transition = "opacity 0.3s"; t.style.opacity = "0"; setTimeout(function() { t.remove(); }, 300); }, 6000);
  }

  function fallingItems(items, count, duration) {
    var els = [];
    for (var i = 0; i < count; i++) {
      var el = document.createElement("div");
      el.textContent = items[i % items.length];
      el.style.cssText = "position:fixed;top:-40px;left:" + (Math.random()*100) + "vw;font-size:" + (14+Math.random()*16) + "px;opacity:" + (0.4+Math.random()*0.6) + ";pointer-events:none;z-index:9999;animation:easterEggFall " + (3+Math.random()*4) + "s linear " + (Math.random()*2) + "s forwards;";
      document.body.appendChild(el);
      els.push(el);
    }
    setTimeout(function() { els.forEach(function(e) { e.remove(); }); }, (duration+1)*1000);
  }

  var q = ${JSON.stringify(q)};

  // P=NP
  if (/^p\\s*=\\s*np$/i.test(q)) {
    showToast("\\ud83c\\udfc6 恭喜你解决了千禧年难题！奖金：$1,000,000（请联系 Clay Mathematics Institute 领取）");
  }
  // 秃头/脱发
  else if (/秃头|脱发|掉头发/.test(q)) {
    fallingItems(["\\ud83d\\udc87","\\ud83d\\udc87\\u200d\\u2642\\ufe0f","\\ud83d\\udc87\\u200d\\u2640\\ufe0f","\\u3030\\ufe0f","\\ud83e\\uddd1\\u200d\\ud83e\\uddb2"], 30, 7);
  }
  // 延毕
  else if (/延毕|延期毕业/.test(q)) {
    var bar = document.createElement("div");
    bar.style.cssText = "position:fixed;top:0;left:0;right:0;height:4px;background:#e5e7eb;z-index:9999;pointer-events:none;";
    var fill = document.createElement("div");
    fill.style.cssText = "height:100%;background:linear-gradient(90deg,#3b82f6,#8b5cf6);width:0%;transition:width 3s ease-out;";
    bar.appendChild(fill);
    var label = document.createElement("div");
    label.style.cssText = "position:fixed;top:8px;left:50%;transform:translateX(-50%);font-size:12px;color:#6b7280;z-index:9999;pointer-events:none;background:white;padding:2px 8px;border-radius:4px;box-shadow:0 1px 3px rgba(0,0,0,0.1);";
    document.body.appendChild(bar); document.body.appendChild(label);
    var cycle = 0;
    function animateBar() {
      fill.style.transition = "width 3s ease-out"; fill.style.width = "99%";
      label.textContent = "毕业进度：加载中...";
      setTimeout(function() {
        label.textContent = "毕业进度：99%（永远差那1%）";
        setTimeout(function() {
          cycle++;
          if (cycle < 3) { fill.style.transition = "none"; fill.style.width = "0%"; label.textContent = "重新计算中..."; setTimeout(animateBar, 500); }
        }, 2000);
      }, 3000);
    }
    animateBar();
    setTimeout(function() { bar.remove(); label.remove(); }, 18000);
  }
  // 导师
  else if (q === "导师" || q === "老师" || q === "advisor") {
    var stamp = document.createElement("div");
    stamp.textContent = "需 要 修 改";
    stamp.style.cssText = "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-15deg);font-size:48px;font-weight:bold;color:rgba(220,38,38,0.3);border:4px solid rgba(220,38,38,0.3);padding:12px 24px;border-radius:8px;z-index:9999;pointer-events:none;animation:easterEggStamp 0.3s ease-out;";
    document.body.appendChild(stamp);
    setTimeout(function() { stamp.remove(); }, 4000);
  }
  // 科研狗
  else if (/科研狗/.test(q)) {
    var dog = document.createElement("div");
    dog.textContent = "\\ud83d\\udc15";
    dog.style.cssText = "position:fixed;bottom:20px;left:-50px;font-size:32px;z-index:9999;pointer-events:none;animation:easterEggDogWalk 6s linear forwards;";
    document.body.appendChild(dog);
    setTimeout(function() { dog.remove(); }, 7000);
  }
  // coffee
  else if (/^coffee$|^咖啡$/.test(q)) {
    showToast("\\u2615 咖啡是科研的第一生产力！建议来一杯再继续搜索");
  }
  // 42
  else if (q === "42") {
    showToast("\\ud83c\\udf0c The Answer to Life, the Universe and Everything \\u2014 Douglas Adams");
  }
  // LaTeX
  else if (/^latex$/i.test(q)) {
    showToast("\\ud83c\\udfa8 LaTeX 的反面是... Comic Sans！");
    document.body.style.fontFamily = '"Comic Sans MS","Comic Sans",cursive';
    setTimeout(function() { document.body.style.fontFamily = ""; }, 4000);
  }
  // 改需求
  else if (/改需求|需求变更/.test(q)) {
    showToast("\\ud83d\\udd04 需求又变了！论文们都在瑟瑟发抖...");
    var cards = document.querySelectorAll("[data-paper-card]");
    if (cards.length > 0) {
      var shuffles = 0;
      var iv = setInterval(function() {
        cards.forEach(function(c) {
          c.style.transition = "transform 0.3s ease";
          c.style.transform = "translateX("+(Math.random()-0.5)*20+"px) rotate("+(Math.random()-0.5)*4+"deg)";
        });
        if (++shuffles >= 6) { clearInterval(iv); cards.forEach(function(c) { c.style.transform = ""; }); }
      }, 400);
    }
  }
  // 996
  else if (q === "996") {
    var ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;z-index:9998;pointer-events:none;background:rgba(0,0,0,0);transition:background 3s ease;";
    var cl = document.createElement("div");
    cl.textContent = "\\ud83d\\udd58 21:00";
    cl.style.cssText = "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);font-size:48px;color:white;z-index:9999;pointer-events:none;opacity:0;transition:opacity 2s ease 1s;";
    document.body.appendChild(ov); document.body.appendChild(cl);
    requestAnimationFrame(function() { ov.style.background = "rgba(0,0,0,0.6)"; cl.style.opacity = "1"; });
    setTimeout(function() { ov.style.background = "rgba(0,0,0,0)"; cl.style.opacity = "0"; setTimeout(function() { ov.remove(); cl.remove(); }, 2000); }, 5000);
  }
})();
`;
}

export function SearchEasterEgg({
  children,
  query,
}: {
  children: React.ReactNode;
  query?: string;
}) {
  return (
    <div>
      {children}
      {query && (
        <Script
          id="easter-egg-trigger"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: buildEasterEggScript(query) }}
        />
      )}
    </div>
  );
}
