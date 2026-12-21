const MENU_ICONS = {
  archive: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  review:  `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  pick:    `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  about:   `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`, 
};

export const HEADER_NAV_DATA = [
  { label: 'Archive', icon: 'archive', href: './index.html' },
  {
    label: 'Review',
    icon: 'review',
    href: './index.html',
    children: [
      { label: 'IT Review',     href: './index.html?category=new' },
      { label: "Editor's pick",     href: './index.html?category=all' },
      { label: 'Tops',    href: './index.html?category=tops' },
      { label: 'Bottoms', href: './index.html?category=bottoms' },
      { label: 'Outers',  href: './index.html?category=outers' },
      { label: 'Acc',     href: './index.html?category=acc' },
      { label: 'Sale',    href: './index.html?category=sale', highlight: true },
    ],
  },
  {
    label: "Editor's pick",
    icon: 'pick',
    href: './index.html',
    children: [
      { label: 'IT',     href: './index.html?category=new' },
    ],
  },
  { label: 'About', icon: 'about', href: './pages/info.html' },
];

const HEADER_TEMPLATE = `
  <header class="sticky top-0 z-50 w-full bg-white border-b border-gray-200">
    <div class="max-w-[1440px] mx-auto px-4 lg:px-8 h-16 lg:h-20 flex items-center justify-between gap-6">
      
      <div class="flex items-center gap-8 xl:gap-10">
        <a id="headerHomeLink" href="/index1.html" class="inline-flex items-center shrink-0">
          <span class="brand-logo text-xl lg:text-2xl font-extrabold tracking-[0.14em] uppercase text-black
          leading-none">wikinotion</span>
        </a>
        <nav id="headerNav" class="hidden md:flex items-center space-x-4 xl:space-x-6 whitespace-nowrap text-sm
        font-medium text-gray-900" aria-label="메인 메뉴"></nav>
      </div>

      <div id="search-bar" class="relative">
        <form id="search-form" role="search" class="flex items-center w-64 border border-stone-400 rounded py-1 px-2 bg-white focus-within:border-stone-900 focus-within:shadow-sm transition-colors">
          <input id="search-input" type="text" autocomplete="off" placeholder="검색어 입력" class="flex-1 min-w-0 border-none outline-none bg-transparent text-xs p-2">
          <button id="clear-btn" type="button" aria-label="검색어 삭제" class="hidden w-5 h-5 rounded-full hover:text-red-300 text-gray-600 cursor-pointer items-center justify-center leading-none transition-colors">
            <span aria-hidden="true">&times;</span>
          </button>
          <button type="submit" aria-label="검색" class="w-8 h-8 border-none cursor-pointer flex items-center justify-center">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path>
            </svg>
          </button>
        </form>

        <div id="recent-searches" class="hidden absolute left-0 right-0 top-full mt-1.5 bg-white border border-stone-200 rounded shadow-lg z-50 overflow-hidden">
          <div class="flex items-center justify-between px-3 py-2 border-b border-stone-100 text-[11px] text-stone-400">
            <span>최근 검색어</span>
            <button id="clear-all-recent" type="button" class="hover:text-stone-700 transition-colors cursor-pointer">전체 삭제</button>
          </div>
          <ul id="recent-search-list" class="py-1 text-xs text-stone-700 font-normal">
            <!-- JS 동적 렌더링 -->
          </ul>
        </div>
      </div>
    </div>
  </header>
`;

// Header Menu Rendering
function renderHeaderNav() {
  const NavEl = document.getElementById('headerNav');
  if (NavEl) {
    NavEl.innerHTML = HEADER_NAV_DATA.map((menu) => {
      const iconHtml = menu.icon ? (MENU_ICONS[menu.icon] ?? '') : '';
      // #1. 하위 드롭다운이 있는 메뉴렌더링
      if (menu.children?.length) {
        const subItems = menu.children.map((sub) => `
          <li>
            <a href="${(sub.href)}"
                class="block px-4 py-2 hover:bg-gray-50 ${sub.highlight ? 'hover:text-red-600 font-semibold' : 'hover:text-black'}">
              ${sub.label}
            </a>
          </li>
        `).join('');

        return `
          <div class="relative group py-6 flex items-center">
            <a href="${(menu.href)}" class="nav-underline inline-flex items-center hover:text-gray-500 transition-colors gap-1">${iconHtml}<span>${menu.label}</span></a>
            <div class="absolute left-0 top-full w-40 bg-white border border-gray-200 shadow-lg py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
              <ul class="flex flex-col text-xs text-gray-600">${subItems}</ul>
            </div>
          </div>
        `;
      }

      // #2. 단일 링크 메뉴렌더링
      return `<a href="${(menu.href)}" class="nav-underline inline-flex items-center hover:text-gray-500 transition-colors gap-1">${iconHtml}<span>${menu.label}</span></a>`;
    }).join('');
  }
}

export function mountHeader(selector = '#site-header', options = {}) {
  const { onSearch } = options;
  const target = document.querySelector(selector);
  if (!target) return;

  target.innerHTML = HEADER_TEMPLATE;

  // 1. 기존 renderHeaderNav() 호출
  renderHeaderNav();
  // 2. 기존 검색창 / 최근 검색어 이벤트 리스너 초기화 함수 호출

  const searchBar = document.getElementById('search-bar');
  const searchForm = document.getElementById('search-form');
  const searchInput = document.getElementById('search-input');
  const clearBtn = document.getElementById('clear-btn');
  const recentBox = document.getElementById('recent-searches');
  const recentList = document.getElementById('recent-search-list');
  const clearAllBtn = document.getElementById('clear-all-recent');

  const STORAGE_KEY = 'wikinotion_recent_searches';
  const MAX_RECENT = 5;

  // 최근 검색어목록 : localStorage
  const getRecentSearches = () => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  };

  // 최근 검색어목록 저장 : localStorage
  const saveRecentSearch = (query) => {
    const list = getRecentSearches().filter((item) => item !== query);
    list.unshift(query);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_RECENT)));
  };

  // 검색어 삭제버튼 ver1
  searchInput.addEventListener('input', () => {
    const isEmpty = searchInput.value.length === 0;
    clearBtn.classList.toggle('hidden', isEmpty);
    clearBtn.classList.toggle('flex', !isEmpty);
    onSearch?.(searchInput.value);
  });

  // 최근 검색어목록 렌더링
  const renderRecentSearches = () => {
    const items = getRecentSearches();
    recentList.replaceChildren();

    if (items.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'px-3 py-3 text-center text-stone-400';
      empty.textContent = '최근 검색어가 없습니다.';
      recentList.appendChild(empty);
      clearAllBtn.classList.add('hidden');
      return;
    }

    clearAllBtn.classList.remove('hidden');

    items.forEach((keyword) => {
      const li = document.createElement('li');
      li.className = 'flex items-center justify-between px-3 py-1.5 hover:bg-stone-50';

      const termBtn = document.createElement('button');
      termBtn.type = 'button';
      termBtn.className = 'flex-1 text-left truncate cursor-pointer';
      termBtn.textContent = keyword;
      termBtn.addEventListener('click', () => {
        searchInput.value = keyword;
        // updateClearBtn();
        clearBtn.classList.remove('hidden');
        clearBtn.classList.add('flex');
        recentBox.classList.add('hidden');
        onSearch?.(keyword);
        // TODO: 바로 검색 실행 함수 호출 가능
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.ariaLabel = `${keyword} 삭제`;
      delBtn.className = 'ml-2 text-stone-400 hover:text-stone-700 cursor-pointer';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const next = getRecentSearches().filter((item) => item !== keyword);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        renderRecentSearches();
      });

      li.append(termBtn, delBtn);
      recentList.appendChild(li);
    });

  }
  // 삭제버튼 클릭
  clearBtn.addEventListener('click', () => {
    onSearch?.('');
    searchInput.value = '';
    clearBtn.classList.add('hidden');
    clearBtn.classList.remove('flex');
    searchInput.focus();
  });

  // 검색버튼 클릭
  searchForm.addEventListener('submit', (e) => {
    e.preventDefault(); // 페이지 새로고침 방지
    const query = searchInput.value.trim();
    if (!query) return;

    onSearch?.(query);
    saveRecentSearch(query);
    renderRecentSearches();
    recentBox.classList.add('hidden');
    console.log('검색어:', query);
    // TODO: 추후 검색 필터링 또는 검색 결과 렌더링 함수 호출
  });

  // 검색창 포커스 시 최근검색어 드롭다운 열기
  searchInput.addEventListener('focus', () => {
    renderRecentSearches();
    recentBox.classList.remove('hidden');
  });

  // 전체 삭제
  clearAllBtn.addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    renderRecentSearches();
  });

  // 최근검색어목록 닫기 : 키보드 ESC or 외부 클릭시 닫기
  document.addEventListener('click', (e) => {
    if (!searchBar.contains(e.target)) {
      recentBox.classList.add('hidden');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      recentBox.classList.add('hidden');
      searchInput.blur();
    }
  });
}