// /v12-be/api/v1/autocomplete/search
//   -> http://154.37.215.62:18000/api/v1/autocomplete/search
const { createVoteProxy } = require("./_proxy");

module.exports = createVoteProxy("/api/v1/autocomplete/search");
