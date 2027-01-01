// 관리자 화면: 보호자 관리 (보호자마다 다른 비밀번호)
(function () {
  var API = (window.APP_CONFIG || {}).apiBase || '';
  var $ = function (s) { return document.querySelector(s); };
  var token = function () { try { return sessionStorage.getItem('adminToken') || ''; } catch (e) { return ''; } };
  var list = $('#guardianList'), msg = $('#guardianMsg'), count = $('#guardianCount');
  if (!list) return;

  function req(method, path, body) {
    var opt = { method: method, headers: { Authorization: 'Bearer ' + token() } };
    if (body) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
    return fetch(API + path, opt).then(function (r) {
      if (r.status === 401) throw new Error('로그인이 만료됐어요. 다시 로그인해 주세요.');
      if (r.status === 409) throw new Error('다른 보호자와 같은 비밀번호예요. 다른 비밀번호를 정해 주세요.');
      if (r.status === 400) throw new Error('이름과 비밀번호(4~40자)를 확인해 주세요.');
      if (!r.ok) throw new Error('실패했어요. 잠시 뒤 다시 시도해 주세요.');
      return r.json().catch(function () { return {}; });
    });
  }
  function fail(e) { msg.textContent = e instanceof TypeError ? '서버에 연결할 수 없어요.' : e.message; }

  function load() {
    if (!token()) { msg.textContent = '먼저 로그인해 주세요.'; return; }
    req('GET', '/api/guardians').then(function (d) {
      var items = d.items || [];
      list.textContent = '';
      count.textContent = '등록된 보호자 ' + items.length + '명';
      items.forEach(function (g, i) {
        var li = document.createElement('li');
        var t = document.createElement('span');
        t.textContent = (i + 1) + '. ' + g.name + ' · 등록 ' + new Date(g.createdAt).toLocaleDateString('ko-KR');
        var pw = document.createElement('button');
        pw.type = 'button'; pw.className = 'btn btn--sm'; pw.textContent = '비밀번호 바꾸기';
        pw.addEventListener('click', function () {
          var v = prompt(g.name + ' 님의 새 비밀번호를 입력해 주세요 (4~40자)');
          if (v) req('POST', '/api/guardians', { op: 'pw', id: g.id, password: v }).then(function () { msg.textContent = g.name + ' 님의 비밀번호를 바꿨어요.'; }).catch(fail);
        });
        var del = document.createElement('button');
        del.type = 'button'; del.className = 'btn btn--danger btn--sm'; del.textContent = '삭제';
        del.addEventListener('click', function () {
          if (!confirm(g.name + ' 님을 삭제할까요? 삭제하면 바로 들어갈 수 없어요.')) return;
          req('DELETE', '/api/guardians?id=' + encodeURIComponent(g.id)).then(function () { msg.textContent = g.name + ' 님을 삭제했어요.'; load(); }).catch(fail);
        });
        li.append(t, ' ', pw, ' ', del);
        list.appendChild(li);
      });
    }).catch(fail);
  }

  $('#guardianForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target; msg.textContent = '';
    req('POST', '/api/guardians', { op: 'add', name: f.name.value, password: f.password.value })
      .then(function () { f.reset(); msg.textContent = '보호자를 등록했어요.'; load(); })
      .catch(fail);
  });
  $('#guardianRefresh').addEventListener('click', load);
  var tab = document.querySelector('[data-target="a-guardian"]');
  if (tab) tab.addEventListener('click', load);
})();
