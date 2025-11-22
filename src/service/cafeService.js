const Cafe = require("../repository/Cafe");
const CafeCache = require("../repository/CafeCache");

const cafeService = {
	async findCafeDetail(cafeId) {
		let cafe = await CafeCache.findById(cafeId);

		if (!cafe) {
			cafe = await Cafe.findById(cafeId);
			// Cache only when cafe exists to avoid null dereference
			if (cafe) await CafeCache.save(cafeId, cafe);
		}
		return cafe;
	},

	async searchCafes(target, pageNum) {
		// TODO: Validate Target Argument
		const cafes = await Cafe.findByNameOrAddr(target, pageNum, 10);
		return cafes;
	},

	async findCustomerBookmarks(email) {
		return await Cafe.findBookmarksByEmail(email);
	},

	async countCustomerBookmarks(email) {
		return await Cafe.countBookmarksByEmail(email);
	},

	async findNearbyCafes(lat, lng, radius) {
		return await Cafe.findNearbyByCoordinates(lat, lng, radius);
	},
};

module.exports = cafeService;
