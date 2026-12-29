// 모든 페이지 공통: 맨 위 배너 + 메뉴 + 맨 아래 푸터를 자동으로 그려줍니다.
// 메뉴를 고치고 싶으면 아래 MENU 만 수정하면 모든 페이지에 한 번에 적용돼요.
(function () {
  var body = document.body, root = body.dataset.root || '';
  var MENU = [ // t=이름, h=누르면 가는 곳, k=이 메뉴로 표시할 페이지들, sub=마우스를 올리면 나오는 메뉴
    { t: '벧엘소개', h: 'about.html?tab=greeting', k: 'about', sub: [['인사말', 'about.html?tab=greeting'], ['요양원소개', 'about.html?tab=intro'], ['조직도', 'about.html?tab=org'], ['찾아오는길', 'about.html?tab=way']] },
    { t: '서비스안내', h: 'service.html', k: 'service,admission,program,meal', sub: [['입소안내', 'admission.html'], ['주요사업', 'service.html'], ['월간계획', 'program.html'], ['월간식단안내', 'meal.html']] },
    { t: '봉사·후원안내', h: 'volunteer.html?tab=volunteer', k: 'volunteer', sub: [['자원봉사안내', 'volunteer.html?tab=volunteer'], ['후원안내', 'volunteer.html?tab=donate']] },
    { t: '알림마당', h: 'notice.html?tab=activity', k: 'notice,gallery', sub: [['공지사항', 'notice.html?tab=notice'], ['가정통신문', 'notice.html?tab=letter'], ['활동소식', 'notice.html?tab=activity']] },
    { t: '보호자열람게시판', h: 'family/index.html', k: 'family', sub: [] }
  ];
  var lnk = function (h, t, extra) { return '<a href="' + root + h + '"' + (extra || '') + '>' + t + '</a>'; };
  var gnbHtml = MENU.map(function (m) {
    return '<div class="gnb__item">' + lnk(m.h, m.t, ' data-keys="' + m.k + '"' + (m.sub.length ? ' aria-haspopup="true"' : '')) +
      (m.sub.length ? '<ul class="gnb__sub">' + m.sub.map(function (x) { return '<li>' + lnk(x[1], x[0]) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
  }).join('');
  var mmHtml = MENU.map(function (m) {
    return '<div class="mm-group">' + lnk(m.h, m.t, ' class="mm-top" data-keys="' + m.k + '"') +
      (m.sub.length ? '<div class="mm-sub">' + m.sub.map(function (x) { return lnk(x[1], x[0]); }).join('') + '</div>' : '') + '</div>';
  }).join('');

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
      <nav class="gnb" aria-label="주 메뉴">${gnbHtml}</nav>
      <div class="hdr-actions"><button class="search-btn" id="searchBtn" type="button" aria-label="검색">🔍<span class="search-btn__t">검색</span></button><button class="menu-btn" id="menuBtn" type="button" aria-label="메뉴 열기" aria-expanded="false">☰</button></div>
    </div></div>
    <nav class="mobile-menu" id="mobileMenu" aria-label="모바일 메뉴"><a href="${root}index.html" data-keys="index">홈</a>${mmHtml}
      <div class="mobile-size"><span>글자 크기</span><div class="size-btns" role="group" aria-label="글자 크기"><button type="button" data-size="small" aria-pressed="false">작게</button><button type="button" data-size="normal" aria-pressed="true">보통</button><button type="button" data-size="large" aria-pressed="false">크게</button></div></div></nav>
  </header>`;

  var footer = `
  <footer class="site-footer"><div class="container footer-row">
    <img class="footer-logo" src="${root}assets/images/logo-mark.png" alt="벧엘실버요양원 로고">
    <div><strong>벧엘실버요양원</strong>
    <a class="addr" href="https://map.kakao.com/link/search/%EA%B2%BD%EA%B8%B0%EB%8F%84%20%ED%8F%AC%EC%B2%9C%EC%8B%9C%20%EB%82%B4%EC%B4%8C%EB%A9%B4%20%EA%B8%88%EA%B0%95%EB%A1%9C3029%EB%B2%88%EA%B8%B8%203" target="_blank" rel="noopener">경기도 포천시 내촌면 금강로3029번길 3</a><br>대표전화 <a href="tel:1660-4382">1660-4382</a> · 팩스 031-534-4382<br>이메일 <a href="mailto:bethell2025@gmail.com">bethell2025@gmail.com</a></div>
  </div></footer>`;

  body.insertAdjacentHTML('afterbegin', banner);
  var searchBox = `
  <div class="search" id="searchBox" hidden role="dialog" aria-label="홈페이지 검색">
    <div class="search__panel">
      <form id="searchForm" role="search"><input id="searchInput" type="search" placeholder="검색어 입력 (예: 입소, 식단, 전화)" autocomplete="off" aria-label="검색어"><button class="btn" type="submit">검색</button><button class="search__x" id="searchClose" type="button" aria-label="닫기">✕</button></form>
      <p class="note" id="searchNote">찾고 싶은 말을 입력해 보세요.</p>
      <ul class="search__list" id="searchList"></ul>
    </div>
  </div>`;
  body.insertAdjacentHTML('beforeend', footer + searchBox);

  // 지금 보고 있는 페이지 메뉴 표시
  window.markNav = function () {
    document.querySelectorAll('[data-keys]').forEach(function (a) {
      if (a.dataset.keys.split(',').indexOf(body.dataset.page) > -1) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  };
  window.markNav();
})();
