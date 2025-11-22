const cafeContainer = document.getElementById("cafe-list");
const searchInput = document.getElementById("search-target");
const nearSection = document.getElementById("nearbySection");
const mapSection = document.getElementById("mapSection");
const listSection = document.getElementById("listSection");
const layoutWrapper = document.getElementById("layoutWrapper");
const params = new URLSearchParams(window.location.search);

let currentPage = 0;
let isLoading = false;
let hasMore = true;

function searchCafes(pageNum = 0) {
	const query = searchInput?.value || params.get("target");
	if (!query) return;
	applyLayoutByQuery(query);

	if (pageNum === 0) {
		cafeContainer.innerHTML = "";
		hasMore = true;
	}

	isLoading = true;

	fetch(
		`/cafes/search?target=${encodeURIComponent(query)}&page_num=${pageNum}`,
		{
			method: "GET",
			headers: {
				"Content-Type": "application/json",
			},
		}
	)
		.then((response) => {
			if (!response.ok) throw new Error(`Server error(${response.status})`);
			return response.json();
		})
		.then((res) => {
			const cafes = res.data.cafes;

			window.history.replaceState(
				{},
				"",
				`/cafes?target=${encodeURIComponent(query)}`
			);

			// 만약 불러온 데이터가 없으면 더 이상 로드할 데이터가 없음 처리
			if (cafes.length === 0) {
				if (pageNum === 0) {
					cafeContainer.innerHTML =
						"<p class='text-gray-600'>검색 결과가 없습니다.</p>";
				}
				hasMore = false;
				return;
			}

			cafes.forEach((cafe) => {
				cafeContainer.innerHTML += `
          <article class="rounded-2xl border border-gray-100 p-4 shadow-sm hover:shadow-lg transition bg-white/90">
            <div class="flex flex-col md:flex-row gap-4">
              <div class="md:w-40 h-32 bg-gray-100 rounded-2xl overflow-hidden flex-shrink-0">
                <img src="${cafe.image_link || "/oasis_logo.png"}" alt="${
					cafe.cafe_name
				}" class="w-full h-full object-cover" />
              </div>
              <div class="flex-1 space-y-2">
                <div class="flex items-center justify-between gap-3 flex-wrap">
                  <a href="/cafes/${
										cafe._id
									}" class="text-xl font-semibold text-gray-900 hover:text-amber-600">
                    ${cafe.cafe_name}
                  </a>
                  <span class="inline-flex items-center gap-1 text-sm font-semibold text-amber-600 bg-amber-50 px-3 py-1 rounded-full">
                    ★ ${
											typeof cafe.starring === "number"
												? cafe.starring.toFixed(1)
												: "0.0"
										}
                  </span>
                </div>
                <p class="text-sm text-gray-500">${
									cafe.address || "주소 정보가 없습니다."
								}</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600">
                  <p><span class="text-gray-400">전화</span> ${
										cafe.phone_number || "제공하지 않음"
									}</p>
                  <p><span class="text-gray-400">영업 시간</span> ${
										cafe.business_hours || "제공하지 않음"
									}</p>
                </div>
              </div>
            </div>
          </article>
        `;
			});
		})
		.catch((error) => console.error("Fetching error:", error))
		.finally(() => {
			isLoading = false;
		});
}

searchCafes(0);
if (cafeContainer) {
	cafeContainer.addEventListener("scroll", () => {
		if (
			hasMore &&
			!isLoading &&
			cafeContainer.scrollTop + cafeContainer.clientHeight >=
				cafeContainer.scrollHeight - 200
		) {
			currentPage++;
			searchCafes(currentPage);
		}
	});
}

if (searchInput) {
	searchInput.addEventListener("keypress", (event) => {
		if (event.key === "Enter") {
			event.preventDefault();
			currentPage = 0;
			searchCafes(0);
		}
	});
	searchInput.addEventListener("input", (event) => {
		if (!event.target.value) {
			params.delete("target");
			applyLayoutByQuery("");
		}
	});
}

function applyLayoutByQuery(forcedQuery) {
	const query = forcedQuery ?? searchInput?.value ?? params.get("target");
	const hasTarget = Boolean(query);

	if (hasTarget) {
		nearSection?.classList.add("hidden");
		mapSection?.classList.add("hidden");
		layoutWrapper?.classList.remove("lg:flex-row");
		layoutWrapper?.classList.add("lg:flex-col");
		listSection?.classList.add("w-full");
		listSection?.classList.remove("hidden");
	} else {
		nearSection?.classList.remove("hidden");
		mapSection?.classList.remove("hidden");
		layoutWrapper?.classList.remove("lg:flex-col");
		layoutWrapper?.classList.add("lg:flex-row");
		listSection?.classList.remove("w-full");
		listSection?.classList.add("hidden");
	}
}

applyLayoutByQuery();

const initialTarget = params.get("target");
if (initialTarget && searchInput) {
	searchInput.value = initialTarget;
	searchCafes(0);
}
