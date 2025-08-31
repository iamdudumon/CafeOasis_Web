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

	async updateVerified(email, type) {
		const key = buildKey(email, type);
		const result = await RedisClient.get(key);

		return result ? JSON.parse(result) : null;
	},

	async markVerified(email, type) {
		const key = buildKey(email, type);
		const result = await RedisClient.get(key);
		if (!result) return false;
		const token = JSON.parse(result);

		token.verified = true;
		await RedisClient.set(key, JSON.stringify(token), { KEEPTTL: true });

		return true;
	},

	async deleteByEmail(email, type) {
		const key = buildKey(email, type);

		await RedisClient.del(key);
	},
};

module.exports = RandomToken;
