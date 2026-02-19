import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Button } from '@/components/ui/button';
import { Heart, Play, Pause, ShoppingCart, ArrowLeft, Star, Music, TrendingUp, Users, User } from 'lucide-react';
import api from '../../services/api';
import AudioPlayer from '../../components/AudioPlayer';
import FollowButton from '../../components/FollowButton';

export default function ProducerProfileView() {
  const { producerId } = useParams();
  const [producer, setProducer] = useState(null);
  const [beats, setBeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [currentlyPlaying, setCurrentlyPlaying] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const [isPlaying, setIsPlaying] = useState(false);
  const [featuredReviews, setFeaturedReviews] = useState([]);
  const [followerCount, setFollowerCount] = useState(0);
  const audioRef = useRef(null);
  const playTimeoutRef = useRef(null);

  useEffect(() => {
    fetchProducerProfile();
    fetchProducerBeats();
    fetchFeaturedReviews();
    loadCart();
    loadFavorites();
  }, [producerId]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (playTimeoutRef.current) {
        clearTimeout(playTimeoutRef.current);
      }
    };
  }, []);

  const fetchProducerProfile = async () => {
    try {
      const response = await api.get(`/users/producer/${producerId}`);
      setProducer(response.data.producer);
      setFollowerCount(response.data.producer.followerCount || 0);
    } catch (error) {
      console.error('Error fetching producer profile:', error);
    }
  };

  const fetchProducerBeats = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/beats/producer/${producerId}`);
      setBeats(response.data.beats);
    } catch (error) {
      console.error('Error fetching producer beats:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFeaturedReviews = async () => {
    try {
      const response = await api.get(`/reviews/producer/${producerId}/featured`);
      setFeaturedReviews(response.data.reviews);
    } catch (error) {
      console.error('Error fetching featured reviews:', error);
    }
  };

  const loadCart = () => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
  };

  const loadFavorites = () => {
    const savedFavorites = localStorage.getItem('favorites');
    if (savedFavorites) {
      setFavorites(JSON.parse(savedFavorites));
    }
  };

  const addToCart = (beat) => {
    const newCart = [...cart, beat._id];
    setCart(newCart);
    localStorage.setItem('cart', JSON.stringify(newCart));
  };

  const isInCart = (beatId) => {
    return cart.includes(beatId);
  };

  const isFavorite = (beatId) => {
    return favorites.includes(beatId);
  };

  const toggleLike = async (beatId) => {
    try {
      const response = await api.post(`/beats/${beatId}/like`);
      
      if (response.data.liked) {
        const newFavorites = [...favorites, beatId];
        setFavorites(newFavorites);
        localStorage.setItem('favorites', JSON.stringify(newFavorites));
      } else {
        const newFavorites = favorites.filter(id => id !== beatId);
        setFavorites(newFavorites);
        localStorage.setItem('favorites', JSON.stringify(newFavorites));
      }
      
      setBeats(prevBeats => 
        prevBeats.map(beat => 
          beat._id === beatId 
            ? { ...beat, likesCount: response.data.likesCount }
            : beat
        )
      );
    } catch (error) {
      console.error('Error liking beat:', error);
    }
  };

  const playBeat = async (beat) => {
    try {
      if (currentlyPlaying === beat._id && audioRef.current) {
        if (audioRef.current.paused) {
          await audioRef.current.play();
          setIsPlaying(true);
        } else {
          audioRef.current.pause();
          setIsPlaying(false);
        }
        return;
      }

      if (audioRef.current) {
        audioRef.current.pause();
        if (playTimeoutRef.current) {
          clearTimeout(playTimeoutRef.current);
        }
      }

      const audio = new Audio(`http://localhost:5000${beat.audioFile}`);
      audioRef.current = audio;
      audio.volume = volume;
      setCurrentlyPlaying(beat._id);
      setCurrentTime(0);
      setDuration(0);

      audio.addEventListener('loadedmetadata', () => {
        setDuration(audio.duration);
      });

      audio.addEventListener('timeupdate', () => {
        setCurrentTime(audio.currentTime);
      });

      audio.addEventListener('ended', () => {
        setCurrentlyPlaying(null);
        setIsPlaying(false);
        setCurrentTime(0);
        if (playTimeoutRef.current) {
          clearTimeout(playTimeoutRef.current);
        }
      });

      audio.addEventListener('pause', () => {
        setIsPlaying(false);
      });

      audio.addEventListener('play', () => {
        setIsPlaying(true);
      });

      await audio.play();
      setIsPlaying(true);

      await api.post(`/beats/${beat._id}/play`);

      // Set up time tracking to stop exactly at 80 seconds
      const timeCheckInterval = setInterval(() => {
        if (audioRef.current && audioRef.current.currentTime >= 80) {
          audioRef.current.pause();
          setCurrentlyPlaying(null);
          setIsPlaying(false);
          clearInterval(timeCheckInterval);
          if (playTimeoutRef.current) {
            clearTimeout(playTimeoutRef.current);
          }
        }
      }, 100); // Check every 100ms for precision
      
      // Also set a backup timeout
      playTimeoutRef.current = setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.pause();
          setCurrentlyPlaying(null);
          setIsPlaying(false);
        }
        clearInterval(timeCheckInterval);
      }, 85000); // Slightly longer timeout as backup

      audio.onerror = () => {
        console.error('Error playing audio');
        setCurrentlyPlaying(null);
        setIsPlaying(false);
        if (playTimeoutRef.current) {
          clearTimeout(playTimeoutRef.current);
        }
        alert('Error playing beat preview');
      };

    } catch (error) {
      console.error('Error playing beat:', error);
      setCurrentlyPlaying(null);
      setIsPlaying(false);
      alert('Error playing beat preview');
    }
  };

  const handlePlayPause = () => {
    if (audioRef.current) {
      if (audioRef.current.paused) {
        audioRef.current.play();
        setIsPlaying(true);
      } else {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  const handleNext = () => {
    const currentIndex = beats.findIndex(b => b._id === currentlyPlaying);
    if (currentIndex < beats.length - 1) {
      playBeat(beats[currentIndex + 1]);
    } else {
      playBeat(beats[0]);
    }
  };

  const handlePrevious = () => {
    const currentIndex = beats.findIndex(b => b._id === currentlyPlaying);
    if (currentIndex > 0) {
      playBeat(beats[currentIndex - 1]);
    } else {
      playBeat(beats[beats.length - 1]);
    }
  };

  const handleSeek = (time) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handleVolumeChange = (newVolume) => {
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume;
    }
  };

  const handleClosePlayer = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setCurrentlyPlaying(null);
    setIsPlaying(false);
    setCurrentTime(0);
    if (playTimeoutRef.current) {
      clearTimeout(playTimeoutRef.current);
    }
  };

  const getCurrentBeat = () => {
    return beats.find(b => b._id === currentlyPlaying);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long' 
    });
  };

  if (!producer) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-12">
          <div className="animate-pulse text-muted-foreground">Loading producer profile...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className={`space-y-6 ${currentlyPlaying ? 'pb-1' : ''}`}>
        {/* Back Button */}
        <Link to="/producer/browse">
          <Button variant="ghost" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Browse
          </Button>
        </Link>

        {/* Producer Header */}
        <div className="bg-card border rounded-lg p-6">
          <div className="flex flex-col md:flex-row gap-6">
            {/* Producer Avatar */}
            <div className="w-32 h-32 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center flex-shrink-0 overflow-hidden">
              {producer.profilePicture ? (
                <img 
                  src={`http://localhost:5000${producer.profilePicture}`} 
                  alt={producer.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-16 h-16 text-primary" />
              )}
            </div>

            {/* Producer Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h1 className="text-4xl font-bold mb-2">{producer.name}</h1>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <span className="capitalize">{producer.subscriptionPlan} Producer</span>
                    <span>•</span>
                    <span>Member since {formatDate(producer.createdAt)}</span>
                  </div>
                </div>
                <FollowButton 
                  producerId={producerId} 
                  onFollowChange={(newCount) => setFollowerCount(newCount)}
                />
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mt-6">
                <div className="bg-background border rounded-lg p-4">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Music className="h-4 w-4" />
                    <span className="text-sm">Beats</span>
                  </div>
                  <p className="text-2xl font-bold">{producer.beatsCount || 0}</p>
                </div>

                <div className="bg-background border rounded-lg p-4">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Heart className="h-4 w-4" />
                    <span className="text-sm">Total Likes</span>
                  </div>
                  <p className="text-2xl font-bold">{producer.totalLikes || 0}</p>
                </div>

                <div className="bg-background border rounded-lg p-4">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <TrendingUp className="h-4 w-4" />
                    <span className="text-sm">Total Plays</span>
                  </div>
                  <p className="text-2xl font-bold">{producer.totalPlays || 0}</p>
                </div>

                <div className="bg-background border rounded-lg p-4">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Star className="h-4 w-4" />
                    <span className="text-sm">Rating</span>
                  </div>
                  <p className="text-2xl font-bold">
                    {producer.averageRating || '0.0'} 
                    <span className="text-sm text-muted-foreground ml-1">
                      ({producer.reviewsCount || 0})
                    </span>
                  </p>
                </div>

                <div className="bg-background border rounded-lg p-4">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Users className="h-4 w-4" />
                    <span className="text-sm">Followers</span>
                  </div>
                  <p className="text-2xl font-bold">{followerCount}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Beats Section */}
        <div>
          <h2 className="text-2xl font-bold mb-4">Available Beats ({beats.length})</h2>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-card border rounded-lg p-4 animate-pulse">
                  <div className="bg-muted h-48 rounded-lg mb-4"></div>
                  <div className="bg-muted h-6 rounded mb-2"></div>
                  <div className="bg-muted h-4 rounded w-2/3"></div>
                </div>
              ))}
            </div>
          ) : beats.length === 0 ? (
            <div className="text-center py-12 bg-card border rounded-lg">
              <Music className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">This producer hasn't uploaded any beats yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {beats.map((beat) => (
                <div key={beat._id} className="bg-card border rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="relative aspect-square bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                    {beat.coverArt && beat.coverArt !== '/uploads/default-cover.jpg' ? (
                      <img src={`http://localhost:5000${beat.coverArt}`} alt={beat.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-6xl">🎵</div>
                    )}
                    <Button
                      size="icon"
                      className="absolute top-2 right-2"
                      variant={isFavorite(beat._id) ? "default" : "secondary"}
                      onClick={() => toggleLike(beat._id)}
                    >
                      <Heart className={`h-4 w-4 ${isFavorite(beat._id) ? 'fill-current' : ''}`} />
                    </Button>
                  </div>
                  <div className="p-2 space-y-2">
                    <div>
                      <h3 className="font-semibold text-sm truncate">{beat.title}</h3>
                      <p className="text-xs text-muted-foreground truncate">{beat.producerName}</p>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="bg-primary/10 text-primary px-1.5 py-0.5 rounded text-xs">{beat.genre}</span>
                      <span className="text-muted-foreground">{beat.bpm} BPM</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold">{beat.price} FCFA</span>
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          variant={currentlyPlaying === beat._id ? "default" : "outline"}
                          onClick={() => playBeat(beat)}
                        >
                          {currentlyPlaying === beat._id ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </Button>
                        {isInCart(beat._id) ? (
                          <Link to="/producer/cart">
                            <Button size="sm">In Cart</Button>
                          </Link>
                        ) : (
                          <Button size="sm" onClick={() => addToCart(beat)}>
                            <ShoppingCart className="h-4 w-4 mr-1" />
                            Add
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>❤️ {beat.likesCount || 0}</span>
                      <span>▶️ {beat.plays || 0}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Featured Reviews Section */}
        {featuredReviews.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Customer Reviews</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {featuredReviews.map((review) => (
                <div key={review._id} className="bg-card border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{review.customerName}</span>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < review.rating
                              ? 'fill-yellow-500 text-yellow-500'
                              : 'text-muted-foreground'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground italic">"{review.beatTitle}"</p>
                  {review.comment && (
                    <p className="text-sm line-clamp-3">{review.comment}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground text-center">
              Featured reviews refresh daily
            </p>
          </div>
        )}
      </div>

      {/* Audio Player Interface */}
      {currentlyPlaying && getCurrentBeat() && (
        <AudioPlayer
          beat={getCurrentBeat()}
          beats={beats}
          isPlaying={isPlaying}
          onPlayPause={handlePlayPause}
          onNext={handleNext}
          onPrevious={handlePrevious}
          onClose={handleClosePlayer}
          isFavorite={isFavorite(currentlyPlaying)}
          onToggleFavorite={() => toggleLike(currentlyPlaying)}
          audioRef={audioRef}
          currentTime={currentTime}
          duration={duration}
          onSeek={handleSeek}
          volume={volume}
          onVolumeChange={handleVolumeChange}
        />
      )}
    </Layout>
  );
}
