const { RedisClient } = require("../db/redis_db");

const buildKey = (email, type) => `token:${type}:${email}`;

const RandomToken = {
	async save(email, type, code, verified = false, ttlSec = 600) {
		const key = buildKey(email, type);
		const value = JSON.stringify({
			type,
			code,
			verified,
			created_at: Date.now(),
		});
		await RedisClient.set(key, value, { EX: ttlSec });
	},

	// 단건 조회
	async findByEmail(email, type) {
		const key = buildKey(email, type);
		const result = await RedisClient.get(key);
		return result ? JSON.parse(result) : null;
	},

	// 삭제
	async deleteByEmail(email, type) {
		const key = buildKey(email, type);
		await RedisClient.del(key);
	},
};

module.exports = RandomToken;
