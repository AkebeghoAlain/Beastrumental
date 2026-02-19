import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Repeat, 
  Repeat1,
  Volume2, 
  VolumeX,
  X,
  Heart
} from 'lucide-react';

export default function AudioPlayer({ 
  beat, 
  beats,
  isPlaying, 
  onPlayPause, 
  onNext, 
  onPrevious,
  onClose,
  isFavorite,
  onToggleFavorite,
  audioRef,
  currentTime,
  duration,
  onSeek,
  volume,
  onVolumeChange
}) {
  const [repeatMode, setRepeatMode] = useState('none'); // 'none', 'all', 'one'
  const [isMuted, setIsMuted] = useState(false);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);

  const formatTime = (seconds) => {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const toggleRepeat = () => {
    const modes = ['none', 'all', 'one'];
    const currentIndex = modes.indexOf(repeatMode);
    const nextMode = modes[(currentIndex + 1) % modes.length];
    setRepeatMode(nextMode);
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
    }
  };

  const handleVolumeChange = (value) => {
    const newVolume = value[0];
    onVolumeChange(newVolume);
    if (newVolume > 0 && isMuted) {
      setIsMuted(false);
      if (audioRef.current) {
        audioRef.current.muted = false;
      }
    }
  };

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;
  const remainingTime = duration - currentTime;

  // Calculate if preview limit (80 seconds) is approaching
  const previewLimit = 80;
  const isNearLimit = currentTime >= previewLimit - 10 && currentTime < previewLimit;

  // Handle case where beat is undefined
  if (!beat) {
    return (
      <div className="sticky bottom-0 left-0 right-0 bg-card border-t shadow-lg z-50 mt-6">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-center">
            <p className="text-muted-foreground">Loading player...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="sticky bottom-0 left-0 right-0 bg-card border-t shadow-lg z-50 mt-6 transition-all duration-300 hover:shadow-xl">
      <div className="container mx-auto px-4 py-3">
        {/* Close button */}
        <Button
          size="icon"
          variant="ghost"
          className="absolute top-2 right-2 transition-all duration-200 hover:scale-110"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </Button>

        <div className="flex flex-col md:flex-row items-center gap-4">
          {/* Beat Info */}
          <div className="flex items-center gap-3 min-w-[200px]">
            <div className="w-14 h-14 rounded bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center flex-shrink-0 transition-all duration-200 hover:scale-105">
              {beat.coverArt && beat.coverArt !== '/uploads/default-cover.jpg' ? (
                <img 
                  src={`http://localhost:5000${beat.coverArt}`} 
                  alt={beat.title} 
                  className="w-full h-full object-cover rounded"
                  onError={(e) => {
                    e.target.src = 'https://placehold.co/150/CCCCCC/888888?text=No+Image';
                  }}
                />
              ) : (
                <span className="text-2xl">🎵</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold truncate text-sm">{beat.title || 'Unknown Track'}</h4>
              <p className="text-xs text-muted-foreground truncate">{beat.producerName || 'Unknown Artist'}</p>
              <p className="text-xs text-muted-foreground">
                {beat.genre ? `${beat.genre} • ${beat.bpm || '?'} BPM` : 'Unknown Genre'}
              </p>
            </div>
            <Button
              size="icon"
              variant={isFavorite ? "default" : "ghost"}
              onClick={onToggleFavorite}
              className="flex-shrink-0 transition-all duration-200 hover:scale-110"
              disabled={!onToggleFavorite}
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
            </Button>
          </div>

          {/* Player Controls */}
          <div className="flex-1 w-full md:w-auto">
            {/* Control Buttons */}
            <div className="flex items-center justify-center gap-2 mb-2">
              <Button
                size="icon"
                variant="ghost"
                onClick={onPrevious}
                disabled={!beats || beats.length <= 1 || !onPrevious}
                className="transition-all duration-200 hover:scale-110 disabled:opacity-50"
              >
                <SkipBack className="h-5 w-5" />
              </Button>

              <Button
                size="icon"
                className="h-10 w-10 transition-all duration-200 hover:scale-110"
                onClick={onPlayPause}
                disabled={!onPlayPause}
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5" />
                ) : (
                  <Play className="h-5 w-5" />
                )}
              </Button>

              <Button
                size="icon"
                variant="ghost"
                onClick={onNext}
                disabled={!beats || beats.length <= 1 || !onNext}
                className="transition-all duration-200 hover:scale-110 disabled:opacity-50"
              >
                <SkipForward className="h-5 w-5" />
              </Button>

              <Button
                size="icon"
                variant={repeatMode !== 'none' ? "default" : "ghost"}
                onClick={toggleRepeat}
                disabled={!beats || beats.length <= 1}
                className="transition-all duration-200 hover:scale-110"
              >
                {repeatMode === 'one' ? (
                  <Repeat1 className="h-4 w-4" />
                ) : (
                  <Repeat className="h-4 w-4" />
                )}
              </Button>
            </div>

            {/* Progress Bar */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground min-w-[40px] text-right">
                {formatTime(currentTime)}
              </span>
              <div className="flex-1 relative">
                <Slider
                  value={[currentTime]}
                  max={duration || 100}
                  step={0.1}
                  onValueChange={(value) => onSeek && onSeek(value[0])}
                  className="cursor-pointer transition-all duration-200"
                  disabled={!onSeek}
                />
                {/* Preview limit indicator */}
                {duration > previewLimit && (
                  <div 
                    className="absolute top-1/2 -translate-y-1/2 w-0.5 h-4 bg-secondary"
                    style={{ left: `${(previewLimit / duration) * 100}%` }}
                    title="80-second preview limit"
                  />
                )}
              </div>
              <span className="text-xs text-muted-foreground min-w-[40px]">
                {isNearLimit ? (
                  <span className="text-secondary font-semibold">
                    -{formatTime(previewLimit - currentTime)}
                  </span>
                ) : (
                  formatTime(duration)
                )}
              </span>
            </div>

            {/* Preview limit warning */}
            {isNearLimit && (
              <div className="text-center mt-1">
                <span className="text-xs text-secondary">
                  Preview ending soon • Purchase for full access
                </span>
              </div>
            )}
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-2 min-w-[120px]">
            <Button
              size="icon"
              variant="ghost"
              onClick={toggleMute}
              onMouseEnter={() => setShowVolumeSlider(true)}
              className="transition-all duration-200 hover:scale-110"
              disabled={!audioRef || !audioRef.current}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </Button>
            
            {showVolumeSlider && (
              <div 
                className="w-24"
                onMouseLeave={() => setShowVolumeSlider(false)}
              >
                <Slider
                  value={[isMuted ? 0 : volume]}
                  max={1}
                  step={0.01}
                  onValueChange={handleVolumeChange}
                  className="cursor-pointer transition-all duration-200"
                  disabled={!onVolumeChange}
                />
              </div>
            )}

            {/* Beat Price */}
            <div className="text-right ml-2">
              <p className="text-xs text-muted-foreground">Price</p>
              <p className="text-sm font-bold">{beat.price ? `${beat.price} FCFA` : 'N/A'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}