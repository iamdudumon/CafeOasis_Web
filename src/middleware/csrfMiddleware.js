const { URL } = require("url");

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const allowedOrigins = (process.env.CSRF_ALLOWED_ORIGINS || "")
	.split(",")
	.map((origin) => origin.trim())
	.filter(Boolean)
	.map((origin) => {
		try {
			return new URL(origin).host;
		} catch (err) {
			return origin.replace(/^https?:\/\//, "");
		}
	});

function isAllowedOrigin(target, hostHeader) {
	let urlHost;
	try {
		urlHost = new URL(target).host;
	} catch (err) {
		return false;
	}

	if (allowedOrigins.length > 0) {
		return allowedOrigins.includes(urlHost);
	}
	return urlHost === hostHeader;
}

const csrfMiddleware = (req, res, next) => {
	if (SAFE_METHODS.has(req.method)) return next();

	const hostHeader = req.get("host");
	const origin = req.get("origin");
	if (origin) {
		if (!isAllowedOrigin(origin, hostHeader))
			return res.status(403).json({ message: "CSRF VALIDATION FAILED" });
		return next();
	}

	const referer = req.get("referer");
	if (referer && isAllowedOrigin(referer, hostHeader)) return next();

	return res.status(403).json({ message: "CSRF VALIDATION FAILED" });
};

module.exports = csrfMiddleware;
