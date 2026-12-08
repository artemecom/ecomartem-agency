/* Счётчик посадочных ecomartem.com (09.12.2026): заход, метка src, прокрутка, разделы, видео, клики, время на странице.
   События идут пачками на /api/t (свой домен) -> сервер ecom-engine, таблица landing_events.
   Ссылки на @ecomartem_bot получают id посетителя (start=gid_<id>), чтобы склеить страницу с ботом. */
(function () {
  try {
    var page = (location.pathname.replace(/\/+$/, "").split("/").pop() || "home").slice(0, 32);
    var store = {
      get: function (k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } },
      set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
    };
    var vid = store.get("eca_vid");
    if (!vid) { vid = Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4); store.set("eca_vid", vid); }
    var q = new URLSearchParams(location.search);
    var src = (q.get("src") || q.get("utm_source") || "").slice(0, 80);
    var first = store.get("eca_src");
    if (!first && src) { first = src; store.set("eca_src", src); }
    var ua = navigator.userAgent;
    var app = /Instagram/i.test(ua) ? "ig" : /Telegram/i.test(ua) ? "tg" : /FBAN|FBAV|FB_IAB/.test(ua) ? "fb"
      : /TikTok|musical_ly|Bytedance/i.test(ua) ? "tt" : /YaBrowser|YaApp/i.test(ua) ? "ya" : "web";
    var mob = /Mobi|Android|iPhone|iPad/i.test(ua) ? 1 : 0;
    var t0 = Date.now(), Q = [], seen = {};

    function ev(name, data) {
      Q.push({ e: name, d: data === undefined ? null : data, t: Math.round((Date.now() - t0) / 1000) });
      if (Q.length >= 25) flush();
    }
    function flush() {
      if (!Q.length) return;
      var body = JSON.stringify({ v: vid, p: page, s: src, fs: first, a: app, m: mob, r: (document.referrer || "").slice(0, 200), ev: Q.splice(0, 60) });
      try { if (navigator.sendBeacon && navigator.sendBeacon("/api/t", new Blob([body], { type: "text/plain" }))) return; } catch (e) {}
      try { fetch("/api/t", { method: "POST", body: body, keepalive: true, headers: { "Content-Type": "text/plain" } }); } catch (e) {}
    }

    ev("view");

    // прокрутка
    var marks = [25, 50, 75, 90];
    function onScroll() {
      var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
      if (max <= 0) return;
      var pct = Math.round(((window.pageYOffset || h.scrollTop) / max) * 100);
      for (var i = 0; i < marks.length; i++) {
        if (pct >= marks[i] && !seen["s" + marks[i]]) { seen["s" + marks[i]] = 1; ev("scroll", marks[i]); }
      }
    }
    addEventListener("scroll", onScroll, { passive: true });

    // разделы страницы (id у section/div/h2): засчитываем, когда верх раздела дошёл до верхних 60% экрана
    function secOf(el) {
      while (el && el !== document.body) {
        if (el.id && /^(SECTION|DIV|ARTICLE|H2)$/.test(el.tagName)) return el.id;
        el = el.parentElement;
      }
      return "";
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (x) {
          if (x.isIntersecting && !seen["sec" + x.target.id]) { seen["sec" + x.target.id] = 1; ev("sec", x.target.id); io.unobserve(x.target); }
        });
      }, { rootMargin: "0px 0px -40% 0px", threshold: 0 });
      document.querySelectorAll("section[id], div[id], article[id], h2[id]").forEach(function (el) { io.observe(el); });
    }

    // ссылки в бота: id посетителя в start, чтобы склеить страницу с цепочкой в Telegram
    document.querySelectorAll('a[href*="t.me/ecomartem_bot?start="]').forEach(function (a) {
      a.href = a.href.replace(/start=([a-z]+)(?:_[a-z0-9]+)?/i, "start=$1_" + vid);
    });

    // клики по ссылкам и кнопкам
    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a,button") : null;
      if (!a) return;
      var href = (a.getAttribute("href") || "").replace(/^https?:\/\//, "").replace(/start=([a-z]+)_[a-z0-9]+/i, "start=$1").slice(0, 120);
      ev("click", { h: href, x: (a.textContent || "").replace(/\s+/g, " ").trim().slice(0, 50), sec: secOf(a) });
      if (/t\.me|youtu|instagram/.test(href)) flush();
    }, true);

    // видео YouTube: старт и сколько досмотрели (1, 3, 5, 10, 14, 20 минут, до конца)
    var frames = Array.prototype.slice.call(document.querySelectorAll('iframe[src*="youtube"]'));
    frames.forEach(function (f, i) {
      if (!/enablejsapi=1/.test(f.src)) f.src = f.src + (f.src.indexOf("?") > -1 ? "&" : "?") + "enablejsapi=1&origin=" + encodeURIComponent(location.origin);
      if (!f.id) f.id = "yt" + i;
    });
    addEventListener("blur", function () {   // тап по видео внутри iframe (на случай, если YouTube API не загрузится)
      setTimeout(function () {
        var el = document.activeElement;
        if (el && el.tagName === "IFRAME" && /youtube/.test(el.src)) ev("vsl_tap", (el.src.match(/embed\/([\w-]+)/) || [])[1] || "");
      }, 0);
    });
    if (frames.length) {
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        if (prev) try { prev(); } catch (e) {}
        frames.forEach(function (f) {
          var id = (f.src.match(/embed\/([\w-]+)/) || [])[1] || f.id, timer = null, done = {};
          var marksV = [60, 180, 300, 600, 840, 1200];
          var p = new YT.Player(f.id, {
            events: {
              onStateChange: function (s) {
                if (s.data === 1) {
                  if (!done.play) { done.play = 1; ev("vsl_play", id); }
                  clearInterval(timer);
                  timer = setInterval(function () {
                    var c = 0; try { c = p.getCurrentTime(); } catch (e) {}
                    marksV.forEach(function (m) { if (c >= m && !done[m]) { done[m] = 1; ev("vsl_min", { v: id, m: Math.round(m / 60) }); } });
                  }, 5000);
                } else {
                  clearInterval(timer);
                  if (s.data === 0 && !done.end) { done.end = 1; ev("vsl_end", id); }
                }
              }
            }
          });
        });
      };
      var tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(tag);
    }

    // время на странице (только когда вкладка видна) и отправка при уходе
    var shown = document.visibilityState === "visible" ? Date.now() : 0, total = 0;
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") {
        if (shown) { total += Date.now() - shown; shown = 0; }
        ev("time", Math.round(total / 1000));
        flush();
      } else { shown = Date.now(); }
    });
    addEventListener("pagehide", function () {
      if (shown) { total += Date.now() - shown; shown = Date.now(); }
      ev("time", Math.round(total / 1000));
      flush();
    });
    setInterval(flush, 8000);
  } catch (e) {}
})();
