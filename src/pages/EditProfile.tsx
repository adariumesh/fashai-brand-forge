import React, { useState, useEffect } from 'react';
import { useDebouncedCallback } from 'use-debounce';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Header } from '@/components/layout/Header';
import { 
  User, 
  Camera, 
  Upload, 
  X, 
  Save, 
  ArrowLeft, 
  MapPin, 
  Link, 
  Mail, 
  Phone, 
  Instagram, 
  Twitter, 
  Linkedin, 
  Globe, 
  Settings, 
  Eye, 
  EyeOff, 
  Shield, 
  Bell, 
  Palette, 
  CheckCircle, 
  AlertCircle,
  Plus,
  Trash2,
  Edit,
  Image as ImageIcon
} from 'lucide-react';

interface ProfileData {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string;
  cover_image_url: string;
  website_url: string;
  twitter_handle: string;
  instagram_handle: string;
  linkedin_url: string;
  location: string;
  specialties: string[];
  privacy_settings: {
    show_earnings: boolean;
    show_sales: boolean;
    show_followers: boolean;
    allow_messages: boolean;
  };
  social_links: Record<string, string>;
  profile_completion_score: number;
}

const defaultPrivacySettings = {
  show_earnings: false,
  show_sales: true,
  show_followers: true,
  allow_messages: true
};

export const EditProfile: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [newSpecialty, setNewSpecialty] = useState('');
  const [formData, setFormData] = useState({
    username: '',
    display_name: '',
    bio: '',
    website_url: '',
    twitter_handle: '',
    instagram_handle: '',
    linkedin_url: '',
    location: '',
    specialties: [] as string[],
    privacy_settings: defaultPrivacySettings
  });
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [checkingUsername, setCheckingUsername] = useState(false);

  useEffect(() => {
    if (user) {
      loadProfile();
    }
  }, [user, loadProfile]);

  const debouncedCheckUsername = useDebouncedCallback(
    checkUsernameAvailability,
    500
  );

  useEffect(() => {
    if (formData.username && formData.username !== profileData?.username) {
      debouncedCheckUsername();
    }
  }, [formData.username, debouncedCheckUsername, profileData?.username]);

  const loadProfile = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) throw error;

      setProfileData(data);
      setFormData({
        username: data.username || '',
        display_name: data.display_name || '',
        bio: data.bio || '',
        website_url: data.website_url || '',
        twitter_handle: data.twitter_handle || '',
        instagram_handle: data.instagram_handle || '',
        linkedin_url: data.linkedin_url || '',
        location: data.location || '',
        specialties: data.specialties || [],
        privacy_settings: data.privacy_settings || defaultPrivacySettings
      });
    } catch (error) {
      console.error('Error loading profile:', error);
      toast({
        title: "Error",
        description: "Failed to load profile data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const checkUsernameAvailability = async () => {
    if (!formData.username || formData.username === profileData?.username) {
      setUsernameAvailable(null);
      return;
    }

    setCheckingUsername(true);
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', formData.username)
        .single();

      if (error && error.code === 'PGRST116') {
        // Username not found, so it's available
        setUsernameAvailable(true);
      } else if (data) {
        // Username exists
        setUsernameAvailable(false);
      }
    } catch (error) {
      console.error('Error checking username:', error);
    } finally {
      setCheckingUsername(false);
    }
  };

  const handleInputChange = (field: string, value: unknown) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePrivacyChange = (field: string, value: boolean) => {
    setFormData(prev => ({
      ...prev,
      privacy_settings: {
        ...prev.privacy_settings,
        [field]: value
      }
    }));
  };

  const addSpecialty = () => {
    if (newSpecialty.trim() && !formData.specialties.includes(newSpecialty.trim())) {
      setFormData(prev => ({
        ...prev,
        specialties: [...prev.specialties, newSpecialty.trim()]
      }));
      setNewSpecialty('');
    }
  };

  const removeSpecialty = (specialty: string) => {
    setFormData(prev => ({
      ...prev,
      specialties: prev.specialties.filter(s => s !== specialty)
    }));
  };

  const uploadImage = async (file: File, type: 'avatar' | 'cover') => {
    if (!user) return null;

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${type}_${Date.now()}.${fileExt}`;
      const filePath = `profiles/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('user-uploads')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('user-uploads')
        .getPublicUrl(filePath);

      return publicUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
    
    try {
      // Security validation
      const { FileUploadSecurity } = await import('@/utils/fileUploadSecurity');
      
      const validation = FileUploadSecurity.validateFile(file, 'images');
      if (!validation.isValid) {
        toast({
          title: "Upload Failed",
          description: validation.error?.message || "Invalid file",
          variant: "destructive"
        });
        return;
      }

      // Content validation
      const contentValid = await FileUploadSecurity.validateFileContent(file);
      if (!contentValid) {
        toast({
          title: "Upload Failed",
          description: "File content doesn't match file type",
          variant: "destructive"
        });
        return;
      }

      // Malicious content scan
      const scanResult = await FileUploadSecurity.scanForMaliciousContent(file);
      if (!scanResult.isSafe) {
        toast({
          title: "Upload Failed",
          description: "File contains potentially dangerous content",
          variant: "destructive"
        });
        return;
      }

      const imageUrl = await uploadImage(file, 'avatar');
      if (imageUrl) {
        await supabase
          .from('profiles')
          .update({ avatar_url: imageUrl })
          .eq('id', user!.id);

        setProfileData(prev => prev ? { ...prev, avatar_url: imageUrl } : null);
        
        toast({
          title: "Avatar Updated",
          description: "Your profile picture has been updated successfully",
        });
      }
    } catch (error) {
      console.error('Avatar upload error:', error);
      toast({
        title: "Upload Failed",
        description: "Failed to upload avatar. Please try again.",
        variant: "destructive"
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleCoverUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingCover(true);
    
    try {
      // Security validation
      const { FileUploadSecurity } = await import('@/utils/fileUploadSecurity');
      
      const validation = FileUploadSecurity.validateFile(file, 'images');
      if (!validation.isValid) {
        toast({
          title: "Upload Failed",
          description: validation.error?.message || "Invalid file",
          variant: "destructive"
        });
        return;
      }

      // Content validation
      const contentValid = await FileUploadSecurity.validateFileContent(file);
      if (!contentValid) {
        toast({
          title: "Upload Failed",
          description: "File content doesn't match file type",
          variant: "destructive"
        });
        return;
      }

      // Malicious content scan
      const scanResult = await FileUploadSecurity.scanForMaliciousContent(file);
      if (!scanResult.isSafe) {
        toast({
          title: "Upload Failed",
          description: "File contains potentially dangerous content",
          variant: "destructive"
        });
        return;
      }

      const imageUrl = await uploadImage(file, 'cover');
      if (imageUrl) {
        await supabase
          .from('profiles')
          .update({ cover_image_url: imageUrl })
          .eq('id', user!.id);

        setProfileData(prev => prev ? { ...prev, cover_image_url: imageUrl } : null);
        
        toast({
          title: "Cover Updated",
          description: "Your cover image has been updated successfully",
        });
      }
    } catch (error) {
      console.error('Cover upload error:', error);
      toast({
        title: "Upload Failed",
        description: "Failed to upload cover image. Please try again.",
        variant: "destructive"
      });
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSave = async () => {
    if (!user || !profileData) return;

    if (formData.username && usernameAvailable === false) {
      toast({
        title: "Username Unavailable",
        description: "Please choose a different username",
        variant: "destructive"
      });
      return;
    }

    setSaving(true);
    
    try {
      const updateData = {
        username: formData.username || null,
        display_name: formData.display_name || null,
        bio: formData.bio || null,
        website_url: formData.website_url || null,
        twitter_handle: formData.twitter_handle || null,
        instagram_handle: formData.instagram_handle || null,
        linkedin_url: formData.linkedin_url || null,
        location: formData.location || null,
        specialties: formData.specialties,
        privacy_settings: formData.privacy_settings,
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', user.id);

      if (error) throw error;

      toast({
        title: "Profile Updated",
        description: "Your profile has been updated successfully",
      });

      // Navigate to profile page
      navigate(`/profile/${formData.username || user.id}`);
    } catch (error) {
      console.error('Error saving profile:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save profile. Please try again.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const calculateCompletionScore = () => {
    let score = 0;
    if (formData.username) score += 10;
    if (formData.display_name) score += 10;
    if (formData.bio) score += 10;
    if (profileData?.avatar_url) score += 10;
    if (formData.location) score += 10;
    if (formData.website_url) score += 10;
    if (formData.specialties.length > 0) score += 10;
    if (formData.twitter_handle) score += 7;
    if (formData.instagram_handle) score += 7;
    if (formData.linkedin_url) score += 6;
    return score;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
        <Header user={user} />
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-64 mb-6"></div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="bg-white rounded-lg p-6">
                    <div className="h-4 bg-gray-200 rounded mb-4"></div>
                    <div className="h-10 bg-gray-200 rounded"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const completionScore = calculateCompletionScore();

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <Button
                onClick={() => navigate(-1)}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
              <h1 className="text-3xl font-bold text-gray-900">Edit Profile</h1>
            </div>
            
            <div className="flex items-center gap-3">
              <Button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Profile Completion */}
          <Card className="mb-8">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold">Profile Completion</h3>
                  <p className="text-gray-600">
                    {completionScore}% complete
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-sm text-gray-500">
                    Complete your profile to attract more followers
                  </span>
                </div>
              </div>
              <Progress value={completionScore} className="w-full" />
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Profile Info */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Username */}
                  <div className="space-y-2">
                    <Label htmlFor="username">Username</Label>
                    <div className="relative">
                      <Input
                        id="username"
                        value={formData.username}
                        onChange={(e) => handleInputChange('username', e.target.value)}
                        placeholder="Enter your username"
                        className={`pr-10 ${
                          usernameAvailable === false ? 'border-red-500' : 
                          usernameAvailable === true ? 'border-green-500' : ''
                        }`}
                      />
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        {checkingUsername ? (
                          <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                        ) : usernameAvailable === true ? (
                          <CheckCircle className="w-4 h-4 text-green-500" />
                        ) : usernameAvailable === false ? (
                          <AlertCircle className="w-4 h-4 text-red-500" />
                        ) : null}
                      </div>
                    </div>
                    {usernameAvailable === false && (
                      <p className="text-sm text-red-600">This username is already taken</p>
                    )}
                  </div>

                  {/* Display Name */}
                  <div className="space-y-2">
                    <Label htmlFor="display_name">Display Name</Label>
                    <Input
                      id="display_name"
                      value={formData.display_name}
                      onChange={(e) => handleInputChange('display_name', e.target.value)}
                      placeholder="Enter your display name"
                    />
                  </div>

                  {/* Bio */}
                  <div className="space-y-2">
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea
                      id="bio"
                      value={formData.bio}
                      onChange={(e) => handleInputChange('bio', e.target.value)}
                      placeholder="Tell us about yourself..."
                      rows={4}
                    />
                  </div>

                  {/* Location */}
                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <div className="relative">
                      <Input
                        id="location"
                        value={formData.location}
                        onChange={(e) => handleInputChange('location', e.target.value)}
                        placeholder="Enter your location"
                        className="pl-10"
                      />
                      <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    </div>
                  </div>

                  {/* Specialties */}
                  <div className="space-y-2">
                    <Label>Specialties</Label>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {formData.specialties.map((specialty, index) => (
                        <Badge key={index} variant="secondary" className="flex items-center gap-1">
                          {specialty}
                          <button
                            onClick={() => removeSpecialty(specialty)}
                            className="ml-1 hover:text-red-500"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        value={newSpecialty}
                        onChange={(e) => setNewSpecialty(e.target.value)}
                        placeholder="Add a specialty"
                        onKeyPress={(e) => e.key === 'Enter' && addSpecialty()}
                      />
                      <Button
                        onClick={addSpecialty}
                        type="button"
                        variant="outline"
                        className="flex items-center gap-1"
                      >
                        <Plus className="w-4 h-4" />
                        Add
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Social Links */}
              <Card>
                <CardHeader>
                  <CardTitle>Social Links</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Website */}
                  <div className="space-y-2">
                    <Label htmlFor="website_url">Website</Label>
                    <div className="relative">
                      <Input
                        id="website_url"
                        type="url"
                        value={formData.website_url}
                        onChange={(e) => handleInputChange('website_url', e.target.value)}
                        placeholder="https://your-website.com"
                        className="pl-10"
                      />
                      <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    </div>
                  </div>

                  {/* Twitter */}
                  <div className="space-y-2">
                    <Label htmlFor="twitter_handle">Twitter</Label>
                    <div className="relative">
                      <Input
                        id="twitter_handle"
                        value={formData.twitter_handle}
                        onChange={(e) => handleInputChange('twitter_handle', e.target.value)}
                        placeholder="@yourusername"
                        className="pl-10"
                      />
                      <Twitter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    </div>
                  </div>

                  {/* Instagram */}
                  <div className="space-y-2">
                    <Label htmlFor="instagram_handle">Instagram</Label>
                    <div className="relative">
                      <Input
                        id="instagram_handle"
                        value={formData.instagram_handle}
                        onChange={(e) => handleInputChange('instagram_handle', e.target.value)}
                        placeholder="@yourusername"
                        className="pl-10"
                      />
                      <Instagram className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    </div>
                  </div>

                  {/* LinkedIn */}
                  <div className="space-y-2">
                    <Label htmlFor="linkedin_url">LinkedIn</Label>
                    <div className="relative">
                      <Input
                        id="linkedin_url"
                        type="url"
                        value={formData.linkedin_url}
                        onChange={(e) => handleInputChange('linkedin_url', e.target.value)}
                        placeholder="https://linkedin.com/in/yourusername"
                        className="pl-10"
                      />
                      <Linkedin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Privacy Settings */}
              <Card>
                <CardHeader>
                  <CardTitle>Privacy Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor="show_earnings">Show Earnings</Label>
                        <p className="text-sm text-gray-600">Display your earnings on your profile</p>
                      </div>
                      <Switch
                        id="show_earnings"
                        checked={formData.privacy_settings.show_earnings}
                        onCheckedChange={(checked) => handlePrivacyChange('show_earnings', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor="show_sales">Show Sales</Label>
                        <p className="text-sm text-gray-600">Display your sales count on your profile</p>
                      </div>
                      <Switch
                        id="show_sales"
                        checked={formData.privacy_settings.show_sales}
                        onCheckedChange={(checked) => handlePrivacyChange('show_sales', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor="show_followers">Show Followers</Label>
                        <p className="text-sm text-gray-600">Display your follower count on your profile</p>
                      </div>
                      <Switch
                        id="show_followers"
                        checked={formData.privacy_settings.show_followers}
                        onCheckedChange={(checked) => handlePrivacyChange('show_followers', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor="allow_messages">Allow Messages</Label>
                        <p className="text-sm text-gray-600">Allow other users to send you messages</p>
                      </div>
                      <Switch
                        id="allow_messages"
                        checked={formData.privacy_settings.allow_messages}
                        onCheckedChange={(checked) => handlePrivacyChange('allow_messages', checked)}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Profile Images */}
            <div className="space-y-6">
              {/* Avatar */}
              <Card>
                <CardHeader>
                  <CardTitle>Profile Picture</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-col items-center">
                    <Avatar className="w-32 h-32 mb-4">
                      <AvatarImage src={profileData?.avatar_url} alt="Avatar" />
                      <AvatarFallback className="text-2xl">
                        {formData.display_name?.charAt(0) || formData.username?.charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/gif,image/webp"
                        onChange={handleAvatarUpload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        disabled={uploadingAvatar}
                      />
                      <Button
                        variant="outline"
                        disabled={uploadingAvatar}
                        className="flex items-center gap-2"
                      >
                        {uploadingAvatar ? (
                          <>
                            <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Camera className="w-4 h-4" />
                            Change Avatar
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Cover Image */}
              <Card>
                <CardHeader>
                  <CardTitle>Cover Image</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="aspect-[3/1] bg-gray-100 rounded-lg overflow-hidden">
                    {profileData?.cover_image_url ? (
                      <img
                        src={profileData.cover_image_url}
                        alt="Cover"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon className="w-12 h-12 text-gray-300" />
                      </div>
                    )}
                  </div>
                  
                  <div className="relative">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      onChange={handleCoverUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      disabled={uploadingCover}
                    />
                    <Button
                      variant="outline"
                      disabled={uploadingCover}
                      className="w-full flex items-center gap-2"
                    >
                      {uploadingCover ? (
                        <>
                          <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4" />
                          Change Cover
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Tips */}
              <Card>
                <CardHeader>
                  <CardTitle>Profile Tips</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>Use a clear, professional profile picture</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>Write a compelling bio that describes your style</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>Add your specialties to help people find you</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>Include social links to build your network</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};