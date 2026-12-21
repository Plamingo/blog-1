import { mountHeader } from './components/header.js';
// import { CATEGORY_TREE, POSTS } from './data/archive-data.js';

// 환경별 API 주소 자동설정 및 동적 상태 초기화
const isLocal = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
const API_BASE_URL = isLocal ? 'https://blog-1-6628v1.pages.dev' : '';

// 상태 관리
let POSTS = [];
let CATEGORY_TREE = [];
let selectedParent = '전체';
let selectedChild = null;
let searchQuery = '';
let activePostId = null;
const expandedGroups = new Set();
const contentCache = new Map();

// DOM 요소 (블로그 페이지에서만 존재)
const categoryTreeEl = document.getElementById('category-tree');
const listViewEl = document.getElementById('list-view');
const detailViewEl = document.getElementById('detail-view');
const postListEl = document.getElementById('post-list');
const postCountEl = document.getElementById('post-count');
const breadcrumbEl = document.getElementById('breadcrumb');
const currentTitleEl = document.getElementById('current-title');
const emptyStateEl = document.getElementById('empty-state');
const resetBtn = document.getElementById('reset-btn');
const sidebar = document.getElementById('sidebar');

// URL 업데이트 헬퍼 (file:// 환경에서도 에러 없이 동작)
function updateURL(postId) {
  try {
    const url = new URL(window.location.href);
    if (postId) {
      url.searchParams.set('id', postId);
    } else {
      url.searchParams.delete('id');
    }
    window.history.pushState({ postId }, '', url); // 브라우저 뒤로가기,앞으로가기 기능
  } catch (e) {
    // 로컬 file:// 프로토콜 등에서 pushState 제한 시 무시
  }
}

// 공통 헤더 마운트 + 상단 검색창 연동 + 상세뷰 검색시 URL 정리 포함
mountHeader('#site-header', {
  onSearch: (query) => {
    searchQuery = query;
    if (activePostId) updateURL(null);
    if (postListEl) {
      renderListView();
      renderTree();
    }
  },
});

// 블로그 영역이 없는 페이지(flow_chart2.html 등)에서는 여기서 종료
if (categoryTreeEl && postListEl) {
  initBlog();
}

// [변경 2] Notion 글 목록에서 좌측 카테고리 트리 동적 생성
function buildCategoryTree(posts) {
  const map = new Map();
  posts.forEach(({ parent, child }) => {
    if (!map.has(parent)) map.set(parent, new Set());
    if (child) map.get(parent).add(child);
  });
  return Array.from(map.entries()).map(([name, childrenSet]) => ({
    name,
    children: Array.from(childrenSet),
  }));
}

function countPosts(parent, child = null) {
  if (parent === '전체') return POSTS.length;
  return POSTS.filter((p) => p.parent === parent && (!child || p.child === child)).length;
}

// 좌측 aside 메뉴 렌더링
function renderTree() {
  const isAllActive = selectedParent === '전체' && !activePostId;
  let html = `
    <button type="button" data-action="select" data-parent="전체"
      class="w-full flex items-center justify-between px-3 py-2 rounded-lg font-medium transition-colors cursor-pointer 
      ${isAllActive ? 'bg-stone-200/80 text-stone-900' : 'text-stone-700 hover:bg-stone-200/50'
      }"
    >
      <span>분류 전체보기</span>
      <span class="text-xs text-stone-500">(${countPosts('전체')})</span>
    </button>
    <div class="my-2 border-t border-stone-200"></div>
  `;

  CATEGORY_TREE.forEach((group) => {
    const isOpen = expandedGroups.has(group.name);
    const isParentActive = selectedParent === group.name && !selectedChild && !activePostId;
    const btnClass = isParentActive ? 'bg-stone-200/80 text-stone-900 font-semibold' : 'text-stone-800 hover:bg-stone-200/50';

    html += `
      <div>
        <div class="flex items-center rounded-lg transition-colors ${btnClass}">
          <button
            type="button"
            data-action="toggle"
            data-parent="${group.name}"
            aria-label="${group.name} 하위 메뉴 토글"
            class="p-2 text-stone-400 hover:text-stone-700 shrink-0 cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor"
              class="w-3.5 h-3.5 transition-transform duration-150 ${isOpen ? 'rotate-90' : ''}">
              <path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5">
            </svg>
          </button>

          <button
            type="button"
            data-action="select"
            data-parent="${group.name}"
            class="flex-1 flex items-center justify-between py-1.5 pr-3 text-left font-medium cursor-pointer"
          >
            <span>${group.name}</span>
            <span class="text-xs text-stone-400 font-normal">(${countPosts(group.name)})</span>
          </button>
        </div>

        <div class="${isOpen ? 'block' : 'hidden'} ml-4 pl-3 mt-1 border-l border-stone-200 space-y-0.5">
          ${group.children.map((child) => {
              const isChildActive = selectedParent === group.name && selectedChild === child;
              const childClass = isChildActive ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-stone-600 hover:bg-stone-200/50 hover:text-stone-900';
              return `
                <button
                  type="button"
                  data-action="select"
                  data-parent="${group.name}"
                  data-child="${child}"
                  class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-[13px] transition-colors cursor-pointer ${childClass}"
                >
                  <span>${child}</span>
                  <span class="text-xs text-stone-400
                  font-normal">(${countPosts(group.name, child)})</span>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  });

  categoryTreeEl.innerHTML = html;
}

function renderListView() {
  activePostId = null;
  listViewEl.classList.remove('hidden');
  detailViewEl.classList.add('hidden');
  detailViewEl.classList.remove('flex');
  document.title = "지식 아카이브"

  const keyword = searchQuery.trim().toLowerCase();
  const filtered = POSTS.filter((post) => {
    const matchParent = selectedParent === '전체' || post.parent === selectedParent;
    const matchChild = !selectedChild || post.child === selectedChild;
    const matchKeyword =
      !keyword ||
      post.title.toLowerCase().includes(keyword) ||
      post.summary.toLowerCase().includes(keyword) ||
      post.child.toLowerCase().includes(keyword);
    return matchParent && matchChild && matchKeyword;
  });

  if (selectedParent === '전체') {
    breadcrumbEl.textContent = 'HOME';
    currentTitleEl.textContent = keyword ? `"${searchQuery}" 검색 결과` : '전체 글';
  } else if (selectedChild) {
    breadcrumbEl.textContent = `HOME / ${selectedParent}`;
    currentTitleEl.textContent = selectedChild;
  } else {
    breadcrumbEl.textContent = 'HOME';
    currentTitleEl.textContent = selectedParent;
  }

  postCountEl.textContent = filtered.length;

  if (filtered.length === 0) {
    postListEl.innerHTML = '';
    emptyStateEl.classList.remove('hidden');
    return;
  }

  emptyStateEl.classList.add('hidden');
  postListEl.innerHTML = filtered
    .map(
      (post) => `
      <article data-post-id="${post.id}" class="group py-6 cursor-pointer">
        <div class="flex items-center gap-2 text-xs text-stone-500 mb-2">
          <span class="font-medium text-blue-600">${post.parent} · ${post.child}</span>
          <span>·</span>
          <time>${post.date}</time>
        </div>
        <h2 class="text-lg font-bold text-stone-900 group-hover:text-blue-600 transition-colors leading-snug">${post.title}</h2>
        <p class="mt-2 text-sm text-stone-600 leading-relaxed line-clamp-2">${post.summary}</p>
      </article>
    `
    )
    .join('');
}

// [변경 3] 마크다운 파싱 + 코드 하이라이팅 + 우측 TOC 렌더링 분리
function renderMarkdownAndToc(markdownText) {
  const contentEl = document.getElementById('detail-content');
  contentEl.innerHTML = window.marked ? window.marked.parse(markdownText) : markdownText;
  if (window.hljs) {
    contentEl.querySelectorAll('pre code').forEach((block) =>
    window.hljs.highlightElement(block));
  }

  const tocNav = document.getElementById('toc-nav');
  const headings = contentEl.querySelectorAll('h2, h3');
  if (headings.length === 0) {
    tocNav.innerHTML = '<p class="text-stone-400 text-xs">목차가 없습니다.</p>';
  } else {
    tocNav.innerHTML = Array.from(headings)
      .map((heading, i) => {
        const id = `heading-${i}`;
        heading.id = id;
        heading.classList.add('scroll-mt-28'); // 목차 클릭 시 고정 헤더 아래로 정확히 스크롤
        const indent = heading.tagName === 'H3' ? 'pl-3 text-stone-500' : 'font-medium text-stone-700';
        return `<a href="#${id}" class="block hover:text-blue-600 transition-colors leading-snug
        ${indent}">${heading.textContent}</a>`;
      })
      .join('');
  }
}
// [변경 3] 상세 뷰 비동기 렌더링 (UUID 호환 + 본문 지연 로드 및 캐싱)
async function renderDetailView(postId) {
  const index = POSTS.findIndex((p) => String(p.id) === String(postId));
  if (index === -1) {
    renderListView();
    return;
  }

  const post = POSTS[index];
  activePostId = post.id;
  selectedParent = post.parent;
  selectedChild = post.child;
  expandedGroups.add(post.parent);

  listViewEl.classList.add('hidden');
  detailViewEl.classList.remove('hidden');
  detailViewEl.classList.add('flex');
  document.title = `${post.title} - Archive`;

  // 메타 정보 즉시 채우기
  document.getElementById('detail-breadcrumb').textContent = `${post.parent} / ${post.child}`;
  document.getElementById('detail-title').textContent = post.title;
  document.getElementById('detail-date').textContent = post.date;
  document.getElementById('detail-tags').innerHTML = (post.tags || [])
    .map((tag) => `<span class="px-2 py-0.5 rounded bg-stone-100 text-stone-600">#${tag}</span>`)
    .join('');

  // 이전 글 / 다음 글 버튼 (UUID 문자열 따옴표 처리)
  const sameCategoryPosts = POSTS.filter(
    (p) => p.parent === post.parent && p.child === post.child
  );
  const categoryIndex = sameCategoryPosts.findIndex(
    (p) => String(p.id) === String(post.id)
  );
  const prevPost = sameCategoryPosts[categoryIndex + 1];
  const nextPost = sameCategoryPosts[categoryIndex - 1];

  document.getElementById('prev-post-slot').innerHTML = prevPost
    ? `
      <button type="button" onclick="openPost('${prevPost.id}')" class="w-full text-left p-4
      rounded-xl border border-stone-200 hover:border-stone-400 transition-colors
      cursor-pointer">
        <span class="text-xs text-stone-400 block mb-1">← 이전 글</span>
        <span class="text-sm font-semibold text-stone-800 line-clamp-1">${prevPost.title}</span>
      </button>
    `
    : '';

  document.getElementById('next-post-slot').innerHTML = nextPost
    ? `
      <button type="button" onclick="openPost('${nextPost.id}')" class="w-full text-right p-4
      rounded-xl border border-stone-200 hover:border-stone-400 transition-colors
      cursor-pointer">
        <span class="text-xs text-stone-400 block mb-1">다음 글 →</span>
        <span class="text-sm font-semibold text-stone-800 line-clamp-1">${nextPost.title}</span>
      </button>
    `
    : '';

  renderTree();
  window.scrollTo({ top: 0, behavior: 'instant' });

  // 본문 캐시 확인 -> 없으면 /api/posts?id=... 요청
  const contentEl = document.getElementById('detail-content');
  if (contentCache.has(post.id)) {
    renderMarkdownAndToc(contentCache.get(post.id));
    return;
  }

  contentEl.innerHTML = '<p class="text-sm text-stone-400 py-8">본문을 불러오는 중입니다...</p>';
  document.getElementById('toc-nav').innerHTML = '';

  try {
    const res = await fetch(`${API_BASE_URL}/api/posts?id=${encodeURIComponent(post.id)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const markdown = data.post?.content || post.summary || '';

    contentCache.set(post.id, markdown);

    if (String(activePostId) === String(post.id)) {
      renderMarkdownAndToc(markdown);
    }
  } catch (err) {
    console.error('상세 본문 로드 실패:', err);
    if (String(activePostId) === String(post.id)) {
      contentEl.innerHTML =
        '<p class="text-sm text-red-500 py-8">본문을 불러오지 못했습니다. 잠시 후 다시 시도해주세요.</p>';
    }
  }
}

// 네비게이션 액션
window.openPost = function (postId) {
  updateURL(postId);
  renderDetailView(postId);
};

window.backToList = function () {
  updateURL(null);
  renderListView();
  renderTree();
};

// [변경 4] 비동기 초기화 + Notion 목록 최초 로드
async function initBlog() {
  // 1) 트리 클릭 이벤트 위임
  categoryTreeEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const { action, parent, child } = btn.dataset;
    if (action === 'toggle') {
      if (expandedGroups.has(parent)) expandedGroups.delete(parent);
      else expandedGroups.add(parent);
      renderTree();
    } else if (action === 'select') {
      selectedParent = parent;
      selectedChild = child || null;
      if (parent !== '전체') expandedGroups.add(parent);
      updateURL(null);
      renderTree();
      renderListView();
    }
  });

  // 2) 게시물 카드 클릭 -> 상세 뷰 열기
  postListEl.addEventListener('click', (e) => {
    const article = e.target.closest('article[data-post-id]');
    if (!article) return;
    window.openPost(article.dataset.postId);
  });

  // 3) '← 목록으로' 버튼
  document.getElementById('back-to-list')?.addEventListener('click', () => {
    window.backToList();
  });

  // 4) 브라우저 뒤로가기/앞으로가기 지원
  window.addEventListener('popstate', () => {
    const id = new URLSearchParams(window.location.search).get('id');
    if (id) renderDetailView(id);
    else {
      renderListView();
      renderTree();
    }
  });

  // '전체 글 보기' 초기화 버튼
  resetBtn?.addEventListener('click', () => {
    selectedParent = '전체';
    selectedChild = null;
    searchQuery = '';

    const headerInput = document.getElementById('search-input');
    const headerClearBtn = document.getElementById('clear-btn');
    if (headerInput) headerInput.value = '';
    if (headerClearBtn) {
      headerClearBtn.classList.add('hidden');
      headerClearBtn.classList.remove('flex');
    }

    renderTree();
    renderListView();
  });

  // 5) Notion API에서 글 목록 로드
  postListEl.innerHTML =
    '<p class="py-16 text-center text-sm text-stone-400">아카이브 글을 불러오는 중입니다...</p>';

  try {
    const res = await fetch(`${API_BASE_URL}/api/posts`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    POSTS = data.posts || [];
    CATEGORY_TREE = buildCategoryTree(POSTS);
    CATEGORY_TREE.forEach((g) => expandedGroups.add(g.name));

    const initialId = new URLSearchParams(window.location.search).get('id');
    if (initialId) {
      await renderDetailView(initialId);
    } else {
      renderTree();
      renderListView();
    }
  } catch (err) {
    console.error('목록 로드 실패:', err);
    postListEl.innerHTML = `
      <div class="py-16 text-center text-sm text-red-500">
        Notion 데이터를 불러오지 못했습니다. (${err.message})
      </div>
    `;
  }
}
