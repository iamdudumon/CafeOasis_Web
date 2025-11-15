const { RedisClient } = require("../db/redis_db");

const keyForUser = (email) => `rec:user:${email}:v1`;

const RecommendationCache = {
	async getUserRecs(email) {
		const raw = await RedisClient.get(keyForUser(email));
		return raw ? JSON.parse(raw) : null;
	},

	async setUserRecs(email, cafes, ttlSec = 3600) {
		await RedisClient.set(keyForUser(email), JSON.stringify(cafes), {
			EX: ttlSec,
		});
	},

	async invalidate(email) {
		await RedisClient.del(keyForUser(email));
	},
};

module.exports = RecommendationCache;
