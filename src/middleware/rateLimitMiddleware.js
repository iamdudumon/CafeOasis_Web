const rateLimit = require("express-rate-limit");

const DEFAULT_WINDOW_MS = 15 * 60 * 1000; // 15분

const authLimiter = rateLimit({
	windowMs: DEFAULT_WINDOW_MS,
	limit: 20,
	standardHeaders: true,
	legacyHeaders: false,
	message: { message: "TOO MANY REQUESTS" },
});

const verificationLimiter = rateLimit({
	windowMs: DEFAULT_WINDOW_MS,
	limit: 5,
	standardHeaders: true,
	legacyHeaders: false,
	message: { message: "TOO MANY VERIFICATION REQUESTS" },
});

module.exports = { authLimiter, verificationLimiter };
