const { ObjectId } = require("mongodb");
const db = require("../db/mongo_db");

const CafeReview = {
	collection: "cafe_reviews",
	async findCafeReviewsByCafeId(cafe_id, pageNum, pageSize = 20) {
		const skip = pageNum * pageSize;
		const pipeline = [
			{ $match: { cafe_id: new ObjectId(cafe_id) } },
			{
				$sort: { _id: -1 },
			},
			{ $skip: skip },
			{ $limit: pageSize },
			{ $project: { cafe_id: 0, like_users: 0 } },
		];
		const reviews = await db.query(this.collection, "aggregate", pipeline);

		return reviews;
	},
	async insertCafeReview(cafeId, reviewer, content, starring) {
		const queryJson = {
			cafe_id: new ObjectId(cafeId),
			reviewer: reviewer,
			content: content,
			starring: starring,
			date: new Date(),
			likes: 0,
			like_users: [],
		};
		const result = await db.query(this.collection, "insertOne", queryJson);

		return result;
	},
	async removeCafeReview(cafeId, reviewId, email) {
		const queryJson = {
			_id: new ObjectId(reviewId),
			cafe_id: new ObjectId(cafeId),
			reviewer: email, // 요청한 사용자 검증
		};
		const result = await db.query(this.collection, "deleteOne", queryJson);

		return result;
	},

	async updateReviewLike(reviewId, email, addedCnt) {
		const queryJson = {
			_id: new ObjectId(reviewId),
			"like_users.liked_email": { $ne: email },
		};
		const updateJson = {
			$inc: { likes: +addedCnt },
			$push: { like_users: { liked_email: email, date: new Date() } },
		};
		const result = await db.query(
			this.collection,
			"updateOne",
			queryJson,
			updateJson
		);

		return result;
	},

	async countReviewsByReviewer(email) {
		const pipeline = [
			{ $match: { reviewer: email } },
			{ $group: { _id: null, cnt: { $sum: 1 } } },
		];
		const rows = await db.query(this.collection, "aggregate", pipeline);
		return rows.length ? rows[0].cnt : 0;
	},

	async countLikedReviewsByEmail(email) {
		const pipeline = [
			{ $match: { "like_users.liked_email": email } },
			{ $group: { _id: null, cnt: { $sum: 1 } } },
		];
		const rows = await db.query(this.collection, "aggregate", pipeline);
		return rows.length ? rows[0].cnt : 0;
	},

	async findReviewsByReviewerEmail(email) {
		const pipeline = [
			{
				$match: { reviewer: email },
			},
			{
				$lookup: {
					from: "cafes",
					localField: "cafe_id",
					foreignField: "_id",
					as: "cafe_info",
				},
			},
			{
				$unwind: "$cafe_info",
			},
			{
				$project: {
					cafe_id: 1,
					reviewer: 1,
					content: 1,
					date: 1,
					"cafe_info.cafe_name": 1,
				},
			},
		];
		const result = await db.query(this.collection, "aggregate", pipeline);

		return result;
	},

	async findReviewsByLikedEmail(email, pageNum, pageSize = 5) {
		const pipeline = [
			{
				$match: { "like_users.liked_email": email },
			},
			{
				$group: {
					_id: "$cafe_id",
					reviews: {
						$push: {
							reviewer: "$reviewer",
							content: "$content",
							likes: "$likes",
							date: "$date",
						},
					},
				},
			},
			{
				$addFields: {
					reviewsCount: { $size: "$reviews" },
				},
			},
			{
				$sort: { reviewsCount: -1, _id: 1 },
			},
			{ $skip: pageNum * pageSize },
			{ $limit: pageSize },
			{
				$project: {
					cafe_id: "$_id",
					reviews: 1,
					_id: 0,
				},
			},
		];
		const result = await db.query(this.collection, "aggregate", pipeline);

		return result;
	},

	// Distinct cafe_ids the user has liked
	async findDistinctCafeIdsLikedBy(email) {
		const pipeline = [
			{ $match: { "like_users.liked_email": email } },
			{ $group: { _id: "$cafe_id" } },
		];
		const rows = await db.query(this.collection, "aggregate", pipeline);
		return rows.map((r) => r._id.toString());
	},

	// Distinct cafe_ids the user has reviewed
	async findDistinctCafeIdsReviewedBy(email) {
		const pipeline = [
			{ $match: { reviewer: email } },
			{ $group: { _id: "$cafe_id" } },
		];
		const rows = await db.query(this.collection, "aggregate", pipeline);
		return rows.map((r) => r._id.toString());
	},

	// Users who liked any of the given cafeIds
	async findUsersWhoLikedCafes(cafeIds) {
		if (!cafeIds || cafeIds.length === 0) return [];
		const pipeline = [
			{ $match: { cafe_id: { $in: cafeIds.map((id) => new ObjectId(id)) } } },
			{ $unwind: "$like_users" },
			{ $group: { _id: "$like_users.liked_email" } },
		];
		const rows = await db.query(this.collection, "aggregate", pipeline);
		return rows.map((r) => r._id).filter(Boolean);
	},

	// Count candidate cafes liked by these users
	async countCafesLikedByUsers(userEmails, limit = 200) {
		if (!userEmails || userEmails.length === 0) return [];
		const pipeline = [
			{ $match: { "like_users.liked_email": { $in: userEmails } } },
			{ $group: { _id: "$cafe_id", cnt: { $sum: 1 } } },
			{ $sort: { cnt: -1 } },
			{ $limit: limit },
		];
		return await db.query(this.collection, "aggregate", pipeline);
	},

	// Users who reviewed any of the given cafeIds
	async findUsersWhoReviewedCafes(cafeIds) {
		if (!cafeIds || cafeIds.length === 0) return [];
		const pipeline = [
			{ $match: { cafe_id: { $in: cafeIds.map((id) => new ObjectId(id)) } } },
			{ $group: { _id: "$reviewer" } },
		];
		const rows = await db.query(this.collection, "aggregate", pipeline);
		return rows.map((r) => r._id).filter(Boolean);
	},

	// Count candidate cafes reviewed by these users
	async countCafesReviewedByUsers(userEmails, limit = 200) {
		if (!userEmails || userEmails.length === 0) return [];
		const pipeline = [
			{ $match: { reviewer: { $in: userEmails } } },
			{ $group: { _id: "$cafe_id", cnt: { $sum: 1 } } },
			{ $sort: { cnt: -1 } },
			{ $limit: limit },
		];
		return await db.query(this.collection, "aggregate", pipeline);
	},
};

module.exports = CafeReview;
