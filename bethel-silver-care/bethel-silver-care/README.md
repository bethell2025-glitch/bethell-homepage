# 벧엘실버요양원 홈페이지 운영 설명

## 구성
- 홈페이지(이 폴더의 zip) : Cloudflare Workers 에 올립니다.
- 식단표·월간계획표 올리기 서버 : 별도 Worker `bethel-api` (코드는 api-worker.js 로 따로 드려요).
  - 홈페이지 주소가 `○○.계정.workers.dev` 이면 `bethel-api.계정.workers.dev` 를 자동으로 사용해요.
  - 다른 주소를 쓰면 `config/app-config.js` 의 apiBase 에 API 주소를 적으세요.

## 관리자 화면 (/admin/)
- 식단·계획표 올리기/삭제, 공지·가정통신문·활동소식 글쓰기(사진 첨부), 갤러리 사진 올리기/삭제, 첫 화면 팝업 관리
- 서버 코드(api-worker.js)가 바뀌면 bethel-api 에 새 코드를 붙여넣고 배포해야 해요.

## 사용 방법
- 홈페이지 주소 뒤에 `/admin/` 을 붙여 접속 → 비밀번호 입력 → PDF 또는 사진(JPG·PNG·WEBP, 10MB 이하) 올리기
- 마지막에 올린 파일 1개가 "월간식단안내", "월간계획표" 페이지에 보여요. 종류별 최근 5개만 보관돼요.

## 고친 뒤 다시 올리기
새 zip 을 같은 방법으로 다시 올리세요.

## 폴더 설명
- `*.html` 일반 페이지 / `assets/` 디자인·스크립트·이미지 / `config/` 공개 설정
- 메뉴·배너·푸터 수정: `assets/js/navigation.js`
