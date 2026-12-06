import { CONFIG } from '../local_config.js';

const postGrid = document.getElementById("post-grid");
const tagBar = document.getElementById("tag-bar");
let allPosts = [];

// 1. 스켈레톤 로딩 UI (데이터 로딩 중 이탈 방지)
function renderSkeleton() {
  postGrid.innerHTML = Array(3)
    .fill("")
    .map(
      () => `
      <div class="card skeleton">
        <div class="skeleton-img"></div>
        <div class="card-body">
          <div class="skeleton-line short"></div>
          <div class="skeleton-line"></div>
        </div>
      </div>`
    )
    .join("");
}

// 2. functions/api/posts.js 연동 (fetch 호출)
async function fetchPosts() {
  renderSkeleton();
  try {
    const endpoint = `${CONFIG.API_BASE_URL}/api/posts`;
    const response = await fetch(endpoint);

    if (!response.ok) {
      throw new Error(`API 응답 오류 (HTTP ${response.status})`);
    }

    const data = await response.json();
    allPosts = data.posts || [];

    renderTags(allPosts);
    renderCards(allPosts);
  } catch (error) {
    postGrid.innerHTML = `<p class="error">글을 불러오지 못했습니다: ${error.message}</p>`;
    console.error("연동 오류:", error);
  }
}

// 3. 인터랙티브 태그 필터 바 생성
function renderTags(posts) {
  const uniqueTags = ["ALL", ...new Set(posts.flatMap((p) => p.tags.map((t) => t.name)))];

  tagBar.innerHTML = uniqueTags
    .map(
      (tag, idx) =>
        `<button class="tag-btn ${idx === 0 ? "active" : ""}" data-tag="${tag}">${tag}</button>`
    )
    .join("");

  tagBar.addEventListener("click", (e) => {
    if (!e.target.classList.contains("tag-btn")) return;

    document.querySelectorAll(".tag-btn").forEach((btn) => btn.classList.remove("active"));
    e.target.classList.add("active");

    const selected = e.target.dataset.tag;
    const filtered =
      selected === "ALL"
        ? allPosts
        : allPosts.filter((p) => p.tags.some((t) => t.name === selected));

    renderCards(filtered);
  });
}

// 4. 매거진형 카드 UI 렌더링 (첫 번째 글은 와이드 피처드 카드로 강조)
function renderCards(posts) {
  if (!posts.length) {
    postGrid.innerHTML = `<p>표시할 게시글이 없습니다.</p>`;
    return;
  }

  postGrid.innerHTML = posts
    .map(
      (post, index) => `
      <article class="card ${index === 0 ? "featured" : ""}">
        <div class="thumb-wrap">
          <img src="${post.cover}" alt="${post.title}" loading="lazy" />
        </div>
        <div class="card-body">
          <div class="tags">
            ${post.tags.map((t) => `<span class="badge">#${t.name}</span>`).join("")}
          </div>
          <h2>${post.title}</h2>
          <p class="summary">${post.summary}</p>
          <time>${post.date}</time>
        </div>
      </article>`
    )
    .join("");
}

fetchPosts();