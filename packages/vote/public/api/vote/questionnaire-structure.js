// /v12-be/questionnaire/structure -> http://154.37.215.62:18000/api/v1/questionnaire/structure
const { createVoteProxy } = require("./_proxy");

module.exports = createVoteProxy("/api/v1/questionnaire/structure");
