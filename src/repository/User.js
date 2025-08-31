// src/repository/User.js
const db = require("../db/mongo_db");

const User = {
	collection: "users",

	async save(doc) {
		const query = {
			...doc,
			role: doc.role,
			is_active: doc.is_active ?? true,
			created_at: doc.created_at ?? new Date(),
		};
		const result = await db.query(this.collection, "insertOne", query);

		return result;
	},

	async findByEmailAndRole(email, role, options) {
		return await db.query(this.collection, "findOne", { email, role }, options);
	},

	async updatePassword(email, passwordHash) {
		const result = await db.query(
			this.collection,
			"updateOne",
			{ email },
			{ $set: { password: passwordHash } }
		);

		return result;
	},
};

module.exports = User;
