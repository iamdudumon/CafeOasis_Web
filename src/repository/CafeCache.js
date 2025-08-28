const { RedisClient } = require("../db/redis_db");

const CafeCache = {
	async findById(id) {
		const result = await RedisClient.get(id);
		return result ? JSON.parse(result) : null;
	},

	async findByIds(ids) {
		if (ids.length === 0) return null;
		const results = await RedisClient.mGet(ids);
		return results.map((result) => {
			return result ? JSON.parse(result) : null;
		});
	},

	async save(id, cafe, ttl = 3600) {
		delete cafe.bookmark_users;
		await RedisClient.set(id, JSON.stringify(cafe), { EX: ttl });
	},

	async saveAll(ids, cafes, ttl = 3600) {
		const keyValues = {};
		cafes.forEach((cafe, idx) => {
			delete cafe.bookmark_users;
			keyValues[ids[idx]] = JSON.stringify(cafe);
		});

		await RedisClient.mSet(keyValues);
	},
};

module.exports = CafeCache;
