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
		if (!cafe) return; // guard null
		if (cafe.bookmark_users) delete cafe.bookmark_users;
		await RedisClient.set(id, JSON.stringify(cafe), { EX: ttl });
	},

	async saveAll(ids, cafes, ttl = 3600) {
		// Ensure TTL applied per key; skip null cafes and mismatched indices safely
		const multi = RedisClient.multi();
		cafes.forEach((cafe, idx) => {
			if (!cafe) return;
			if (cafe.bookmark_users) delete cafe.bookmark_users;
			const key = ids[idx];
			if (!key) return;
			multi.set(key, JSON.stringify(cafe), { EX: ttl });
		});
		await multi.exec();
	},
};

module.exports = CafeCache;
