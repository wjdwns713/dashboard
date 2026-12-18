# 대학 등록금 대시보드

2025년과 2026년에 공통으로 확인된 일반대학교 205개 캠퍼스의 등록금을 비교하는 정적 웹사이트입니다. 브라우저에서 설립 구분과 지역을 함께 선택하고, 등록금 표와 순위, PDF 보고서, MP4 영상에 접근할 수 있습니다.

## GitHub Pages에 배포하기

1. ZIP을 풉니다. 압축을 푼 폴더 안의 파일과 `media/` 폴더를 GitHub 저장소의 `main` 브랜치 최상위에 올립니다. `index.html`과 빈 `.nojekyll` 파일이 저장소 최상위에 있어야 합니다.
2. 저장소의 **Settings → Pages**에서 **Source**를 **Deploy from a branch**로 설정합니다.
3. 브랜치는 **main**, 폴더는 **/(root)**를 선택한 뒤 **Save**를 누릅니다. 배포가 끝나면 Pages 설정 화면에 사이트 주소가 표시됩니다.

일반 프로젝트 저장소의 주소 형식은 `https://<계정명>.github.io/<저장소명>/`입니다. HTML, CSS, JavaScript와 미디어가 모두 상대 경로로 연결되어 이 하위 경로에서 그대로 작동합니다. 별도 빌드나 GitHub Actions 설정이 필요하지 않습니다.

배포 전에 캠퍼스별 데이터와 PDF·MP4를 공개해도 되는지 확인하세요. 사이트 방문자는 웹에서 해당 파일을 열거나 저장할 수 있습니다.

[GitHub Pages 게시 소스 설정 안내](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 파일 구성

| 경로 | 역할 |
| --- | --- |
| `index.html` | 대시보드 시작 페이지 |
| `style.css` | 연녹색·흰색 디자인과 반응형 레이아웃 |
| `app.js` | 필터, 평균과 순위, 검색과 정렬, 페이지 이동 |
| `data.js` | 캠퍼스별 두 해의 등록금과 설립 구분, 지역 |
| `media/report.pdf` | 시각화 보고서 원본 |
| `media/report-1.png`~`media/report-4.png` | 웹페이지에서 넘겨 볼 수 있는 PDF 미리보기 |
| `media/motion.mp4` | 등록금 분석 영상 |
| `media/video-poster.jpg` | 영상 재생 전 표지 |
| `.nojekyll` | GitHub Pages에서 Jekyll 처리를 건너뛰는 표시 파일 |
| `DESIGN.md` | 색상, 타이포그래피, 레이아웃 기준 |

데이터의 캠퍼스별 등록금은 `data.js`에서 0.1원 단위 정수로 저장합니다. 화면에서는 원 단위로 변환해 보여 줍니다. 비교 대상과 국공립 분류 기준은 대시보드의 **데이터 출처와 비교 기준**에서 확인할 수 있습니다.

