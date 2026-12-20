// 모든 페이지 공통: 맨 위 배너 + 메뉴 + 맨 아래 푸터를 자동으로 그려줍니다.
// 메뉴를 고치고 싶으면 아래 MENU 만 수정하면 모든 페이지에 한 번에 적용돼요.
(function () {
  var body = document.body, root = body.dataset.root || '';
  var MENU = [
    ['about.html', '벧엘소개'], ['service.html', '서비스안내'], ['volunteer.html', '봉사·후원안내'],
    ['notice.html', '알림마당'], ['family/index.html', '보호자열람게시판']
  ];
  var key = function (h) { return h.replace('/index.html', '').replace('.html', ''); };
  var links = MENU.map(function (m) { return '<a href="' + root + m[0] + '" data-key="' + key(m[0]) + '">' + m[1] + '</a>'; }).join('');

  var banner = `
  <header class="banner">
    <nav class="topnav" aria-label="상단 메뉴">
      <a href="${root}index.html">HOME</a>
      <a href="${root}admin/index.html">관리자</a>
      <span class="topnav__divider" aria-hidden="true"></span>
      <div class="size-btns" role="group" aria-label="글자 크기">
        <button type="button" data-size="small" aria-pressed="false">작게</button>
        <button type="button" data-size="normal" aria-pressed="true">보통</button>
        <button type="button" data-size="large" aria-pressed="false">크게</button>
      </div>
    </nav>
    <svg class="deco deco--left" viewBox="0 0 200 236" aria-hidden="true">
      <path d="M0 88 Q90 100 190 58" fill="none" stroke="#8a6a55" stroke-width="6" stroke-linecap="round"/>
      <circle cx="47" cy="88" r="20" fill="#f0b3c4"/><circle cx="100" cy="94" r="24" fill="#eaa0b4"/><circle cx="155" cy="70" r="17" fill="#f6c9d6"/>
      <circle cx="57" cy="168" r="26" fill="#f3d6b5"/><circle cx="131" cy="175" r="24" fill="#f3d6b5"/>
      <g fill="none" stroke="#7a5a45" stroke-width="3" stroke-linecap="round"><path d="M48 164 q4 -4 8 0"/><path d="M50 174 q4 3 8 0"/><path d="M124 170 q4 -4 8 0"/><path d="M126 180 q4 3 8 0"/></g>
      <ellipse cx="58" cy="236" rx="36" ry="22" fill="#8fb5c4" opacity=".85"/><ellipse cx="130" cy="238" rx="30" ry="20" fill="#e3a5a8" opacity=".85"/>
    </svg>
    <div class="banner__text">
      <p class="banner__sub"><span class="pink">♥</span> 희망과 <em class="pink">사랑</em>을 나누는 곳! <span class="pink">♥</span></p>
      <h1 class="banner__title">오늘도 어르신 곁에서 <em class="pink">정성</em>을 다합니다</h1>
    </div>
    <svg class="deco deco--right" viewBox="0 0 200 236" aria-hidden="true">
      <circle cx="43" cy="160" r="27" fill="#f3d6b5"/><circle cx="116" cy="172" r="24" fill="#f3d6b5"/>
      <circle cx="139" cy="87" r="14" fill="#f8d3df"/><circle cx="164" cy="118" r="12" fill="#f8d3df"/>
      <ellipse cx="44" cy="236" rx="38" ry="28" fill="#b5ab55" opacity=".85"/><ellipse cx="115" cy="238" rx="28" ry="22" fill="#8fb3bd" opacity=".85"/>
    </svg>
  </header>
  <header class="site-header">
    <div class="container"><div class="site-header__row">
      <a class="logo" href="${root}index.html">
        <img src="${root}assets/images/logo-mark.png" alt="벧엘실버요양원 로고">
        <span><small>포천시 내촌면 노인요양시설</small><strong>벧엘실버요양원</strong></span>
      </a>
      <nav class="gnb" aria-label="주 메뉴">${links}</nav>
      <button class="menu-btn" id="menuBtn" type="button" aria-label="메뉴 열기" aria-expanded="false">☰</button>
    </div></div>
    <nav class="mobile-menu" id="mobileMenu" aria-label="모바일 메뉴"><a href="${root}index.html" data-key="index">홈</a>${links}
      <div class="mobile-size"><span>글자 크기</span><div class="size-btns" role="group" aria-label="글자 크기"><button type="button" data-size="small" aria-pressed="false">작게</button><button type="button" data-size="normal" aria-pressed="true">보통</button><button type="button" data-size="large" aria-pressed="false">크게</button></div></div></nav>
  </header>`;

  var footer = `
  <footer class="site-footer"><div class="container footer-row">
    <img class="footer-logo" src="${root}assets/images/logo-mark.png" alt="벧엘실버요양원 로고">
    <div><strong>벧엘실버요양원</strong>
    <a class="addr" href="https://map.kakao.com/link/search/%EA%B2%BD%EA%B8%B0%EB%8F%84%20%ED%8F%AC%EC%B2%9C%EC%8B%9C%20%EB%82%B4%EC%B4%8C%EB%A9%B4%20%EA%B8%88%EA%B0%95%EB%A1%9C3029%EB%B2%88%EA%B8%B8%203" target="_blank" rel="noopener">경기도 포천시 내촌면 금강로3029번길 3</a><br>대표전화 <a href="tel:1660-4382">1660-4382</a> · 팩스 031-534-4382<br>이메일 <a href="mailto:bethell2025@gmail.com">bethell2025@gmail.com</a></div>
  </div></footer>`;

  body.insertAdjacentHTML('afterbegin', banner);
  body.insertAdjacentHTML('beforeend', footer);

  // 지금 보고 있는 페이지 메뉴 표시
  window.markNav = function () {
    document.querySelectorAll('.gnb a, .mobile-menu a').forEach(function (a) {
      if (a.dataset.key === body.dataset.page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  };
  window.markNav();
})();
