import { useState, useEffect } from "react";
import { Building, Save, Plus, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import type { BusinessProfile } from "@/lib/types";

interface SavedProfile extends BusinessProfile {
  id: string;
  name: string;
  createdAt: Date;
}

export default function BusinessProfilePage() {
  const [profiles, setProfiles] = useState<SavedProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>("");
  const [isEditing, setIsEditing] = useState(false);
  const [profileName, setProfileName] = useState("");
  const { toast } = useToast();

  const [currentProfile, setCurrentProfile] = useState<BusinessProfile>({
    writerName: '',
    businessName: '',
    position: '',
    experience: '',
    achievements: '',
    specialties: '',
    differentiators: '',
    credentials: '',
    contact: '',
    story: '',
    writingStyle: '',
    attachedKnowledge: ''
  });

  // 로컬 스토리지에서 프로필 목록 로드
  useEffect(() => {
    const savedProfiles = localStorage.getItem('businessProfiles');
    if (savedProfiles) {
      try {
        const parsedProfiles = JSON.parse(savedProfiles);
        setProfiles(parsedProfiles);
      } catch (error) {
        console.error('Failed to parse saved profiles:', error);
      }
    }
  }, []);

  // 프로필 필드 업데이트
  const updateProfileField = (field: keyof BusinessProfile, value: string) => {
    setCurrentProfile(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // 프로필 저장
  const saveProfile = () => {
    if (!profileName.trim()) {
      toast({
        title: "프로필 이름을 입력해주세요",
        variant: "destructive",
      });
      return;
    }

    if (!currentProfile.writerName || !currentProfile.businessName) {
      toast({
        title: "필수 정보를 입력해주세요",
        description: "글쓴이 이름과 사업체명은 필수입니다.",
        variant: "destructive",
      });
      return;
    }

    const newProfile: SavedProfile = {
      ...currentProfile,
      id: selectedProfileId || Date.now().toString(),
      name: profileName,
      createdAt: new Date()
    };

    let updatedProfiles;
    if (selectedProfileId) {
      // 기존 프로필 업데이트
      updatedProfiles = profiles.map(p => 
        p.id === selectedProfileId ? newProfile : p
      );
    } else {
      // 새 프로필 추가
      updatedProfiles = [...profiles, newProfile];
    }

    setProfiles(updatedProfiles);
    localStorage.setItem('businessProfiles', JSON.stringify(updatedProfiles));
    
    // 전역 프로필도 업데이트
    localStorage.setItem('currentBusinessProfile', JSON.stringify(currentProfile));

    toast({
      title: selectedProfileId ? "프로필이 수정되었습니다" : "프로필이 저장되었습니다",
    });

    setIsEditing(false);
    if (!selectedProfileId) {
      setSelectedProfileId(newProfile.id);
    }
  };

  // 프로필 선택
  const selectProfile = (profileId: string) => {
    const profile = profiles.find(p => p.id === profileId);
    if (profile) {
      setSelectedProfileId(profileId);
      setCurrentProfile({
        writerName: profile.writerName,
        businessName: profile.businessName,
        position: profile.position,
        experience: profile.experience,
        achievements: profile.achievements,
        specialties: profile.specialties,
        differentiators: profile.differentiators,
        credentials: profile.credentials,
        contact: profile.contact,
        story: profile.story || ''
      });
      setProfileName(profile.name);
      setIsEditing(false);
      
      // 선택된 프로필을 전역으로 저장
      localStorage.setItem('currentBusinessProfile', JSON.stringify(currentProfile));
    }
  };

  // 프로필 삭제
  const deleteProfile = (profileId: string) => {
    if (profiles.length <= 1) {
      toast({
        title: "마지막 프로필은 삭제할 수 없습니다",
        variant: "destructive",
      });
      return;
    }

    const updatedProfiles = profiles.filter(p => p.id !== profileId);
    setProfiles(updatedProfiles);
    localStorage.setItem('businessProfiles', JSON.stringify(updatedProfiles));

    if (selectedProfileId === profileId) {
      const newSelected = updatedProfiles[0];
      selectProfile(newSelected.id);
    }

    toast({
      title: "프로필이 삭제되었습니다",
    });
  };

  // 새 프로필 생성
  const createNewProfile = () => {
    setCurrentProfile({
      writerName: '',
      businessName: '',
      position: '',
      experience: '',
      achievements: '',
      specialties: '',
      differentiators: '',
      credentials: '',
      contact: '',
      story: '',
      writingStyle: ''
    });
    setProfileName('');
    setSelectedProfileId('');
    setIsEditing(true);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">사업체 프로필 관리</h1>
          <p className="text-sm text-slate-500">사업체 정보를 저장하고 관리하세요</p>
        </div>
        <div className="flex items-center space-x-3">
          <Button onClick={createNewProfile} variant="outline">
            <Plus className="w-4 h-4 mr-2" />
            새 프로필
          </Button>
          <Button onClick={saveProfile} disabled={!isEditing && !selectedProfileId}>
            <Save className="w-4 h-4 mr-2" />
            저장
          </Button>
        </div>
      </header>

      {/* Content Area */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Left Sidebar: Profile List */}
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">저장된 프로필</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {profiles.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-4">
                      저장된 프로필이 없습니다
                    </p>
                  ) : (
                    profiles.map((profile) => (
                      <div
                        key={profile.id}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          selectedProfileId === profile.id
                            ? 'bg-primary/10 border-primary/20'
                            : 'hover:bg-slate-50'
                        }`}
                        onClick={() => selectProfile(profile.id)}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-sm">{profile.name}</p>
                            <p className="text-xs text-slate-500">{profile.businessName}</p>
                          </div>
                          <div className="flex space-x-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                selectProfile(profile.id);
                                setIsEditing(true);
                              }}
                            >
                              <Edit className="w-3 h-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteProfile(profile.id);
                              }}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Main Content: Profile Form */}
            <div className="lg:col-span-3">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Building className="mr-3 text-primary" size={20} />
                    프로필 정보
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Profile Name */}
                  <div>
                    <Label>프로필 이름 *</Label>
                    <Input
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      placeholder="예: 메인 스피치 학원"
                      disabled={!isEditing && selectedProfileId !== ''}
                    />
                  </div>

                  {/* Basic Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>글쓴이 이름 *</Label>
                      <Input
                        value={currentProfile.writerName}
                        onChange={(e) => updateProfileField('writerName', e.target.value)}
                        placeholder="남현준"
                        disabled={!isEditing && selectedProfileId !== ''}
                      />
                    </div>

                    <div>
                      <Label>사업체명 *</Label>
                      <Input
                        value={currentProfile.businessName}
                        onChange={(e) => updateProfileField('businessName', e.target.value)}
                        placeholder="플러스스피치 학원"
                        disabled={!isEditing && selectedProfileId !== ''}
                      />
                    </div>

                    <div>
                      <Label>직책</Label>
                      <Input
                        value={currentProfile.position}
                        onChange={(e) => updateProfileField('position', e.target.value)}
                        placeholder="대표원장"
                        disabled={!isEditing && selectedProfileId !== ''}
                      />
                    </div>

                    <div>
                      <Label>연락처</Label>
                      <Input
                        value={currentProfile.contact}
                        onChange={(e) => updateProfileField('contact', e.target.value)}
                        placeholder="1588-1234"
                        disabled={!isEditing && selectedProfileId !== ''}
                      />
                    </div>
                  </div>

                  {/* Detailed Info */}
                  <div className="space-y-4">
                    <div>
                      <Label>경력</Label>
                      <Textarea
                        value={currentProfile.experience}
                        onChange={(e) => updateProfileField('experience', e.target.value)}
                        placeholder="20여 년간 스피치를 연구하며 약 1만 명의 수강생분들과 함께 했습니다"
                        rows={3}
                        disabled={!isEditing && selectedProfileId !== ''}
                      />
                    </div>

                    <div>
                      <Label>주요 성과</Label>
                      <Textarea
                        value={currentProfile.achievements}
                        onChange={(e) => updateProfileField('achievements', e.target.value)}
                        placeholder="최근 5년간 95.5%라는 만족도를 보이며, 강남지역에서 압도적인 인기를 얻고 있습니다"
                        rows={3}
                        disabled={!isEditing && selectedProfileId !== ''}
                      />
                    </div>

                    <div>
                      <Label>전문 분야</Label>
                      <Input
                        value={currentProfile.specialties}
                        onChange={(e) => updateProfileField('specialties', e.target.value)}
                        placeholder="발표불안 극복, 스피치 교육, 보이스 트레이닝, 면접 코칭"
                        disabled={!isEditing && selectedProfileId !== ''}
                      />
                    </div>

                    <div>
                      <Label>차별화 포인트</Label>
                      <Textarea
                        value={currentProfile.differentiators}
                        onChange={(e) => updateProfileField('differentiators', e.target.value)}
                        placeholder="심리학 기반 접근법으로 근본적인 해결책 제시, 1:1 맞춤형 코칭 시스템"
                        rows={3}
                        disabled={!isEditing && selectedProfileId !== ''}
                      />
                    </div>

                    <div>
                      <Label>자격증/인증</Label>
                      <Input
                        value={currentProfile.credentials}
                        onChange={(e) => updateProfileField('credentials', e.target.value)}
                        placeholder="스피치 지도사 1급, 심리상담사 2급, NLP 전문가"
                        disabled={!isEditing && selectedProfileId !== ''}
                      />
                    </div>

                    <div>
                      <Label>스토리텔링</Label>
                      <Textarea
                        value={currentProfile.story || ''}
                        onChange={(e) => updateProfileField('story', e.target.value)}
                        placeholder="예: 저 역시 20년 전, 처음 강단에 섰을 때를 생생히 기억합니다. 다리는 후들거리고, 목소리는 떨리고, 머릿속은 하얘졌죠. 그때의 저와 지금의 제가 다른 점이 있다면, 단지 그 불안을 다루는 방법을 알게 되었다는 것뿐입니다."
                        rows={4}
                        disabled={!isEditing && selectedProfileId !== ''}
                      />
                    </div>

                    <div>
                      <Label>말투/어투</Label>
                      <Textarea
                        value={currentProfile.writingStyle || ''}
                        onChange={(e) => updateProfileField('writingStyle', e.target.value)}
                        placeholder="구체적인 예시를 작성해주세요 (예: '여러분, 오늘은 함께 이야기해볼까요?', '정말 중요한 포인트입니다', '제 경험상 말씀드리면', '실제로 많은 분들이 이런 고민을 하시더라고요')"
                        rows={4}
                        disabled={!isEditing && selectedProfileId !== ''}
                      />
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex justify-between">
                    <div className="flex space-x-2">
                      {selectedProfileId && !isEditing && (
                        <Button
                          onClick={() => setIsEditing(true)}
                          variant="outline"
                        >
                          <Edit className="w-4 h-4 mr-2" />
                          수정
                        </Button>
                      )}
                    </div>
                    
                    {isEditing && (
                      <div className="flex space-x-2">
                        <Button
                          onClick={() => {
                            if (selectedProfileId) {
                              selectProfile(selectedProfileId);
                            } else {
                              setCurrentProfile({
                                writerName: '',
                                businessName: '',
                                position: '',
                                experience: '',
                                achievements: '',
                                specialties: '',
                                differentiators: '',
                                credentials: '',
                                contact: '',
                                story: ''
                              });
                              setProfileName('');
                            }
                            setIsEditing(false);
                          }}
                          variant="outline"
                        >
                          취소
                        </Button>
                        <Button onClick={saveProfile}>
                          저장
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}