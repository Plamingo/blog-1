let CONFIG = {
  API_BASE_URL: "",
  BLOG_TITLE: "ATELIER LOG",
};

async function loadConfig() {
  const isLocal =
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "localhost";

  if (!isLocal) return; // 배포 환경에서는 local_config.js를 아예 요청하지 않음

  try {
    const mod = await import("../local_config.js");
    if (mod.CONFIG) CONFIG = { ...CONFIG, ...mod.CONFIG };
  } catch {
    // 로컬에 local_config.js가 없으면 기본값 유지
  }
}

const postGrid = document.getElementById("post-grid");
const tagBar = document.getElementById("tag-bar");
const navTopicList = document.getElementById("nav-topic-list");
const mobileTopicList = document.getElementById("mobile-topic-list");
const siteTitleEl = document.getElementById("site-title");
let allPosts = [];
let currentTag = "ALL";

// 사이트 타이틀 동기화
if (CONFIG.BLOG_TITLE && siteTitleEl) {
  siteTitleEl.textContent = CONFIG.BLOG_TITLE;
}

/* =========================================================
   1. 상단 드롭다운 메뉴 & 모바일 드로어 애니메이션 컨트롤러
   ========================================================= */
function initDropdownMenus() {
  const dropdownGroups = document.querySelectorAll(".dropdown-group");

  const openMenu = (group) => {
    // 다른 열린 메뉴 먼저 닫기
    dropdownGroups.forEach((other) => {
      if (other !== group) closeMenu(other);
    });
    const menu = group.querySelector(".dropdown-menu");
    const chevron = group.querySelector(".dropdown-chevron");
    const trigger = group.querySelector(".dropdown-trigger");

    menu.classList.remove("invisible", "opacity-0", "translate-y-2", "scale-95");
    menu.classList.add("visible", "opacity-100", "translate-y-0", "scale-100");
    chevron?.classList.add("rotate-180");
    trigger?.setAttribute("aria-expanded", "true");
  };

  const closeMenu = (group) => {
    const menu = group.querySelector(".dropdown-menu");
    const chevron = group.querySelector(".dropdown-chevron");
    const trigger = group.querySelector(".dropdown-trigger");

    menu.classList.add("invisible", "opacity-0", "translate-y-2", "scale-95");
    menu.classList.remove("visible", "opacity-100", "translate-y-0", "scale-100");
    chevron?.classList.remove("rotate-180");
    trigger?.setAttribute("aria-expanded", "false");
  };

  dropdownGroups.forEach((group) => {
    const trigger = group.querySelector(".dropdown-trigger");

    // 데스크톱 호버 시 부드럽게 열리고 닫힘
    group.addEventListener("mouseenter", () => openMenu(group));
    group.addEventListener("mouseleave", () => closeMenu(group));

    // 클릭/터치 토글 지원
    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const isExpanded = trigger.getAttribute("aria-expanded") === "true";
      isExpanded ? closeMenu(group) : openMenu(group);
    });
  });

  // 바깥 영역 클릭 시 모든 드롭다운 닫기
  document.addEventListener("click", () => {
    dropdownGroups.forEach((group) => closeMenu(group));
  });

  // 모바일 햄버거 메뉴 토글 (CSS Grid row 애니메이션)
  const mobileBtn = document.getElementById("mobile-menu-btn");
  const mobileDrawer = document.getElementById("mobile-drawer");
  mobileBtn?.addEventListener("click", () => {
    const isOpen = mobileDrawer.classList.contains("grid-rows-[1fr]");
    if (isOpen) {
      mobileDrawer.classList.replace("grid-rows-[1fr]", "grid-rows-[0fr]");
      mobileDrawer.classList.replace("opacity-100", "opacity-0");
    } else {
      mobileDrawer.classList.replace("grid-rows-[0fr]", "grid-rows-[1fr]");
      mobileDrawer.classList.replace("opacity-0", "opacity-100");
    }
  });

  // Home / 로고 클릭 시 전체 글로 초기화
  document.querySelectorAll("[data-filter-reset]").forEach((btn) => {
    btn.addEventListener("click", () => filterByTag("ALL"));
  });
}

/* =========================================================
   2. 웜 리넨 톤 스켈레톤 로딩 UI
   ========================================================= */
function renderSkeleton() {
  postGrid.innerHTML = Array(4)
    .fill("")
    .map(
      (_, idx) => `
      <div class="${idx === 0 ? "md:col-span-2 lg:col-span-3 grid md:grid-cols-12" : ""} overflow-hidden rounded-2xl border border-euro-border bg-euro-paper">
        <div class="${idx === 0 ? "md:col-span-7 h-64 md:h-80" : "h-48"} animate-pulse bg-euro-linen"></div>
        <div class="${idx === 0 ? "md:col-span-5" : ""} flex flex-col justify-center space-y-3 p-6">
          <div class="h-4 w-20 animate-pulse rounded-full bg-euro-linen"></div>
          <div class="h-6 w-3/4 animate-pulse rounded-lg bg-euro-linen"></div>
          <div class="h-4 w-full animate-pulse rounded-lg bg-euro-linen/70"></div>
          <div class="h-4 w-2/3 animate-pulse rounded-lg bg-euro-linen/70"></div>
        </div>
      </div>`
    )
    .join("");
}
/* =========================================================
   3. Notion API (functions/api/posts.js) 데이터 호출
   ========================================================= */
async function fetchPosts() {
  renderSkeleton();
  // return; // 테스트용 스켈레톤 UI만 렌더링하고 fetch 호출 중단
  try {
    const endpoint = `${CONFIG.API_BASE_URL}/api/posts`;
    const response = await fetch(endpoint);

    if (!response.ok) {
      throw new Error(`API 응답 오류 (HTTP ${response.status})`);
    }

    const data = await response.json();
    allPosts = data.posts || [];

    renderNavigationAndTags(allPosts);
    renderCards(allPosts);
  } catch (error) {
    postGrid.innerHTML = `
    <div class="col-span-full rounded-2xl border border-euro-terracotta/30 bg-euro-terracotta/10 p-6 text-center text-euro-terracottaDark">
      <p class="font-semibold">게시글을 불러오지 못했습니다.</p>
      <p class="mt-1 text-sm opacity-80">${error.message}</p>
    </div>`;
    console.error("연동 오류:", error);
  }
}

/* =========================================================
   4. 상단 드롭다운 Topics & 빠른 필터 바 동기화
   ========================================================= */
function filterByTag(tag) {
  currentTag = tag;

  // 알약 버튼 활성화 상태 업데이트
  document.querySelectorAll(".tag-pill").forEach((btn) => {
    const isActive = btn.dataset.tag === tag;
    btn.className = isActive
      ? "tag-pill rounded-full bg-euro-terracotta px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition-all"
      : "tag-pill rounded-full border border-euro-border bg-euro-paper px-4 py-1.5 text-xs font-medium text-euro-muted transition-all hover:border-euro-ink/30 hover:text-euro-ink";
  });

  const filtered =
    tag === "ALL"
      ? allPosts
      : allPosts.filter((p) => p.tags.some((t) => t.name === tag));

  renderCards(filtered);
}

function renderNavigationAndTags(posts) {
  // 태그별 글 개수 계산
  const tagCounts = {};
  posts.forEach((p) => {
    p.tags.forEach((t) => {
      tagCounts[t.name] = (tagCounts[t.name] || 0) + 1;
    });
  });

  const uniqueTags = ["ALL", ...Object.keys(tagCounts)];

  // 1) 본문 상단 알약(Pill) 필터 바
  tagBar.innerHTML = uniqueTags
    .map((tag) => {
      const count = tag === "ALL" ? posts.length : tagCounts[tag];
      const isActive = tag === currentTag;
      return `
        <button
          data-tag="${tag}"
          class="tag-pill ${
            isActive
              ? "rounded-full bg-euro-terracotta px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition-all"
              : "rounded-full border border-euro-border bg-euro-paper px-4 py-1.5 text-xs font-medium text-euro-muted transition-all hover:border-euro-ink/30 hover:text-euro-ink"
          }"
        >
          ${tag === "ALL" ? "All Stories" : `#${tag}`}
          <span class="ml-1 opacity-75">${count}</span>
        </button>`;
    })
    .join("");

  // 2) 데스크톱 상단 드롭다운 Topics 메뉴 채우기
  if (navTopicList) {
    navTopicList.innerHTML = uniqueTags
      .map((tag) => {
        const count = tag === "ALL" ? posts.length : tagCounts[tag];
        return `
          <button data-nav-tag="${tag}" class="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-euro-ink/80 transition-colors hover:bg-euro-cream hover:text-euro-terracotta">
            <span>${tag === "ALL" ? "전체 아티클 보기" : `# ${tag}`}</span>
            <span class="rounded-full bg-euro-linen px-2 py-0.5 text-xs font-medium text-euro-muted">${count}</span>
          </button>`;
      })
      .join("");
  }

  // 3) 모바일 드로어 Topics 채우기
  if (mobileTopicList) {
    mobileTopicList.innerHTML = uniqueTags
      .map(
        (tag) => `
        <button data-nav-tag="${tag}" class="rounded-lg bg-slate-800/80 px-2.5 py-1 text-xs text-slate-300 hover:bg-indigo-500 hover:text-white">
          ${tag === "ALL" ? "ALL" : `#${tag}`}
        </button>`
      )
      .join("");
  }

  // 이벤트 바인딩
  document.querySelectorAll("[data-tag]").forEach((btn) => {
    btn.addEventListener("click", () => filterByTag(btn.dataset.tag));
  });

  document.querySelectorAll("[data-nav-tag]").forEach((btn) => {
    btn.addEventListener("click", () => {
      filterByTag(btn.dataset.navTag);
      document.getElementById("post-grid")?.scrollIntoView({ behavior: "smooth" });
    });
  });
}

// 4. 매거진형 카드 UI 렌더링 (첫 번째 글은 와이드 피처드 카드로 강조)
function renderCards(posts) {
  if (!posts.length) {
    postGrid.innerHTML = `
      <div class="col-span-full rounded-2xl border border-slate-800 bg-slate-900/50 py-16 text-center text-slate-400">
        해당 토픽에 등록된 게시글이 없습니다.
      </div>`;
    return;
  }

  postGrid.innerHTML = posts
    .map((post, index) => {
      const isFeatured = index === 0 && currentTag === "ALL";
      const badges = post.tags
        .map(
          (t) =>
            `<span class="rounded-md bg-indigo-500/15 px-2.5 py-0.5 text-xs font-semibold text-indigo-300">#${t.name}</span>`
        )
        .join("");

      // 첫 번째 글: 에디토리얼 커버 스토리 카드
      if (isFeatured) {
        return `
          <article id="featured" class="group relative overflow-hidden rounded-3xl border border-euro-border bg-euro-paper transition-all duration-300 hover:-translate-y-1 hover:border-euro-terracotta/40 hover:shadow-[0_24px_48px_-16px_rgba(28,27,24,0.1)] md:col-span-2 lg:col-span-3">
            <a href="./post.html?slug=${encodeURIComponent(post.slug)}" class="grid md:grid-cols-12">
              <div class="relative aspect-video overflow-hidden bg-euro-linen md:col-span-7 md:aspect-auto md:min-h-[360px]">
                <img src="${post.cover}" alt="${post.title}" class="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
              </div>
              <div class="flex flex-col justify-center p-7 sm:p-10 md:col-span-5">
                <div class="mb-4 flex flex-wrap items-center gap-2">
                  <span class="rounded-full bg-euro-olive px-3 py-0.5 font-serif text-xs italic text-euro-cream">
                    Cover Story
                  </span>
                  ${badges}
                </div>
                <h2 class="text-2xl font-bold leading-snug text-euro-ink transition-colors group-hover:text-euro-terracotta sm:text-3xl">
                  ${post.title}
                </h2>
                <p class="mt-3.5 line-clamp-3 text-sm leading-relaxed text-euro-muted">
                  ${post.summary || "본문 내용을 확인해 보세요."}
                </p>
                <div class="mt-8 flex items-center justify-between border-t border-euro-border pt-4 text-xs text-euro-muted">
                  <time class="font-serif italic">${post.date}</time>
                  <span class="font-semibold text-euro-terracotta transition-transform duration-200 group-hover:translate-x-1">
                    Read Story →
                  </span>
                </div>
              </div>
            </a>
          </article>`;
      }

      // 일반 아티클 카드
      return `
        <article class="group flex flex-col overflow-hidden rounded-2xl border border-euro-border bg-euro-paper transition-all duration-300 hover:-translate-y-1.5 hover:border-euro-terracotta/40 hover:shadow-[0_20px_40px_-15px_rgba(28,27,24,0.08)]">
          <a href="./post.html?slug=${encodeURIComponent(post.slug)}" class="flex h-full flex-col">
            <div class="aspect-[16/10] overflow-hidden bg-euro-linen">
              <img src="${post.cover}" alt="${post.title}" loading="lazy" class="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
            </div>
            <div class="flex flex-1 flex-col p-6">
              <div class="mb-3 flex flex-wrap gap-1.5">
                ${badges}
              </div>
              <h3 class="line-clamp-2 text-lg font-bold leading-snug text-euro-ink transition-colors group-hover:text-euro-terracotta">
                ${post.title}
              </h3>
              <p class="mt-2.5 line-clamp-2 text-sm leading-relaxed text-euro-muted">
                ${post.summary || ""}
              </p>
              <div class="mt-auto flex items-center justify-between border-t border-euro-border/60 pt-4 text-xs text-euro-muted">
                <time class="font-serif italic">${post.date}</time>
                <span class="font-medium text-euro-ink/60 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-euro-terracotta">
                  →
                </span>
              </div>
            </div>
          </a>
        </article>`;
    })
    .join("");
}

/* =========================================================
   6. 히어로 '오늘의 한 문장(Today's Boost)' 셔플 위젯
   ========================================================= */
function initDailyQuoteWidget() {
  const quotes = [
    { text: "작은 진전이라도 매일 쌓이면, 어느새 가장 멀리 와 있는 나를 만나게 됩니다.", author: "Daily Note" },
    { text: "완벽한 타이밍을 기다리지 마세요. 지금의 작은 시작이 내일의 가장 큰 무기가 됩니다.", author: "Morning Ritual" },
    { text: "좋은 물건 하나가 일상의 리듬을 바꾸고, 좋은 문장 하나가 하루의 방향을 바꿉니다.", author: "Maison Note" },
    { text: "오늘 조금 흔들렸더라도 괜찮습니다. 뿌리 깊은 나무도 바람에는 흔들리며 자랍니다.", author: "Seneca Inspired" },
    { text: "당신의 하루를 특별하게 만드는 건 거창한 사건이 아니라, 지금 선택한 작은 취향입니다.", author: "Curated Life" },
  ];

  const textEl = document.getElementById("daily-quote-text");
  const authorEl = document.getElementById("daily-quote-author");
  const btn = document.getElementById("quote-shuffle-btn");
  if (!textEl || !btn) return;

  let currentIndex = 0;

  btn.addEventListener("click", () => {
    currentIndex = (currentIndex + 1) % quotes.length;
    textEl.classList.add("opacity-0");
    authorEl.classList.add("opacity-0");

    setTimeout(() => {
      textEl.textContent = `“${quotes[currentIndex].text}”`;
      authorEl.textContent = `— ${quotes[currentIndex].author}`;
      textEl.classList.remove("opacity-0");
      authorEl.classList.remove("opacity-0");
    }, 180);
  });
}

async function init() {
  await loadConfig();
  if (CONFIG.BLOG_TITLE && siteTitleEl) {
    siteTitleEl.textContent = CONFIG.BLOG_TITLE;
  }
  initDropdownMenus();
  fetchPosts();
  initDailyQuoteWidget();
}

init();