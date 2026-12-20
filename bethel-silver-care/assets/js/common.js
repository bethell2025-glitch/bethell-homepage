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
  var slides = document.querySelectorAll('#slider .slide'), dotsBox = document.getElementById('dots'), box = document.getElementById('slider');
  if (!slides.length) return;
  var i = 0, timer, started = false;
  slides.forEach(function (_, n) {
    var d = document.createElement('button');
    d.type = 'button'; d.setAttribute('aria-label', (n + 1) + '번 슬라이드');
    d.addEventListener('click', function () { go(n, n > i ? 1 : -1); });
    dotsBox.appendChild(d);
  });
  function go(n, dir) {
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
    clearInterval(timer); timer = setInterval(function () { go(i + 1, 1); }, 5000);
  }
  document.getElementById('prev').addEventListener('click', function () { go(i - 1, -1); });
  document.getElementById('next').addEventListener('click', function () { go(i + 1, 1); });
  var x0 = null;
  box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
  go(0);
})();

// 공지사항 탭 (전체 / 공지사항 / 가정통신문)
document.querySelectorAll('.tabs').forEach(function (tabs) {
  tabs.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    tabs.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    document.querySelectorAll('[data-item-type]').forEach(function (r) {
      r.hidden = b.dataset.type !== 'all' && r.dataset.itemType !== b.dataset.type;
    });
  });
});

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

// 식단표·월간계획표: 관리자가 마지막으로 올린 PDF/사진을 보여줌 (없으면 기본 안내)
document.querySelectorAll('[data-latest]').forEach(function (box) {
  var view = box.querySelector('.latest__view'), fb = box.querySelector('.latest__fallback');
  fetch(((window.APP_CONFIG || {}).apiBase || '') + '/api/uploads?type=' + encodeURIComponent(box.dataset.latest))
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      var it = d && d.item; if (!it || !it.url) return;
      view.textContent = '';
      var meta = document.createElement('p');
      meta.className = 'note'; meta.style.margin = '0 0 .8rem';
      meta.textContent = '마지막 등록일: ' + new Date(it.uploadedAt).toLocaleDateString('ko-KR');
      view.appendChild(meta);
      if (it.contentType === 'application/pdf') {
        var fr = document.createElement('iframe');
        fr.src = it.url; fr.title = '등록된 PDF'; fr.className = 'latest__pdf';
        var p = document.createElement('p'); p.style.marginTop = '1rem';
        var a = document.createElement('a');
        a.className = 'btn'; a.href = it.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'PDF 크게 보기';
        p.appendChild(a); view.appendChild(fr); view.appendChild(p);
      } else {
        var link = document.createElement('a'); link.href = it.url; link.target = '_blank'; link.rel = 'noopener';
        var im = document.createElement('img'); im.src = it.url; im.alt = '등록된 안내 이미지'; im.className = 'latest__img';
        link.appendChild(im); view.appendChild(link);
      }
      view.hidden = false; if (fb) fb.hidden = true;
    })
    .catch(function () {});
});
