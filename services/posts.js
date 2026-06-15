const { invoke } = require('./cloud')

function listPosts(filters, cursor) {
  return invoke('listPosts', { filters: filters || {}, cursor: cursor || null })
}

function getPost(postId) {
  return invoke('getPost', { postId })
}

function createPost(payload) {
  return invoke('createPost', payload)
}

function updatePost(postId, payload) {
  return invoke('updatePost', { postId, ...payload })
}

function cancelPost(postId) {
  return invoke('cancelPost', { postId })
}

function deletePost(postId) {
  return invoke('deletePost', { postId })
}

function listMyPosts(cursor) {
  return invoke('listMyPosts', { cursor: cursor || null })
}

module.exports = {
  listPosts,
  getPost,
  createPost,
  updatePost,
  cancelPost,
  deletePost,
  listMyPosts
}
