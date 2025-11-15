const mysql_config = {
	host: process.env.MYSQL_HOST || "localhost",
	user: process.env.MYSQL_USER,
	password: process.env.MYSQL_PASSWORD,
	database: process.env.MYSQL_DB || "oasis",
	connectionLimit: 5,
	charset: "utf8mb4",
};

const mongo_config = {
	uri: process.env.MONGODB_URI,
	database: process.env.MONGO_DB || "oasis",
};

const smtp_config = {
	host: "smtp.gmail.com",
	port: 587,
	secure: false, // true for 465, false for other ports
	auth: {
		user: process.env.GMAIL_EMAIL,
		pass: process.env.GAMIL_APP_PASSWORD,
	},
	from: "tgu06167@gmail.com",
};

const redis_config = {
	url: process.env.REDIS_URL,
};

module.exports = { mysql_config, mongo_config, smtp_config, redis_config };
