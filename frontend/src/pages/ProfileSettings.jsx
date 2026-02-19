import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import Layout from '../components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { User, Camera, Trash2, Upload } from 'lucide-react';
import api from '../services/api';

export default function ProfileSettings() {
  const { user, updateUser } = useAuth();
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phoneNumber: user?.phoneNumber || ''
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(user?.profilePicture || null);
  const [uploadingPicture, setUploadingPicture] = useState(false);

  const handleProfilePictureChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setMessage('File size must be less than 5MB');
        return;
      }
      setProfilePicture(file);
      setProfilePicturePreview(URL.createObjectURL(file));
    }
  };

  const handleUploadProfilePicture = async () => {
    if (!profilePicture) {
      setMessage('Please select an image first');
      return;
    }

    setUploadingPicture(true);
    setMessage('');

    try {
      const formData = new FormData();
      formData.append('profilePicture', profilePicture);

      const response = await api.post('/users/profile-picture', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      updateUser(response.data.user);
      setProfilePicture(null);
      setMessage('Profile picture updated successfully!');
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      setMessage(error.response?.data?.error || 'Error uploading profile picture');
    } finally {
      setUploadingPicture(false);
    }
  };

  const handleDeleteProfilePicture = async () => {
    if (!window.confirm('Are you sure you want to delete your profile picture?')) {
      return;
    }

    setUploadingPicture(true);
    setMessage('');

    try {
      const response = await api.delete('/users/profile-picture');
      updateUser(response.data.user);
      setProfilePicture(null);
      setProfilePicturePreview(null);
      setMessage('Profile picture deleted successfully!');
    } catch (error) {
      console.error('Error deleting profile picture:', error);
      setMessage(error.response?.data?.error || 'Error deleting profile picture');
    } finally {
      setUploadingPicture(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const response = await api.put('/users/profile', formData);
      
      if (response.data.success && response.data.user) {
        updateUser(response.data.user);
        setMessage('Profile updated successfully!');
        
        // Update form data with the returned user data to ensure sync
        setFormData({
          name: response.data.user.name,
          email: response.data.user.email,
          phoneNumber: response.data.user.phoneNumber || ''
        });
      } else {
        setMessage('Profile updated but data may not be refreshed. Please reload the page.');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      const errorMessage = error.response?.data?.error || 'Error updating profile. Please try again.';
      setMessage(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-4xl font-bold mb-2">Profile Settings</h1>
          <p className="text-muted-foreground">Manage your account information</p>
        </div>

        <div className="bg-card border rounded-lg p-8">
          <div className="flex items-center gap-6 mb-8">
            <div className="relative group">
              <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                {profilePicturePreview ? (
                  <img 
                    src={profilePicture ? profilePicturePreview : `${import.meta.env.VITE_API_URL}${profilePicturePreview}`} 
                    alt={user?.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-12 w-12 text-primary" />
                )}
              </div>
              <label 
                htmlFor="profile-picture-input" 
                className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity"
              >
                <Camera className="h-6 w-6 text-white" />
              </label>
              <input 
                id="profile-picture-input"
                type="file" 
                accept="image/*" 
                onChange={handleProfilePictureChange}
                className="hidden"
              />
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-semibold">{user?.name}</h2>
              <p className="text-muted-foreground capitalize mb-3">{user?.role}</p>
              <div className="flex gap-2">
                {profilePicture && (
                  <Button 
                    type="button"
                    onClick={handleUploadProfilePicture}
                    disabled={uploadingPicture}
                    size="sm"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    {uploadingPicture ? 'Uploading...' : 'Upload Picture'}
                  </Button>
                )}
                {profilePicturePreview && (
                  <Button 
                    type="button"
                    variant="destructive"
                    onClick={handleDeleteProfilePicture}
                    disabled={uploadingPicture}
                    size="sm"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Picture
                  </Button>
                )}
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {message && (
              <div className={`p-3 rounded-lg ${
                message.includes('success') 
                  ? 'bg-green-100 text-green-700' 
                  : 'bg-red-100 text-red-700'
              }`}>
                {message}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phoneNumber">Phone Number</Label>
              <Input
                id="phoneNumber"
                type="tel"
                placeholder="+237 6XX XXX XXX"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                required
              />
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </div>
      </div>
    </Layout>
  );
}

