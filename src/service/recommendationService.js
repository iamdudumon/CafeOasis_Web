const Cafe = require("../repository/Cafe");
const CafeReview = require("../repository/CafeReview");
const RecommendationCache = require("../repository/RecommendationCache");

const WEIGHT = {
	REVIEW: 4,
	LIKE: 2,
};

async function getUserInteractedCafeIds(email) {
	const [likedIds, reviewedIds, bookmarked] = await Promise.all([
		CafeReview.findDistinctCafeIdsLikedBy(email),
		CafeReview.findDistinctCafeIdsReviewedBy(email),
		Cafe.findBookmarksByEmail(email),
	]);
	const bookmarkedIds = (bookmarked || []).map((c) => c._id.toString());
	const set = new Set([
		...(likedIds || []),
		...(reviewedIds || []),
		...bookmarkedIds,
	]);
	return Array.from(set);
}

async function buildCandidatesFromLikes(interactedIds) {
	const users = await CafeReview.findUsersWhoLikedCafes(interactedIds);
	const rows = await CafeReview.countCafesLikedByUsers(users, 300);
	return rows; // [{ _id: ObjectId, cnt: number }]
}

async function buildCandidatesFromReviews(interactedIds) {
	const users = await CafeReview.findUsersWhoReviewedCafes(interactedIds);
	const rows = await CafeReview.countCafesReviewedByUsers(users, 300);
	return rows;
}

const recommendationService = {
	async findForUser(email, { limit = 20 } = {}) {
		// 1) cache
		const cached = await RecommendationCache.getUserRecs(email);
		if (cached && cached.length) return cached.slice(0, limit);

		// 2) interactions
		const interactedIds = await getUserInteractedCafeIds(email);

		// 3) candidates via co-like/co-review
		const [likeCands, reviewCands] = await Promise.all([
			buildCandidatesFromLikes(interactedIds),
			buildCandidatesFromReviews(interactedIds),
		]);

		// 4) score merge
		const scores = new Map();
		const bump = (id, delta) => scores.set(id, (scores.get(id) || 0) + delta);

		likeCands.forEach((r) =>
			bump(r._id.toString(), WEIGHT.LIKE * (r.cnt || 1))
		);
		reviewCands.forEach((r) =>
			bump(r._id.toString(), WEIGHT.REVIEW * (r.cnt || 1))
		);

		// 5) filter out already interacted
		// interactedIds.forEach((id) => scores.delete(id));

		// 6) top ids
		const topIds = Array.from(scores.entries())
			.sort((a, b) => b[1] - a[1])
			.slice(0, Math.max(limit, 50))
			.map(([id]) => id);
		console.log(
			scores,
			// bump,
			cached,
			likeCands,
			reviewCands,
			interactedIds,
			topIds
		);
		if (topIds.length === 0) return [];

		// 7) hydrate cafe docs
		const cafes = await Cafe.findByIds(topIds);

		// 8) cache result (1h)
		await RecommendationCache.setUserRecs(email, cafes, 3600);

		return cafes.slice(0, limit);
	},
};

module.exports = recommendationService;
