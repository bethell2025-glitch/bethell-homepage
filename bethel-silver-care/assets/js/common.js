// 글자 크기 버튼 (작게 / 보통 / 크게)
(function () {
  var root = document.documentElement;
  var buttons = document.querySelectorAll('.size-btns button');

  function apply(size) {
    root.setAttribute('data-size', size);
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.size === size ? 'true' : 'false');
    });
    try { localStorage.setItem('fontSize', size); } catch (e) {}
  }

  var saved = 'normal';
  try { saved = localStorage.getItem('fontSize') || 'normal'; } catch (e) {}
  apply(saved);

  buttons.forEach(function (b) {
    b.addEventListener('click', function () { apply(b.dataset.size); });
  });
})();

// 모바일 메뉴 열고 닫기
(function () {
  var btn = document.getElementById('menuBtn'), menu = document.getElementById('mobileMenu');
  if (!btn || !menu) return;
  btn.addEventListener('click', function () {
    var open = menu.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? '✕' : '☰';
  });
})();

// 첫 화면 슬라이드 (옆으로 밀리는 효과, 5초마다 자동, 화살표·점·손가락 밀기로 이동)
(function () {
  var box = document.getElementById('slider'), dotsBox = document.getElementById('dots');
  if (!box) return;
  var slides = [], i = 0, timer, started = false;
  function go(n, dir) {
    if (!slides.length) return;
    n = (n + slides.length) % slides.length; dir = dir || 1;
    var cur = slides[i], nxt = slides[n];
    if (started && cur !== nxt) {
      slides.forEach(function (s) { if (s !== cur && s !== nxt) s.classList.remove('is-active', 'is-out-left', 'is-out-right'); });
      nxt.classList.add('no-anim', dir > 0 ? 'is-out-right' : 'is-out-left'); // 대기 위치(오른쪽 또는 왼쪽 밖)
      void nxt.offsetWidth;
      nxt.classList.remove('no-anim', 'is-out-right', 'is-out-left'); nxt.classList.add('is-active');
      cur.classList.remove('is-active'); cur.classList.add(dir > 0 ? 'is-out-left' : 'is-out-right');
      setTimeout(function () { cur.classList.remove('is-out-left', 'is-out-right'); }, 700);
    } else { nxt.classList.add('is-active'); }
    started = true; i = n;
    dotsBox.querySelectorAll('button').forEach(function (d, k) { d.classList.toggle('is-active', k === i); });
    clearInterval(timer); if (slides.length > 1) timer = setInterval(function () { go(i + 1, 1); }, 5000);
  }
  function init() { // 슬라이드 개수가 바뀔 때마다 다시 준비
    slides = box.querySelectorAll('.slide'); dotsBox.textContent = ''; i = 0; started = false; clearInterval(timer);
    slides.forEach(function (_, n) {
      var d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', (n + 1) + '번 슬라이드');
      d.addEventListener('click', function () { go(n, n > i ? 1 : -1); }); dotsBox.appendChild(d);
    });
    var many = slides.length > 1; // 사진이 1장이면 화살표·점 숨김
    box.querySelectorAll('.arrow').forEach(function (a) { a.hidden = !many; }); dotsBox.hidden = !many;
    go(0);
  }
  document.getElementById('prev').addEventListener('click', function () { go(i - 1, -1); });
  document.getElementById('next').addEventListener('click', function () { go(i + 1, 1); });
  var x0 = null;
  box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
  window.initSlider = init; init();
})();

// 관리자가 올린 슬라이드 사진이 있으면 기본 슬라이드 대신 보여주기
(function () {
  var box = document.getElementById('slider'); if (!box) return;
  var API = (window.APP_CONFIG || {}).apiBase || '';
  fetch(API + '/api/data?name=slides').then(function (r) { return r.ok ? r.json() : {}; }).then(function (d) {
    var items = d.items || []; if (!items.length) return;
    box.querySelectorAll('.slide').forEach(function (s) { s.remove(); });
    var anchor = box.querySelector('.arrow--prev');
    items.forEach(function (s) {
      var el = document.createElement(s.link ? 'a' : 'div'); el.className = 'slide' + (s.title || s.sub ? '' : ' slide--plain');
      if (s.link) { // 누르면 지정한 페이지로 이동
        el.href = s.link; el.setAttribute('aria-label', s.title || '자세히 보기');
        if (/^https:/.test(s.link)) { el.target = '_blank'; el.rel = 'noopener'; }
      }
      el.style.setProperty('--photo', 'url("' + API + '/api/img?k=' + encodeURIComponent(s.key) + '") center / cover no-repeat');
      if (s.title) { var h = document.createElement('h2'); h.textContent = s.title; el.appendChild(h); }
      if (s.sub) { var p = document.createElement('p'); p.textContent = s.sub; el.appendChild(p); }
      if (s.link) { var go = document.createElement('span'); go.className = 'slide__go'; go.textContent = '자세히 보기 ›'; el.appendChild(go); }
      box.insertBefore(el, anchor);
    });
    if (window.initSlider) window.initSlider();
  }).catch(function () {});
})();

// 공지사항 탭 (전체 / 공지사항 / 가정통신문)
document.querySelectorAll('.tabs').forEach(function (tabs) {
  tabs.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    tabs.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    window.applyNoticeFilter();
  });
});
window.applyNoticeFilter = function () { // 눌린 분류에 맞는 글만 보이게 (글이 늦게 도착해도 다시 적용)
  var b = document.querySelector('.tabs button[aria-pressed="true"]'); if (!b) return;
  var posts = document.querySelectorAll('details.post'), any = false;
  posts.forEach(function (r) { r.hidden = b.dataset.type !== 'all' && r.dataset.itemType !== b.dataset.type; if (!r.hidden) any = true; });
  var e = document.getElementById('postEmpty'); if (e) e.hidden = !posts.length || any;
};

// 상담 신청 폼 (서버 연결 전에는 접수되지 않으므로 솔직하게 안내)
document.querySelectorAll('form[data-demo]').forEach(function (f) {
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    f.querySelector('.form-msg').innerHTML = '온라인 접수는 서버 연결 후 열립니다. 지금은 <a href="tel:1660-4382">1660-4382</a> 로 전화해 주세요.';
  });
});

// 벧엘소개 안쪽 탭 (인사말 / 요양원소개 / 설립목적 / 조직도 / 찾아오는길)
document.querySelectorAll('.subtabs').forEach(function (bar) {
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var page = bar.closest('main') || document;
    bar.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    page.querySelectorAll('[data-panel]').forEach(function (p) { p.hidden = p.dataset.panel !== b.dataset.target; });
  });
});

// ===== 파일 잠금: 올린 사진·PDF의 오른쪽 클릭, 끌어 저장, 길게 눌러 저장을 막아요 =====
var LOCKED = '.latest__view, .gallery__list, .post, .popup, .lightbox, .box__photo, .pv__img, .tile--photo';
['contextmenu', 'dragstart'].forEach(function (type) {
  document.addEventListener(type, function (e) {
    var t = e.target.nodeType === 1 ? e.target : e.target.parentElement;
    if (t && t.closest(LOCKED)) e.preventDefault();
  });
});

// PDF는 내려받기 버튼이 없도록 한 쪽씩 그림으로 그려서 보여줘요
function showPdf(url, box) {
  var CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/', DATA = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/';
  var fail = function () { box.textContent = '파일을 보여주지 못했어요. 새로고침하거나 1660-4382로 문의해 주세요.'; };
  box.textContent = '불러오는 중입니다…';
  var start = function () {
    var lib = window.pdfjsLib;
    lib.GlobalWorkerOptions.workerSrc = CDN + 'pdf.worker.min.js';
    lib.getDocument({ url: url, cMapUrl: DATA + 'cmaps/', cMapPacked: true, standardFontDataUrl: DATA + 'standard_fonts/', isEvalSupported: false }).promise.then(function (doc) {
      box.textContent = '';
      var chain = Promise.resolve();
      for (var n = 1; n <= Math.min(doc.numPages, 20); n++) (function (n) {
        chain = chain.then(function () { return doc.getPage(n); }).then(function (page) {
          var view = page.getViewport({ scale: 1800 / page.getViewport({ scale: 1 }).width });
          var cv = document.createElement('canvas'); cv.width = view.width; cv.height = view.height; cv.className = 'latest__page';
          box.appendChild(cv);
          return page.render({ canvasContext: cv.getContext('2d'), viewport: view }).promise;
        });
      })(n);
      return chain;
    }).catch(fail);
  };
  if (window.pdfjsLib) return start();
  var sc = document.createElement('script'); sc.src = CDN + 'pdf.min.js'; sc.onload = start; sc.onerror = fail; document.head.appendChild(sc);
}

// 식단표·월간계획표: 관리자가 마지막으로 올린 PDF/사진을 보여줌 (없으면 기본 안내)
document.querySelectorAll('[data-latest]').forEach(function (box) {
  var view = box.querySelector('.latest__view'), fb = box.querySelector('.latest__fallback');
  fetch(((window.APP_CONFIG || {}).apiBase || '') + '/api/uploads?type=' + encodeURIComponent(box.dataset.latest))
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      var it = d && d.item; if (!it || !it.url) return;
      var day = function (x) { return new Date(x.uploadedAt).toLocaleDateString('ko-KR'); };
      var screen = view, list = null;
      if (box.dataset.latest === 'meal' || box.dataset.latest === 'program') { // 식단표·계획표는 올린 날짜 목록에서 골라 볼 수 있어요
        view.textContent = '';
        list = document.createElement('ul'); list.className = 'meal-list';
        screen = document.createElement('div');
        var word = box.dataset.latest === 'meal' ? '식단표' : '계획표';
        var h = document.createElement('h2'); h.textContent = word + ' 목록';
        view.append(h, list, screen);
        (d.items && d.items.length ? d.items : [d.item]).forEach(function (x, i) {
          var li = document.createElement('li'), btn = document.createElement('button');
          btn.type = 'button'; btn.textContent = day(x) + ' 등록 ' + word + (i === 0 ? ' (최신)' : '');
          btn.setAttribute('aria-pressed', i === 0);
          btn.onclick = function () {
            list.querySelectorAll('button').forEach(function (o) { o.setAttribute('aria-pressed', o === btn); });
            draw(x);
          };
          li.appendChild(btn); list.appendChild(li);
        });
      }
      draw(it);
      view.hidden = false; if (fb) fb.hidden = true;
      function draw(it) {
        screen.textContent = '';
        var meta = document.createElement('p');
        meta.className = 'note'; meta.style.margin = '0 0 .8rem';
        meta.textContent = (list ? '등록일: ' : '마지막 등록일: ') + day(it);
        if (box.dataset.latest !== 'admission' && box.dataset.latest !== 'greeting') screen.appendChild(meta);
        if (it.contentType === 'application/pdf') {
          var pages = document.createElement('div'); pages.className = 'latest__pages'; screen.appendChild(pages);
          view.hidden = false;
          showPdf(it.url, pages);
        } else {
          var im = document.createElement('img'); im.src = it.url; im.alt = '등록된 안내 이미지'; im.className = 'latest__img';
          screen.appendChild(im);
        }
      }
    })
    .catch(function () {});
});

// 지도 선택 (구글지도 / 카카오맵 / 네이버지도)
document.querySelectorAll('.maptabs').forEach(function (bar) {
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var box = bar.closest('.map-picker');
    bar.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    box.querySelectorAll('[data-map-panel]').forEach(function (p) { p.hidden = p.dataset.mapPanel !== b.dataset.map; });
  });
});

// ===== 알림마당 글 / 갤러리 / 팝업 : 관리자가 올린 내용 보여주기 =====
(function () {
  var API = (window.APP_CONFIG || {}).apiBase || '';
  var CAT = { notice: '공지', letter: '가정통신문', activity: '활동소식' };
  var img = function (k) { return API + '/api/img?k=' + encodeURIComponent(k); };
  var day = function (d) { return new Date(d).toLocaleDateString('ko-KR'); };
  var get = function (n) { return fetch(API + '/api/data?name=' + n).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); };
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function zoom(src) { // 사진 크게 보기
    var o = mk('div', 'lightbox'), i = mk('img'); i.src = src; i.alt = ''; o.appendChild(i);
    o.addEventListener('click', function () { o.remove(); }); document.body.appendChild(o);
  }

  document.querySelectorAll('[data-posts]').forEach(function (box) {
    get('posts').then(function (d) {
      var items = d.items || []; if (!items.length) return;
      box.textContent = '';
      items.forEach(function (p) {
        var det = mk('details', 'post'), sum = mk('summary'); det.dataset.itemType = p.cat; det.id = 'post-' + p.id;
        sum.append(mk('span', 'post__tag', CAT[p.cat] || ''), mk('span', 'post__title', p.title), mk('time', '', day(p.createdAt)));
        if (p.html) { // 서식이 있는 글 (한 번 더 안전하게 걸러서 보여줘요)
          var hd = mk('div', 'post__html'); hd.appendChild(window.cleanHtml(p.html, { live: true }));
          hd.querySelectorAll('img').forEach(function (im) { im.loading = 'lazy'; im.onclick = function () { zoom(im.src); }; });
          det.append(sum, hd);
        } else if (p.blocks && p.blocks.length) { // 글과 사진이 올린 순서 그대로
          var bd = mk('div', 'post__blocks');
          p.blocks.forEach(function (b) {
            if (b.t === 'img') {
              var f = mk('figure', 'post__fig'), im = mk('img', 'post__img'); im.src = img(b.key); im.alt = b.cap || ''; im.loading = 'lazy'; im.onclick = function () { zoom(img(b.key)); };
              f.appendChild(im); if (b.cap) f.appendChild(mk('figcaption', '', b.cap)); bd.appendChild(f);
            } else bd.appendChild(mk('p', 'post__p', b.text));
          });
          det.append(sum, bd);
        } else { // 예전 방식으로 올린 글
          det.append(sum, mk('div', 'post__body', p.body));
          (p.images || []).forEach(function (k) { var im = mk('img', 'post__img'); im.src = img(k); im.alt = ''; im.loading = 'lazy'; im.onclick = function () { zoom(img(k)); }; det.appendChild(im); });
        }
        box.appendChild(det);
      });
      if (window.applyNoticeFilter) window.applyNoticeFilter();
      try { // 주소에 post=글번호 가 있으면 그 글을 바로 펼쳐서 보여주기
        var want = new URLSearchParams(location.search).get('post'), tg = want && document.getElementById('post-' + want);
        if (tg) {
          var tb = document.querySelector('.tabs button[data-type="' + tg.dataset.itemType + '"]'); if (tb) tb.click();
          tg.open = true; tg.classList.add('post--target'); tg.scrollIntoView({ block: 'start' });
        }
      } catch (e) {}
    });
  });
  document.querySelectorAll('[data-posts-home]').forEach(function (ul) { // 첫 화면 알림마당: 최신글 미리보기
    get('posts').then(function (d) {
      var items = (d.items || []).slice(0, 4); if (!items.length) return;
      ul.textContent = '';
      items.forEach(function (p) {
        var li = mk('li', 'pv'), a = mk('a', 'pv__a'), txt = mk('span', 'pv__txt'), head = mk('span', 'pv__head');
        a.href = 'notice.html?tab=' + p.cat + '&post=' + encodeURIComponent(p.id);
        head.append(mk('span', 'post__tag', CAT[p.cat] || ''), mk('time', '', day(p.createdAt)));
        txt.append(head, mk('strong', 'pv__title', p.title), mk('span', 'pv__body', (p.body || '').replace(/\s+/g, ' ').slice(0, 90)));
        a.appendChild(txt);
        if (p.images && p.images[0]) { var im = mk('img', 'pv__img'); im.src = img(p.images[0]); im.alt = ''; im.loading = 'lazy'; a.appendChild(im); }
        li.appendChild(a); ul.appendChild(li);
      });
    });
  });
  document.querySelectorAll('[data-gallery]').forEach(function (box) {
    var list = box.querySelector('.gallery__list'), fb = box.querySelector('.gallery__fallback');
    get('gallery').then(function (d) {
      var items = (d.items || []).slice(); if (!items.length) return;
      items.sort(function (x, y) { return x.createdAt < y.createdAt ? -1 : 1; }); // 올라간 순서대로
      var PER = window.matchMedia('(max-width: 760px)').matches ? 12 : 25; // 컴퓨터 5장x5줄, 휴대폰 3장x4줄
      var page = 0, pages = Math.ceil(items.length / PER);
      var info = mk('p', 'gallery__info'), more = mk('button', 'btn gallery__more', '다음 ' + PER + '장 보기'); more.type = 'button';
      function draw() { // 한 화면씩 배열
        list.textContent = '';
        items.slice(page * PER, page * PER + PER).forEach(function (g) {
          var f = mk('figure'), im = mk('img'); im.src = img(g.key); im.alt = g.caption || ''; im.loading = 'lazy'; im.onclick = function () { zoom(img(g.key)); };
          f.appendChild(im); if (g.caption) f.appendChild(mk('figcaption', '', g.caption)); list.appendChild(f);
        });
        info.textContent = (page + 1) + ' / ' + pages + ' 쪽';
      }
      draw();
      if (pages > 1) {
        more.onclick = function () { page = (page + 1) % pages; draw(); };
        box.appendChild(info); box.appendChild(more);
      }
      if (fb) fb.hidden = true;
    });
  });
  document.querySelectorAll('[data-gallery-home]').forEach(function (box) {
    get('gallery').then(function (d) {
      var items = (d.items || []).slice();
      for (var i = items.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = items[i]; items[i] = items[j]; items[j] = t; } // 매번 무작위
      items = items.slice(0, 9); if (!items.length) return;
      box.classList.add('tiles--grid3'); // 메인 사진 3 x 3
      box.textContent = '';
      items.forEach(function (g) { var t = mk('a', 'tile tile--photo'); t.href = 'gallery.html'; t.style.backgroundImage = 'url("' + img(g.key) + '")'; t.setAttribute('aria-label', g.caption || '갤러리 사진'); box.appendChild(t); });
    });
  });

  // 첫 화면 팝업 (여러 개를 차례로, 팝업마다 오늘 하루 보지 않기)
  if (document.body.dataset.page === 'index') get('popups').then(function (d) {
    var cfg = d.item || {}, today = new Date().toLocaleDateString('sv'), now = new Date();
    var queue = (cfg.items || []).filter(function (p) { return p.enabled && (p.title || p.body || p.image) && !(p.until && new Date(p.until + 'T23:59:59') < now); })
      .sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; }).slice(0, cfg.max || 1)
      .filter(function (p) { try { return localStorage.getItem('popupHide:' + p.id + p.createdAt) !== today; } catch (e) { return true; } });
    (function next() {
      var p = queue.shift(); if (!p) return;
      var ov = mk('div', 'popup'), box = mk('div', 'popup__box popup__box--' + (p.size || 'm')); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', p.title || '안내');
      var pbody = mk('div', 'popup__body'); box.appendChild(pbody); // 내용만 스크롤, 아래 버튼은 항상 보이게
      if (p.image) { var im = mk('img', 'popup__img'); im.src = img(p.image); im.alt = ''; pbody.appendChild(im); }
      if (p.title) pbody.appendChild(mk('h2', 'popup__title', p.title));
      if (p.body) pbody.appendChild(mk('p', 'popup__text', p.body));
      var bar = mk('div', 'popup__bar'), hide = mk('button', '', '오늘 하루 보지 않기'), close = mk('button', 'popup__close', queue.length ? '다음' : '닫기');
      hide.type = close.type = 'button';
      hide.onclick = function () { try { localStorage.setItem('popupHide:' + p.id + p.createdAt, today); } catch (e) {} ov.remove(); next(); };
      close.onclick = function () { ov.remove(); next(); };
      bar.append(hide, close); box.appendChild(bar); ov.appendChild(box); document.body.appendChild(ov); close.focus();
    })();
  });
})();

// ===== 벧엘소개: 관리자가 고친 인사말·요양원소개 보여주기 (비어 있으면 처음 내용 그대로) =====
(function () {
  if (!document.querySelector('[data-about]')) return;
  var API = (window.APP_CONFIG || {}).apiBase || '';
  var one = function (k) { return document.querySelector('[data-about="' + k + '"]'); };
  function cell(td, label, text) { // 전화·메일·주소는 자동으로 눌러지게
    var a = null;
    if (label === '주소') { a = document.createElement('a'); a.className = 'addr'; a.href = 'https://map.kakao.com/link/search/' + encodeURIComponent(text); a.target = '_blank'; a.rel = 'noopener'; }
    else if (/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(text)) { a = document.createElement('a'); a.href = 'mailto:' + text; }
    else if (label !== '팩스' && /^(\d{2,4}-\d{3,4}-\d{4}|\d{4}-\d{4})$/.test(text)) { a = document.createElement('a'); a.href = 'tel:' + text; }
    if (a) { a.textContent = text; td.appendChild(a); } else td.textContent = text;
  }
  function table(box, text, stack) { // "항목 | 내용" 줄들을 표로
    var rows = text.split('\n').map(function (l) { var i = l.indexOf('|'); return i < 0 ? null : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }).filter(function (r) { return r && r[0] && r[1]; });
    if (!rows.length || !box) return;
    var wrap = document.createElement('div'), t = document.createElement('table'); wrap.className = 'table-wrap'; t.className = 'table' + (stack ? ' table--stack' : '');
    rows.forEach(function (r) { var tr = t.insertRow(), th = document.createElement('th'), td = tr.insertCell(); th.textContent = r[0]; tr.insertBefore(th, td); cell(td, r[0], r[1]); });
    wrap.appendChild(t); box.textContent = ''; box.appendChild(wrap);
  }
  function hide(box) { if (!box) return; box.hidden = true; var h = box.previousElementSibling; if (h && h.tagName === 'H2') h.hidden = true; }
  function cards(box, items) { // 카드 3개 (사진이 있으면 이모지 대신 사진)
    if (!box) return; box.textContent = ''; var EM = ['\ud83c\udfe1', '\ud83d\udc9a', '\ud83c\udf3f'];
    items.forEach(function (c, i) {
      if (!c.title && !c.text && !c.image) return;
      var b = document.createElement('div'); b.className = 'box';
      if (c.image) { var im = document.createElement('img'); im.className = 'box__photo'; im.src = API + '/api/img?k=' + encodeURIComponent(c.image); im.alt = c.title || ''; im.loading = 'lazy'; b.appendChild(im); }
      else { var sp = document.createElement('span'); sp.className = 'ico'; sp.setAttribute('aria-hidden', 'true'); sp.textContent = EM[i] || '\u2728'; b.appendChild(sp); }
      var h = document.createElement('h3'), p = document.createElement('p'); h.textContent = c.title || ''; p.textContent = c.text || ''; b.append(h, p); box.appendChild(b);
    });
  }
  fetch(API + '/api/data?name=about').then(function (r) { return r.ok ? r.json() : {}; }).then(function (d) {
    var a = d.item || {};
    if (a.gquote && one('quote')) one('quote').textContent = '\u201c' + a.gquote + '\u201d';
    if (a.gbody && one('gbody')) one('gbody').textContent = a.gbody;
    if (a.gsign && one('sign')) one('sign').textContent = a.gsign;
    if (a.intro && one('introtext')) { one('introtext').textContent = a.intro; one('introtext').hidden = false; }
    if (a.overview) table(one('overview'), a.overview, true);
    if (a.floors) table(one('floors'), a.floors, false);
    if (a.hideOverview) hide(one('overview'));
    if (a.hideFloors) hide(one('floors'));
    if (a.cards && a.cards.length) cards(one('cards'), a.cards);
  }).catch(function () {});
})();

// ===== 입소안내: 관리자가 고친 글 보여주기 (비어 있으면 처음 내용) =====
(function () {
  var box = function (k) { return document.querySelector('[data-apply="' + k + '"]'); };
  if (!box('steps')) return;
  var API = (window.APP_CONFIG || {}).apiBase || '', IC = ['\ud83d\udcde', '\ud83c\udfe0', '\ud83d\udccb', '\u270d\ufe0f', '\ud83c\udfe1', '\u2728'];
  var lines = function (t) { return String(t || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean); };
  function list(el, items) { if (!el || !items.length) return; el.textContent = ''; items.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; el.appendChild(li); }); }
  fetch(API + '/api/data?name=apply').then(function (r) { return r.ok ? r.json() : {}; }).then(function (d) {
    var a = d.item || {};
    list(box('target'), lines(a.target)); list(box('docs'), lines(a.docs));
    var rows = lines(a.steps).map(function (l) { var i = l.indexOf('|'); return i < 0 ? [l, ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; });
    if (!rows.length) return;
    var ol = box('steps'); ol.textContent = '';
    rows.forEach(function (r, n) {
      var li = document.createElement('li'); li.className = 'apply-step';
      var num = document.createElement('span'); num.className = 'apply-step__n'; num.textContent = n + 1;
      var ico = document.createElement('span'); ico.className = 'apply-step__ico'; ico.setAttribute('aria-hidden', 'true'); ico.textContent = IC[n % IC.length];
      var st = document.createElement('strong'); st.textContent = r[0]; var sp = document.createElement('span'); sp.textContent = r[1];
      li.append(num, ico, st, sp); ol.appendChild(li);
    });
  }).catch(function () {});
})();

// ===== 주소의 ?tab=○○ 로 해당 탭을 바로 열기 (예: about.html?tab=org) =====
window.selectTab = function () {
  var t = window.__tab; window.__tab = '';
  if (t === undefined) { try { t = new URLSearchParams(location.search).get('tab') || ''; } catch (e) { t = ''; } }
  if (!t) return;
  var b = document.querySelector('.subtabs button[data-target="' + t + '"]') || document.querySelector('.tabs button[data-type="' + t + '"]');
  if (b) b.click();
};
window.selectTab();

// ===== 홈페이지 검색 (페이지 글 + 관리자가 올린 공지·소식·소개글) =====
(function () {
  var box = document.getElementById('searchBox'); if (!box) return;
  var API = (window.APP_CONFIG || {}).apiBase || '', root = document.body.dataset.root || '';
  var input = document.getElementById('searchInput'), list = document.getElementById('searchList'), note = document.getElementById('searchNote');
  var CAT = { notice: '공지사항', letter: '가정통신문', activity: '활동소식' }, entries = null;
  var get = function (n) { return fetch(API + '/api/data?name=' + n).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); };
  function loadStatic() {
    return new Promise(function (res) {
      if (window.SEARCH_INDEX) return res();
      var s = document.createElement('script'); s.src = root + 'assets/js/search-index.js'; s.onload = res; s.onerror = res; document.head.appendChild(s);
    });
  }
  function load() { // 처음 검색할 때 한 번만 모아 둠
    if (entries) return entries;
    entries = Promise.all([loadStatic(), get('posts'), get('about'), get('apply')]).then(function (r) {
      var over = [], a = r[2].item || {}, p = r[3].item || {};
      var g = [a.gquote, a.gbody, a.gsign].filter(Boolean).join(' ');
      if (g) over.push({ t: '벧엘소개 · 인사말', u: 'about.html?tab=greeting', x: g });
      var i = [a.intro, a.overview, a.floors, (a.cards || []).map(function (c) { return c.title + ' ' + c.text; }).join(' ')].filter(Boolean).join(' ');
      if (i) over.push({ t: '벧엘소개 · 요양원소개', u: 'about.html?tab=intro', x: i });
      var ap = [p.target, p.steps, p.docs].filter(Boolean).join(' ');
      if (ap) over.push({ t: '서비스안내 · 입소안내', u: 'admission.html', x: ap });
      var posts = (r[1].items || []).map(function (x) { return { t: '[' + (CAT[x.cat] || '글') + '] ' + x.title, u: 'notice.html?tab=' + x.cat + '&post=' + encodeURIComponent(x.id), x: x.body }; });
      return (window.SEARCH_INDEX || []).filter(function (e) { return !over.some(function (o) { return o.u === e.u; }); }).concat(over, posts);
    });
    return entries;
  }
  var esc = function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  function mark(text, terms) { // 찾은 말에 형광펜
    var f = document.createDocumentFragment(), re = new RegExp('(' + terms.map(esc).join('|') + ')', 'gi');
    text.split(re).forEach(function (part, n) { if (n % 2) { var m = document.createElement('mark'); m.textContent = part; f.appendChild(m); } else if (part) f.appendChild(document.createTextNode(part)); });
    return f;
  }
  function run() {
    var q = input.value.trim(); list.textContent = '';
    if (!q) { note.textContent = '찾고 싶은 말을 입력해 보세요.'; return; }
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    load().then(function (all) {
      var hits = all.map(function (e) {
        var T = e.t.toLowerCase(), X = (e.x || '').toLowerCase(), sc = 0;
        if (!terms.every(function (w) { return T.indexOf(w) > -1 || X.indexOf(w) > -1; })) return null;
        terms.forEach(function (w) { if (T.indexOf(w) > -1) sc += 5; var i = -1, c = 0; while ((i = X.indexOf(w, i + 1)) > -1 && c < 5) c++; sc += c; });
        return { e: e, sc: sc, X: X };
      }).filter(Boolean).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 20);
      note.textContent = hits.length ? '“' + q + '” 검색 결과 ' + hits.length + '건' : '“' + q + '”에 대한 결과가 없어요. 다른 말로 찾아보세요.';
      hits.forEach(function (h) {
        var li = document.createElement('li'), a = document.createElement('a'), t = document.createElement('strong'), s = document.createElement('span');
        a.href = root + h.e.u; t.appendChild(mark(h.e.t, terms));
        var x = h.e.x || '', k = Math.min.apply(null, terms.map(function (w) { var i = h.X.indexOf(w); return i < 0 ? 1e9 : i; })), st = k > 1e8 ? 0 : Math.max(0, k - 30);
        s.appendChild(mark((st ? '… ' : '') + x.slice(st, st + 110) + (x.length > st + 110 ? ' …' : ''), terms));
        a.append(t, s); li.appendChild(a); list.appendChild(li);
      });
    });
  }
  function open() { box.hidden = false; input.focus(); load(); }
  function close() { box.hidden = true; }
  document.getElementById('searchBtn').addEventListener('click', open);
  document.getElementById('searchClose').addEventListener('click', close);
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  list.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  document.getElementById('searchForm').addEventListener('submit', function (e) { e.preventDefault(); run(); });
  var timer; input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 200); });
})();

// ===== 서식 있는 글을 안전하게 걸러 주는 함수 (허용한 태그·꾸밈만 남기고 나머지는 버려요) =====
window.cleanHtml = function (html, opt) {
  opt = opt || {};
  var API = (window.APP_CONFIG || {}).apiBase || '', IMGK = /^img\/\d{13}-[a-z0-9]{4}\.(jpg|png|webp)$/;
  var OK = { p: 1, div: 1, br: 1, strong: 1, em: 1, u: 1, s: 1, span: 1, h2: 1, h3: 1, ul: 1, ol: 1, li: 1, blockquote: 1, hr: 1, a: 1, img: 1, figure: 1, figcaption: 1, sub: 1, sup: 1 };
  var MAP = { b: 'strong', i: 'em', strike: 's', h1: 'h2', h4: 'h3', h5: 'h3', h6: 'h3', font: 'span' };
  var DROP = /^(script|style|iframe|object|embed|textarea|title|head|svg|math|template|noscript|select|button|form|link|meta)$/;
  var FS = { 1: '.8rem', 2: '.9rem', 3: '1rem', 4: '1.15rem', 5: '1.4rem', 6: '1.8rem', 7: '2.4rem' };
  var PROPS = { color: /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]{3,20})$/i, 'font-size': /^\d{1,3}(\.\d+)?(px|rem|em|%)$/, 'text-align': /^(left|center|right|justify)$/, 'font-weight': /^(normal|bold|[1-9]00)$/, 'font-style': /^(normal|italic)$/, 'text-decoration': /^(none|underline|line-through)( (underline|line-through))?$/ };
  var style = function (s) { return String(s || '').split(';').map(function (d) { var i = d.indexOf(':'); if (i < 0) return ''; var k = d.slice(0, i).trim().toLowerCase(), v = d.slice(i + 1).trim(); return PROPS[k] && PROPS[k].test(v) ? k + ':' + v : ''; }).filter(Boolean).join(';'); };
  var frag = document.createDocumentFragment(), doc = new DOMParser().parseFromString(html || '', 'text/html');
  (function walk(src, dst) {
    src.childNodes.forEach(function (c) {
      if (c.nodeType === 3) { dst.appendChild(document.createTextNode(c.nodeValue)); return; }
      if (c.nodeType !== 1) return;
      var n = c.tagName.toLowerCase(); if (DROP.test(n)) return;
      var t = MAP[n] || n;
      if (!OK[t]) { walk(c, dst); return; }
      if (t === 'img') {
        var k = c.getAttribute('data-key') || '', im = null;
        if (IMGK.test(k)) { im = document.createElement('img'); im.setAttribute('data-key', k); if (opt.live) im.src = API + '/api/img?k=' + encodeURIComponent(k); im.alt = (c.getAttribute('alt') || '').slice(0, 200); }
        else if (opt.paste) { var u = c.getAttribute('src') || ''; if (/^(data:image\/|https?:)/i.test(u)) { im = document.createElement('img'); im.setAttribute('data-pending', '1'); im.setAttribute('data-pending-src', u); } }
        if (im) dst.appendChild(im);
        return;
      }
      var el = document.createElement(t);
      if (t === 'a') { var h = (c.getAttribute('href') || '').trim(); if (/^(https?:\/\/|mailto:|tel:)[^\s"'<>]+$/i.test(h) || /^[a-z0-9_\/-]+\.html(\?[\w=&%-]*)?$/i.test(h)) { el.setAttribute('href', h); if (/^https?:/i.test(h)) { el.target = '_blank'; el.rel = 'noopener'; } } }
      var st = style(c.getAttribute('style'));
      if (n === 'font') { var fz = FS[c.getAttribute('size')]; if (fz) st = 'font-size:' + fz + ';' + st; var fc = c.getAttribute('color') || ''; if (/^(#[0-9a-f]{3,8}|[a-z]{3,20})$/i.test(fc)) st = 'color:' + fc + ';' + st; }
      if (st && t !== 'br' && t !== 'hr') el.setAttribute('style', st);
      if (t !== 'br' && t !== 'hr') walk(c, el);
      dst.appendChild(el);
    });
  })(doc.body, frag);
  return frag;
};
