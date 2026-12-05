// /v12-be/user-token-status -> http://154.37.215.62:18000/user-token-status
// Legacy REST endpoint used by the vote-card gate.
const { createVoteProxy } = require("./_proxy");

module.exports = createVoteProxy("/user-token-status");
