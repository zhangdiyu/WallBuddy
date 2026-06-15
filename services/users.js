const { invoke } = require('./cloud')

function login(payload) {
  return invoke('login', payload || {}, { retries: 2 })
}

function updateProfile(payload) {
  return invoke('updateProfile', payload)
}

function deleteAccount() {
  return invoke('deleteAccount', {})
}

function reportContent(payload) {
  return invoke('reportContent', payload)
}

function blockUser(targetOpenId) {
  return invoke('blockUser', { targetOpenId })
}

function unblockUser(targetOpenId) {
  return invoke('unblockUser', { targetOpenId })
}

module.exports = {
  login,
  updateProfile,
  deleteAccount,
  reportContent,
  blockUser,
  unblockUser
}
