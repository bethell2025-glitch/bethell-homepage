// 관리자 화면: 식단·계획표 / 공지·소식 / 갤러리 / 팝업 관리
(function () {
  var API = (window.APP_CONFIG || {}).apiBase || '';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var CAT = { notice: '공지사항', letter: '가정통신문', activity: '활동소식', family: '보호자 게시판' };
  var ERR = { 401: '로그인이 만료됐어요. 다시 로그인해 주세요.', 413: '파일이 너무 커요.', 415: 'PDF 또는 JPG·PNG·WEBP 사진만 올릴 수 있어요.', 500: '서버 설정이 아직 끝나지 않았어요.' };
  var token = function () { try { return sessionStorage.getItem('adminToken') || ''; } catch (e) { return ''; } };
  var setToken = function (t) { try { if (t) sessionStorage.setItem('adminToken', t); else sessionStorage.removeItem('adminToken'); } catch (e) {} };
  function call(path, opt) {
    opt = opt || {}; opt.headers = Object.assign({ Authorization: 'Bearer ' + token() }, opt.headers || {});
    return fetch(API + path, opt).then(function (r) {
      if (r.status === 401) { setToken(''); showApp(false); }
      if (!r.ok) throw new Error(ERR[r.status] || '실패했어요. 잠시 뒤 다시 시도해 주세요.');
      return r.json().catch(function () { return {}; });
    });
  }
  function ready(msg) { if (token()) return true; msg.textContent = '먼저 로그인해 주세요.'; return false; }
  function bad(msg) { return function (e) { msg.textContent = e instanceof TypeError ? '서버에 연결할 수 없어요. (미리보기 화면에서는 동작하지 않아요)' : e.message; }; }
  function json(body) { return { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }; }
  function upImg(file) {
    if (file.size > 8 * 1024 * 1024) return Promise.reject(new Error('사진 한 장은 8MB 이하로 올려 주세요.'));
    var fd = new FormData(); fd.append('file', file);
    return call('/api/img', { method: 'POST', body: fd }).then(function (r) { return r.key; });
  }
  function upAll(files) { // 사진 여러 장을 차례로 올림
    var keys = [];
    return Array.from(files).reduce(function (p, f) { return p.then(function () { return upImg(f).then(function (k) { keys.push(k); }); }); }, Promise.resolve()).then(function () { return keys; });
  }
  function load(name) { return fetch(API + '/api/data?name=' + name).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); }
  var editHook = null; // 글 수정 화면으로 불러오는 함수 (아래 글쓰기 부분에서 연결)
  function row(parent, label, thumb, onDel, onEdit) {
    var l = document.createElement('li');
    if (thumb) { var im = document.createElement('img'); im.src = API + '/api/img?k=' + encodeURIComponent(thumb); im.alt = ''; l.appendChild(im); }
    var s = document.createElement('span'); s.textContent = label;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn--danger btn--sm'; b.textContent = '삭제';
    b.onclick = function () { if (confirm('정말 삭제할까요? 되돌릴 수 없어요.')) onDel(); };
    if (onEdit) { var e = document.createElement('button'); e.type = 'button'; e.className = 'btn btn--sm'; e.textContent = '수정'; e.onclick = onEdit; l.append(s, e, b); } else l.append(s, b);
    parent.appendChild(l);
  }
  function del(name, id, then) {
    var m = $('#adminMsg'); if (!ready(m)) return; m.textContent = '삭제 중…';
    call('/api/data?name=' + name + '&id=' + encodeURIComponent(id), { method: 'DELETE' }).then(function () { m.textContent = '삭제했어요.'; then(); }).catch(bad(m));
  }
  function showPosts() {
    var ul = $('#postList'); if (!ul) return;
    Promise.all([load('posts'), load('family')]).then(function (r) {
      var all = (r[0].items || []).concat((r[1].items || []).map(function (p) { return Object.assign({}, p, { cat: 'family', fam: true }); }));
      all.sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; });
      ul.textContent = ''; all.forEach(function (p) {
        row(ul, '[' + (CAT[p.cat] || '') + '] ' + p.title + ' · ' + new Date(p.createdAt).toLocaleDateString('ko-KR'), p.images && p.images[0], function () { del(p.fam ? 'family' : 'posts', p.id, showPosts); }, function () { if (editHook) editHook(p); });
      });
      if (!ul.children.length) ul.innerHTML = '<li><span>등록된 글이 없어요.</span></li>';
    });
  }
  function showGallery() {
    var ul = $('#galleryList'); if (!ul) return;
    load('gallery').then(function (d) {
      ul.textContent = ''; (d.items || []).forEach(function (g) { row(ul, g.caption || '(설명 없음)', g.key, function () { del('gallery', g.id, showGallery); }); });
      if (!ul.children.length) ul.innerHTML = '<li><span>등록된 사진이 없어요.</span></li>';
    });
  }

  // 식단표·월간계획표 올리기 / 삭제
  document.querySelectorAll('form[data-upload]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var msg = $('.form-msg', f), file = f.elements['file'].files[0];
      if (!ready(msg)) return;
      if (!file) { msg.textContent = '올릴 파일을 선택해 주세요.'; return; }
      if (file.size > 10 * 1024 * 1024) { msg.textContent = '파일이 너무 커요. 10MB 이하로 올려 주세요.'; return; }
      var fd = new FormData(); fd.append('type', f.dataset.upload); fd.append('file', file); msg.textContent = '올리는 중입니다…';
      call('/api/uploads', { method: 'POST', body: fd }).then(function () { msg.textContent = '올렸어요! 홈페이지에서 확인해 보세요.'; f.reset(); showFiles(f.dataset.upload); }).catch(bad(msg));
    });
  });
  // 올린 식단표·계획표 목록: 바꾸기(수정) / 삭제
  function showFiles(type) {
    var ul = $('[data-files="' + type + '"]'); if (!ul) return;
    var msg = $('.form-msg', ul.closest('form'));
    fetch((((window.APP_CONFIG || {}).apiBase) || '') + '/api/uploads?type=' + type, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      ul.textContent = '';
      (d.items || []).forEach(function (x) {
        var li = document.createElement('li'), name = document.createElement('span');
        var pdf = x.contentType === 'application/pdf';
        name.textContent = new Date(x.uploadedAt).toLocaleDateString('ko-KR') + ' 등록 (' + (pdf ? 'PDF' : '사진') + ')';
        if (!pdf) { var im = document.createElement('img'); im.src = x.url; im.alt = ''; li.appendChild(im); }
        var pick = document.createElement('input'); pick.type = 'file'; pick.accept = 'application/pdf,image/jpeg,image/png,image/webp'; pick.hidden = true;
        var edit = document.createElement('button'); edit.type = 'button'; edit.className = 'btn'; edit.textContent = '바꾸기';
        edit.onclick = function () { if (ready(msg)) pick.click(); };
        pick.onchange = function () {
          var file = pick.files[0]; if (!file) return;
          if (file.size > 10 * 1024 * 1024) { msg.textContent = '파일이 너무 커요. 10MB 이하로 올려 주세요.'; return; }
          var fd = new FormData(); fd.append('type', type); fd.append('replace', x.key); fd.append('file', file); msg.textContent = '바꾸는 중입니다…';
          call('/api/uploads', { method: 'POST', body: fd }).then(function () { msg.textContent = '바꿨어요.'; showFiles(type); }).catch(bad(msg));
        };
        var del = document.createElement('button'); del.type = 'button'; del.className = 'btn btn--danger'; del.textContent = '삭제';
        del.onclick = function () {
          if (!ready(msg) || !confirm(name.textContent + ' 파일을 삭제할까요?')) return;
          call('/api/uploads?file=' + x.key, { method: 'DELETE' }).then(function () { msg.textContent = '삭제했어요.'; showFiles(type); }).catch(bad(msg));
        };
        li.append(name, edit, del, pick); ul.appendChild(li);
      });
      if (!ul.children.length) ul.textContent = '올린 파일이 없어요.';
    }).catch(function () { ul.textContent = '목록을 불러오지 못했어요.'; });
  }
  showFiles('meal'); showFiles('program');
  document.querySelectorAll('[data-del-upload]').forEach(function (b) {
    b.addEventListener('click', function () {
      var msg = $('.form-msg', b.closest('form')); if (!ready(msg)) return;
      if (!confirm('현재 올린 파일을 삭제하고 기본 안내로 되돌릴까요?')) return;
      call('/api/uploads?type=' + b.dataset.delUpload, { method: 'DELETE' }).then(function () { msg.textContent = '삭제했어요. 이제 기본 안내가 보여요.'; }).catch(bad(msg));
    });
  });

  // 글 올리기: 글·사진·꾸밈을 한 칸에서 (붙여넣기 · 사진 넣기 · 끌어놓기 · 꾸미기 도구 · HTML 소스)
  var pf = $('#postForm'), ed = $('#postEditor'), srcBox = $('#postSource'), editId = null, srcMode = false, savedRange = null;
  if (pf && ed) {
    var warn = function (t) { $('.form-msg', pf).textContent = t; };
    var esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
    var topBlock = function () { // 지금 커서가 있는 줄(맨 바깥 상자)
      var s = window.getSelection(), n = s && s.rangeCount ? s.anchorNode : null;
      if (!n || n === ed || !ed.contains(n)) return null;
      while (n.parentNode !== ed) n = n.parentNode;
      return n;
    };
    document.addEventListener('selectionchange', function () { var s = window.getSelection(); if (s.rangeCount && ed.contains(s.anchorNode)) savedRange = s.getRangeAt(0).cloneRange(); });
    var upload = function (f, blob) {
      f.dataset.state = 'uploading';
      return upImg(blob).then(function (k) { f.dataset.key = k; f.dataset.state = 'done'; })
        .catch(function (e) { f.remove(); warn(e instanceof TypeError ? '서버에 연결할 수 없어요.' : e.message); });
    };
    var toBlob = function (u) { // 붙여넣은 사진 주소에서 사진 파일 얻기 (다른 사이트 사진은 막혀 있을 수 있어요)
      if (!/^(data:|https?:)/.test(u)) return Promise.reject(new Error('x'));
      return fetch(u).then(function (r) { if (!r.ok) throw new Error('x'); return r.blob(); });
    };
    var adopt = function (im, scope) { // 붙여넣은 사진 → 사진 상자(figure)로 만들고 자동으로 올리기
      var file = im._file, url = im.getAttribute('data-pending-src') || '', f = im.closest('figure'), c;
      if (!f) {
        f = document.createElement('figure'); c = document.createElement('figcaption');
        var host = im.closest('p,div,li,h2,h3,blockquote'), alone = host && !host.textContent.trim() && host.querySelectorAll('img').length === 1;
        if (host && alone) host.replaceWith(f); else if (host) host.after(f); else im.replaceWith(f);
        f.append(im, c);
        var nx = f.nextElementSibling, tx = nx ? nx.textContent.trim() : ''; // 사진 바로 아래 짧은 한 줄은 사진 설명으로
        if (nx && scope.indexOf(nx) > -1 && /^(P|DIV)$/.test(nx.tagName) && !nx.querySelector('img,figure') && tx && tx.length <= 50 && tx.indexOf('\n') < 0) { c.textContent = tx; nx.remove(); }
      } else { c = f.querySelector('figcaption'); if (!c) { c = document.createElement('figcaption'); f.appendChild(c); } }
      f.contentEditable = 'false'; c.contentEditable = 'true'; im.removeAttribute('data-pending'); im.removeAttribute('data-pending-src');
      im.src = file ? URL.createObjectURL(file) : url;
      (file ? Promise.resolve(file) : toBlob(url)).then(function (blob) { return upload(f, blob); })
        .catch(function () { f.remove(); warn('일부 사진은 가져오지 못했어요. 📷 사진 넣기 버튼으로 직접 넣어 주세요.'); });
    };
    var INLINE = /^(SPAN|STRONG|EM|U|S|A|SUB|SUP|BR)$/;
    var insertFrag = function (frag) { // 커서가 있는 줄 아래에 끼워 넣기
      var ref = topBlock(), nodes = [], run = null;
      var flush = function () { if (run && run.textContent.trim()) nodes.push(run); run = null; };
      Array.from(frag.childNodes).forEach(function (n) {
        if (n.nodeType === 3 || (n.nodeType === 1 && INLINE.test(n.tagName))) { run = run || document.createElement('p'); run.appendChild(n); }
        else { flush(); nodes.push(n); }
      });
      flush();
      nodes.forEach(function (n) { ed.insertBefore(n, ref ? ref.nextSibling : null); ref = n; });
      nodes.forEach(function (n) { (n.tagName === 'IMG' ? [n] : Array.from(n.querySelectorAll ? n.querySelectorAll('img[data-pending]') : [])).forEach(function (im) { adopt(im, nodes); }); });
    };
    var loadHtml = function (html) { // 저장된 HTML → 편집 칸 (사진은 사진 상자로)
      ed.textContent = ''; ed.appendChild(window.cleanHtml(html, { live: true }));
      ed.querySelectorAll('img[data-key]').forEach(function (im) {
        var f = im.closest('figure'), c;
        if (!f) { f = document.createElement('figure'); im.replaceWith(f); f.appendChild(im); }
        c = f.querySelector('figcaption'); if (!c) { c = document.createElement('figcaption'); f.appendChild(c); }
        f.contentEditable = 'false'; c.contentEditable = 'true'; f.dataset.key = im.getAttribute('data-key'); f.dataset.state = 'done';
      });
    };
    var serialize = function () { // 편집 칸 → 저장할 HTML
      var c = ed.cloneNode(true);
      c.querySelectorAll('figure').forEach(function (f) {
        var k = f.dataset.key; if (!k) { f.remove(); return; }
        var nf = document.createElement('figure'), im = document.createElement('img'), nc = document.createElement('figcaption'), oc = f.querySelector('figcaption');
        im.setAttribute('data-key', k); nc.innerHTML = oc ? oc.innerHTML : ''; nf.append(im, nc); f.replaceWith(nf);
      });
      return c.innerHTML;
    };
    var toSource = function () { srcBox.value = serialize().replace(/(<\/(?:p|div|h2|h3|ul|ol|li|figure|blockquote)>)(?=<)/g, '$1\n'); ed.hidden = true; srcBox.hidden = false; srcMode = true; $('#postTools').classList.add('is-source'); };
    var toVisual = function () { if (!srcMode) return; loadHtml(srcBox.value); srcBox.hidden = true; ed.hidden = false; srcMode = false; $('#postTools').classList.remove('is-source'); };
    var imgFiles = function (list) { return Array.from(list || []).filter(function (f) { return /^image\//.test(f.type); }); };

    // 붙여넣기: 글의 꾸밈(굵게·제목·목록·링크 등)과 사진을 그대로 가져와요
    ed.addEventListener('paste', function (e) {
      var cd = e.clipboardData; if (!cd) return; e.preventDefault();
      var files = imgFiles(cd.files), html = cd.getData('text/html'), frag;
      if (html) frag = window.cleanHtml(html, { paste: true });
      else {
        frag = document.createDocumentFragment();
        cd.getData('text/plain').replace(/\r/g, '').split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (x) { var p = document.createElement('p'); p.textContent = x; frag.appendChild(p); });
      }
      var pics = Array.from(frag.querySelectorAll('img[data-pending]'));
      if (pics.length && files.length === pics.length) pics.forEach(function (im, i) { im._file = files[i]; }); // 사진 파일이 같이 오면 그걸 사용
      if (!frag.childNodes.length && files.length) files.forEach(function (f) { var im = document.createElement('img'); im.setAttribute('data-pending', '1'); im._file = f; frag.appendChild(im); });
      insertFrag(frag);
    });
    var addFiles = function (fs) { var frag = document.createDocumentFragment(); fs.forEach(function (f) { var im = document.createElement('img'); im.setAttribute('data-pending', '1'); im._file = f; frag.appendChild(im); }); insertFrag(frag); };
    $('#postPhotoBtn').addEventListener('mousedown', function (e) { e.preventDefault(); });
    $('#postPhotoBtn').addEventListener('click', function () { if (srcMode) toVisual(); $('#postPhotoInput').click(); });
    $('#postPhotoInput').addEventListener('change', function (e) { addFiles(imgFiles(e.target.files)); e.target.value = ''; });
    ed.addEventListener('dragover', function (e) { e.preventDefault(); });
    ed.addEventListener('drop', function (e) { var fs = imgFiles(e.dataTransfer && e.dataTransfer.files); if (!fs.length) return; e.preventDefault(); addFiles(fs); });
    ed.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.closest && e.target.closest('figcaption')) e.preventDefault(); });

    // 꾸미기 도구 (굵게·제목·글자 크기·색·정렬·목록·링크·구분선·HTML 소스)
    var tools = $('#postTools'), restore = function () { ed.focus(); if (savedRange) { var s = window.getSelection(); s.removeAllRanges(); s.addRange(savedRange); } };
    tools.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
    tools.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var cmd = b.dataset.cmd;
      if (cmd === 'source') { if (srcMode) toVisual(); else toSource(); return; }
      if (srcMode) return;
      restore();
      try { document.execCommand('styleWithCSS', false, true); } catch (x) {}
      if (cmd === 'link') { var u = prompt('연결할 주소를 입력하세요 (예: https://… 또는 admission.html)'); if (u && u.trim()) { restore(); document.execCommand('createLink', false, u.trim()); } return; }
      var map = { h2: ['formatBlock', '<h2>'], h3: ['formatBlock', '<h3>'], p: ['formatBlock', '<p>'], small: ['fontSize', '2'], normal: ['fontSize', '3'], large: ['fontSize', '5'] };
      var m = map[cmd]; if (m) document.execCommand(m[0], false, m[1]); else document.execCommand(cmd, false, null);
    });
    $('#postColor').addEventListener('input', function (e) { if (srcMode) return; restore(); try { document.execCommand('styleWithCSS', false, true); } catch (x) {} document.execCommand('foreColor', false, e.target.value); });

    pf.addEventListener('submit', function (e) {
      e.preventDefault(); var msg = $('.form-msg', pf); if (!ready(msg)) return;
      if (srcMode) toVisual();
      var el = pf.elements; if (!el.title.value.trim()) { msg.textContent = '제목을 입력해 주세요.'; return; }
      if (ed.querySelector('figure[data-state="uploading"]')) { msg.textContent = '사진을 올리는 중이에요. 잠시 뒤 다시 눌러 주세요.'; return; }
      if (!ed.textContent.trim() && !ed.querySelector('figure[data-key]')) { msg.textContent = '내용을 쓰거나 사진을 넣어 주세요.'; return; }
      var body = { cat: el.cat.value, title: el.title.value, html: serialize() }, was = editId;
      if (was) { body.op = 'update'; body.id = was; }
      msg.textContent = '올리는 중입니다…';
      call('/api/data?name=' + (el.cat.value === 'family' ? 'family' : 'posts'), json(body))
        .then(function () { msg.textContent = was ? '수정했어요! 알림마당에서 확인해 보세요.' : '올렸어요! 알림마당에서 확인해 보세요.'; endEdit(true); showPosts(); }).catch(bad(msg));
    });
    function endEdit(keepMsg) { // 수정 모드 끝내고 빈 글쓰기 화면으로
      editId = null; var m = $('.form-msg', pf).textContent; pf.reset(); ed.textContent = ''; srcBox.value = ''; if (srcMode) { srcBox.hidden = true; ed.hidden = false; srcMode = false; tools.classList.remove('is-source'); }
      $('#postHeading').textContent = '✏️ 글 올리기'; $('#postSubmit').textContent = '올리기'; $('#postCancel').hidden = true;
      if (keepMsg) $('.form-msg', pf).textContent = m;
    }
    $('#postCancel').addEventListener('click', function () { endEdit(false); });
    editHook = function (p) { // 올린 글을 편집 칸으로 불러오기
      var html = p.html;
      if (!html) {
        var bl = p.blocks && p.blocks.length ? p.blocks : String(p.body || '').split(/\n\s*\n/).filter(function (t) { return t.trim(); }).map(function (t) { return { t: 'p', text: t.trim() }; })
          .concat((p.images || []).map(function (k) { return { t: 'img', key: k, cap: '' }; }));
        html = bl.map(function (b) { return b.t === 'img' ? '<figure><img data-key="' + b.key + '"><figcaption>' + esc(b.cap || '') + '</figcaption></figure>' : '<p>' + esc(b.text).replace(/\n/g, '<br>') + '</p>'; }).join('');
      }
      if (srcMode) toVisual();
      editId = p.id; pf.elements.cat.value = p.cat; pf.elements.title.value = p.title; loadHtml(html);
      $('#postHeading').textContent = '✏️ 글 고치기'; $('#postSubmit').textContent = '수정 저장'; $('#postCancel').hidden = false;
      $('.form-msg', pf).textContent = '고친 뒤 “수정 저장”을 눌러 주세요.'; pf.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  }

  // 갤러리 사진 올리기
  var gf = $('#galleryForm');
  if (gf) gf.addEventListener('submit', function (e) {
    e.preventDefault(); var msg = $('.form-msg', gf); if (!ready(msg)) return;
    var files = gf.elements.images.files; if (!files.length) { msg.textContent = '올릴 사진을 선택해 주세요.'; return; }
    msg.textContent = '올리는 중입니다…';
    upAll(files).then(function (keys) { return keys.reduce(function (p, k) { return p.then(function () { return call('/api/data?name=gallery', json({ key: k, caption: gf.elements.caption.value })); }); }, Promise.resolve()); })
      .then(function () { msg.textContent = '올렸어요! 갤러리에서 확인해 보세요.'; gf.reset(); showGallery(); }).catch(bad(msg));
  });

  // 첫 화면 슬라이드 사진 (최대 8장)
  var slideCount = 0;
  function showSlides() {
    var ul = $('#slideList'); if (!ul) return;
    load('slides').then(function (d) {
      var items = d.items || []; slideCount = items.length; ul.textContent = '';
      items.forEach(function (s, n) { row(ul, (n + 1) + '번째 · ' + (s.title || '(글 없음)') + (s.link ? ' → ' + s.link : ''), s.key, function () { del('slides', s.id, showSlides); }); });
      if (!items.length) ul.innerHTML = '<li><span>등록된 슬라이드 사진이 없어요. 지금은 기본 초록 슬라이드가 보여요.</span></li>';
    });
  }
  var sf = $('#slideForm');
  if (sf) sf.addEventListener('submit', function (e) {
    e.preventDefault(); var msg = $('.form-msg', sf); if (!ready(msg)) return;
    var files = sf.elements.images.files; if (!files.length) { msg.textContent = '올릴 사진을 선택해 주세요.'; return; }
    if (slideCount + files.length > 8) { msg.textContent = '슬라이드는 최대 8장까지예요. (지금 ' + slideCount + '장)'; return; }
    var cu = sf.elements.custom.value.trim();
    if (cu && !/^https:\/\//.test(cu)) { msg.textContent = '다른 사이트 주소는 https:// 로 시작해야 해요.'; return; }
    msg.textContent = '올리는 중입니다…';
    upAll(files).then(function (keys) { return keys.reduce(function (p, k) { return p.then(function () { return call('/api/data?name=slides', json({ key: k, title: sf.elements.title.value, sub: sf.elements.sub.value, link: sf.elements.custom.value.trim() || sf.elements.link.value })); }); }, Promise.resolve()); })
      .then(function () { msg.textContent = '올렸어요! 홈페이지 첫 화면에서 확인해 보세요.'; sf.reset(); showSlides(); }).catch(bad(msg));
  });

  // 인사말·요양원소개 글/사진 고치기
  var DEF = {
    gquote: '오늘도 어르신 곁에서 정성을 다합니다',
    gbody: '안녕하십니까. 벧엘실버요양원 시설장 박종성 입니다. 정원 29인의 따뜻한 가족 규모 속에서 어르신 한 분 한 분의 존엄과 편안함을 최우선으로 모시고 있습니다.\n\n어르신께는 내 집 같은 편안함을, 보호자님께는 믿고 맡길 수 있는 안심을 드리겠습니다.',
    gsign: '벧엘실버요양원 시설장 박종성',
    intro: '벧엘실버요양원은 경기도 포천시 내촌면에 있는 정원 29인의 노인요양시설입니다.\n소규모 가족 같은 분위기 속에서 어르신 한 분 한 분의 건강과 존엄을 지키며, 맞춤 간호와 물리치료, 인지·정서 프로그램으로 편안한 일상을 도와드립니다.',
    overview: '시설명 | 벧엘실버요양원\n시설 종류 | 노인요양시설\n정원 | 29인\n시설장 | 박종성\n주소 | 경기도 포천시 내촌면 금강로3029번길 3\n전화 | 1660-4382\n팩스 | 031-534-4382\n이메일 | bethell2025@gmail.com',
    floors: '지하 | 대프로그램실 / 식당 / 주방 / 비상재난대비시설 / 세탁실 / 기계실\n1층 | 사무 / 간호 / 물리치료 / 봉사자실\n2층 | 2인실 9실 / 거실 / 보호사실\n3층 | 1인실 8실 / 3인실 1실 / 프로그램실'
  };
  var CARD_DEF = [['정원 29인 세심한 케어','소규모 정원으로 어르신 개개인의 건강 변화와 생활 습관을 꼼꼼히 살핍니다.'],['존엄과 사랑의 돌봄','어르신의 마음을 먼저 헤아리며 따뜻하고 공경하는 마음으로 함께합니다.'],['포천 내촌면 자연환경','맑은 공기와 쾌적한 층별 생활 공간에서 심신의 안정을 돕습니다.']];
  var af = $('#aboutForm'), cardImg = ['', '', ''];
  if (af) {
    var fillAbout = function (doc) {
      doc = doc || {};
      Object.keys(DEF).forEach(function (k) { af.elements[k].value = doc[k] ? doc[k] : DEF[k]; });
      af.elements.hideOverview.checked = !!doc.hideOverview; af.elements.hideFloors.checked = !!doc.hideFloors;
      [0, 1, 2].forEach(function (i) {
        var c = (doc.cards && doc.cards[i]) || null; cardImg[i] = c && c.image || '';
        af.elements['c' + i + 'title'].value = c ? c.title : CARD_DEF[i][0]; af.elements['c' + i + 'text'].value = c ? c.text : CARD_DEF[i][1];
        af.elements['c' + i + 'clear'].checked = false; af.elements['c' + i + 'img'].value = '';
        $('#c' + i + 'note').textContent = cardImg[i] ? '사진이 등록되어 있어요. 새 사진을 고르면 바뀌어요.' : '';
      });
    };
    fillAbout(null); load('about').then(function (d) { fillAbout(d.item); });
    af.addEventListener('submit', function (e) {
      e.preventDefault(); var msg = $('.form-msg', af); if (!ready(msg)) return; msg.textContent = '저장 중입니다…';
      var body = {}, cards = [];
      Object.keys(DEF).forEach(function (k) { body[k] = af.elements[k].value; });
      body.hideOverview = af.elements.hideOverview.checked; body.hideFloors = af.elements.hideFloors.checked;
      [0, 1, 2].reduce(function (p, i) {
        return p.then(function () {
          var f = af.elements['c' + i + 'img'].files[0];
          return (f ? upImg(f) : Promise.resolve(af.elements['c' + i + 'clear'].checked ? '' : cardImg[i])).then(function (k) {
            cards[i] = { title: af.elements['c' + i + 'title'].value, text: af.elements['c' + i + 'text'].value, image: k || '' };
          });
        });
      }, Promise.resolve()).then(function () {
        body.cards = cards; return call('/api/data?name=about', json(body));
      }).then(function () {
        cardImg = cards.map(function (c) { return c.image; });
        [0, 1, 2].forEach(function (i) { af.elements['c' + i + 'img'].value = ''; af.elements['c' + i + 'clear'].checked = false; $('#c' + i + 'note').textContent = cardImg[i] ? '사진이 등록되어 있어요. 새 사진을 고르면 바뀌어요.' : ''; });
        msg.textContent = '저장했어요! 벧엘소개 페이지에서 확인해 보세요.';
      }).catch(bad(msg));
    });
    $('#aboutReset').addEventListener('click', function () {
      var msg = $('.form-msg', af); if (!ready(msg)) return;
      if (!confirm('고친 내용과 카드 사진을 모두 지우고 처음 내용으로 되돌릴까요?')) return;
      call('/api/data?name=about', json({})).then(function () { fillAbout(null); msg.textContent = '처음 내용으로 되돌렸어요.'; }).catch(bad(msg));
    });
  }

  // 입소안내 글 고치기
  var DEF_APPLY = {
    target: '장기요양등급 판정자 (1~5등급 시설급여)\n65세 이상 어르신 또는 65세 미만 노인성 질환자 (치매, 중풍, 파킨슨 등)\n상시 돌봄 및 전문 요양 서비스가 필요하신 분',
    steps: '상담 및 문의 | 전화 및 온라인 상담\n시설 방문 및 상담 | 시설 견학 및 대면 상담\n입소 결정 | 입소 가능 여부 심사\n계약 체결 | 이용 계약서 작성 및 서류 제출\n입소 및 적응 | 입소 및 맞춤형 케어 시작',
    docs: '장기요양인정서 & 개인별장기요양이용계획서\n의사 소견서 또는 진단서 (전염성 질환 검사 결과 포함)\n주민등록등본 또는 가족관계증명서\n어르신 및 보호자 신분증 사본\n드시던 약 및 처방전\n개인 소지품 (의복, 세면도구 등)'
  };
  var pf2 = $('#applyForm');
  if (pf2) {
    var fillApply = function (doc) { Object.keys(DEF_APPLY).forEach(function (k) { pf2.elements[k].value = doc && doc[k] ? doc[k] : DEF_APPLY[k]; }); };
    fillApply(null); load('apply').then(function (d) { fillApply(d.item); });
    pf2.addEventListener('submit', function (e) {
      e.preventDefault(); var msg = $('.form-msg', pf2); if (!ready(msg)) return; msg.textContent = '저장 중입니다…';
      var body = {}; Object.keys(DEF_APPLY).forEach(function (k) { body[k] = pf2.elements[k].value; });
      call('/api/data?name=apply', json(body)).then(function () { msg.textContent = '저장했어요! 입소안내 페이지에서 확인해 보세요.'; }).catch(bad(msg));
    });
    $('#applyReset').addEventListener('click', function () {
      var msg = $('.form-msg', pf2); if (!ready(msg)) return;
      if (!confirm('고친 내용을 모두 지우고 처음 내용으로 되돌릴까요?')) return;
      call('/api/data?name=apply', json({})).then(function () { fillApply(null); msg.textContent = '처음 내용으로 되돌렸어요.'; }).catch(bad(msg));
    });
  }

  // 팝업 관리 (여러 개 · 켜기/끄기 · 한 번에 보여줄 개수)
  function showPopups() {
    var ul = $('#popupList'); if (!ul) return;
    load('popups').then(function (d) {
      var c = d.item || { max: 3, items: [] }; $('#popupMax').value = String(c.max || 3); ul.textContent = '';
      (c.items || []).slice().sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; }).forEach(function (p) {
        var l = document.createElement('li');
        if (p.image) { var im = document.createElement('img'); im.src = API + '/api/img?k=' + encodeURIComponent(p.image); im.alt = ''; l.appendChild(im); }
        var s = document.createElement('span'); s.textContent = (p.enabled ? '🟢 켜짐' : '⚪ 꺼짐') + ' · ' + (p.title || '(제목 없음)') + (p.until ? ' · ' + p.until + '까지' : ''); l.appendChild(s);
        var t = document.createElement('button'); t.type = 'button'; t.className = 'btn btn--sm'; t.textContent = p.enabled ? '끄기' : '켜기';
        t.onclick = function () { var m = $('#adminMsg'); if (!ready(m)) return; call('/api/data?name=popups', json({ op: 'toggle', id: p.id, enabled: !p.enabled })).then(function () { m.textContent = '바꿨어요.'; showPopups(); }).catch(bad(m)); };
        var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn--danger btn--sm'; b.textContent = '삭제';
        b.onclick = function () { if (confirm('이 팝업을 삭제할까요?')) del('popups', p.id, showPopups); };
        var z = document.createElement('select'); z.setAttribute('aria-label', '팝업 크기');
        [['s', '작게'], ['m', '보통'], ['l', '크게'], ['xl', '아주 크게']].forEach(function (o) { z.add(new Option(o[1], o[0])); });
        z.value = p.size || 'm';
        z.onchange = function () { var m = $('#adminMsg'); if (!ready(m)) return; call('/api/data?name=popups', json({ op: 'size', id: p.id, size: z.value })).then(function () { m.textContent = '팝업 크기를 바꿨어요.'; showPopups(); }).catch(bad(m)); };
        l.append(z, t, b); ul.appendChild(l);
      });
      if (!ul.children.length) ul.innerHTML = '<li><span>등록된 팝업이 없어요.</span></li>';
    });
  }
  var mf = $('#popupMaxForm');
  if (mf) mf.addEventListener('submit', function (e) {
    e.preventDefault(); var msg = $('.form-msg', mf); if (!ready(msg)) return; msg.textContent = '저장 중입니다…';
    call('/api/data?name=popups', json({ op: 'max', max: Number($('#popupMax').value) })).then(function () { msg.textContent = '저장했어요! 켜진 팝업 중 최신 ' + $('#popupMax').value + '개까지 보여요.'; }).catch(bad(msg));
  });
  var uf = $('#popupForm');
  if (uf) uf.addEventListener('submit', function (e) {
    e.preventDefault(); var msg = $('.form-msg', uf); if (!ready(msg)) return;
    var el = uf.elements, file = el.image.files[0];
    if (!el.title.value.trim() && !el.body.value.trim() && !file) { msg.textContent = '제목, 내용, 사진 중 하나는 넣어 주세요.'; return; }
    msg.textContent = '추가 중입니다…';
    (file ? upImg(file) : Promise.resolve('')).then(function (key) { return call('/api/data?name=popups', json({ op: 'add', title: el.title.value, body: el.body.value, image: key, size: el.size.value, until: el.until.value })); })
      .then(function () { msg.textContent = '추가했어요! 켜진 상태로 첫 화면에 나와요.'; uf.reset(); showPopups(); }).catch(bad(msg));
  });

  // 관리자 로그인 / 로그아웃
  function showApp(on) { $('#adminApp').hidden = !on; $('#loginBox').hidden = on; }
  var lf = $('#loginForm');
  if (lf) {
    lf.addEventListener('submit', function (e) {
      e.preventDefault(); var m = $('#loginMsg'); m.textContent = '확인 중입니다…';
      fetch(API + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: $('#adminPw').value }) })
        .then(function (r) { if (!r.ok) throw new Error(r.status === 401 ? '비밀번호가 맞지 않아요.' : r.status === 500 ? '서버 설정이 아직 끝나지 않았어요.' : '로그인하지 못했어요. 잠시 뒤 다시 시도해 주세요.'); return r.json(); })
        .then(function (d) { setToken(d.token); $('#adminPw').value = ''; m.textContent = ''; showApp(true); })
        .catch(bad(m));
    });
    $('#logoutBtn').addEventListener('click', function () { setToken(''); showApp(false); });
    if (token()) fetch(API + '/api/login', { headers: { Authorization: 'Bearer ' + token() } }).then(function (r) { if (r.ok) showApp(true); else setToken(''); }).catch(function () {});
  }

  showPosts(); showGallery(); showSlides(); showPopups();
})();
