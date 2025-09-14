// src/repository/CustomerRepo.js
const User = require("./User");

const Customer = {
	save(doc) {
		return User.save({ ...doc, role: "customer" });
	},

	findByEmail(email, options = {}) {
		return User.findByEmailAndRole(email, "customer", options);
	},

	updatePassword(email, passwordHash) {
		return User.updatePassword(email, passwordHash);
	},
};

module.exports = Customer;
