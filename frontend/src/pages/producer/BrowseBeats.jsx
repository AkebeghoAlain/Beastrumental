import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Heart, Play, Pause, ShoppingCart, Search, Users, Music, TrendingUp } from 'lucide-react';
import api from '../../services/api';
import AudioPlayer from '../../components/AudioPlayer';
import { getFollowing } from '../../services/followService';

export default function BrowseBeats() {
  const [beats, setBeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState('all');
  const [sort, setSort] = useState('newest');
  const [cart, setCart] = useState([]);
  const [currentlyPlaying, setCurrentlyPlaying] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const [isPlaying, setIsPlaying] = useState(false);
  const [genres, setGenres] = useState([]);
  const [followedProducers, setFollowedProducers] = useState([]);
  const [followingLoading, setFollowingLoading] = useState(false);
  const audioRef = useRef(null);
  const playTimeoutRef = useRef(null);

  useEffect(() => {
    fetchBeats();
    loadCart();
    loadFavorites();
  }, [search, genre, sort]);

  useEffect(() => {
    fetchGenres();
    fetchFollowedProducers();
    
    // Cleanup audio on unmount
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

  const fetchBeats = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (genre && genre !== 'all') params.append('genre', genre);
      if (sort && sort !== 'newest') params.append('sort', sort);

      const response = await api.get(`/beats?${params.toString()}`);
      setBeats(response.data.beats);
    } catch (error) {
      console.error('Error fetching beats:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchGenres = async () => {
    try {
      const response = await api.get('/genres');
      setGenres(response.data.genres);
    } catch (error) {
      console.error('Error fetching genres:', error);
    }
  };

  const fetchFollowedProducers = async () => {
    try {
      setFollowingLoading(true);
      const data = await getFollowing();
      setFollowedProducers(data.following || []);
    } catch (error) {
      console.error('Error fetching followed producers:', error);
    } finally {
      setFollowingLoading(false);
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
      alert('Error updating like status');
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

  return (
    <Layout>
      <div className={`space-y-6 ${currentlyPlaying ? 'pb-1' : ''}`}>
        <div>
          <h1 className="text-4xl font-bold mb-2">Browse Beats</h1>
          <p className="text-muted-foreground">Discover beats from other producers and expand your collection</p>
        </div>

        {/* Followed Producers Section */}
        {followedProducers.length > 0 && (
          <div className="bg-card border rounded-lg p-6">
            <div className="flex items-center gap-2 mb-4">
              <Users className="h-5 w-5" />
              <h2 className="text-xl font-semibold">Following ({followedProducers.length})</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {followedProducers.slice(0, 6).map((follow) => (
                <Link 
                  key={follow.id} 
                  to={`/producer/producer-profile/${follow.producer._id}`}
                  className="bg-background border rounded-lg p-4 hover:shadow-lg transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center flex-shrink-0">
                      <span className="text-xl">👤</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold truncate">{follow.producer.name}</h3>
                      <p className="text-xs text-muted-foreground capitalize">{follow.producer.subscriptionPlan} Producer</p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Music className="h-3 w-3" />
                          {follow.producer.uploadedBeatsCount || 0}
                        </span>
                        <span className="flex items-center gap-1">
                          <Heart className="h-3 w-3" />
                          {follow.producer.totalLikes || 0}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {follow.producer.followerCount || 0}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            {followedProducers.length > 6 && (
              <div className="text-center mt-4">
                <p className="text-sm text-muted-foreground">
                  Showing 6 of {followedProducers.length} followed producers
                </p>
              </div>
            )}
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search beats, genres, or producers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={genre} onValueChange={setGenre}>
            <SelectTrigger className="w-full md:w-[180px]">
              <SelectValue placeholder="All Genres" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Genres</SelectItem>
              {genres.map((g) => (
                <SelectItem key={g._id} value={g.name}>
                  {g.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-full md:w-[180px]">
              <SelectValue placeholder="Sort By" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="popular">Most Popular</SelectItem>
              <SelectItem value="price_asc">Price: Low to High</SelectItem>
              <SelectItem value="price_desc">Price: High to Low</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Beats Grid */}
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
          <div className="text-center py-12">
            <p className="text-muted-foreground">No beats found. Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
            {beats.map((beat) => (
              <div key={beat._id} className="bg-card border rounded-xl overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1 group">
                {/* Beat Cover Art */}
                <div className="relative aspect-square bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center overflow-hidden">
                  {beat.coverArt && beat.coverArt !== '/uploads/default-cover.jpg' ? (
                    <img 
                      src={`http://localhost:5000${beat.coverArt}`} 
                      alt={beat.title} 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                    />
                  ) : (
                    <div className="text-6xl bg-gradient-to-br from-primary/20 to-primary/5 w-full h-full flex items-center justify-center">
                      🎵
                    </div>
                  )}
                  
                  {/* Favorite Button */}
                  <Button
                    size="icon"
                    className="absolute top-3 right-3 bg-black/30 hover:bg-black/50 backdrop-blur-sm transition-all duration-300 opacity-0 group-hover:opacity-100"
                    variant={isFavorite(beat._id) ? "default" : "secondary"}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleLike(beat._id);
                    }}
                  >
                    <Heart className={`h-4 w-4 ${isFavorite(beat._id) ? 'fill-current' : ''}`} />
                  </Button>
                  
                  {/* Play Button Overlay */}
                  <Button
                    size="icon"
                    className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-primary/80 hover:bg-primary backdrop-blur-sm transition-all duration-300 opacity-0 group-hover:opacity-100 shadow-lg"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      playBeat(beat);
                    }}
                  >
                    {currentlyPlaying === beat._id ? (
                      <Pause className="h-6 w-6 text-white" />
                    ) : (
                      <Play className="h-6 w-6 text-white ml-1" />
                    )}
                  </Button>
                </div>
                
                {/* Beat Info */}
                <div className="p-4 space-y-3">
                  <div>
                    <h3 className="font-bold text-base truncate group-hover:text-primary transition-colors">{beat.title}</h3>
                    <Link 
                      to={`/producer/producer-profile/${typeof beat.producer === 'object' ? beat.producer._id : beat.producer}`}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer inline-block mt-1"
                    >
                      by {beat.producerName}
                    </Link>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="bg-primary/10 text-primary px-2 py-1 rounded text-xs font-medium">{beat.genre}</span>
                      <span className="text-muted-foreground text-xs">{beat.bpm} BPM</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Heart className="h-3 w-3" />
                        {beat.likesCount || 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <Play className="h-3 w-3" />
                        {beat.plays || 0}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xl font-bold text-primary">{beat.price} FCFA</span>
                    <div className="flex gap-2">
                      {isInCart(beat._id) ? (
                        <Link to="/producer/cart">
                          <Button size="sm" variant="outline" className="text-xs h-8">
                            In Cart
                          </Button>
                        </Link>
                      ) : (
                        <Button 
                          size="sm" 
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            addToCart(beat);
                          }}
                          className="text-xs h-8"
                        >
                          <ShoppingCart className="h-4 w-4 mr-1" />
                          Add
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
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
