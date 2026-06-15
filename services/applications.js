const { invoke } = require('./cloud')

function applyToPost(postId, message) {
  return invoke('applyToPost', { postId, message: message || '' })
}

function cancelApplication(applicationId) {
  return invoke('cancelApplication', { applicationId })
}

function handleApplication(applicationId, action) {
  // action: 'accept' | 'reject'
  return invoke('handleApplication', { applicationId, action })
}

function listMyApplications(cursor) {
  return invoke('listMyApplications', { cursor: cursor || null })
}

function listPostApplications(postId, cursor) {
  return invoke('listPostApplications', { postId, cursor: cursor || null })
}

function getMatchedContact(applicationId) {
  return invoke('getMatchedContact', { applicationId })
}

module.exports = {
  applyToPost,
  cancelApplication,
  handleApplication,
  listMyApplications,
  listPostApplications,
  getMatchedContact
}
