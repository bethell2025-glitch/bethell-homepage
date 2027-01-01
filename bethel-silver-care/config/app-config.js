// 공개 설정값 (비밀번호 같은 비밀은 절대 넣지 마세요)
// apiBase 를 비워 두면, 이 홈페이지가 ○○.계정이름.workers.dev 일 때
// 자동으로 https://bethel-api.계정이름.workers.dev 를 API 서버로 사용해요.
window.APP_CONFIG = { apiBase: 'https://bethel-api.bethell2025.workers.dev' };
(function (c) {
  if (!c.apiBase && /\.workers\.dev$/.test(location.hostname)) {
    c.apiBase = 'https://bethel-api.' + location.hostname.split('.').slice(1).join('.');
  }
})(window.APP_CONFIG);
