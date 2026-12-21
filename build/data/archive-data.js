// 카테고리 트리 정의 (대분류 -> 소분류)
export const CATEGORY_TREE = [
  { name: '개발', children: ['프론트엔드', '백엔드·인프라', '트러블슈팅'], },
  { name: '생산성', children: ['노션·자동화', '로컬 AI'], },
  { name: '큐레이션', children: ['데스크테리어'], },
];

// 샘플 게시물 데이터 (추후 노션 API 연동 시 이 배열을 fetch 결과로 교체)
export const POSTS_origin = [
  {
    id: 1,
    parent: '개발',
    child: '프론트엔드',
    title: 'Pretendard 가변 폰트로 웹페이지 로딩 속도 개선하기',
    summary: '정적 폰트 여러 개를 불러오는 대신 Variable 다이나믹 서브셋 1줄로 용량과 FOUT를 줄이는 방법을 정리했습니다.',
    date: '2026.12.20',
  },
  {
    id: 2,
    parent: '개발',
    child: '프론트엔드',
    title: 'Tailwind CSS로 접근성 높은 검색바 UI 만들기',
    summary: '시맨틱 role="search", 스크린리더 전용 sr-only, 브라우저 기본 X 버튼 제거까지 실무 패턴을 담았습니다.',
    date: '2026.12.18',
  },
  {
    id: 3,
    parent: '개발',
    child: '트러블슈팅',
    title: 'CORS 헤더와 프리플라이트(OPTIONS) 요청 디버깅 체크리스트',
    summary: '로컬 환경과 배포 서버 간 API 호출 시 발생하는 CORS 오류 원인을 단계별로 점검하는 가이드입니다.',
    date: '2026.12.15',
  },
  {
    id: 4,
    parent: '생산성',
    child: '노션·자동화',
    title: '노션 데이터베이스를 정적 웹사이트 백엔드로 쓰는 구조',
    summary: '별도 DB 서버 없이 Notion API와 서버리스 함수를 연결해 글과 큐레이션 아이템을 자동 반영하는 아키텍처입니다.',
    date: '2026.12.12',
  },
  {
    id: 5,
    parent: '생산성',
    child: '로컬 AI',
    title: '8GB 메모리 환경에서 경량 LLM 쾌적하게 운용하는 팁',
    summary: '컨텍스트 길이 조절과 가벼운 HTML 클라이언트로 메모리 부족 오류 없이 응답 속도를 끌어올린 기록입니다.',
    date: '2026.12.09',
  },
  {
    id: 6,
    parent: '큐레이션',
    child: '데스크테리어',
    title: '장시간 코딩할 때 손목이 편한 무선 입력장치 3종 비교',
    summary: '실제로 6개월 이상 사용한 저소음 기계식 키보드와 컴팩트 무선 마우스의 장단점을 핵심만 추렸습니다.',
    date: '2026.12.05',
  },
];

export const POSTS = [
      {
        id: 1,
        parent: '개발',
        child: '프론트엔드',
        title: 'Pretendard 가변 폰트로 웹페이지 로딩 속도 개선하기',
        summary: '정적 폰트 여러 개를 불러오는 대신 Variable 다이나믹 서브셋 1줄로 용량과 FOUT를 줄이는 방법을 정리했습니다.',
        date: '2026.12.20',
        tags: ['CSS', '웹폰트', '최적화'],
        content: `
## 왜 가변 폰트(Variable Font)인가?

기존 정적 폰트 방식은 \`Thin(100)\`부터 \`Black(900)\`까지 굵기별로 파일을 따로 선언해야 합니다. 반면 가변 폰트는 **단 하나의 파일**에 모든 굵기 범위(\`45 920\`)가 들어있어 코드가 간결해집니다.

### 다이나믹 서브셋 적용 방법

HTML \`<head>\` 영역에 아래 링크 한 줄만 추가하면 한글을 자주 쓰는 글자 단위로 쪼개서 빠르게 불러옵니다.

\`\`\`html
<link
  rel="stylesheet"
  as="style"
  crossorigin
  href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
/>
\`\`\`

## Tailwind CSS에서 기본 폰트로 지정하기

\`tailwind.config\`의 \`fontFamily.sans\` 맨 앞에 \`"Pretendard Variable"\`을 배치하면 페이지 전체에 깔끔하게 적용됩니다.

> **팁:** \`font-weight: 45 920;\` 범위를 지원하므로 \`font-medium(500)\`, \`font-semibold(600)\` 등 모든 굵기가 뭉개짐 없이 렌더링됩니다.
        `,
      },
      {
        id: 2,
        parent: '개발',
        child: '프론트엔드',
        title: 'Tailwind CSS로 접근성 높은 검색바 UI 만들기',
        summary: '시맨틱 role="search", 스크린리더 전용 sr-only, 브라우저 기본 X 버튼 제거까지 실무 패턴을 담았습니다.',
        date: '2026.12.18',
        tags: ['Tailwind', 'UI', '접근성'],
        content: `
## 시맨틱 구조와 접근성

검색 영역은 불필요한 \`<fieldset>\` 대신 \`<form role="search">\`로 감싸는 것이 깔끔합니다.

### 브라우저 기본 삭제 버튼 숨기기

\`input[type="search"]\`를 쓰면 크롬과 사파리에서 파란색 X 버튼이 자동으로 뜹니다. 커스텀 X 버튼을 넣을 때는 아래 클래스로 기본 버튼을 숨겨야 합니다.

\`\`\`html
<input
  type="search"
  class="[&::-webkit-search-cancel-button]:appearance-none"
/>
\`\`\`

## UX 디테일 챙기기

* 입력값이 있을 때만 커스텀 X 버튼이 보이도록 \`input\` 이벤트에 연결합니다.
* X 버튼 클릭 직후 \`searchInput.focus()\`를 호출해 바로 새 검색어를 입력할 수 있게 합니다.
        `,
      },
      {
        id: 3,
        parent: '생산성',
        child: '노션·자동화',
        title: '노션 데이터베이스를 정적 웹사이트 백엔드로 쓰는 구조',
        summary: '별도 DB 서버 없이 Notion API와 서버리스 함수를 연결해 글과 큐레이션 아이템을 자동 반영하는 아키텍처입니다.',
        date: '2026.12.12',
        tags: ['Notion', 'Cloudflare', 'Serverless'],
        content: `
## 전체 아키텍처 개요

정적 HTML 페이지에서 직접 Notion API를 호출하면 API 키가 노출되고 CORS 오류가 발생합니다. 따라서 중간에 **서버리스 프록시 함수**를 두는 것이 안전합니다.

### 데이터 흐름

1. 브라우저가 \`/api/posts\` 엔드포인트로 요청을 보냅니다.
2. 서버리스 함수가 환경 변수에 저장된 \`NOTION_API_KEY\`로 노션 DB를 조회합니다.
3. 필요한 필드(제목, 카테고리, 마크다운 본문)만 정제해 JSON으로 응답합니다.

## 캐시 헤더로 속도 높이기

노션 API 응답은 약간의 지연이 있으므로, 응답 헤더에 \`Cache-Control: public, max-age=300\`을 설정해두면 체감 속도가 크게 빨라집니다.
        `,
      },
    ];