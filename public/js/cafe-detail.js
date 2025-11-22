const container = document.getElementById("reviewsContainer");
const cafeId = document.getElementById("cafe_id").value;
const favoriteButton = document.getElementById("bookmarkButton");

const REVIEWS_PER_PAGE = 5;
let currentPage = 0;
let hasMore = true;

function searchCafes() {
	const targetElement = document.getElementById("search-target");
	const target = targetElement.value || null;
	if (!target) return;

	window.location.href = `/cafes?target=${encodeURIComponent(target)}`;
}

document.addEventListener("DOMContentLoaded", () => {
	loadReviews(0);

	// 즐겨찾기 상태 요청
	fetch(`/users/me/cafe-bookmarks/${cafeId}`, {
		method: "GET",
		headers: {
			"Content-Type": "application/json",
		},
	})
		.then((response) => {
			if (!response.ok) {
				favoriteButton.classList.toggle("bookmarked", false);
				return;
			}

			favoriteButton.classList.toggle("bookmarked", true);
		})
		.catch((error) => console.error("Fetching error:", error));
});

function loadReviews(pageNum) {
	fetch(
		`/cafes/reviews/${cafeId}?page_num=${pageNum}&page_size=${REVIEWS_PER_PAGE}`
	)
		.then((response) => {
			if (!response.ok) throw new Error(`Server error(${response.status})`);
			return response.json();
		})
		.then((reviews) => {
			if (pageNum > 0 && reviews.length === 0) {
				hasMore = false;
				updatePagingButtons();
				return;
			}
			currentPage = pageNum;
			hasMore = reviews.length === REVIEWS_PER_PAGE;
			updateReviewsHTML(reviews);
			document.getElementById("currentPage").innerText = pageNum + 1;
			updatePagingButtons();
		})
		.catch((error) => console.error("Fetching error:", error));
}

function updateReviewsHTML(reviews) {
	container.innerHTML = "";

	if (reviews.length > 0) {
		reviews.forEach((review, idx) => {
			const reviewElement = document.createElement("div");
			reviewElement.id = `reviewdiv_${idx}`;
			reviewElement.className =
				"relative bg-gray-50 border border-gray-100 rounded-2xl p-4 space-y-2";
			reviewElement.innerHTML = `
				<div class="flex items-center justify-between">
					<div class="text-sm font-semibold text-gray-800">${review.reviewer}</div>
					<div class="text-gray-400 text-xs">${new Date(
						review.date
					).toLocaleDateString()}</div>
				</div>
				<p class="text-gray-700 text-sm">${review.content}</p>
				<div class="flex items-center justify-between text-xs text-gray-500">
					<div>
						${"★".repeat(review.starring)}${"☆".repeat(5 - review.starring)}
						<span class="ml-1">(평점: ${review.starring}/5)</span>
					</div>
					<div class="flex items-center gap-3">
						<button class="text-blue-500 hover:text-blue-600" onclick="increaseLikeCnt(${idx}, '${
				review._id
			}')">
							좋아요
						</button>
						<span id="like_${idx}">(${review.likes})</span>
						<button class="text-red-400 hover:text-red-500" onclick="removeReview(${idx}, '${
				review._id
			}')">
							삭제
						</button>
					</div>
				</div>
			`;

			container.appendChild(reviewElement);
		});
	} else {
		container.innerHTML =
			'<div class="text-center text-gray-500 text-sm">아직 리뷰가 없습니다.</div>';
	}
}

function increaseLikeCnt(idx, reviewId) {
	const likeTag = document.getElementById(`like_${idx}`);

	fetch(`/cafes/reviews/${reviewId}/likes`, {
		method: "PATCH",
		headers: {
			"Content-Type": "application/json",
		},
	})
		.then((response) => {
			if (!response.ok) throw new Error(`Servier error(${response.status})`);

			const likeTagLength = likeTag.innerText.length;
			const likeTagValue = Number(
				likeTag.innerText.slice(1, likeTagLength - 1)
			);

			likeTag.innerText = `(${likeTagValue + 1})`;
		})
		.catch((error) => console.error("Fetching error:", error));
}

async function submitCafeReview() {
	const content = document.getElementById("content").value;
	const starring = document.querySelector(
		'input[name="starring"]:checked'
	)?.value;

	if (!content || !starring) {
		alert("리뷰 내용이나 별점이 비었습니다.");
		return;
	}
	try {
		const response = await fetch(`/cafes/reviews/${cafeId}`, {
			method: "post",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				cafe_id: cafeId,
				content: content,
				starring: starring,
			}),
		});

		if (!response.ok) throw new Error("리뷰 등록 실패, 서버측 error");
		loadReviews(0);
	} catch (err) {
		console.log(err);
	}
}

function removeReview(idx, reviewId) {
	fetch(`/cafes/${cafeId}/reviews/${reviewId}`, {
		method: "DELETE",
		headers: {
			"Content-Type": "application/json",
		},
	})
		.then((response) => {
			if (!response.ok) {
				response.json().then((data) => alert(data.message));
				throw new Error(`Servier error(${response.status})`);
			}

			loadReviews(currentPage);
		})
		.catch((error) => {
			console.error("Fetching error:", error);
		});
}

function updatePagination(direction) {
	const nextPageNum = currentPage + Number(direction);
	if (nextPageNum < 0) return;
	if (direction > 0 && !hasMore) return;
	loadReviews(nextPageNum);
}

function updatePagingButtons() {
	const prevBtn = document.getElementById("prevPage");
	const nextBtn = document.getElementById("nextPage");
	if (prevBtn) prevBtn.disabled = currentPage === 0;
	if (nextBtn) nextBtn.disabled = !hasMore;
}

function toggleBookmark(cafeId) {
	const isBookmarked = favoriteButton.classList.contains("bookmarked");

	fetch(`/users/me/cafe-bookmarks/${cafeId}`, {
		method: "PUT",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			isBookmarked: isBookmarked,
		}),
	})
		.then((response) => {
			if (!response.ok) throw new Error(`Server error(${response.status})`);

			if (isBookmarked) favoriteButton.classList.toggle("bookmarked", false);
			else favoriteButton.classList.toggle("bookmarked", true);
		})
		.catch((error) => console.error("Fetching error:", error));
}
