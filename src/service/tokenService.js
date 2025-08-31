const RandomToken = require("../repository/RandomToken");

const tokenService = {
	async isVerifiedEmail(email, type) {
		const token = await RandomToken.findByEmail(email, type);

		if (!token) return false; // 인증 요청이 없었거나 만료된 경우
		try {
			if (token.verified === true && token.type === type) {
				await RandomToken.deleteByEmail(email, type);
				return true;
			}
			return false;
		} catch (err) {
			console.error("토큰 파싱 에러:", err);
			return false;
		}
	},
};

module.exports = tokenService;
