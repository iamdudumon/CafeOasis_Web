const bcrypt = require("bcrypt");
const { DynamicPool } = require("node-worker-threads-pool");

const dotenv = require("dotenv");
dotenv.config();
const HOST_ADDR = process.env.HOST_ADDR;

const tokenService = require("../service/tokenService");
const emailService = require("../service/emailService");

const Customer = require("../repository/Customer");
const Employee = require("../repository/Employee");
const RandomToken = require("../repository/RandomToken");

const { generateRandomToken } = require("../utils/tokenUtil");

const dynamicPool = new DynamicPool(8);
const allowedSignupRoles = (process.env.ALLOWED_SIGNUP_ROLES || "customer")
	.split(",")
	.map((role) => role.trim())
	.filter(Boolean);
const fallbackSignupRole = allowedSignupRoles[0] || "customer";

function resolveSignupRole(requestedRole) {
	if (!requestedRole) return fallbackSignupRole;
	return allowedSignupRoles.includes(requestedRole)
		? requestedRole
		: fallbackSignupRole;
}

async function hashPasswordInWorker(password) {
	return dynamicPool.exec({
		task: (params) => {
			const bcrypt = require("bcrypt");
			const [password] = params;
			const salt = bcrypt.genSaltSync(10);
			return bcrypt.hashSync(password, salt);
		},
		param: [password],
	});
}

async function comparePasswordInWorker(password, user_password) {
	return dynamicPool.exec({
		task: async (params) => {
			const bcrypt = require("bcrypt");
			const [password, user_password] = params;
			return bcrypt.compareSync(password, user_password);
		},
		param: [password, user_password],
	});
}

const authService = {
	async authenticate(userType, email, password) {
		let user;

		if (userType === "employee") {
			user = await Employee.findByEmail(email);
		} else {
			user = await Customer.findByEmail(email);
		}

		// user 존재 여부 && 비밀번호 체크 -> 인증
		if (user) {
			// hash task -> worker thread로 실행
			const isMatch = await comparePasswordInWorker(password, user.password);
			return isMatch ? user : false;
		}
		return false;
	},

	async signup(email, password, name, phone_no, nickname, age, sex, userType) {
		if (!(await tokenService.isVerifiedEmail(email, "signup")))
			throw new Error("Email not verified");

		const hashed_password = await hashPasswordInWorker(password);
		const normalizedUserType = resolveSignupRole(userType);

		try {
			if (normalizedUserType === "employee")
				await Employee.save({
					email,
					password: hashed_password,
					name,
					phone_no,
				});
			else
				await Customer.save({
					email,
					password: hashed_password,
					name,
					phone_no,
					nickname,
					age,
					sex,
				});
		} catch (err) {
			throw new Error("Email already exists");
		}
	},

	// 이메일 인증 코드 전송
	requestSignupVerification(email) {
		const verificationCode = generateRandomToken(8);

		emailService.sendVerificationCode(email, verificationCode).then((res) => {
			if (!res) {
				// TODO: res에 따른 예외처리
			}
			RandomToken.save(email, "signup", verificationCode);
		});
	},

	// 비밀번호 재설정 링크 전송
	requestPasswordReset(email, name) {
		Customer.findByEmail(email).then((user) => {
			if (!user || user.name !== name) return;
			const randomToken = generateRandomToken(20);
			const resetLink = `http://${HOST_ADDR}/auth/password?token=${randomToken}&email=${email}`;

			emailService.sendPasswordResetLink(email, resetLink).then((res) => {
				if (!res) {
					// TODO: res에 따른 예외처리
				}
				RandomToken.save(email, "passwd-reset", randomToken);
			});
		});
	},

	async verifyUserCode(email, userCode) {
		if (userCode.length != 8) return false;

		try {
			const token = await RandomToken.findByEmail(email, "signup");
			if (!token || token.code != userCode) return false;

			await RandomToken.updateVerified(email, "signup");
			return true;
		} catch (err) {
			console.error(err);
			return false;
		}
	},

	async verifyPasswordResetToken(email, passwordToken) {
		if (passwordToken.length != 20) return false;
		try {
			const token = await RandomToken.findByEmail(email, "passwd-reset");
			if (!token || token.code != passwordToken) return false;

			await RandomToken.updateVerified(email, "passwd-reset");
			return true;
		} catch (err) {
			console.error(err);
			return false;
		}
	},

	async changePassword(userType, email, password) {
		if (!(await tokenService.isVerifiedEmail(email, "passwd-reset")))
			throw new Error("Email not verified");
		const hashed_password = await hashPasswordInWorker(password);

		// Todo: password 정책 설정
		// if (userType == "employee")	// employee 비밀번호 변경 로직 필요
		// 	await Employee.updatePassword(email, hashed_password);
		await Customer.updatePassword(email, hashed_password);
	},
};

module.exports = authService;
