const express = require("express");
const router = express.Router();
const authController = require("../controller/authController");
const {
	authLimiter,
	verificationLimiter,
} = require("../middleware/rateLimitMiddleware");

router.get("/login", authController.getLogin);

router.post("/login", authLimiter, authController.postLogin);

router.post("/logout", authController.postLogout);

router.get("/signup", authController.getSignup);

router.post("/signup", authLimiter, authController.postSignup);

router.post(
	"/signup/verification-email",
	verificationLimiter,
	authController.postSendSignupVerificationEmail
);

router.post(
	"/signup/verify-email",
	verificationLimiter,
	authController.postVerifySignupVerificationCode
);

router.get("/password", authController.getResetPassword);

router.post(
	"/password/reset-link",
	authLimiter,
	authController.postSendPasswordResetLink
);

router.post(
	"/password/new-password",
	authLimiter,
	authController.postResetNewPassowrd
);

module.exports = router;
