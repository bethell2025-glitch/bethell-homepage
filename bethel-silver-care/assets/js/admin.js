// 관리자: 식단표 / 월간계획표 올리기
document.querySelectorAll('form[data-upload]').forEach(function (f) {
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = f.querySelector('.form-msg');
    var pw = document.getElementById('adminPw').value;
    var file = f.elements['file'].files[0];
    if (!pw) { msg.textContent = '관리자 비밀번호를 먼저 입력해 주세요.'; return; }
    if (!file) { msg.textContent = '올릴 파일을 선택해 주세요.'; return; }
    if (file.size > 10 * 1024 * 1024) { msg.textContent = '파일이 너무 커요. 10MB 이하로 올려 주세요.'; return; }
    var fd = new FormData(); fd.append('type', f.dataset.upload); fd.append('file', file);
    msg.textContent = '올리는 중입니다…';
    fetch(((window.APP_CONFIG || {}).apiBase || '') + '/api/uploads', { method: 'POST', headers: { Authorization: 'Bearer ' + pw }, body: fd })
      .then(function (r) {
        var text = { 200: '올렸어요! 홈페이지에서 확인해 보세요.', 401: '비밀번호가 맞지 않아요.', 413: '파일이 너무 커요.', 415: 'PDF 또는 JPG·PNG·WEBP 사진만 올릴 수 있어요.', 500: '서버 설정이 아직 끝나지 않았어요. 안내 페이지의 ② 단계를 확인해 주세요.' }[r.status];
        msg.textContent = text || '올리지 못했어요. 잠시 뒤 다시 시도해 주세요.';
        if (r.ok) f.reset();
      })
      .catch(function () { msg.textContent = '서버에 연결할 수 없어요. (미리보기 화면에서는 올리기가 동작하지 않아요)'; });
  });
});
