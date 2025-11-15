const mainContent = document.getElementById("mainContent");
const sectionTitle = document.getElementById("sectionTitle");
const sectionDescription = document.getElementById("sectionDescription");
const sectionSummary = document.getElementById("sectionSummary");
const sectionContentElement = document.getElementById("sectionContent");
const refreshButton = document.getElementById("recommendRefreshButton");
const tabButtons = document.querySelectorAll("[data-section]");
const summaryEls = {
	bookmarks: document.getElementById("summaryBookmarks"),
	reviews: document.getElementById("summaryReviews"),
	likes: document.getElementById("summaryLikes"),
};
const summaryCounts = {
	bookmarks: 0,
	reviews: 0,
	likes: 0,
};

let currentPage = 0;
let isLoading = false;
let hasMoreLikedReviews = true;
let isLikedReviewSection = false;
let likedReviewsTotal = 0;

const meta = {
	bookmarks: {
		title: "북마크한 카페",
		description: "내가 찜한 카페를 빠르게 확인하고 다시 방문해 보세요.",
	},
	reviews: {
		title: "내가 작성한 리뷰",
		description: "카페에서 남긴 진솔한 후기를 모아볼 수 있어요.",
	},
	"liked-reviews": {
		title: "내가 좋아요한 리뷰",
		description: "가치 있다고 느낀 리뷰를 한곳에서 모았습니다.",
	},
	recommendations: {
		title: "추천 카페",
		description: "내 활동을 바탕으로 오늘 꼭 가봐야 할 카페를 소개합니다.",
		showRefresh: true,
	},
};

function searchCafes() {
	const targetElement = document.getElementById("search-target");
	const target = targetElement.value || null;
	if (!target) return;
	window.location.href = `/cafes?target=${encodeURIComponent(target)}`;
}

function highlightTab(section) {
	tabButtons.forEach((button) => {
		const isActive = button.dataset.section === section;
		button.classList.toggle("bg-amber-100", isActive);
		button.classList.toggle("text-amber-800", isActive);
		button.classList.toggle("border-amber-200", isActive);
		button.classList.toggle("text-gray-600", !isActive);
		button.classList.toggle("border-gray-200", !isActive);
	});
}

function setSummaryCount(type, value) {
	const target = summaryEls[type];
	if (!target) return;
	const count = typeof value === "number" ? value : 0;
	summaryCounts[type] = count;
	target.textContent = count;
}

function setSectionMeta(section, summaryText = "") {
	const info = meta[section];
	if (!info) return;
	sectionTitle.textContent = info.title;
	sectionDescription.textContent = info.description || "";
	sectionSummary.textContent = summaryText;
	if (info.showRefresh) refreshButton.classList.remove("hidden");
	else refreshButton.classList.add("hidden");
}

function renderSkeletonCards(count = 4) {
	return `<div class="grid gap-4 sm:grid-cols-2 animate-pulse">
    ${Array.from({ length: count })
			.map(
				() => `
          <div class="rounded-2xl border border-gray-100 p-4 bg-gray-50 h-28"></div>
        `
			)
			.join("")}
  </div>`;
}

function renderEmptyState(title, description) {
	return `<div class="flex flex-col items-center justify-center text-center border border-dashed border-gray-200 rounded-2xl p-10 bg-gray-50/60">
    <div class="text-4xl mb-4">☕</div>
    <p class="text-lg font-semibold text-gray-800">${title}</p>
    <p class="text-sm text-gray-500 mt-1">${description}</p>
  </div>`;
}

function formatRating(rate) {
	if (typeof rate !== "number") return "-";
	return Number.parseFloat(rate).toFixed(1);
}

async function prefetchSummaryCounts() {
	try {
		const response = await fetch("/users/me/summary");
		if (!response.ok) throw new Error("Failed to fetch summary");
		const json = await response.json();
		const counts = json?.data?.counts || {};
		setSummaryCount("bookmarks", counts.bookmarks || 0);
		setSummaryCount("reviews", counts.reviews || 0);
		setSummaryCount("likes", counts.liked_reviews || 0);
	} catch (err) {
		console.error("Failed to prefetch summary counts", err);
	}
}

function loadSection(section) {
	mainContent.classList.remove("hidden");
	highlightTab(section);
	switch (section) {
		case "bookmarks":
			loadBookmarks();
			break;
		case "reviews":
			loadReviews();
			break;
		case "liked-reviews":
			loadLikedReviews();
			break;
		default:
			loadRecommendations();
	}
}

function loadBookmarks() {
	isLikedReviewSection = false;
	setSectionMeta("bookmarks", "모아둔 카페를 정리했어요.");
	sectionContentElement.innerHTML = renderSkeletonCards(3);

	fetch("/users/me/cafe-bookmarks")
		.then((response) => {
			if (!response.ok) throw new Error("Failed to fetch favorite cafes");
			return response.json();
		})
		.then(({ data }) => {
			if (!data.bookmarks.length) {
				setSectionMeta("bookmarks", "북마크를 추가하면 바로 확인할 수 있어요.");
				setSummaryCount("bookmarks", 0);
				sectionContentElement.innerHTML = renderEmptyState(
					"북마크한 카페가 없습니다.",
					"관심 있는 카페를 저장해두면 빠르게 찾아볼 수 있어요."
				);
				return;
			}

			setSectionMeta(
				"bookmarks",
				`${data.bookmarks.length}개의 카페를 북마크에 저장했습니다.`
			);
			setSummaryCount("bookmarks", data.bookmarks.length);
			sectionContentElement.innerHTML = `
        <div class="grid gap-4 sm:grid-cols-2">
          ${data.bookmarks.map(renderBookmarkCard).join("")}
        </div>
      `;
		})
		.catch((error) => {
			console.error(error);
			sectionContentElement.innerHTML = renderEmptyState(
				"데이터를 불러오지 못했습니다.",
				"잠시 후 다시 시도해주세요."
			);
		});
}

function renderBookmarkCard(cafe) {
	return `<article class="rounded-2xl border border-gray-100 p-4 bg-gradient-to-b from-white to-gray-50 hover:shadow-lg transition">
    <div class="flex justify-between gap-3">
      <div>
        <a href="/cafes/${
					cafe._id
				}" class="text-lg font-semibold text-gray-800 hover:text-amber-600">
          ${cafe.cafe_name}
        </a>
        <p class="text-sm text-gray-500 mt-1">
          ${cafe.address || "주소 정보가 없습니다."}
        </p>
      </div>
      <div class="text-right">
        <span class="text-xs text-gray-400">평균</span>
        <p class="text-xl font-bold text-amber-500">${formatRating(
					cafe.starring
				)}</p>
      </div>
    </div>
  </article>`;
}

function loadReviews() {
	isLikedReviewSection = false;
	setSectionMeta("reviews", "카페 경험을 다른 사람과 공유했어요.");
	sectionContentElement.innerHTML = renderSkeletonCards(3);

	fetch("/users/me/cafe-reviews")
		.then((response) => {
			if (!response.ok) throw new Error("Failed to fetch reviews");
			return response.json();
		})
		.then(({ data }) => {
			if (!data.reviews.length) {
				setSectionMeta("reviews", "아직 작성한 리뷰가 없습니다.");
				setSummaryCount("reviews", 0);
				sectionContentElement.innerHTML = renderEmptyState(
					"리뷰가 없어요.",
					"방문한 카페의 경험을 첫 리뷰로 기록해보세요!"
				);
				return;
			}

			setSectionMeta(
				"reviews",
				`${data.reviews.length}개의 진솔한 리뷰를 남겼습니다.`
			);
			setSummaryCount("reviews", data.reviews.length);
			sectionContentElement.innerHTML = data.reviews
				.map((review) => renderReviewCard(review))
				.join("");
		})
		.catch((error) => {
			console.error(error);
			sectionContentElement.innerHTML = renderEmptyState(
				"데이터를 불러오지 못했습니다.",
				"잠시 후 다시 시도해주세요."
			);
		});
}

function renderReviewCard(review) {
	return `<article class="rounded-2xl border border-gray-100 p-5 hover:shadow-lg transition bg-white">
    <div class="flex items-start justify-between gap-4">
      <div>
        <a href="/cafes/${
					review.cafe_id
				}" class="text-lg font-semibold text-gray-800 hover:text-amber-600">
          ${review.cafe_info.cafe_name}
        </a>
        <p class="text-xs text-gray-400 mt-1">${new Date(
					review.date
				).toLocaleDateString("ko-KR")}</p>
      </div>
    </div>
    <p class="text-sm text-gray-700 mt-3 leading-relaxed">${review.content}</p>
  </article>`;
}

function loadLikedReviews(pageNum = 0) {
	if (pageNum === 0) {
		currentPage = 0;
		sectionContentElement.scrollTop = 0;
		hasMoreLikedReviews = true;
		likedReviewsTotal = 0;
		sectionContentElement.innerHTML = renderSkeletonCards(2);
		setSectionMeta("liked-reviews", "좋아요한 리뷰를 모으는 중입니다.");
	}
	isLikedReviewSection = true;
	isLoading = true;

	fetch(`/users/me/liked-reviews?page_num=${pageNum}`)
		.then((response) => {
			if (!response.ok) throw new Error("Failed to fetch liked reviews");
			return response.json();
		})
		.then(({ data }) => {
			if (pageNum === 0) sectionContentElement.innerHTML = "";

			if (!data.reviews.length) {
				if (pageNum === 0) {
					setSectionMeta(
						"liked-reviews",
						"마음에 드는 리뷰에 좋아요를 눌러보세요."
					);
					setSummaryCount("likes", 0);
					sectionContentElement.innerHTML = renderEmptyState(
						"좋아요한 리뷰가 없습니다.",
						"영감을 준 리뷰를 발견했다면 좋아요를 눌러보세요!"
					);
				}
				hasMoreLikedReviews = false;
				return;
			}

			setSectionMeta(
				"liked-reviews",
				"Loved 리뷰를 모아두었어요. 더 보려면 스크롤하세요."
			);
			const batchCount = data.reviews.reduce(
				(total, group) => total + group.reviews.length,
				0
			);
			likedReviewsTotal += batchCount;
			setSummaryCount("likes", likedReviewsTotal);
			const newGroups = data.reviews.map(renderLikedReviewGroup).join("");
			sectionContentElement.innerHTML += newGroups;
		})
		.catch((error) => {
			console.error(error);
			if (pageNum === 0) {
				sectionContentElement.innerHTML = renderEmptyState(
					"데이터를 불러오지 못했습니다.",
					"잠시 후 다시 시도해주세요."
				);
			}
		})
		.finally(() => {
			isLoading = false;
		});
}

function renderLikedReviewGroup(group) {
	return `<article class="rounded-2xl border border-gray-100 p-5 bg-white hover:shadow-lg transition">
    <div class="flex items-center justify-between gap-4 border-b border-gray-100 pb-3 mb-3">
      <a href="/cafes/${
				group.cafe_info.cafe_id
			}" class="text-lg font-semibold text-gray-800 hover:text-amber-600">
        ${group.cafe_info.cafe_name}
      </a>
      <span class="text-xs font-semibold text-amber-600 bg-amber-50 px-3 py-1 rounded-full">
        좋아요 ${group.reviews.length}
      </span>
    </div>
    <div class="space-y-3">
      ${group.reviews
				.map(
					(review) => `
          <div class="p-3 rounded-lg bg-gray-50">
            <p class="text-sm text-gray-700 leading-relaxed">${review.content}</p>
            <p class="text-xs text-gray-500 text-right mt-2">좋아요 ${review.likes}</p>
          </div>
        `
				)
				.join("")}
    </div>
  </article>`;
}

function loadRecommendations(forceRefresh = false) {
	isLikedReviewSection = false;
	setSectionMeta("recommendations", "취향을 반영한 추천을 불러오는 중입니다.");
	sectionContentElement.innerHTML = renderSkeletonCards(4);

	fetch(
		`/users/me/recommendations?limit=20${
			forceRefresh ? "&_t=" + Date.now() : ""
		}`
	)
		.then((response) => {
			if (!response.ok) throw new Error("Failed to fetch recommendations");
			return response.json();
		})
		.then((payload) => {
			const cafes = payload.data.cafes || [];
			if (!cafes.length) {
				setSectionMeta(
					"recommendations",
					"북마크, 좋아요, 리뷰를 남기면 더 정확한 추천을 제공해요."
				);
				sectionContentElement.innerHTML = renderEmptyState(
					"추천 결과가 아직 없어요.",
					"카페를 북마크하거나 리뷰를 남겨 취향을 알려주세요!"
				);
				return;
			}

			setSectionMeta(
				"recommendations",
				`${cafes.length}개의 맞춤 추천을 준비했어요.`
			);
			sectionContentElement.innerHTML = `
        <div class="grid gap-4 lg:grid-cols-2">
          ${cafes.map(renderRecommendationCard).join("")}
        </div>
      `;
		})
		.catch((error) => {
			console.error(error);
			sectionContentElement.innerHTML = renderEmptyState(
				"추천 데이터를 불러오지 못했습니다.",
				"네트워크 상태를 확인한 뒤 다시 시도해주세요."
			);
		});
}

function renderRecommendationCard(cafe) {
	return `<article class="rounded-3xl border border-amber-100/60 p-6 bg-white/90 shadow-[0_25px_45px_rgba(15,23,42,0.08)] hover:-translate-y-1 transition">
    <div class="flex items-start justify-between gap-4">
      <div class="space-y-1">
        <p class="text-xs font-semibold text-amber-500 uppercase tracking-[0.4em]">
          For you
        </p>
        <a href="/cafes/${
					cafe._id
				}" class="text-2xl font-semibold text-gray-900 hover:text-amber-600">
          ${cafe.cafe_name}
        </a>
        <p class="text-sm text-gray-500 mt-1">
          ${cafe.address || "주소 정보가 없습니다."}
        </p>
      </div>
      <div class="rounded-2xl bg-amber-50 p-3 text-center min-w-[72px]">
        <p class="text-xs text-gray-400">평점</p>
        <p class="text-2xl font-bold text-amber-500">${formatRating(
					cafe.starring
				)}</p>
      </div>
    </div>
    <div class="mt-5 flex items-center justify-between gap-3">
      <div class="flex items-center gap-2 text-sm text-gray-500">
        <span class="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 text-gray-600">
          <span class="text-amber-500">★</span>
          ${cafe.starring ? "인기 급상승" : "새로 발견"}
        </span>
      </div>
      <a
        href="/cafes/${cafe._id}"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gray-900 text-white text-sm font-semibold hover:bg-gray-800"
      >
        자세히 보기
        <span aria-hidden="true">→</span>
      </a>
    </div>
  </article>`;
}

sectionContentElement.addEventListener("scroll", () => {
	if (
		isLikedReviewSection &&
		hasMoreLikedReviews &&
		!isLoading &&
		sectionContentElement.scrollTop + sectionContentElement.clientHeight >=
			sectionContentElement.scrollHeight - 200
	) {
		currentPage++;
		loadLikedReviews(currentPage);
	}
});

// 첫 로딩 시 추천 카페 보여주기
prefetchSummaryCounts().finally(() => {
	loadSection("recommendations");
});
