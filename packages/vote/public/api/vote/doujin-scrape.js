// /v12-be/doujin/api -> http://154.37.215.62:18000/api/v1/scraper/scrape
const { createVoteProxy } = require("./_proxy");

module.exports = createVoteProxy("/api/v1/scraper/scrape");
