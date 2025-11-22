require("dotenv").config();

const express = require("express");
const session = require("express-session");
const morgan = require("morgan");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === "production";
const shouldTrustProxy = process.env.TRUST_PROXY === "true";

if (shouldTrustProxy) {
	app.set("trust proxy", 1);
}

const { RedisStore } = require("./src/db/redis_db");
const { swaggerUi, specs } = require("./swagger/swagger");
const csrfMiddleware = require("./src/middleware/csrfMiddleware");

const authRouter = require("./src/router/auth");
const userRouter = require("./src/router/user");
const cafeRouter = require("./src/router/cafe");

app.use(express.static(path.join(__dirname, "/public")));
app.set("views", __dirname + "/views");
app.set("view engine", "ejs");

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use(
	session({
		secret: process.env.SESSION_SECRET,
		store: RedisStore,
		resave: false,
		saveUninitialized: false,
		rolling: false,
		cookie: {
			httpOnly: true,
			sameSite: "lax",
			secure: isProduction,
			maxAge: 1000 * 60 * 60,
		},
	})
);
app.use(csrfMiddleware);

app.use(morgan("dev"));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(specs));

app.use("/auth", authRouter);
app.use("/users", userRouter);
app.use("/cafes", cafeRouter);
app.get("/", (req, res) => {
	res.render("index");
});

app.use((req, res, next) => {
	res.status(404).json({ message: "NOT EXISTS URL" });
});

app.listen(PORT, () => {
	console.log(`Server started on port ${PORT}`);
});
