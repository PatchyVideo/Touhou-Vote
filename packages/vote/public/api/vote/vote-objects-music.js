// /v12-be/vote-objects/music -> http://154.37.215.62:18000/api/v1/vote-objects/music
// The client query string (?vote_year=...) is forwarded as-is.
const { createVoteProxy } = require("./_proxy");

module.exports = createVoteProxy("/api/v1/vote-objects/music");
