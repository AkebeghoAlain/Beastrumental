import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Upload, AlertCircle, Music, Image, FileArchive, X, Plus } from 'lucide-react';
import api from '../../services/api';

export default function UploadContent() {
  const [activeTab, setActiveTab] = useState('beat');
  const [formData, setFormData] = useState({
    title: '',
    genre: '',
    bpm: '',
    price: ''
  });
  const [samplePackData, setSamplePackData] = useState({
    title: '',
    genre: '',
    price: ''
  });
  const [audioFile, setAudioFile] = useState(null);
  const [coverArt, setCoverArt] = useState(null);
  const [zipFile, setZipFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [audioDragActive, setAudioDragActive] = useState(false);
  const [coverDragActive, setCoverDragActive] = useState(false);
  const [zipDragActive, setZipDragActive] = useState(false);
  const [genres, setGenres] = useState([]);
  const [showCustomGenre, setShowCustomGenre] = useState(false);
  const [customGenre, setCustomGenre] = useState('');
  const [creatingGenre, setCreatingGenre] = useState(false);
  const audioInputRef = useRef(null);
  const coverInputRef = useRef(null);
  const zipInputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchGenres();
  }, []);

  const fetchGenres = async () => {
    try {
      const response = await api.get('/genres');
      setGenres(response.data.genres);
    } catch (error) {
      console.error('Error fetching genres:', error);
    }
  };

  const createGenre = async () => {
    if (!customGenre.trim()) {
      alert('Please enter a genre name');
      return;
    }

    setCreatingGenre(true);
    try {
      const response = await api.post('/genres', { name: customGenre.trim() });
      
      // Add new genre to list
      setGenres([...genres, response.data.genre]);
      
      // Set as selected genre
      if (activeTab === 'beat') {
        setFormData({ ...formData, genre: response.data.genre.name });
      } else {
        setSamplePackData({ ...samplePackData, genre: response.data.genre.name });
      }
      
      // Reset custom genre input
      setCustomGenre('');
      setShowCustomGenre(false);
      
    } catch (error) {
      console.error('Error creating genre:', error);
      alert(error.response?.data?.error || 'Error creating genre');
    } finally {
      setCreatingGenre(false);
    }
  };

  const handleInputChange = (e) => {
    if (activeTab === 'beat') {
      setFormData({
        ...formData,
        [e.target.name]: e.target.value
      });
    } else {
      setSamplePackData({
        ...samplePackData,
        [e.target.name]: e.target.value
      });
    }
  };

  const handleAudioDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setAudioDragActive(true);
    } else if (e.type === 'dragleave') {
      setAudioDragActive(false);
    }
  };

  const handleCoverDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setCoverDragActive(true);
    } else if (e.type === 'dragleave') {
      setCoverDragActive(false);
    }
  };

  const handleZipDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setZipDragActive(true);
    } else if (e.type === 'dragleave') {
      setZipDragActive(false);
    }
  };

  const handleAudioDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setAudioDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      const file = files[0];
      if (file.type === 'audio/mp3' || file.type === 'audio/wav' || file.type === 'audio/mpeg') {
        setAudioFile(file);
      }
    }
  };

  const handleCoverDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCoverDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        setCoverArt(file);
      }
    }
  };

  const handleZipDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setZipDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      const file = files[0];
      if (file.type === 'application/zip' || file.name.endsWith('.zip')) {
        setZipFile(file);
      }
    }
  };

  const removeAudioFile = () => {
    setAudioFile(null);
    if (audioInputRef.current) {
      audioInputRef.current.value = '';
    }
  };

  const removeCoverArt = () => {
    setCoverArt(null);
    if (coverInputRef.current) {
      coverInputRef.current.value = '';
    }
  };

  const removeZipFile = () => {
    setZipFile(null);
    if (zipInputRef.current) {
      zipInputRef.current.value = '';
    }
  };

  const handleSubmitBeat = async (e) => {
    e.preventDefault();
    setError('');

    if (!audioFile) {
      setError('Please select an audio file');
      return;
    }

    setUploading(true);

    try {
      const data = new FormData();
      data.append('title', formData.title);
      data.append('genre', formData.genre);
      data.append('bpm', formData.bpm);
      data.append('price', formData.price);
      data.append('audioFile', audioFile);
      if (coverArt) {
        data.append('coverArt', coverArt);
      }

      await api.post('/beats/upload', data, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      navigate('/producer/my-beats');
    } catch (error) {
      console.error('Upload error:', error);
      setError(error.response?.data?.error || 'Error uploading beat');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitSamplePack = async (e) => {
    e.preventDefault();
    setError('');

    if (!zipFile) {
      setError('Please select a ZIP file');
      return;
    }

    setUploading(true);

    try {
      const data = new FormData();
      data.append('title', samplePackData.title);
      data.append('genre', samplePackData.genre);
      data.append('price', samplePackData.price);
      data.append('zipFile', zipFile);
      if (coverArt) {
        data.append('coverArt', coverArt);
      }

      await api.post('/samplepacks/upload', data, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      navigate('/producer/my-beats');
    } catch (error) {
      console.error('Upload error:', error);
      setError(error.response?.data?.error || 'Error uploading sample pack');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-4xl font-bold mb-2">Upload Content</h1>
          <p className="text-muted-foreground">Share your music or sample packs with the world</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="beat">Upload Beat</TabsTrigger>
            <TabsTrigger value="samplepack">Upload Sample Pack</TabsTrigger>
          </TabsList>
          
          <TabsContent value="beat">
            <div className="bg-card border rounded-lg p-8">
              <form onSubmit={handleSubmitBeat} className="space-y-6">
                {error && (
                  <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-lg p-3 flex items-start gap-2">
                    <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
                    <span className="text-sm">{error}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="title">Beat Title *</Label>
                  <Input
                    id="title"
                    name="title"
                    placeholder="Enter beat title"
                    value={formData.title}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="genre">Genre *</Label>
                    {!showCustomGenre ? (
                      <>
                        <Select value={formData.genre} onValueChange={(value) => setFormData({...formData, genre: value})}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select genre" />
                          </SelectTrigger>
                          <SelectContent>
                            {genres.map((genre) => (
                              <SelectItem key={genre._id} value={genre.name}>
                                {genre.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full mt-2"
                          onClick={() => setShowCustomGenre(true)}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Create New Genre
                        </Button>
                      </>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <Input
                            placeholder="Enter new genre name"
                            value={customGenre}
                            onChange={(e) => setCustomGenre(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && createGenre()}
                          />
                          <Button
                            type="button"
                            onClick={createGenre}
                            disabled={creatingGenre}
                          >
                            {creatingGenre ? 'Creating...' : 'Add'}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setShowCustomGenre(false);
                              setCustomGenre('');
                            }}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Press Enter or click Add to create the genre
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bpm">BPM *</Label>
                    <Input
                      id="bpm"
                      name="bpm"
                      type="number"
                      placeholder="120"
                      min="1"
                      max="300"
                      value={formData.bpm}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="price">Price (FCFA) *</Label>
                  <Input
                    id="price"
                    name="price"
                    type="number"
                    placeholder="e.g. 15000"
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Audio File (MP3 or WAV) *</Label>
                  <div
                    className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors duration-200 cursor-pointer
                      ${audioDragActive 
                        ? 'border-primary bg-primary/5' 
                        : audioFile 
                        ? 'border-green-500 bg-green-50 dark:bg-green-950/20' 
                        : 'border-border hover:border-primary/50 hover:bg-muted/50'
                      }`}
                    onDragEnter={handleAudioDrag}
                    onDragLeave={handleAudioDrag}
                    onDragOver={handleAudioDrag}
                    onDrop={handleAudioDrop}
                    onClick={() => audioInputRef.current?.click()}
                  >
                    {audioFile ? (
                      <div className="flex items-center justify-center space-x-4">
                        <div className="flex items-center space-x-2">
                          <Music className="h-6 w-6 text-green-600" />
                          <div className="text-left">
                            <p className="font-medium text-green-800 dark:text-green-200">{audioFile.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {(audioFile.size / (1024 * 1024)).toFixed(2)} MB
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeAudioFile();
                          }}
                          className="text-destructive hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex justify-center">
                          <div className="rounded-full bg-primary/10 p-4">
                            <Music className="h-8 w-8 text-primary" />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <p className="text-lg font-medium">
                            {audioDragActive ? 'Drop your audio file here' : 'Drop your audio file here'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            or <span className="text-primary font-medium">browse</span> to choose a file
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Supports MP3 and WAV files
                          </p>
                        </div>
                      </div>
                    )}
                    <input
                      ref={audioInputRef}
                      type="file"
                      accept=".mp3,.wav,audio/mp3,audio/wav,audio/mpeg"
                      onChange={(e) => setAudioFile(e.target.files[0])}
                      className="hidden"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Cover Art (Optional)</Label>
                  <div
                    className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-200 cursor-pointer
                      ${coverDragActive 
                        ? 'border-primary bg-primary/5' 
                        : coverArt 
                        ? 'border-green-500 bg-green-50 dark:bg-green-950/20' 
                        : 'border-border hover:border-primary/50 hover:bg-muted/50'
                      }`}
                    onDragEnter={handleCoverDrag}
                    onDragLeave={handleCoverDrag}
                    onDragOver={handleCoverDrag}
                    onDrop={handleCoverDrop}
                    onClick={() => coverInputRef.current?.click()}
                  >
                    {coverArt ? (
                      <div className="flex items-center justify-center space-x-4">
                        <div className="flex items-center space-x-3">
                          {coverArt.type.startsWith('image/') && (
                            <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                              <img 
                                src={URL.createObjectURL(coverArt)} 
                                alt="Cover preview" 
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="text-left">
                            <p className="font-medium text-green-800 dark:text-green-200">{coverArt.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {(coverArt.size / (1024 * 1024)).toFixed(2)} MB
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeCoverArt();
                          }}
                          className="text-destructive hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex justify-center">
                          <div className="rounded-full bg-primary/10 p-3">
                            <Image className="h-6 w-6 text-primary" />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <p className="text-base font-medium">
                            {coverDragActive ? 'Drop your image here' : 'Drop your cover art here'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            or <span className="text-primary font-medium">browse</span> to choose a file
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Supports JPG, JPEG, and PNG files
                          </p>
                        </div>
                      </div>
                    )}
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,image/jpeg,image/jpg,image/png"
                      onChange={(e) => setCoverArt(e.target.files[0])}
                      className="hidden"
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full" size="lg" disabled={uploading}>
                  {uploading ? (
                    'Uploading...'
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Beat
                    </>
                  )}
                </Button>
              </form>
            </div>
          </TabsContent>
          
          <TabsContent value="samplepack">
            <div className="bg-card border rounded-lg p-8">
              <form onSubmit={handleSubmitSamplePack} className="space-y-6">
                {error && (
                  <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-lg p-3 flex items-start gap-2">
                    <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
                    <span className="text-sm">{error}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="title">Sample Pack Title *</Label>
                  <Input
                    id="title"
                    name="title"
                    placeholder="Enter sample pack title"
                    value={samplePackData.title}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="genre">Genre *</Label>
                  {!showCustomGenre ? (
                    <>
                      <Select value={samplePackData.genre} onValueChange={(value) => setSamplePackData({...samplePackData, genre: value})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select genre" />
                        </SelectTrigger>
                        <SelectContent>
                          {genres.map((genre) => (
                            <SelectItem key={genre._id} value={genre.name}>
                              {genre.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full mt-2"
                        onClick={() => setShowCustomGenre(true)}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Create New Genre
                      </Button>
                    </>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Enter new genre name"
                          value={customGenre}
                          onChange={(e) => setCustomGenre(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && createGenre()}
                        />
                        <Button
                          type="button"
                          onClick={createGenre}
                          disabled={creatingGenre}
                        >
                          {creatingGenre ? 'Creating...' : 'Add'}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setShowCustomGenre(false);
                            setCustomGenre('');
                          }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Press Enter or click Add to create the genre
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="price">Price (FCFA) *</Label>
                  <Input
                    id="price"
                    name="price"
                    type="number"
                    placeholder="e.g. 25000"
                    min="0"
                    step="0.01"
                    value={samplePackData.price}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Sample Pack (ZIP) *</Label>
                  <div
                    className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors duration-200 cursor-pointer
                      ${zipDragActive 
                        ? 'border-primary bg-primary/5' 
                        : zipFile 
                        ? 'border-green-500 bg-green-50 dark:bg-green-950/20' 
                        : 'border-border hover:border-primary/50 hover:bg-muted/50'
                      }`}
                    onDragEnter={handleZipDrag}
                    onDragLeave={handleZipDrag}
                    onDragOver={handleZipDrag}
                    onDrop={handleZipDrop}
                    onClick={() => zipInputRef.current?.click()}
                  >
                    {zipFile ? (
                      <div className="flex items-center justify-center space-x-4">
                        <div className="flex items-center space-x-2">
                          <FileArchive className="h-6 w-6 text-green-600" />
                          <div className="text-left">
                            <p className="font-medium text-green-800 dark:text-green-200">{zipFile.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {(zipFile.size / (1024 * 1024)).toFixed(2)} MB
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeZipFile();
                          }}
                          className="text-destructive hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex justify-center">
                          <div className="rounded-full bg-primary/10 p-4">
                            <FileArchive className="h-8 w-8 text-primary" />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <p className="text-lg font-medium">
                            {zipDragActive ? 'Drop your ZIP file here' : 'Drop your sample pack ZIP file here'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            or <span className="text-primary font-medium">browse</span> to choose a file
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Supports ZIP files only
                          </p>
                        </div>
                      </div>
                    )}
                    <input
                      ref={zipInputRef}
                      type="file"
                      accept=".zip,application/zip"
                      onChange={(e) => setZipFile(e.target.files[0])}
                      className="hidden"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Cover Art (Optional)</Label>
                  <div
                    className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-200 cursor-pointer
                      ${coverDragActive 
                        ? 'border-primary bg-primary/5' 
                        : coverArt 
                        ? 'border-green-500 bg-green-50 dark:bg-green-950/20' 
                        : 'border-border hover:border-primary/50 hover:bg-muted/50'
                      }`}
                    onDragEnter={handleCoverDrag}
                    onDragLeave={handleCoverDrag}
                    onDragOver={handleCoverDrag}
                    onDrop={handleCoverDrop}
                    onClick={() => coverInputRef.current?.click()}
                  >
                    {coverArt ? (
                      <div className="flex items-center justify-center space-x-4">
                        <div className="flex items-center space-x-3">
                          {coverArt.type.startsWith('image/') && (
                            <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                              <img 
                                src={URL.createObjectURL(coverArt)} 
                                alt="Cover preview" 
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="text-left">
                            <p className="font-medium text-green-800 dark:text-green-200">{coverArt.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {(coverArt.size / (1024 * 1024)).toFixed(2)} MB
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeCoverArt();
                          }}
                          className="text-destructive hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex justify-center">
                          <div className="rounded-full bg-primary/10 p-3">
                            <Image className="h-6 w-6 text-primary" />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <p className="text-base font-medium">
                            {coverDragActive ? 'Drop your image here' : 'Drop your cover art here'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            or <span className="text-primary font-medium">browse</span> to choose a file
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Supports JPG, JPEG, and PNG files
                          </p>
                        </div>
                      </div>
                    )}
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,image/jpeg,image/jpg,image/png"
                      onChange={(e) => setCoverArt(e.target.files[0])}
                      className="hidden"
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full" size="lg" disabled={uploading}>
                  {uploading ? (
                    'Uploading...'
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Sample Pack
                    </>
                  )}
                </Button>
              </form>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}