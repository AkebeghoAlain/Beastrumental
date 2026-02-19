import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heart, Play, Pause, ShoppingCart, ArrowLeft, Star, Music, FileArchive, TrendingUp, Users, User } from 'lucide-react';
import api, { getSamplePacks } from '../../services/api';
import AudioPlayer from '../../components/AudioPlayer';
import FollowButton from '../../components/FollowButton';

export default function ProducerProfile() {
  const { producerId } = useParams();
  const [producer, setProducer] = useState(null);
  const [beats, setBeats] = useState([]);
  const [samplePacks, setSamplePacks] = useState([]);
  const [activeTab, setActiveTab] = useState('beats');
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
    fetchProducerContent();
    fetchFeaturedReviews();
    loadCart();
    loadFavorites();
  }, [producerId, activeTab]);

  useEffect(() => {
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

  const fetchProducerProfile = async () => {
    try {
      const response = await api.get(`/users/producer/${producerId}`);
      setProducer(response.data.producer);
      setFollowerCount(response.data.producer.followerCount || 0);
    } catch (error) {
      console.error('Error fetching producer profile:', error);
    }
  };

  const fetchProducerContent = async () => {
    try {
      setLoading(true);
      if (activeTab === 'beats') {
        await fetchProducerBeats();
      } else {
        await fetchProducerSamplePacks();
      }
    } catch (error) {
      console.error(`Error fetching producer ${activeTab}:`, error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducerBeats = async () => {
    try {
      const response = await api.get(`/beats/producer/${producerId}`);
      setBeats(response.data.beats);
    } catch (error) {
      console.error('Error fetching producer beats:', error);
      setBeats([]);
    }
  };

  const fetchProducerSamplePacks = async () => {
    try {
      const response = await getSamplePacks({ producerId });
      setSamplePacks(response.samplePacks);
    } catch (error) {
      console.error('Error fetching producer sample packs:', error);
      setSamplePacks([]);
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

  const loadFavorites = async () => {
    try {
      const response = await api.get('/users/favorites');
      const favoriteIds = response.data.favorites.map(beat => beat._id);
      setFavorites(favoriteIds);
      localStorage.setItem('favorites', JSON.stringify(favoriteIds));
    } catch (error) {
      console.error('Error fetching favorites:', error);
      // Fallback to localStorage if API call fails
      const savedFavorites = localStorage.getItem('favorites');
      if (savedFavorites) {
        setFavorites(JSON.parse(savedFavorites));
      }
    }
  };

  const addToCart = (item) => {
    const newCart = [...cart, item._id];
    setCart(newCart);
    localStorage.setItem('cart', JSON.stringify(newCart));
  };

  const isInCart = (itemId) => {
    return cart.includes(itemId);
  };

  const isFavorite = (beatId) => {
    return favorites.includes(beatId);
  };

  const toggleLike = async (itemId, isBeat = true) => {
    try {
      const endpoint = isBeat ? `/users/favorites/${itemId}` : `/samplepacks/${itemId}/like`;
      const response = await api.post(endpoint);
      
      if (response.data.favorited !== undefined) {
        // Handle beat favorites
        if (response.data.favorited) {
          const newFavorites = [...favorites, itemId];
          setFavorites(newFavorites);
          localStorage.setItem('favorites', JSON.stringify(newFavorites));
        } else {
          const newFavorites = favorites.filter(id => id !== itemId);
          setFavorites(newFavorites);
          localStorage.setItem('favorites', JSON.stringify(newFavorites));
        }
        
        // Update the beat's like count locally without refetching
        if (isBeat) {
          setBeats(prevBeats => 
            prevBeats.map(beat => 
              beat._id === itemId 
                ? { ...beat, likesCount: response.data.favorited ? (beat.likesCount || 0) + 1 : Math.max(0, (beat.likesCount || 0) - 1) }
                : beat
            )
          );
        }
      } else if (response.data.liked !== undefined) {
        // Handle sample pack likes
        setSamplePacks(prevSamplePacks => 
          prevSamplePacks.map(pack => 
            pack._id === itemId 
              ? { ...pack, likesCount: response.data.liked ? (pack.likesCount || 0) + 1 : Math.max(0, (pack.likesCount || 0) - 1) }
              : pack
          )
        );
      }
    } catch (error) {
      console.error('Error liking item:', error);
      alert('Please log in to like items');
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
    } catch (error) {
      console.error('Error playing beat:', error);
    }
  };

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setCurrentlyPlaying(null);
    setIsPlaying(false);
    setCurrentTime(0);
    if (playTimeoutRef.current) {
      clearTimeout(playTimeoutRef.current);
    }
  };

  const formatTime = (time) => {
    if (isNaN(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const downloadSamplePack = async (samplePackId) => {
    try {
      const response = await api.get(`/samplepacks/${samplePackId}/download`, {
        responseType: 'blob'
      });
      
      // Create a download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `samplepack-${samplePackId}.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error downloading sample pack:', error);
      alert('Error downloading sample pack');
    }
  };

  // Render beat item
  const renderBeatItem = (beat) => (
    <div key={beat._id} className="bg-card border rounded-lg p-4 hover:shadow-md transition-all duration-300 hover:-translate-y-1">
      <div className="flex items-start gap-4">
        <div className="relative">
          <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
            <img 
              src={`http://localhost:5000${beat.coverArt}`} 
              alt={beat.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.src = 'https://placehold.co/150/CCCCCC/888888?text=No+Image';
              }}
            />
          </div>
          <button
            onClick={() => playBeat(beat)}
            className="absolute bottom-0 right-0 transform translate-x-1/4 translate-y-1/4 bg-primary rounded-full p-2 shadow-lg hover:bg-primary/90 transition-all duration-200 hover:scale-110"
          >
            {currentlyPlaying === beat._id && isPlaying ? (
              <Pause className="h-4 w-4 text-white" />
            ) : (
              <Play className="h-4 w-4 text-white" />
            )}
          </button>
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold truncate">{beat.title}</h3>
          <p className="text-sm text-muted-foreground truncate">{beat.producerName}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs bg-secondary/10 text-secondary px-2 py-1 rounded">{beat.genre}</span>
            <span className="text-xs text-muted-foreground">{beat.bpm} BPM</span>
          </div>
        </div>
        
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => toggleLike(beat._id, true)}
              className={`p-1 rounded-full transition-all duration-200 ${isFavorite(beat._id) ? 'text-red-500 hover:text-red-600' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <Heart className={`h-4 w-4 ${isFavorite(beat._id) ? 'fill-current' : ''}`} />
            </button>
            <span className="text-xs text-muted-foreground">{beat.likesCount || 0}</span>
          </div>
          <span className="font-bold">{beat.price} FCFA</span>
          <Button 
            size="sm" 
            variant={isInCart(beat._id) ? "secondary" : "default"}
            onClick={() => addToCart(beat)}
            disabled={isInCart(beat._id)}
            className="transition-all duration-200 hover:scale-105"
          >
            <ShoppingCart className="h-4 w-4 mr-1" />
            {isInCart(beat._id) ? 'In Cart' : 'Add to Cart'}
          </Button>
        </div>
      </div>
    </div>
  );

  // Render sample pack item
  const renderSamplePackItem = (samplePack) => (
    <div key={samplePack._id} className="bg-card border rounded-lg p-4 hover:shadow-md transition-all duration-300 hover:-translate-y-1">
      <div className="flex items-start gap-4">
        <div className="relative">
          <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
            <img 
              src={`http://localhost:5000${samplePack.coverArt}`} 
              alt={samplePack.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.src = 'https://placehold.co/150/CCCCCC/888888?text=No+Image';
              }}
            />
          </div>
          <div className="absolute bottom-0 right-0 transform translate-x-1/4 translate-y-1/4 bg-primary rounded-full p-2 shadow-lg">
            <FileArchive className="h-4 w-4 text-white" />
          </div>
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold truncate">{samplePack.title}</h3>
          <p className="text-sm text-muted-foreground truncate">{samplePack.producerName}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs bg-secondary/10 text-secondary px-2 py-1 rounded">{samplePack.genre}</span>
          </div>
        </div>
        
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => toggleLike(samplePack._id, false)}
              className={`p-1 rounded-full transition-all duration-200 ${isFavorite(samplePack._id) ? 'text-red-500 hover:text-red-600' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <Heart className={`h-4 w-4 ${isFavorite(samplePack._id) ? 'fill-current' : ''}`} />
            </button>
            <span className="text-xs text-muted-foreground">{samplePack.likesCount || 0}</span>
          </div>
          <span className="font-bold">{samplePack.price} FCFA</span>
          <Button 
            size="sm" 
            variant={isInCart(samplePack._id) ? "secondary" : "default"}
            onClick={() => addToCart(samplePack)}
            disabled={isInCart(samplePack._id)}
            className="transition-all duration-200 hover:scale-105"
          >
            <ShoppingCart className="h-4 w-4 mr-1" />
            {isInCart(samplePack._id) ? 'In Cart' : 'Add to Cart'}
          </Button>
        </div>
      </div>
    </div>
  );

  if (!producer) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Back Button */}
        <Link to="/customer">
          <Button variant="ghost" className="mb-4 transition-all duration-200 hover:scale-105">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Discover
          </Button>
        </Link>

        {/* Producer Header */}
        <div className="bg-card border rounded-lg p-6 transition-all duration-300 hover:shadow-md">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-shrink-0">
              {producer.profilePicture ? (
                <div className="w-24 h-24 rounded-full overflow-hidden">
                  <img 
                    src={`http://localhost:5000${producer.profilePicture}`} 
                    alt={producer.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center">
                  <User className="h-12 w-12 text-muted-foreground" />
                </div>
              )}
            </div>
            
            <div className="flex-1">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                <div>
                  <h1 className="text-3xl font-bold">{producer.name}</h1>
                  <p className="text-muted-foreground capitalize">{producer.subscriptionPlan} Producer</p>
                </div>
                
                <FollowButton 
                  producerId={producerId} 
                  initialFollowerCount={followerCount}
                  onFollowChange={setFollowerCount}
                />
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center bg-muted/50 rounded-lg p-3 transition-all duration-200 hover:shadow-md">
                  <p className="text-2xl font-bold">{producer.uploadedBeatsCount || 0}</p>
                  <p className="text-sm text-muted-foreground">Beats</p>
                </div>
                <div className="text-center bg-muted/50 rounded-lg p-3 transition-all duration-200 hover:shadow-md">
                  <p className="text-2xl font-bold">{producer.totalLikes || 0}</p>
                  <p className="text-sm text-muted-foreground">Likes</p>
                </div>
                <div className="text-center bg-muted/50 rounded-lg p-3 transition-all duration-200 hover:shadow-md">
                  <p className="text-2xl font-bold">{producer.totalPlays || 0}</p>
                  <p className="text-sm text-muted-foreground">Plays</p>
                </div>
                <div className="text-center bg-muted/50 rounded-lg p-3 transition-all duration-200 hover:shadow-md">
                  <p className="text-2xl font-bold">{followerCount}</p>
                  <p className="text-sm text-muted-foreground">Followers</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        {featuredReviews.length > 0 && (
          <div className="bg-card border rounded-lg p-6 transition-all duration-300 hover:shadow-md">
            <h2 className="text-2xl font-bold mb-4">Featured Reviews</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {featuredReviews.map((review) => (
                <div key={review._id} className="border rounded-lg p-4 transition-all duration-200 hover:shadow-md">
                  <div className="flex items-center gap-2 mb-2">
                    {[...Array(5)].map((_, i) => (
                      <Star 
                        key={i} 
                        className={`h-4 w-4 ${i < review.rating ? 'text-yellow-400 fill-current' : 'text-muted-foreground'}`} 
                      />
                    ))}
                    <span className="text-sm font-medium ml-2">{review.rating}/5</span>
                  </div>
                  <p className="text-sm mb-2">{review.comment}</p>
                  <p className="text-xs text-muted-foreground">
                    by {review.customer.name} • {new Date(review.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 bg-card border rounded-lg p-1">
            <TabsTrigger 
              value="beats" 
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all duration-200"
            >
              <Music className="h-4 w-4" />
              Beats ({beats.length})
            </TabsTrigger>
            <TabsTrigger 
              value="samplepacks" 
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all duration-200"
            >
              <FileArchive className="h-4 w-4" />
              Sample Packs ({samplePacks.length})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="beats">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              </div>
            ) : beats.length === 0 ? (
              <div className="text-center py-12 bg-card border rounded-lg">
                <Music className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-xl font-semibold mb-2">No beats available</h3>
                <p className="text-muted-foreground">This producer hasn't uploaded any beats yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {beats.map(renderBeatItem)}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="samplepacks">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              </div>
            ) : samplePacks.length === 0 ? (
              <div className="text-center py-12 bg-card border rounded-lg">
                <FileArchive className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-xl font-semibold mb-2">No sample packs available</h3>
                <p className="text-muted-foreground">This producer hasn't uploaded any sample packs yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {samplePacks.map(renderSamplePackItem)}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Audio Player */}
        {currentlyPlaying && (
          <AudioPlayer
            beat={beats.find(b => b._id === currentlyPlaying)}
            beats={beats}
            isPlaying={isPlaying}
            onPlayPause={() => playBeat(beats.find(b => b._id === currentlyPlaying))}
            onNext={() => {
              // Find next beat in the list
              const currentIndex = beats.findIndex(b => b._id === currentlyPlaying);
              if (currentIndex < beats.length - 1) {
                playBeat(beats[currentIndex + 1]);
              }
            }}
            onPrevious={() => {
              // Find previous beat in the list
              const currentIndex = beats.findIndex(b => b._id === currentlyPlaying);
              if (currentIndex > 0) {
                playBeat(beats[currentIndex - 1]);
              }
            }}
            onClose={stopPlayback}
            isFavorite={isFavorite(currentlyPlaying)}
            onToggleFavorite={() => toggleLike(currentlyPlaying, true)}
            audioRef={audioRef}
            currentTime={currentTime}
            duration={duration}
            onSeek={(time) => {
              if (audioRef.current) {
                audioRef.current.currentTime = time;
              }
            }}
            volume={volume}
            onVolumeChange={setVolume}
          />
        )}
      </div>
    </Layout>
  );
}
