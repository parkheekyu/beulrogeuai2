import { useState } from "react";
import { Building, Save, Plus, Edit, Trash2, FileText, Database } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { BusinessProfile } from "@/lib/types";
import ReferenceManager from "@/components/references/ReferenceManager";

interface SavedProfile extends BusinessProfile {
  id: number;
  name: string;
  createdAt: string;
}

export default function BusinessProfilePage() {
  const [selectedProfileId, setSelectedProfileId] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [profileName, setProfileName] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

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
    writingStyle: ''
  });

  // 사업체 프로필 목록 조회
  const { data: profiles = [], isLoading } = useQuery({
    queryKey: ["/api/business-profiles"],
  });

  // 프로필 저장 및 업데이트 뮤테이션
  const saveProfileMutation = useMutation({
    mutationFn: async () => {
      if (selectedProfileId) {
        const res = await apiRequest("PUT", `/api/business-profiles/${selectedProfileId}`, {
          ...currentProfile,
          name: profileName,
        });
        return await res.json();
      } else {
        const res = await apiRequest("POST", "/api/business-profiles", {
          ...currentProfile,
          name: profileName,
        });
        return await res.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/business-profiles"] });
      toast({
        title: selectedProfileId ? "프로필이 수정되었습니다" : "프로필이 저장되었습니다",
        description: `"${profileName}" 프로필을 ${selectedProfileId ? "수정" : "저장"}했습니다.`,
      });
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "저장 실패",
        description: error.message || "프로필 저장 중 오류가 발생했습니다",
        variant: "destructive",
      });
    },
  });

  // 프로필 삭제 뮤테이션
  const deleteProfileMutation = useMutation({
    mutationFn: async (profileId: number) => {
      const res = await apiRequest("DELETE", `/api/business-profiles/${profileId}`, {});
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/business-profiles"] });
      toast({
        title: "프로필이 삭제되었습니다",
      });
      if (selectedProfileId === selectedProfileId) {
        resetForm();
      }
    },
    onError: (error: any) => {
      toast({
        title: "삭제 실패",
        description: error.message || "프로필 삭제 중 오류가 발생했습니다",
        variant: "destructive",
      });
    },
  });

  // 프로필 필드 업데이트
  const updateProfileField = (field: keyof BusinessProfile, value: string) => {
    setCurrentProfile(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // 폼 초기화
  const resetForm = () => {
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
    setProfileName("");
    setSelectedProfileId(null);
    setIsEditing(false);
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

    saveProfileMutation.mutate();
  };

  // 프로필 선택
  const selectProfile = (profileId: number) => {
    const profile = (profiles as SavedProfile[])?.find((p) => p.id === profileId);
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
        story: profile.story || '',
        writingStyle: profile.writingStyle || ''
      });
      setProfileName(profile.name);
      setIsEditing(false);
    }
  };

  // 프로필 삭제
  const deleteProfile = (profileId: number) => {
    if ((profiles as SavedProfile[])?.length <= 1) {
      toast({
        title: "마지막 프로필은 삭제할 수 없습니다",
        variant: "destructive",
      });
      return;
    }

    deleteProfileMutation.mutate(profileId);
  };

  // 새 프로필 시작
  const startNewProfile = () => {
    resetForm();
    setIsEditing(true);
  };

  // 프로필 편집 시작
  const startEditProfile = () => {
    setIsEditing(true);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">프로필을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto bg-slate-50">
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Building className="h-8 w-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">사업체 관리</h1>
          </div>
        </div>
        
        <Tabs defaultValue="profiles" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="profiles" className="flex items-center gap-2">
              <Building className="w-4 h-4" />
              사업체 프로필
            </TabsTrigger>
            <TabsTrigger value="references" className="flex items-center gap-2">
              <Database className="w-4 h-4" />
              레퍼런스 저장소
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="profiles" className="mt-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">사업체 프로필 관리</h2>
                <p className="text-muted-foreground">사업체 정보를 관리하고 칼럼 생성에 활용하세요</p>
              </div>
              <Button 
                onClick={startNewProfile}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                새 프로필
              </Button>
            </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 저장된 프로필 목록 */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">저장된 프로필</CardTitle>
              </CardHeader>
              <CardContent>
                {!(profiles as SavedProfile[])?.length ? (
                  <div className="text-center py-8 text-gray-500">
                    <Building className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>저장된 프로필이 없습니다.</p>
                    <p className="text-sm mt-2">새 프로필을 만들어보세요!</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(profiles as SavedProfile[])?.map((profile) => (
                      <div
                        key={profile.id}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          selectedProfileId === profile.id
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                        onClick={() => selectProfile(profile.id)}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="font-medium text-gray-900">{profile.name}</h3>
                            <p className="text-sm text-gray-600">{profile.businessName}</p>
                            <p className="text-xs text-gray-500 mt-1">
                              {new Date(profile.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteProfile(profile.id);
                            }}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 프로필 입력 폼 */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-lg">
                    {selectedProfileId ? (isEditing ? "프로필 편집" : "프로필 상세") : "새 프로필 작성"}
                  </CardTitle>
                  {selectedProfileId && !isEditing && (
                    <Button
                      onClick={startEditProfile}
                      variant="outline"
                      size="sm"
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      편집
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* 프로필 이름 */}
                <div>
                  <Label htmlFor="profileName" className="text-sm font-medium text-gray-700">
                    프로필 이름 *
                  </Label>
                  <Input
                    id="profileName"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="예: 대치동 수학학원 프로필"
                    disabled={!isEditing && selectedProfileId !== null}
                    className="mt-1"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* 글쓴이 이름 */}
                  <div>
                    <Label htmlFor="writerName" className="text-sm font-medium text-gray-700">
                      글쓴이 이름 *
                    </Label>
                    <Input
                      id="writerName"
                      value={currentProfile.writerName}
                      onChange={(e) => updateProfileField('writerName', e.target.value)}
                      placeholder="김수학"
                      disabled={!isEditing && selectedProfileId !== null}
                      className="mt-1"
                    />
                  </div>

                  {/* 사업체명 */}
                  <div>
                    <Label htmlFor="businessName" className="text-sm font-medium text-gray-700">
                      사업체명 *
                    </Label>
                    <Input
                      id="businessName"
                      value={currentProfile.businessName}
                      onChange={(e) => updateProfileField('businessName', e.target.value)}
                      placeholder="대치 엑설런스 수학학원"
                      disabled={!isEditing && selectedProfileId !== null}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* 직책/역할 */}
                  <div>
                    <Label htmlFor="position" className="text-sm font-medium text-gray-700">
                      직책/역할
                    </Label>
                    <Input
                      id="position"
                      value={currentProfile.position}
                      onChange={(e) => updateProfileField('position', e.target.value)}
                      placeholder="원장, 수학 전문강사"
                      disabled={!isEditing && selectedProfileId !== null}
                      className="mt-1"
                    />
                  </div>

                  {/* 연락처 */}
                  <div>
                    <Label htmlFor="contact" className="text-sm font-medium text-gray-700">
                      연락처
                    </Label>
                    <Input
                      id="contact"
                      value={currentProfile.contact}
                      onChange={(e) => updateProfileField('contact', e.target.value)}
                      placeholder="02-1234-5678"
                      disabled={!isEditing && selectedProfileId !== null}
                      className="mt-1"
                    />
                  </div>
                </div>

                {/* 경력사항 */}
                <div>
                  <Label htmlFor="experience" className="text-sm font-medium text-gray-700">
                    경력사항
                  </Label>
                  <Textarea
                    id="experience"
                    value={currentProfile.experience}
                    onChange={(e) => updateProfileField('experience', e.target.value)}
                    placeholder="15년간 대치동에서 중고등 수학 전문 지도"
                    disabled={!isEditing && selectedProfileId !== null}
                    className="mt-1"
                    rows={3}
                  />
                </div>

                {/* 주요 성과 */}
                <div>
                  <Label htmlFor="achievements" className="text-sm font-medium text-gray-700">
                    주요 성과
                  </Label>
                  <Textarea
                    id="achievements"
                    value={currentProfile.achievements}
                    onChange={(e) => updateProfileField('achievements', e.target.value)}
                    placeholder="SKY 합격률 90% 이상, 수능 1등급 달성률 85%"
                    disabled={!isEditing && selectedProfileId !== null}
                    className="mt-1"
                    rows={3}
                  />
                </div>

                {/* 전문분야 */}
                <div>
                  <Label htmlFor="specialties" className="text-sm font-medium text-gray-700">
                    전문분야
                  </Label>
                  <Textarea
                    id="specialties"
                    value={currentProfile.specialties}
                    onChange={(e) => updateProfileField('specialties', e.target.value)}
                    placeholder="미적분, 확률과 통계, 수능 수학 전략"
                    disabled={!isEditing && selectedProfileId !== null}
                    className="mt-1"
                    rows={2}
                  />
                </div>

                {/* 차별화 요소 */}
                <div>
                  <Label htmlFor="differentiators" className="text-sm font-medium text-gray-700">
                    차별화 요소
                  </Label>
                  <Textarea
                    id="differentiators"
                    value={currentProfile.differentiators}
                    onChange={(e) => updateProfileField('differentiators', e.target.value)}
                    placeholder="개별 맞춤 학습법, 실시간 학부모 피드백 시스템"
                    disabled={!isEditing && selectedProfileId !== null}
                    className="mt-1"
                    rows={2}
                  />
                </div>

                {/* 자격증/인증 */}
                <div>
                  <Label htmlFor="credentials" className="text-sm font-medium text-gray-700">
                    자격증/인증
                  </Label>
                  <Input
                    id="credentials"
                    value={currentProfile.credentials}
                    onChange={(e) => updateProfileField('credentials', e.target.value)}
                    placeholder="중등수학교사 자격증, 수학교육학 석사"
                    disabled={!isEditing && selectedProfileId !== null}
                    className="mt-1"
                  />
                </div>

                {/* 개인 스토리 */}
                <div>
                  <Label htmlFor="story" className="text-sm font-medium text-gray-700">
                    개인 스토리
                  </Label>
                  <Textarea
                    id="story"
                    value={currentProfile.story}
                    onChange={(e) => updateProfileField('story', e.target.value)}
                    placeholder="처음 수학을 포기하려던 학생이 1등급을 받게 된 순간..."
                    disabled={!isEditing && selectedProfileId !== null}
                    className="mt-1"
                    rows={4}
                  />
                </div>

                {/* 말투/어투 */}
                <div>
                  <Label htmlFor="writingStyle" className="text-sm font-medium text-gray-700">
                    말투/어투
                  </Label>
                  <Textarea
                    id="writingStyle"
                    value={currentProfile.writingStyle}
                    onChange={(e) => updateProfileField('writingStyle', e.target.value)}
                    placeholder="예: 친근하고 따뜻한 어조로, 전문적이지만 쉽게 설명하는 스타일"
                    disabled={!isEditing && selectedProfileId !== null}
                    className="mt-1"
                    rows={2}
                  />
                </div>

                {(isEditing || selectedProfileId === null) && (
                  <div className="flex space-x-3 pt-4">
                    <Button 
                      onClick={saveProfile}
                      className="bg-blue-600 hover:bg-blue-700"
                      disabled={saveProfileMutation.isPending}
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {saveProfileMutation.isPending ? "저장 중..." : "저장하기"}
                    </Button>
                    {selectedProfileId && (
                      <Button 
                        onClick={() => setIsEditing(false)}
                        variant="outline"
                      >
                        취소
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
          </TabsContent>
          
          <TabsContent value="references" className="mt-6">
            <ReferenceManager />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}