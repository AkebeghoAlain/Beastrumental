import React, { useState, useEffect } from 'react';
import { followProducer, unfollowProducer, checkFollowStatus } from '../services/followService';
import './FollowButton.css';

const FollowButton = ({ producerId, onFollowChange }) => {
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Get logged in user
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }

    // Check if already following
    const checkStatus = async () => {
      if (!producerId || !userData) return;
      
      try {
        const data = await checkFollowStatus(producerId);
        setIsFollowing(data.isFollowing);
      } catch (err) {
        console.error('Error checking follow status:', err);
      }
    };

    checkStatus();
  }, [producerId]);

  const handleFollow = async () => {
    if (!user) {
      setError('Please log in to follow producers');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (isFollowing) {
        const data = await unfollowProducer(producerId);
        setIsFollowing(false);
        if (onFollowChange) {
          onFollowChange(data.followerCount);
        }
      } else {
        const data = await followProducer(producerId);
        setIsFollowing(true);
        if (onFollowChange) {
          onFollowChange(data.followerCount);
        }
      }
    } catch (err) {
      setError(err.error || 'Something went wrong');
      console.error('Follow/Unfollow error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Don't show button if not logged in or if it's the user's own profile
  if (!user || user.id === producerId) {
    return null;
  }

  return (
    <div className="follow-button-container">
      <button
        onClick={handleFollow}
        disabled={loading}
        className={`follow-button ${isFollowing ? 'following' : ''} ${loading ? 'loading' : ''}`}
      >
        {loading ? 'Loading...' : isFollowing ? 'Unfollow' : 'Follow'}
      </button>
      {error && <p className="follow-error">{error}</p>}
    </div>
  );
};

export default FollowButton;
