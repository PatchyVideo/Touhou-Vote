// /v12-be/graphql -> http://154.37.215.62:18000/graphql
// Apollo client (including all login / vote mutations).
const { createVoteProxy } = require("./_proxy");

module.exports = createVoteProxy("/graphql");
