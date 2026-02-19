import api from './api';

// Follow a producer
export const followProducer = async (producerId) => {
  try {
    const response = await api.post(`/follow/${producerId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: 'Failed to follow producer' };
  }
};

// Unfollow a producer
export const unfollowProducer = async (producerId) => {
  try {
    const response = await api.delete(`/follow/${producerId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: 'Failed to unfollow producer' };
  }
};

// Get all producers the user follows
export const getFollowing = async () => {
  try {
    const response = await api.get('/follow/following');
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: 'Failed to fetch following list' };
  }
};

// Get all followers of a producer
export const getFollowers = async (producerId) => {
  try {
    const response = await api.get(`/follow/followers/${producerId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: 'Failed to fetch followers list' };
  }
};

// Check if user is following a producer
export const checkFollowStatus = async (producerId) => {
  try {
    const response = await api.get(`/follow/status/${producerId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: 'Failed to check follow status' };
  }
};
