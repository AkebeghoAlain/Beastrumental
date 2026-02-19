import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heart, Play, Pause, ShoppingCart, Search, Filter, Users, Music, FileArchive, TrendingUp } from 'lucide-react';
import api, { getSamplePacks } from '../../services/api';
import AudioPlayer from '../../components/AudioPlayer';
import { getFollowing } from '../../services/followService';

export default function CustomerDashboard() {
  const [beats, setBeats] = useState([]);
  const [samplePacks, setSamplePacks] = useState([]);
  const [activeTab, setActiveTab] = useState('beats');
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
    fetchContent();
    loadCart();
    loadFavorites();
  }, [search, genre, sort, activeTab]);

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

  const fetchContent = async () => {
    try {
      setLoading(true);
      if (activeTab === 'beats') {
        await fetchBeats();
      } else {
        await fetchSamplePacks();
      }
    } catch (error) {
      console.error(`Error fetching ${activeTab}:`, error);
    } finally {
      setLoading(false);
    }
  };

  const fetchBeats = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (genre && genre !== 'all') params.append('genre', genre);
      if (sort && sort !== 'newest') params.append('sort', sort);

      const response = await api.get(`/beats?${params.toString()}`);
      setBeats(response.data.beats);
    } catch (error) {
      console.error('Error fetching beats:', error);
      setBeats([]);
    }
  };

  const fetchSamplePacks = async () => {
    try {
      const params = {};
      if (search) params.search = search;
      if (genre && genre !== 'all') params.genre = genre;
      if (sort) {
        // Map sort options for sample packs
        const sortMap = {
          'newest': 'newest',
          'price_asc': 'price_asc',
          'price_desc': 'price_desc',
          'popular': 'popular'
        };
        params.sort = sortMap[sort] || 'newest';
      }

      const response = await getSamplePacks(params);
      setSamplePacks(response.samplePacks);
    } catch (error) {
      console.error('Error fetching sample packs:', error);
      setSamplePacks([]);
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
      // If clicking the same beat that's playing, toggle play/pause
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

      // Stop any currently playing audio
      if (audioRef.current) {
        audioRef.current.pause();
        if (playTimeoutRef.current) {
          clearTimeout(playTimeoutRef.current);
        }
      }

      // Create new audio element
      const audio = new Audio(`http://localhost:5000${beat.audioFile}`);
      audioRef.current = audio;
      audio.volume = volume;
      setCurrentlyPlaying(beat._id);
      setCurrentTime(0);
      setDuration(0);

      // Set up event listeners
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

  const handleSortChange = (value) => {
    setSort(value);
  };

  const handleGenreChange = (value) => {
    setGenre(value);
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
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
    <div key={beat._id} className="bg-card border rounded-lg overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-1 group">
      {/* Beat Cover with Play Button */}
      <div className="relative aspect-square bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center overflow-hidden">
        {beat.coverArt && beat.coverArt !== '/uploads/default-cover.jpg' ? (
          <img 
            src={`http://localhost:5000${beat.coverArt}`} 
            alt={beat.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={(e) => {
              e.target.src = 'https://placehold.co/150/CCCCCC/888888?text=No+Image';
            }}
          />
        ) : (
          <div className="text-6xl bg-gradient-to-br from-primary/20 to-primary/5 w-full h-full flex items-center justify-center">
            🎵
          </div>
        )}
        <button
          onClick={() => playBeat(beat)}
          className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-primary/80 hover:bg-primary backdrop-blur-sm transition-all duration-300 opacity-0 group-hover:opacity-100 shadow-lg flex items-center justify-center"
        >
          {currentlyPlaying === beat._id && isPlaying ? (
            <Pause className="h-6 w-6 text-white" />
          ) : (
            <Play className="h-6 w-6 text-white ml-1" />
          )}
        </button>
      </div>
      
      {/* Beat Info */}
      <div className="p-4 space-y-3">
        <div>
          <h3 className="font-bold text-lg truncate group-hover:text-primary transition-colors">{beat.title}</h3>
          <Link 
            to={`/customer/producer/${typeof beat.producer === 'object' ? beat.producer._id : beat.producer}`}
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
          </div>
        </div>
        
        <div className="flex items-center justify-between pt-2">
          <span className="text-xl font-bold text-primary">{beat.price} FCFA</span>
          <div className="flex gap-2">
            <button
              onClick={() => toggleLike(beat._id, true)}
              className={`p-2 rounded-full transition-all duration-200 ${isFavorite(beat._id) ? 'text-red-500 hover:text-red-600 bg-red-50' : 'text-muted-foreground hover:text-foreground bg-muted'}`}
            >
              <Heart className={`h-4 w-4 ${isFavorite(beat._id) ? 'fill-current' : ''}`} />
            </button>
            {isInCart(beat._id) ? (
              <Link to="/customer/cart">
                <Button size="sm" variant="outline" className="text-xs h-8">
                  In Cart
                </Button>
              </Link>
            ) : (
              <Button 
                size="sm" 
                onClick={() => addToCart(beat)}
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
  );

  // Render sample pack item
  const renderSamplePackItem = (samplePack) => (
    <div key={samplePack._id} className="bg-card border rounded-lg overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-1 group">
      {/* Sample Pack Cover with Icon */}
      <div className="relative aspect-square bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center overflow-hidden">
        {samplePack.coverArt && samplePack.coverArt !== '/uploads/default-cover.jpg' ? (
          <img 
            src={`http://localhost:5000${samplePack.coverArt}`} 
            alt={samplePack.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={(e) => {
              e.target.src = 'https://placehold.co/150/CCCCCC/888888?text=No+Image';
            }}
          />
        ) : (
          <div className="text-6xl bg-gradient-to-br from-primary/20 to-primary/5 w-full h-full flex items-center justify-center">
            📦
          </div>
        )}
        <div className="absolute bottom-3 right-3 bg-primary rounded-full p-2 shadow-lg">
          <FileArchive className="h-5 w-5 text-white" />
        </div>
      </div>
      
      {/* Sample Pack Info */}
      <div className="p-4 space-y-3">
        <div>
          <h3 className="font-bold text-lg truncate group-hover:text-primary transition-colors">{samplePack.title}</h3>
          <Link 
            to={`/customer/producer/${typeof samplePack.producer === 'object' ? samplePack.producer._id : samplePack.producer}`}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer inline-block mt-1"
          >
            by {samplePack.producerName}
          </Link>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="bg-primary/10 text-primary px-2 py-1 rounded text-xs font-medium">{samplePack.genre}</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Heart className="h-3 w-3" />
              {samplePack.likesCount || 0}
            </span>
          </div>
        </div>
        
        <div className="flex items-center justify-between pt-2">
          <span className="text-xl font-bold text-primary">{samplePack.price} FCFA</span>
          <div className="flex gap-2">
            <button
              onClick={() => toggleLike(samplePack._id, false)}
              className={`p-2 rounded-full transition-all duration-200 ${isFavorite(samplePack._id) ? 'text-red-500 hover:text-red-600 bg-red-50' : 'text-muted-foreground hover:text-foreground bg-muted'}`}
            >
              <Heart className={`h-4 w-4 ${isFavorite(samplePack._id) ? 'fill-current' : ''}`} />
            </button>
            {isInCart(samplePack._id) ? (
              <Link to="/customer/cart">
                <Button size="sm" variant="outline" className="text-xs h-8">
                  In Cart
                </Button>
              </Link>
            ) : (
              <Button 
                size="sm" 
                onClick={() => addToCart(samplePack)}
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
  );

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold mb-2">Discover</h1>
          <p className="text-muted-foreground">Find the perfect beats and sample packs for your music</p>
        </div>

        {/* Filters */}
        <div className="bg-card border rounded-lg p-4 transition-all duration-300 hover:shadow-md">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search beats and sample packs..."
                  className="pl-10 transition-all duration-200 focus:ring-2 focus:ring-primary/50"
                  value={search}
                  onChange={handleSearchChange}
                />
              </div>
            </div>
            
            <div className="flex gap-2">
              <Select value={genre} onValueChange={handleGenreChange}>
                <SelectTrigger className="w-[180px] transition-all duration-200 hover:border-primary/50">
                  <SelectValue placeholder="All Genres" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Genres</SelectItem>
                  {genres.map((g) => (
                    <SelectItem key={g._id} value={g.name}>{g.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={sort} onValueChange={handleSortChange}>
                <SelectTrigger className="w-[180px] transition-all duration-200 hover:border-primary/50">
                  <SelectValue placeholder="Sort By" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest</SelectItem>
                  <SelectItem value="price_asc">Price: Low to High</SelectItem>
                  <SelectItem value="price_desc">Price: High to Low</SelectItem>
                  <SelectItem value="popular">Most Popular</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 bg-card border rounded-lg p-1">
            <TabsTrigger 
              value="beats" 
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all duration-200"
            >
              <Music className="h-4 w-4" />
              Beats
            </TabsTrigger>
            <TabsTrigger 
              value="samplepacks" 
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all duration-200"
            >
              <FileArchive className="h-4 w-4" />
              Sample Packs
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
                <h3 className="text-xl font-semibold mb-2">No beats found</h3>
                <p className="text-muted-foreground">Try adjusting your search or filters</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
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
                <h3 className="text-xl font-semibold mb-2">No sample packs found</h3>
                <p className="text-muted-foreground">Try adjusting your search or filters</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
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