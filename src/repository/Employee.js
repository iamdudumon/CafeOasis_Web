// src/repository/EmployeeRepo.js
const User = require("./User");

const Employee = {
	save(doc) {
		return User.save({ ...doc, role: "employee" });
	},

	findByEmail(email, options = {}) {
		return User.findByEmailAndRole(email, "employee", options);
	},

	updatePassword(email, passwordHash) {
		return User.updatePassword(email, passwordHash);
	},
};

module.exports = Employee;
